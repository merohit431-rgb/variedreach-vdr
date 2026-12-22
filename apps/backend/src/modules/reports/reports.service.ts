import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../audit/audit-log.service';
import { DataRoomAccessService } from '../data-room-access/data-room-access.service';
import { AuthenticatedUser } from '../auth/types/jwt-payload.interface';
import { getOrgStorageUsage } from '../../common/org-storage.util';
import { STORAGE_VISIBLE_ROLES } from '../../common/constants/content-roles';
import { ReportQueryDto } from './dto/report-query.dto';

export interface ReportTable {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface StorageReportTable extends ReportTable {
  summary: {
    usedBytes: string;
    limitGb: number;
    fileCount: number;
    byType: Record<string, string>;
  };
}

export interface SummaryStats {
  totalFiles: number;
  totalDownloads: number;
  totalViews: number;
  totalUploads: number;
  activeUsers: number;
  // Org Admin only (STORAGE_VISIBLE_ROLES) -- narrower than this endpoint's
  // own @Roles(...MANAGER_ROLES), so RP_LIQUIDATOR still gets everything
  // above, just not these three.
  storageUsedBytes: string | null;
  storageLimitGb: number | null;
  storageUsedPercent: number | null;
}

export interface TrendPoint {
  date: string;
  downloads: number;
  views: number;
}

const FILE_ACTIVITY_ACTIONS = ['FILE_UPLOADED', 'FILE_DOWNLOADED', 'FILE_VIEWED'] as const;

function getFileTypeCategory(ext: string): string {
  const e = (ext ?? '').toLowerCase();
  if (e === 'pdf') return 'PDF';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'tiff', 'tif'].includes(e)) return 'Images';
  if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'csv', 'txt', 'rtf'].includes(e))
    return 'Documents';
  return 'Other';
}

function formatBytesServer(bytes: bigint): string {
  const n = Number(bytes);
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} GB`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} MB`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} KB`;
  return `${n} B`;
}

// Date-only "to" values (YYYY-MM-DD) must cover the entire day, not just its
// first instant -- new Date("2026-07-10") is UTC midnight, so an unadjusted
// `lte` would exclude virtually all of "today" the moment the clock passes
// 00:00 UTC, making the most recent day silently vanish from every report.
function endOfDay(dateStr: string): Date {
  const d = new Date(dateStr);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

function buildDateFilter(query: ReportQueryDto): Prisma.AuditLogWhereInput {
  if (!query.from && !query.to) return {};
  return {
    createdAt: {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: endOfDay(query.to) } : {}),
    },
  };
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dataRoomAccess: DataRoomAccessService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async getSummaryStats(
    dataRoomId: string,
    actor: AuthenticatedUser,
    query: ReportQueryDto,
    clientIp?: string,
  ): Promise<SummaryStats> {
    await this.dataRoomAccess.assertRoomManager(dataRoomId, actor, clientIp);

    const dateFilter = buildDateFilter(query);
    const canViewStorage = STORAGE_VISIBLE_ROLES.includes(actor.role);

    // Storage figures are ORGANISATION-wide (the single source of truth shared
    // with the dashboard and room header) -- Organisation.storageLimitGb plus
    // total bytes across every room, NOT the legacy per-room quota. Only
    // fetched when the caller can actually see it (Org Admin only).
    const [orgStorage, downloadCount, viewCount, uploadCount, fileCount, uniqueUserRows] = await Promise.all([
      canViewStorage ? getOrgStorageUsage(this.prisma, actor.organisationId) : Promise.resolve(null),
      this.prisma.auditLog.count({ where: { dataRoomId, action: 'FILE_DOWNLOADED', ...dateFilter } }),
      this.prisma.auditLog.count({ where: { dataRoomId, action: 'FILE_VIEWED', ...dateFilter } }),
      this.prisma.auditLog.count({ where: { dataRoomId, action: 'FILE_UPLOADED', ...dateFilter } }),
      this.prisma.file.count({ where: { dataRoomId } }),
      this.prisma.auditLog.groupBy({
        by: ['userId'],
        where: { dataRoomId, userId: { not: null }, ...dateFilter },
      }),
    ]);

    const usedPercent = orgStorage && orgStorage.limitBytes > 0n
      ? Math.round(Number((orgStorage.usedBytes * 100n) / orgStorage.limitBytes))
      : 0;

    return {
      totalFiles: fileCount,
      totalDownloads: downloadCount,
      totalViews: viewCount,
      totalUploads: uploadCount,
      activeUsers: uniqueUserRows.length,
      storageUsedBytes: orgStorage ? orgStorage.usedBytes.toString() : null,
      storageLimitGb: orgStorage ? orgStorage.limitGb : null,
      storageUsedPercent: orgStorage ? usedPercent : null,
    };
  }

  async getDownloadTrends(
    dataRoomId: string,
    actor: AuthenticatedUser,
    query: ReportQueryDto,
    clientIp?: string,
  ): Promise<TrendPoint[]> {
    await this.dataRoomAccess.assertRoomManager(dataRoomId, actor, clientIp);

    const defaultFrom = new Date();
    defaultFrom.setDate(defaultFrom.getDate() - 30);

    const from = query.from ? new Date(query.from) : defaultFrom;
    const to = query.to ? endOfDay(query.to) : new Date();

    const entries = await this.prisma.auditLog.findMany({
      where: {
        dataRoomId,
        action: { in: ['FILE_DOWNLOADED', 'FILE_VIEWED'] },
        createdAt: { gte: from, lte: to },
      },
      select: { action: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const byDate = new Map<string, { downloads: number; views: number }>();
    for (const entry of entries) {
      const date = entry.createdAt.toISOString().slice(0, 10);
      const existing = byDate.get(date) ?? { downloads: 0, views: 0 };
      if (entry.action === 'FILE_DOWNLOADED') existing.downloads++;
      else existing.views++;
      byDate.set(date, existing);
    }

    return Array.from(byDate.entries()).map(([date, counts]) => ({ date, ...counts }));
  }

  async getStorageReport(dataRoomId: string, actor: AuthenticatedUser, clientIp?: string): Promise<StorageReportTable> {
    await this.dataRoomAccess.assertRoomManager(dataRoomId, actor, clientIp);
    // This report is storage top to bottom -- Org Admin only, narrower than
    // assertRoomManager above. Also enforced by @Roles(ORG_ADMIN) on the
    // controller method; checked again here so this stays the real gate
    // even if that decorator is ever loosened without re-auditing this file.
    if (!STORAGE_VISIBLE_ROLES.includes(actor.role)) {
      throw new ForbiddenException('You do not have permission to view storage information');
    }

    // Storage totals/quota are ORGANISATION-wide (the single source of truth);
    // the file list below is this room's largest files, sized against the org
    // plan so "% of Quota" matches the org limit shown everywhere else.
    const [orgStorage, files] = await Promise.all([
      getOrgStorageUsage(this.prisma, actor.organisationId),
      this.prisma.file.findMany({
        where: { dataRoomId },
        select: { name: true, extension: true, sizeBytes: true, createdAt: true },
        orderBy: { sizeBytes: 'desc' },
        take: 100,
      }),
    ]);

    const usedBytes = orgStorage.usedBytes;
    const limitGb = orgStorage.limitGb;
    const limitBytes = orgStorage.limitBytes;

    const byType: Record<string, bigint> = {};
    for (const file of files) {
      const cat = getFileTypeCategory(file.extension);
      byType[cat] = (byType[cat] ?? 0n) + file.sizeBytes;
    }

    const rows: (string | number)[][] = files.map((file) => {
      const pct =
        limitBytes > 0n ? ((Number(file.sizeBytes) / Number(limitBytes)) * 100).toFixed(2) : '0.00';
      return [
        file.name,
        file.extension || 'unknown',
        formatBytesServer(file.sizeBytes),
        `${pct}%`,
        file.createdAt.toISOString().slice(0, 10),
      ];
    });

    return {
      title: 'Storage Report',
      headers: ['File Name', 'Type', 'Size', '% of Quota', 'Uploaded'],
      rows,
      summary: {
        usedBytes: usedBytes.toString(),
        limitGb,
        fileCount: files.length,
        byType: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, v.toString()])),
      },
    };
  }

  async getDownloadActivityReport(
    dataRoomId: string,
    actor: AuthenticatedUser,
    query: ReportQueryDto,
    clientIp?: string,
  ): Promise<ReportTable> {
    await this.dataRoomAccess.assertRoomManager(dataRoomId, actor, clientIp);

    const where: Prisma.AuditLogWhereInput = {
      dataRoomId,
      action: 'FILE_DOWNLOADED',
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: endOfDay(query.to) } : {}),
            },
          }
        : {}),
    };

    const entries = await this.prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        watermark: { select: { watermarkId: true } },
      },
    });

    const rows = entries.map((entry) => {
      const fileName =
        entry.metadata && typeof (entry.metadata as Record<string, unknown>).name === 'string'
          ? (entry.metadata as Record<string, string>).name
          : 'Unknown';

      return [
        entry.createdAt.toISOString(),
        entry.user ? `${entry.user.firstName} ${entry.user.lastName}` : 'Unknown',
        entry.user?.email ?? '—',
        fileName,
        entry.watermark?.watermarkId ?? '—',
        entry.ipAddress ?? '—',
      ];
    });

    return {
      title: 'Download Activity Report',
      headers: ['Timestamp', 'User', 'Email', 'File', 'Watermark ID', 'IP Address'],
      rows,
    };
  }

  async getUserActivityReport(dataRoomId: string, actor: AuthenticatedUser, clientIp?: string): Promise<ReportTable> {
    await this.dataRoomAccess.assertRoomManager(dataRoomId, actor, clientIp);

    const [members, totalCounts, actionCounts, lastActivity] = await Promise.all([
      this.prisma.dataRoomMember.findMany({
        where: { dataRoomId, removedAt: null },
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true, role: true } } },
      }),
      this.prisma.auditLog.groupBy({
        by: ['userId'],
        where: { dataRoomId, userId: { not: null } },
        _count: { _all: true },
      }),
      this.prisma.auditLog.groupBy({
        by: ['userId', 'action'],
        where: { dataRoomId, userId: { not: null }, action: { in: [...FILE_ACTIVITY_ACTIONS] } },
        _count: { _all: true },
      }),
      this.prisma.auditLog.groupBy({
        by: ['userId'],
        where: { dataRoomId, userId: { not: null } },
        _max: { createdAt: true },
      }),
    ]);

    const totalByUser = new Map(totalCounts.map((row) => [row.userId, row._count._all]));
    const lastActiveByUser = new Map(lastActivity.map((row) => [row.userId, row._max.createdAt]));
    const breakdownByUser = new Map<string, Record<string, number>>();

    for (const row of actionCounts) {
      if (!row.userId) continue;
      const existing = breakdownByUser.get(row.userId) ?? {};
      existing[row.action] = row._count._all;
      breakdownByUser.set(row.userId, existing);
    }

    const rows = members.map((member) => {
      const breakdown = breakdownByUser.get(member.userId) ?? {};
      const lastActive = lastActiveByUser.get(member.userId);

      return [
        `${member.user.firstName} ${member.user.lastName}`,
        member.user.email,
        member.roleOverride ?? member.user.role,
        breakdown.FILE_UPLOADED ?? 0,
        breakdown.FILE_DOWNLOADED ?? 0,
        breakdown.FILE_VIEWED ?? 0,
        totalByUser.get(member.userId) ?? 0,
        lastActive ? lastActive.toISOString() : 'Never',
      ];
    });

    return {
      title: 'User Activity Report',
      headers: [
        'Name',
        'Email',
        'Role',
        'Files Uploaded',
        'Files Downloaded',
        'Files Viewed',
        'Total Actions',
        'Last Active',
      ],
      rows,
    };
  }

  async recordExport(dataRoomId: string, reportName: string, format: string, actor: AuthenticatedUser) {
    await this.auditLogService.record({
      action: 'REPORT_EXPORTED',
      dataRoomId,
      userId: actor.id,
      resourceType: 'Report',
      metadata: { reportName, format },
    });
  }
}

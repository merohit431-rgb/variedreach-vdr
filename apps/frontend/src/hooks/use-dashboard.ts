import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { extractErrorMessage } from '@/lib/error-message';

export interface DashboardStorage {
  usedBytes: number;
  usedGb: number;
  limitGb: number;
  percentUsed: number;
}

// Three shapes from the backend (dashboard.service.ts getStats):
// - External roles (PRA/CoC/Auditor/Legal Advisor/Guest): no org-wide counts
//   or storage, just how many data rooms they're personally a member of.
// - Manager-tier non-Org-Admin (RP_LIQUIDATOR, SUPER_ADMIN): org-wide counts,
//   but no `storage` key at all -- storage is Org Admin only.
// - Org Admin: org-wide counts plus storage.
export type DashboardStats =
  | {
      activeDataRooms: number;
      totalUsers: number;
      storage: DashboardStorage;
    }
  | {
      activeDataRooms: number;
      totalUsers: number;
    }
  | { assignedDataRooms: number };

export interface ActivityItem {
  id: string;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  createdAt: string;
  user: { firstName: string; lastName: string; email: string } | null;
  dataRoom: { name: string } | null;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async () => {
      const response = await apiClient.get<{ data: DashboardStats }>('/dashboard/stats');
      return response.data.data;
    },
  });
}

export function useRequestStorageUpgrade() {
  return useCallback(async (requestedGb: number, note?: string) => {
    try {
      await apiClient.post('/dashboard/storage/upgrade-request', { requestedGb, note });
      return { success: true as const };
    } catch (error) {
      return { success: false as const, message: extractErrorMessage(error) };
    }
  }, []);
}

export function useRecentActivity(limit = 10) {
  return useQuery({
    queryKey: ['dashboard', 'activity', limit],
    queryFn: async () => {
      const response = await apiClient.get<{ data: ActivityItem[] }>('/dashboard/activity', {
        params: { limit },
      });
      return response.data.data;
    },
  });
}

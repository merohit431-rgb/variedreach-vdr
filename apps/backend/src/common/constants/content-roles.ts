import { UserRole } from '@prisma/client';

// Per the PRD 2.1 Permission Matrix exactly:
//   Upload Documents:   Super Admin, Org Admin, RP/Liquidator, Auditor
//   Delete Documents:   Super Admin, Org Admin, RP/Liquidator        (NOT Auditor)
//   Download:           everyone except Guest (Guest is view-only)
// Folder create/rename/move follows the upload tier; folder delete follows
// the delete tier — the matrix doesn't list folders separately from
// "documents", so both content types share the same two tiers.
export const CONTENT_MANAGER_ROLES: UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.ORG_ADMIN,
  UserRole.RP_LIQUIDATOR,
  UserRole.AUDITOR,
];

export const CONTENT_DELETE_ROLES: UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.ORG_ADMIN,
  UserRole.RP_LIQUIDATOR,
];

export const NO_DOWNLOAD_ROLES: UserRole[] = [UserRole.GUEST];

// "Manage Users" / data room administration tier (Create Data Room, Manage
// Users, Export Audit Log rows in the matrix) — Super Admin and Org Admin
// org-wide, RP/Liquidator scoped to data rooms they're a member of.
export const DATA_ROOM_MANAGER_ROLES: UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.ORG_ADMIN,
  UserRole.RP_LIQUIDATOR,
];

// SUPER_ADMIN is a platform-wide title, not a per-data-room membership role —
// excluded from what a room manager can invite/assign so a roleOverride can
// never claim it. (Doesn't currently unlock anything beyond RP_LIQUIDATOR
// against the checks above, but would the moment any check distinguishes
// SUPER_ADMIN specifically — e.g. future billing features — so it's closed
// off at the input boundary now rather than relied on staying harmless.)
export const ASSIGNABLE_MEMBER_ROLES: UserRole[] = [
  UserRole.ORG_ADMIN,
  UserRole.RP_LIQUIDATOR,
  UserRole.PRA,
  UserRole.COC_MEMBER,
  UserRole.AUDITOR,
  UserRole.LEGAL_ADVISOR,
  UserRole.GUEST,
];

// Roles with no organisation-wide or room-administration visibility — the
// complement of DATA_ROOM_MANAGER_ROLES. Drives Members/Dashboard/Activity/
// Reports visibility per the V1.1 RBAC requirements. Hand-written rather
// than derived (e.g. "everything not in DATA_ROOM_MANAGER_ROLES") so a
// future role addition can't silently land in the wrong bucket. Mirrored in
// packages/shared/src/constants/roles.constants.ts for frontend conditional
// rendering only — that copy is never the actual security boundary, this
// one is.
export const EXTERNAL_ROLES: UserRole[] = [
  UserRole.PRA,
  UserRole.COC_MEMBER,
  UserRole.AUDITOR,
  UserRole.LEGAL_ADVISOR,
  UserRole.GUEST,
];

// Storage allocation/usage (dashboard, data-room cards, room stats, reports)
// is Org Admin only — tighter than DATA_ROOM_MANAGER_ROLES, which also lets
// RP_LIQUIDATOR (and SUPER_ADMIN) manage rooms. Per the 2026-12-22 change
// request: every other role, including RP_LIQUIDATOR, must not see storage
// figures anywhere.
export const STORAGE_VISIBLE_ROLES: UserRole[] = [UserRole.ORG_ADMIN];

// Strictly-higher-outranks-strictly-lower ordering for the one place rank
// actually needs comparing: deciding whether an actor is allowed to grant a
// given role to someone else. assertManager()/@Roles(...MANAGER_ROLES) only
// ever checked "is the actor A manager", never "does the actor outrank the
// role being granted" — so any of the three manager roles, including
// RP_LIQUIDATOR, could invite or promote someone straight to ORG_ADMIN. The
// external/content roles are intentionally tied at one rank: none of them
// manages another, so there's no ordering between them to get wrong.
export const ROLE_RANK: Record<UserRole, number> = {
  [UserRole.SUPER_ADMIN]: 100,
  [UserRole.ORG_ADMIN]: 90,
  [UserRole.RP_LIQUIDATOR]: 80,
  [UserRole.PRA]: 50,
  [UserRole.COC_MEMBER]: 50,
  [UserRole.AUDITOR]: 50,
  [UserRole.LEGAL_ADVISOR]: 50,
  [UserRole.GUEST]: 10,
};

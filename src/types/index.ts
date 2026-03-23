import { Types } from 'mongoose';

// ─── Base Types ─────────────────────────────────────────────

export interface ITimestamps {
  createdAt: Date;
  updatedAt: Date;
}

// ─── Store ──────────────────────────────────────────────────

export interface IStore extends ITimestamps {
  id: string;
  name: string;
}

// ─── Branch ─────────────────────────────────────────────────

export interface IBranch extends ITimestamps {
  id: string;
  name: string;
  storeId: Types.ObjectId | string;
  address: string;
}

// ─── Item ───────────────────────────────────────────────────

export interface IItem extends ITimestamps {
  id: string;
  name: string;
  brand: string;
  category: string;
  productCode: string; // barcode string
  branchId: Types.ObjectId | string;
}

// ─── Variant ────────────────────────────────────────────────

export interface IVariantProperty {
  key: string;
  value: string;
}

export interface IVariant extends ITimestamps {
  id: string;
  variantName: string;
  sellingPrice: number;
  costPrice: number;
  quantity: number;
  properties: Map<string, string>;
  itemId: Types.ObjectId | string;
}

// ─── Attribute Change (for Audit Diffs) ─────────────────────

export interface IAttributeChange {
  attribute: string;
  oldValue: string | null;
  newValue: string | null;
}

// ─── Audit Log ──────────────────────────────────────────────

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';
export type AuditEntityType = 'ITEM' | 'VARIANT' | 'VARIANT_PROPERTY';

export interface IAuditLog {
  id: string;
  userId: string;
  userName: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  parentEntityId?: string;
  parentEntityName?: string;
  branchId: string;
  changes: IAttributeChange[];
  metadata?: Record<string, unknown>;
  requestId: string;
  timestamp: Date;
}

// ─── Activity Feed ──────────────────────────────────────────

export interface IActivityFeedAction {
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  changes: IAttributeChange[];
  timestamp: Date;
}

export interface IActivityFeedGroup {
  groupId: string;
  userId: string;
  userName: string;
  itemId: string;
  itemName: string;
  branchId: string;
  summary: string;
  actions: IActivityFeedAction[];
  actionCount: number;
  timeWindow: {
    start: Date;
    end: Date;
  };
}

// ─── Rollback ───────────────────────────────────────────────

export interface IRollbackResult {
  success: boolean;
  rolledBack: number;
  conflicts: IRollbackConflict[];
}

export interface IRollbackConflict {
  logId: string;
  attribute: string;
  expectedValue: string | null;
  actualValue: string | null;
}

// ─── Auth / Request Types ───────────────────────────────────

export type UserRole = 'ADMIN' | 'MANAGER' | 'STAFF';

export interface IAuthUser {
  id: string;
  name: string;
  role: UserRole;
  storeId: string;
  branchId?: string; // undefined for ADMIN (access all branches)
}

export interface IPaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface IApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  requestId?: string;
}

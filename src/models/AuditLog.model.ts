import mongoose, { Schema, Document } from 'mongoose';
import { IAuditLog, AuditAction, AuditEntityType, IAttributeChange } from '../types';

export interface IAuditLogDocument extends Omit<IAuditLog, 'id'>, Document {}

const AttributeChangeSchema = new Schema<IAttributeChange>(
  {
    attribute: { type: String, required: true },
    oldValue: { type: Schema.Types.Mixed, default: null },
    newValue: { type: Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    userId: {
      type: String,
      required: [true, 'User ID is required'],
    },
    userName: {
      type: String,
      required: [true, 'User name is required'],
    },
    action: {
      type: String,
      enum: ['CREATE', 'UPDATE', 'DELETE'] as AuditAction[],
      required: [true, 'Action is required'],
    },
    entityType: {
      type: String,
      enum: ['ITEM', 'VARIANT', 'VARIANT_PROPERTY'] as AuditEntityType[],
      required: [true, 'Entity type is required'],
    },
    entityId: {
      type: String,
      required: [true, 'Entity ID is required'],
    },
    entityName: {
      type: String,
      required: [true, 'Entity name is required'],
    },
    parentEntityId: {
      type: String,
      default: undefined,
    },
    parentEntityName: {
      type: String,
      default: undefined,
    },
    branchId: {
      type: String,
      required: [true, 'Branch ID is required'],
    },
    changes: {
      type: [AttributeChangeSchema],
      default: [],
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    requestId: {
      type: String,
      required: [true, 'Request ID is required'],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = (ret._id as object).toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for efficient querying
AuditLogSchema.index({ entityType: 1, entityId: 1, timestamp: -1 });
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ branchId: 1, timestamp: -1 });
AuditLogSchema.index({ requestId: 1 });
AuditLogSchema.index({ parentEntityId: 1, timestamp: -1 });
AuditLogSchema.index({ timestamp: -1 });

export const AuditLog = mongoose.model<IAuditLogDocument>('AuditLog', AuditLogSchema);

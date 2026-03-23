import mongoose, { Schema, Document } from 'mongoose';

// ─── Dead Letter Queue ──────────────────────────────────────

/**
 * Stores audit events that failed processing so they can be
 * inspected, retried, or resolved manually.
 */
export interface IDeadLetterDocument extends Document {
  eventType: string;
  payload: Record<string, unknown>;
  error: string;
  stack?: string;
  retryCount: number;
  resolved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DeadLetterQueueSchema = new Schema<IDeadLetterDocument>(
  {
    eventType: {
      type: String,
      required: [true, 'Event type is required'],
      trim: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      required: [true, 'Event payload is required'],
    },
    error: {
      type: String,
      required: [true, 'Error message is required'],
    },
    stack: {
      type: String,
    },
    retryCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    resolved: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'audit_log_failures',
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

// Index for finding unresolved failures
DeadLetterQueueSchema.index({ resolved: 1, createdAt: -1 });
DeadLetterQueueSchema.index({ eventType: 1, resolved: 1 });

export const DeadLetterQueue = mongoose.model<IDeadLetterDocument>(
  'DeadLetterQueue',
  DeadLetterQueueSchema
);

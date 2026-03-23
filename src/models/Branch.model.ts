import mongoose, { Schema, Document, Types } from 'mongoose';
import { IBranch } from '../types';

export interface IBranchDocument extends Omit<IBranch, 'id' | 'storeId'>, Document {
  storeId: Types.ObjectId;
}

const BranchSchema = new Schema<IBranchDocument>(
  {
    name: {
      type: String,
      required: [true, 'Branch name is required'],
      trim: true,
    },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store ID is required'],
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
  },
  {
    timestamps: true,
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

// Indexes
BranchSchema.index({ storeId: 1 });

export const Branch = mongoose.model<IBranchDocument>('Branch', BranchSchema);

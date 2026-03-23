import mongoose, { Schema, Document, Types } from 'mongoose';
import { IItem } from '../types';

export interface IItemDocument extends Omit<IItem, 'id' | 'branchId'>, Document {
  branchId: Types.ObjectId;
}

const ItemSchema = new Schema<IItemDocument>(
  {
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    productCode: {
      type: String,
      required: [true, 'Product code (barcode) is required'],
      trim: true,
    },
    branchId: {
      type: Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch ID is required'],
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
ItemSchema.index({ branchId: 1, productCode: 1 }, { unique: true });
ItemSchema.index({ branchId: 1, category: 1 });

export const Item = mongoose.model<IItemDocument>('Item', ItemSchema);

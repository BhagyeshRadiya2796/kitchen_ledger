import mongoose, { Schema, Document, Types } from 'mongoose';
import { IVariant } from '../types';

export interface IVariantDocument extends Omit<IVariant, 'id' | 'itemId'>, Document {
  itemId: Types.ObjectId;
}

const VariantSchema = new Schema<IVariantDocument>(
  {
    variantName: {
      type: String,
      required: [true, 'Variant name is required'],
      trim: true,
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    costPrice: {
      type: Number,
      required: [true, 'Cost price is required'],
      min: [0, 'Cost price cannot be negative'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      default: 0,
    },
    properties: {
      type: Map,
      of: String,
      default: new Map(),
    },
    itemId: {
      type: Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Item ID is required'],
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
VariantSchema.index({ itemId: 1 });

export const Variant = mongoose.model<IVariantDocument>('Variant', VariantSchema);

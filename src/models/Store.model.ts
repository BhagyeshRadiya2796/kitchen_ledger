import mongoose, { Schema, Document } from 'mongoose';
import { IStore } from '../types';

export interface IStoreDocument extends Omit<IStore, 'id'>, Document {}

const StoreSchema = new Schema<IStoreDocument>(
  {
    name: {
      type: String,
      required: [true, 'Store name is required'],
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

export const Store = mongoose.model<IStoreDocument>('Store', StoreSchema);

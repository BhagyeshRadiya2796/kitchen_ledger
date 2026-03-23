import mongoose from 'mongoose';
import { Branch, Item, Variant, IItemDocument } from '../models';
import { CreateItemInput, UpdateItemInput } from '../validators/item.validator';

interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode: number;
}

interface PaginationParams {
  page: number;
  limit: number;
}

interface ItemFilters {
  category?: string;
  brand?: string;
}

interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export const itemService = {
  async create(
    branchId: string,
    input: CreateItemInput
  ): Promise<ServiceResult<IItemDocument>> {
    // Validate branchId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(branchId)) {
      return { success: false, error: 'Invalid branch ID format', statusCode: 400 };
    }

    // Validate branch exists
    const branch = await Branch.findById(branchId);
    if (!branch) {
      return { success: false, error: 'Branch not found', statusCode: 404 };
    }

    // Check unique productCode per branch
    const existing = await Item.findOne({
      branchId: new mongoose.Types.ObjectId(branchId),
      productCode: input.productCode,
    });
    if (existing) {
      return {
        success: false,
        error: `Product code '${input.productCode}' already exists in this branch`,
        statusCode: 409,
      };
    }

    const item = await Item.create({
      ...input,
      branchId: new mongoose.Types.ObjectId(branchId),
    });

    return { success: true, data: item, statusCode: 201 };
  },

  async list(
    branchId: string,
    pagination: PaginationParams,
    filters: ItemFilters
  ): Promise<ServiceResult<PaginatedResult<IItemDocument>>> {
    if (!mongoose.Types.ObjectId.isValid(branchId)) {
      return { success: false, error: 'Invalid branch ID format', statusCode: 400 };
    }

    const query: Record<string, unknown> = {
      branchId: new mongoose.Types.ObjectId(branchId),
    };

    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.brand) {
      query.brand = filters.brand;
    }

    const { page, limit } = pagination;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Item.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }),
      Item.countDocuments(query),
    ]);

    return {
      success: true,
      data: { items, total, page, limit },
      statusCode: 200,
    };
  },

  async getById(
    branchId: string,
    itemId: string
  ): Promise<ServiceResult<IItemDocument>> {
    if (!mongoose.Types.ObjectId.isValid(branchId)) {
      return { success: false, error: 'Invalid branch ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }

    const item = await Item.findOne({
      _id: itemId,
      branchId: new mongoose.Types.ObjectId(branchId),
    });

    if (!item) {
      return { success: false, error: 'Item not found', statusCode: 404 };
    }

    return { success: true, data: item, statusCode: 200 };
  },

  async update(
    branchId: string,
    itemId: string,
    input: UpdateItemInput
  ): Promise<ServiceResult<{ item: IItemDocument; oldItem: IItemDocument }>> {
    if (!mongoose.Types.ObjectId.isValid(branchId)) {
      return { success: false, error: 'Invalid branch ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }

    // Validate branch exists
    const branch = await Branch.findById(branchId);
    if (!branch) {
      return { success: false, error: 'Branch not found', statusCode: 404 };
    }

    const existingItem = await Item.findOne({
      _id: itemId,
      branchId: new mongoose.Types.ObjectId(branchId),
    });

    if (!existingItem) {
      return { success: false, error: 'Item not found', statusCode: 404 };
    }

    // If productCode is being updated, check uniqueness
    if (input.productCode && input.productCode !== existingItem.productCode) {
      const conflict = await Item.findOne({
        branchId: new mongoose.Types.ObjectId(branchId),
        productCode: input.productCode,
        _id: { $ne: itemId },
      });
      if (conflict) {
        return {
          success: false,
          error: `Product code '${input.productCode}' already exists in this branch`,
          statusCode: 409,
        };
      }
    }

    // Clone old item for diff computation
    const oldItem = existingItem.toJSON() as unknown as IItemDocument;

    Object.assign(existingItem, input);
    await existingItem.save();

    return {
      success: true,
      data: { item: existingItem, oldItem },
      statusCode: 200,
    };
  },

  async delete(
    branchId: string,
    itemId: string
  ): Promise<ServiceResult<IItemDocument>> {
    if (!mongoose.Types.ObjectId.isValid(branchId)) {
      return { success: false, error: 'Invalid branch ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }

    const item = await Item.findOne({
      _id: itemId,
      branchId: new mongoose.Types.ObjectId(branchId),
    });

    if (!item) {
      return { success: false, error: 'Item not found', statusCode: 404 };
    }

    // Cascade-delete variants belonging to this item
    await Variant.deleteMany({ itemId: new mongoose.Types.ObjectId(itemId) });

    await Item.deleteOne({ _id: itemId });

    return { success: true, data: item, statusCode: 204 };
  },
};

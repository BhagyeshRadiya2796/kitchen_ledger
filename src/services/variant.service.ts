import mongoose from 'mongoose';
import { Item, Variant, IVariantDocument } from '../models';
import { CreateVariantInput, UpdateVariantInput } from '../validators/variant.validator';
import { IAttributeChange } from '../types';
import { computeDiff } from '../utils/diff';

interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode: number;
}

interface BulkUpdateEntry {
  variantId: string;
  sellingPrice?: number;
  costPrice?: number;
  quantity?: number;
  variantName?: string;
  properties?: Record<string, string>;
}

interface BulkUpdateResultItem {
  variantId: string;
  success: boolean;
  error?: string;
  changes?: IAttributeChange[];
}

interface BulkUpdateResult {
  updated: number;
  failed: number;
  results: BulkUpdateResultItem[];
}

export const variantService = {
  async create(
    itemId: string,
    input: CreateVariantInput
  ): Promise<ServiceResult<IVariantDocument>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return { success: false, error: 'Item not found', statusCode: 404 };
    }

    const { properties, ...rest } = input;
    const propertiesMap = new Map<string, string>();
    if (properties) {
      for (const [key, value] of Object.entries(properties)) {
        propertiesMap.set(key, value);
      }
    }

    const variant = await Variant.create({
      ...rest,
      properties: propertiesMap,
      itemId: new mongoose.Types.ObjectId(itemId),
    });

    return { success: true, data: variant, statusCode: 201 };
  },

  async list(
    itemId: string
  ): Promise<ServiceResult<IVariantDocument[]>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return { success: false, error: 'Item not found', statusCode: 404 };
    }

    const variants = await Variant.find({
      itemId: new mongoose.Types.ObjectId(itemId),
    }).sort({ createdAt: -1 });

    return { success: true, data: variants, statusCode: 200 };
  },

  async getById(
    itemId: string,
    variantId: string
  ): Promise<ServiceResult<IVariantDocument>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(variantId)) {
      return { success: false, error: 'Invalid variant ID format', statusCode: 400 };
    }

    const variant = await Variant.findOne({
      _id: variantId,
      itemId: new mongoose.Types.ObjectId(itemId),
    });

    if (!variant) {
      return { success: false, error: 'Variant not found', statusCode: 404 };
    }

    return { success: true, data: variant, statusCode: 200 };
  },

  async update(
    itemId: string,
    variantId: string,
    input: UpdateVariantInput
  ): Promise<ServiceResult<{ variant: IVariantDocument; oldVariant: IVariantDocument }>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(variantId)) {
      return { success: false, error: 'Invalid variant ID format', statusCode: 400 };
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return { success: false, error: 'Item not found', statusCode: 404 };
    }

    const variant = await Variant.findOne({
      _id: variantId,
      itemId: new mongoose.Types.ObjectId(itemId),
    });

    if (!variant) {
      return { success: false, error: 'Variant not found', statusCode: 404 };
    }

    const oldVariant = variant.toJSON() as unknown as IVariantDocument;

    const { properties, ...scalarFields } = input;

    // Update scalar fields
    Object.assign(variant, scalarFields);

    // Update properties map if provided
    if (properties) {
      for (const [key, value] of Object.entries(properties)) {
        variant.properties.set(key, value);
      }
    }

    await variant.save();

    return {
      success: true,
      data: { variant, oldVariant },
      statusCode: 200,
    };
  },

  async delete(
    itemId: string,
    variantId: string
  ): Promise<ServiceResult<IVariantDocument>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(variantId)) {
      return { success: false, error: 'Invalid variant ID format', statusCode: 400 };
    }

    const variant = await Variant.findOne({
      _id: variantId,
      itemId: new mongoose.Types.ObjectId(itemId),
    });

    if (!variant) {
      return { success: false, error: 'Variant not found', statusCode: 404 };
    }

    await Variant.deleteOne({ _id: variantId });

    return { success: true, data: variant, statusCode: 204 };
  },

  async updateProperties(
    itemId: string,
    variantId: string,
    properties: Record<string, string>
  ): Promise<ServiceResult<{ variant: IVariantDocument; propertyChanges: IAttributeChange[] }>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(variantId)) {
      return { success: false, error: 'Invalid variant ID format', statusCode: 400 };
    }

    const variant = await Variant.findOne({
      _id: variantId,
      itemId: new mongoose.Types.ObjectId(itemId),
    });

    if (!variant) {
      return { success: false, error: 'Variant not found', statusCode: 404 };
    }

    const propertyChanges: IAttributeChange[] = [];

    for (const [key, value] of Object.entries(properties)) {
      const oldValue = variant.properties.get(key) ?? null;
      propertyChanges.push({
        attribute: `properties.${key}`,
        oldValue,
        newValue: value,
      });
      variant.properties.set(key, value);
    }

    await variant.save();

    return {
      success: true,
      data: { variant, propertyChanges },
      statusCode: 200,
    };
  },

  async removeProperty(
    itemId: string,
    variantId: string,
    key: string
  ): Promise<ServiceResult<{ variant: IVariantDocument; propertyChange: IAttributeChange }>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }
    if (!mongoose.Types.ObjectId.isValid(variantId)) {
      return { success: false, error: 'Invalid variant ID format', statusCode: 400 };
    }

    const variant = await Variant.findOne({
      _id: variantId,
      itemId: new mongoose.Types.ObjectId(itemId),
    });

    if (!variant) {
      return { success: false, error: 'Variant not found', statusCode: 404 };
    }

    const oldValue = variant.properties.get(key);
    if (oldValue === undefined) {
      return {
        success: false,
        error: `Property '${key}' not found on variant`,
        statusCode: 404,
      };
    }

    variant.properties.delete(key);
    await variant.save();

    const propertyChange: IAttributeChange = {
      attribute: `properties.${key}`,
      oldValue,
      newValue: null,
    };

    return {
      success: true,
      data: { variant, propertyChange },
      statusCode: 200,
    };
  },

  async bulkUpdate(
    itemId: string,
    updates: BulkUpdateEntry[]
  ): Promise<ServiceResult<BulkUpdateResult>> {
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return { success: false, error: 'Invalid item ID format', statusCode: 400 };
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return { success: false, error: 'Item not found', statusCode: 404 };
    }

    const session = await mongoose.startSession();
    const results: BulkUpdateResultItem[] = [];
    let updated = 0;
    let failed = 0;

    try {
      await session.withTransaction(async () => {
        for (const entry of updates) {
          const { variantId, properties, ...scalarUpdates } = entry;

          if (!mongoose.Types.ObjectId.isValid(variantId)) {
            failed++;
            results.push({
              variantId,
              success: false,
              error: 'Invalid variant ID format',
            });
            throw new Error(`Invalid variant ID format: ${variantId}`);
          }

          const variant = await Variant.findOne({
            _id: variantId,
            itemId: new mongoose.Types.ObjectId(itemId),
          }).session(session);

          if (!variant) {
            failed++;
            results.push({
              variantId,
              success: false,
              error: 'Variant not found',
            });
            throw new Error(`Variant not found: ${variantId}`);
          }

          // Compute diff before applying changes
          const oldDoc = variant.toJSON() as unknown as Record<string, unknown>;

          // Apply scalar updates
          Object.assign(variant, scalarUpdates);

          // Apply property updates
          if (properties) {
            for (const [key, value] of Object.entries(properties)) {
              variant.properties.set(key, value);
            }
          }

          await variant.save({ session });

          const newDoc = variant.toJSON() as unknown as Record<string, unknown>;
          const diffFields = Object.keys(scalarUpdates);
          const changes = computeDiff(oldDoc, newDoc, diffFields);

          // Also track property changes
          if (properties) {
            const oldProperties = oldDoc.properties as Record<string, string> | undefined;
            for (const [key, value] of Object.entries(properties)) {
              const oldPropValue = oldProperties ? (oldProperties[key] ?? null) : null;
              if (oldPropValue !== value) {
                changes.push({
                  attribute: `properties.${key}`,
                  oldValue: oldPropValue,
                  newValue: value,
                });
              }
            }
          }

          updated++;
          results.push({
            variantId,
            success: true,
            changes,
          });
        }
      });
    } catch (error) {
      // If any operation in the transaction fails, all are rolled back
      // Reset counts and results to reflect all as failed
      if (updated < updates.length) {
        // Transaction was aborted; mark results appropriately
        const abortedResults: BulkUpdateResultItem[] = updates.map((entry) => {
          const existingResult = results.find((r) => r.variantId === entry.variantId);
          if (existingResult) {
            return existingResult;
          }
          return {
            variantId: entry.variantId,
            success: false,
            error: 'Transaction aborted due to a failure in another update',
          };
        });

        return {
          success: false,
          data: {
            updated: 0,
            failed: updates.length,
            results: abortedResults,
          },
          error: error instanceof Error ? error.message : 'Bulk update transaction failed',
          statusCode: 400,
        };
      }
    } finally {
      await session.endSession();
    }

    return {
      success: true,
      data: { updated, failed, results },
      statusCode: 200,
    };
  },
};

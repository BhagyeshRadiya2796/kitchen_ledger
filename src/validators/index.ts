export { createItemSchema, updateItemSchema } from './item.validator';
export type { CreateItemInput, UpdateItemInput } from './item.validator';

export {
  createVariantSchema,
  updateVariantSchema,
  updatePropertiesSchema,
  bulkUpdateSchema,
} from './variant.validator';
export type {
  CreateVariantInput,
  UpdateVariantInput,
  UpdatePropertiesInput,
  BulkUpdateInput,
} from './variant.validator';

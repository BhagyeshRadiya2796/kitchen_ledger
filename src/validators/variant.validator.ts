import { z } from 'zod';

export const createVariantSchema = z.object({
  variantName: z.string().min(1, 'Variant name is required').trim(),
  sellingPrice: z.number().min(0, 'Selling price must be >= 0'),
  costPrice: z.number().min(0, 'Cost price must be >= 0').optional().default(0),
  quantity: z.number().int().min(0, 'Quantity must be >= 0').optional().default(0),
  properties: z.record(z.string(), z.string()).optional(),
});

export const updateVariantSchema = z
  .object({
    variantName: z.string().min(1, 'Variant name cannot be empty').trim().optional(),
    sellingPrice: z.number().min(0, 'Selling price must be >= 0').optional(),
    costPrice: z.number().min(0, 'Cost price must be >= 0').optional(),
    quantity: z.number().int().min(0, 'Quantity must be >= 0').optional(),
    properties: z.record(z.string(), z.string()).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updatePropertiesSchema = z.record(z.string(), z.string()).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one property must be provided' }
);

export const bulkUpdateSchema = z.object({
  updates: z
    .array(
      z.object({
        variantId: z.string().min(1, 'variantId is required'),
        sellingPrice: z.number().min(0, 'Selling price must be >= 0').optional(),
        costPrice: z.number().min(0, 'Cost price must be >= 0').optional(),
        quantity: z.number().int().min(0, 'Quantity must be >= 0').optional(),
        variantName: z.string().min(1).trim().optional(),
        properties: z.record(z.string(), z.string()).optional(),
      })
    )
    .min(1, 'At least one update entry is required'),
});

export type CreateVariantInput = z.infer<typeof createVariantSchema>;
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;
export type UpdatePropertiesInput = z.infer<typeof updatePropertiesSchema>;
export type BulkUpdateInput = z.infer<typeof bulkUpdateSchema>;

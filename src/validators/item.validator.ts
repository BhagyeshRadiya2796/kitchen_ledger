import { z } from 'zod';

export const createItemSchema = z.object({
  name: z.string().min(1, 'Item name is required').trim(),
  brand: z.string().min(1, 'Brand is required').trim(),
  category: z.string().min(1, 'Category is required').trim(),
  productCode: z.string().min(1, 'Product code is required').trim(),
});

export const updateItemSchema = z
  .object({
    name: z.string().min(1, 'Item name cannot be empty').trim().optional(),
    brand: z.string().min(1, 'Brand cannot be empty').trim().optional(),
    category: z.string().min(1, 'Category cannot be empty').trim().optional(),
    productCode: z.string().min(1, 'Product code cannot be empty').trim().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;

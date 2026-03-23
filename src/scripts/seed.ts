import mongoose from 'mongoose';
import { Store } from '../models/Store.model';
import { Branch } from '../models/Branch.model';
import { Item } from '../models/Item.model';
import { Variant } from '../models/Variant.model';
import { AuditLog } from '../models/AuditLog.model';
import { DeadLetterQueue } from '../models/DeadLetterQueue.model';
import { env } from '../config/env';

/**
 * Seed script for the Food Ordering POS system.
 *
 * Idempotent: drops all collections first, then inserts fresh data.
 * Safe to run multiple times.
 *
 * Usage:
 *   npm run seed
 *   docker compose exec backend npm run seed
 */

async function seed(): Promise<void> {
  console.log('[Seed] Connecting to MongoDB...');
  await mongoose.connect(env.MONGODB_URI);
  console.log('[Seed] Connected.');

  // ── Clean all collections ─────────────────────────────────
  console.log('[Seed] Cleaning existing data...');
  await Promise.all([
    Store.deleteMany({}),
    Branch.deleteMany({}),
    Item.deleteMany({}),
    Variant.deleteMany({}),
    AuditLog.deleteMany({}),
    DeadLetterQueue.deleteMany({}),
  ]);

  // ── Store ─────────────────────────────────────────────────
  console.log('[Seed] Creating store...');
  const store = await Store.create({ name: 'FoodCourt Express' });
  const storeId = store._id;

  // ── Branches ──────────────────────────────────────────────
  console.log('[Seed] Creating branches...');
  const [downtown, mall] = await Branch.insertMany([
    {
      name: 'Downtown',
      storeId,
      address: '123 Main Street, Downtown District',
    },
    {
      name: 'Mall Location',
      storeId,
      address: '456 Shopping Avenue, Central Mall, Floor 2',
    },
  ]);

  // ── Items & Variants for Downtown branch ──────────────────
  console.log('[Seed] Creating items and variants for Downtown branch...');

  const downtownItems = await Item.insertMany([
    {
      name: 'Chicken Burger',
      brand: 'BurgerKing',
      category: 'Burgers',
      productCode: 'BRG-001',
      branchId: downtown._id,
    },
    {
      name: 'Margherita Pizza',
      brand: 'PizzaHut',
      category: 'Pizzas',
      productCode: 'PZA-001',
      branchId: downtown._id,
    },
    {
      name: 'Caesar Salad',
      brand: 'FreshBowl',
      category: 'Salads',
      productCode: 'SLD-001',
      branchId: downtown._id,
    },
    {
      name: 'French Fries',
      brand: 'FryFactory',
      category: 'Sides',
      productCode: 'SDE-001',
      branchId: downtown._id,
    },
    {
      name: 'Iced Coffee',
      brand: 'BrewHouse',
      category: 'Beverages',
      productCode: 'BEV-001',
      branchId: downtown._id,
    },
    {
      name: 'Chocolate Brownie',
      brand: 'SweetTooth',
      category: 'Desserts',
      productCode: 'DST-001',
      branchId: downtown._id,
    },
  ]);

  const [chickenBurger, margheritaPizza, caesarSalad, frenchFries, icedCoffee, brownie] = downtownItems;

  // Chicken Burger variants
  await Variant.insertMany([
    {
      variantName: 'Regular',
      sellingPrice: 8.99,
      costPrice: 4.00,
      quantity: 150,
      properties: new Map([['size', 'Regular'], ['spiceLevel', 'Mild']]),
      itemId: chickenBurger._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 11.99,
      costPrice: 5.50,
      quantity: 100,
      properties: new Map([['size', 'Large'], ['spiceLevel', 'Medium']]),
      itemId: chickenBurger._id,
    },
    {
      variantName: 'XL',
      sellingPrice: 14.99,
      costPrice: 7.00,
      quantity: 60,
      properties: new Map([['size', 'XL'], ['spiceLevel', 'Hot']]),
      itemId: chickenBurger._id,
    },
  ]);

  // Margherita Pizza variants
  await Variant.insertMany([
    {
      variantName: 'Small',
      sellingPrice: 9.99,
      costPrice: 4.50,
      quantity: 80,
      properties: new Map([['size', 'Small'], ['crustType', 'Thin']]),
      itemId: margheritaPizza._id,
    },
    {
      variantName: 'Medium',
      sellingPrice: 13.99,
      costPrice: 6.50,
      quantity: 60,
      properties: new Map([['size', 'Medium'], ['crustType', 'Regular']]),
      itemId: margheritaPizza._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 17.99,
      costPrice: 8.50,
      quantity: 40,
      properties: new Map([['size', 'Large'], ['crustType', 'Thick']]),
      itemId: margheritaPizza._id,
    },
  ]);

  // Caesar Salad variants
  await Variant.insertMany([
    {
      variantName: 'Half',
      sellingPrice: 6.99,
      costPrice: 3.00,
      quantity: 50,
      properties: new Map([['size', 'Half'], ['dressing', 'Caesar']]),
      itemId: caesarSalad._id,
    },
    {
      variantName: 'Full',
      sellingPrice: 10.99,
      costPrice: 5.00,
      quantity: 40,
      properties: new Map([['size', 'Full'], ['dressing', 'Caesar']]),
      itemId: caesarSalad._id,
    },
    {
      variantName: 'Full with Chicken',
      sellingPrice: 13.99,
      costPrice: 7.00,
      quantity: 30,
      properties: new Map([['size', 'Full'], ['dressing', 'Caesar'], ['protein', 'Chicken']]),
      itemId: caesarSalad._id,
    },
  ]);

  // French Fries variants
  await Variant.insertMany([
    {
      variantName: 'Small',
      sellingPrice: 3.49,
      costPrice: 1.00,
      quantity: 200,
      properties: new Map([['size', 'Small']]),
      itemId: frenchFries._id,
    },
    {
      variantName: 'Medium',
      sellingPrice: 4.99,
      costPrice: 1.50,
      quantity: 150,
      properties: new Map([['size', 'Medium']]),
      itemId: frenchFries._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 6.49,
      costPrice: 2.00,
      quantity: 100,
      properties: new Map([['size', 'Large']]),
      itemId: frenchFries._id,
    },
  ]);

  // Iced Coffee variants
  await Variant.insertMany([
    {
      variantName: 'Regular',
      sellingPrice: 4.49,
      costPrice: 1.50,
      quantity: 120,
      properties: new Map([['size', 'Regular'], ['milkType', 'Whole']]),
      itemId: icedCoffee._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 5.99,
      costPrice: 2.00,
      quantity: 80,
      properties: new Map([['size', 'Large'], ['milkType', 'Oat']]),
      itemId: icedCoffee._id,
    },
    {
      variantName: 'Large Almond',
      sellingPrice: 6.49,
      costPrice: 2.50,
      quantity: 50,
      properties: new Map([['size', 'Large'], ['milkType', 'Almond']]),
      itemId: icedCoffee._id,
    },
  ]);

  // Chocolate Brownie variants
  await Variant.insertMany([
    {
      variantName: 'Single',
      sellingPrice: 3.99,
      costPrice: 1.50,
      quantity: 100,
      properties: new Map([['size', 'Single'], ['topping', 'None']]),
      itemId: brownie._id,
    },
    {
      variantName: 'Double with Ice Cream',
      sellingPrice: 6.99,
      costPrice: 3.00,
      quantity: 60,
      properties: new Map([['size', 'Double'], ['topping', 'Vanilla Ice Cream']]),
      itemId: brownie._id,
    },
    {
      variantName: 'Triple Deluxe',
      sellingPrice: 8.99,
      costPrice: 4.00,
      quantity: 30,
      properties: new Map([['size', 'Triple'], ['topping', 'Ice Cream + Whipped Cream']]),
      itemId: brownie._id,
    },
  ]);

  // ── Items & Variants for Mall Location branch ─────────────
  console.log('[Seed] Creating items and variants for Mall Location branch...');

  const mallItems = await Item.insertMany([
    {
      name: 'Veggie Burger',
      brand: 'GreenBite',
      category: 'Burgers',
      productCode: 'BRG-002',
      branchId: mall._id,
    },
    {
      name: 'Pepperoni Pizza',
      brand: 'PizzaHut',
      category: 'Pizzas',
      productCode: 'PZA-002',
      branchId: mall._id,
    },
    {
      name: 'Greek Salad',
      brand: 'FreshBowl',
      category: 'Salads',
      productCode: 'SLD-002',
      branchId: mall._id,
    },
    {
      name: 'Onion Rings',
      brand: 'FryFactory',
      category: 'Sides',
      productCode: 'SDE-002',
      branchId: mall._id,
    },
    {
      name: 'Mango Smoothie',
      brand: 'BrewHouse',
      category: 'Beverages',
      productCode: 'BEV-002',
      branchId: mall._id,
    },
  ]);

  const [veggieBurger, pepperoniPizza, greekSalad, onionRings, mangoSmoothie] = mallItems;

  // Veggie Burger variants
  await Variant.insertMany([
    {
      variantName: 'Regular',
      sellingPrice: 9.49,
      costPrice: 4.50,
      quantity: 100,
      properties: new Map([['size', 'Regular'], ['pattyType', 'Black Bean']]),
      itemId: veggieBurger._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 12.49,
      costPrice: 6.00,
      quantity: 70,
      properties: new Map([['size', 'Large'], ['pattyType', 'Beyond Meat']]),
      itemId: veggieBurger._id,
    },
    {
      variantName: 'XL Double',
      sellingPrice: 15.99,
      costPrice: 8.00,
      quantity: 40,
      properties: new Map([['size', 'XL'], ['pattyType', 'Beyond Meat'], ['cheese', 'Vegan Cheddar']]),
      itemId: veggieBurger._id,
    },
  ]);

  // Pepperoni Pizza variants
  await Variant.insertMany([
    {
      variantName: 'Personal',
      sellingPrice: 8.99,
      costPrice: 4.00,
      quantity: 90,
      properties: new Map([['size', 'Personal'], ['crustType', 'Thin']]),
      itemId: pepperoniPizza._id,
    },
    {
      variantName: 'Medium',
      sellingPrice: 14.99,
      costPrice: 7.00,
      quantity: 50,
      properties: new Map([['size', 'Medium'], ['crustType', 'Regular']]),
      itemId: pepperoniPizza._id,
    },
    {
      variantName: 'Family',
      sellingPrice: 19.99,
      costPrice: 9.50,
      quantity: 30,
      properties: new Map([['size', 'Family'], ['crustType', 'Stuffed']]),
      itemId: pepperoniPizza._id,
    },
  ]);

  // Greek Salad variants
  await Variant.insertMany([
    {
      variantName: 'Small',
      sellingPrice: 7.49,
      costPrice: 3.50,
      quantity: 60,
      properties: new Map([['size', 'Small'], ['dressing', 'Greek Vinaigrette']]),
      itemId: greekSalad._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 11.49,
      costPrice: 5.50,
      quantity: 40,
      properties: new Map([['size', 'Large'], ['dressing', 'Greek Vinaigrette']]),
      itemId: greekSalad._id,
    },
    {
      variantName: 'Large with Grilled Chicken',
      sellingPrice: 14.49,
      costPrice: 7.50,
      quantity: 25,
      properties: new Map([['size', 'Large'], ['dressing', 'Greek Vinaigrette'], ['protein', 'Grilled Chicken']]),
      itemId: greekSalad._id,
    },
  ]);

  // Onion Rings variants
  await Variant.insertMany([
    {
      variantName: 'Small',
      sellingPrice: 3.99,
      costPrice: 1.20,
      quantity: 180,
      properties: new Map([['size', 'Small']]),
      itemId: onionRings._id,
    },
    {
      variantName: 'Medium',
      sellingPrice: 5.49,
      costPrice: 1.80,
      quantity: 120,
      properties: new Map([['size', 'Medium']]),
      itemId: onionRings._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 6.99,
      costPrice: 2.50,
      quantity: 80,
      properties: new Map([['size', 'Large']]),
      itemId: onionRings._id,
    },
  ]);

  // Mango Smoothie variants
  await Variant.insertMany([
    {
      variantName: 'Regular',
      sellingPrice: 5.49,
      costPrice: 2.00,
      quantity: 100,
      properties: new Map([['size', 'Regular'], ['milkType', 'Whole']]),
      itemId: mangoSmoothie._id,
    },
    {
      variantName: 'Large',
      sellingPrice: 7.49,
      costPrice: 3.00,
      quantity: 70,
      properties: new Map([['size', 'Large'], ['milkType', 'Coconut']]),
      itemId: mangoSmoothie._id,
    },
    {
      variantName: 'Large Protein',
      sellingPrice: 8.99,
      costPrice: 4.00,
      quantity: 40,
      properties: new Map([['size', 'Large'], ['milkType', 'Almond'], ['addon', 'Whey Protein']]),
      itemId: mangoSmoothie._id,
    },
  ]);

  // ── Summary ───────────────────────────────────────────────
  const totalItems = await Item.countDocuments();
  const totalVariants = await Variant.countDocuments();

  console.log('[Seed] Done!');
  console.log(`[Seed]   Store: ${store.name}`);
  console.log(`[Seed]   Branches: ${downtown.name}, ${mall.name}`);
  console.log(`[Seed]   Items: ${totalItems}`);
  console.log(`[Seed]   Variants: ${totalVariants}`);
  console.log(`[Seed]   Mock users: admin1 (Admin), manager1 (Manager - Downtown), manager2 (Manager - Mall), staff1 (Staff - Downtown)`);

  await mongoose.disconnect();
  console.log('[Seed] Disconnected from MongoDB.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});

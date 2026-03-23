import { IAttributeChange } from '../types';

/**
 * Converts a value to a string for consistent comparison and storage.
 * Handles Maps, objects, arrays, null/undefined, and primitives.
 */
function valueToString(val: unknown): string | null {
  if (val === null || val === undefined) {
    return null;
  }

  // Handle Mongoose Map or native Map
  if (val instanceof Map) {
    const obj: Record<string, unknown> = {};
    val.forEach((v: unknown, k: string) => {
      obj[k] = v;
    });
    return JSON.stringify(obj);
  }

  if (typeof val === 'object') {
    // Check if it's a Mongoose Map-like with toJSON
    if (typeof (val as Record<string, unknown>).toJSON === 'function') {
      return JSON.stringify((val as { toJSON: () => unknown }).toJSON());
    }
    return JSON.stringify(val);
  }

  return String(val);
}

/**
 * Retrieves a value from an object, supporting nested dot-notation paths
 * and Map entries (e.g., "properties.size").
 */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }

    if (current instanceof Map) {
      current = current.get(part);
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return current;
}

/**
 * Computes the diff between two documents for the specified fields.
 * Only returns attributes that actually changed.
 *
 * @param oldDoc - The previous state of the document
 * @param newDoc - The new state of the document
 * @param fields - List of field names to compare (supports dot-notation for nested fields)
 * @returns Array of attribute changes where values differ
 */
export function computeDiff(
  oldDoc: Record<string, unknown>,
  newDoc: Record<string, unknown>,
  fields: string[]
): IAttributeChange[] {
  const changes: IAttributeChange[] = [];

  for (const field of fields) {
    const oldVal = getNestedValue(oldDoc, field);
    const newVal = getNestedValue(newDoc, field);

    const oldStr = valueToString(oldVal);
    const newStr = valueToString(newVal);

    // Only log attributes that ACTUALLY changed
    if (oldStr !== newStr) {
      changes.push({
        attribute: field,
        oldValue: oldStr,
        newValue: newStr,
      });
    }
  }

  return changes;
}

/**
 * Computes diff for Map properties (like Variant.properties).
 * Compares all entries in both maps and returns changes.
 *
 * @param oldMap - The old Map (or plain object / undefined)
 * @param newMap - The new Map (or plain object / undefined)
 * @param prefix - Prefix for the attribute name (e.g., "properties")
 * @returns Array of attribute changes for map entries
 */
export function computeMapDiff(
  oldMap: Map<string, string> | Record<string, string> | undefined | null,
  newMap: Map<string, string> | Record<string, string> | undefined | null,
  prefix: string
): IAttributeChange[] {
  const changes: IAttributeChange[] = [];

  const oldEntries = mapToRecord(oldMap);
  const newEntries = mapToRecord(newMap);

  // Collect all keys from both maps
  const allKeys = new Set([...Object.keys(oldEntries), ...Object.keys(newEntries)]);

  for (const key of allKeys) {
    const oldVal = oldEntries[key] ?? null;
    const newVal = newEntries[key] ?? null;

    const oldStr = oldVal !== null ? String(oldVal) : null;
    const newStr = newVal !== null ? String(newVal) : null;

    if (oldStr !== newStr) {
      changes.push({
        attribute: `${prefix}.${key}`,
        oldValue: oldStr,
        newValue: newStr,
      });
    }
  }

  return changes;
}

/**
 * Converts a Map or plain object to a plain Record.
 */
function mapToRecord(
  input: Map<string, string> | Record<string, string> | undefined | null
): Record<string, string> {
  if (!input) {
    return {};
  }

  if (input instanceof Map) {
    const result: Record<string, string> = {};
    input.forEach((v: string, k: string) => {
      result[k] = v;
    });
    return result;
  }

  return input;
}

/**
 * Extracts all fields from a document as attribute changes (for CREATE/DELETE logs).
 * Used when we need to log all initial or final values.
 *
 * @param doc - The document to extract fields from
 * @param fields - The field names to extract
 * @param mode - 'create' sets oldValue to null; 'delete' sets newValue to null
 * @returns Array of attribute changes
 */
export function extractAllFields(
  doc: Record<string, unknown>,
  fields: string[],
  mode: 'create' | 'delete'
): IAttributeChange[] {
  const changes: IAttributeChange[] = [];

  for (const field of fields) {
    const val = getNestedValue(doc, field);
    const strVal = valueToString(val);

    if (strVal !== null) {
      changes.push({
        attribute: field,
        oldValue: mode === 'create' ? null : strVal,
        newValue: mode === 'create' ? strVal : null,
      });
    }
  }

  return changes;
}

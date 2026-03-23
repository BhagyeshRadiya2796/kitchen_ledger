import { AuditAction, AuditEntityType, IAttributeChange } from '../types';

interface SummaryAction {
  action: AuditAction;
  entityType: AuditEntityType;
  entityName: string;
  changes: IAttributeChange[];
}

/**
 * Generates a human-readable summary from a group of audit log actions.
 *
 * Examples:
 * - "John updated selling price of Chicken Burger (Variants: L, XL, XXL)"
 * - "John updated selling price and quantity of Chicken Burger"
 * - "John created Chicken Burger with 3 variants"
 * - "John deleted variant XL from Chicken Burger"
 */
export function generateSummary(
  userName: string,
  itemName: string,
  actions: SummaryAction[]
): string {
  if (actions.length === 0) {
    return `${userName} performed actions on ${itemName}`;
  }

  // Categorize actions
  const creates = actions.filter((a) => a.action === 'CREATE');
  const updates = actions.filter((a) => a.action === 'UPDATE');
  const deletes = actions.filter((a) => a.action === 'DELETE');

  const parts: string[] = [];

  // Handle creates
  if (creates.length > 0) {
    const itemCreates = creates.filter((a) => a.entityType === 'ITEM');
    const variantCreates = creates.filter((a) => a.entityType === 'VARIANT');

    if (itemCreates.length > 0) {
      if (variantCreates.length > 0) {
        parts.push(
          `${userName} created ${itemName} with ${variantCreates.length} variant${variantCreates.length > 1 ? 's' : ''}`
        );
      } else {
        parts.push(`${userName} created ${itemName}`);
      }
    } else if (variantCreates.length > 0) {
      const variantNames = variantCreates.map((a) => a.entityName);
      parts.push(
        `${userName} created variant${variantCreates.length > 1 ? 's' : ''} ${variantNames.join(', ')} for ${itemName}`
      );
    }
  }

  // Handle updates
  if (updates.length > 0) {
    const itemUpdates = updates.filter((a) => a.entityType === 'ITEM');
    const variantUpdates = updates.filter(
      (a) => a.entityType === 'VARIANT' || a.entityType === 'VARIANT_PROPERTY'
    );

    // Collect all changed attributes across all updates
    const allChangedAttributes = new Set<string>();
    for (const update of updates) {
      for (const change of update.changes) {
        // Normalize property names: "properties.size" -> "properties"
        const attr = change.attribute.startsWith('properties.')
          ? change.attribute
          : change.attribute;
        // Use human-friendly names
        allChangedAttributes.add(humanizeAttribute(attr));
      }
    }

    const attributeList = Array.from(allChangedAttributes);
    const attributeStr = formatList(attributeList);

    if (itemUpdates.length > 0 && variantUpdates.length === 0) {
      parts.push(`${userName} updated ${attributeStr} of ${itemName}`);
    } else if (variantUpdates.length > 0) {
      const variantNames = [
        ...new Set(variantUpdates.map((a) => a.entityName)),
      ];

      if (variantNames.length === 1) {
        parts.push(
          `${userName} updated ${attributeStr} of ${itemName} (Variant: ${variantNames[0]})`
        );
      } else {
        parts.push(
          `${userName} updated ${attributeStr} of ${itemName} (Variants: ${variantNames.join(', ')})`
        );
      }
    }
  }

  // Handle deletes
  if (deletes.length > 0) {
    const itemDeletes = deletes.filter((a) => a.entityType === 'ITEM');
    const variantDeletes = deletes.filter((a) => a.entityType === 'VARIANT');

    if (itemDeletes.length > 0) {
      parts.push(`${userName} deleted ${itemName}`);
    } else if (variantDeletes.length > 0) {
      const variantNames = variantDeletes.map((a) => a.entityName);
      if (variantNames.length === 1) {
        parts.push(`${userName} deleted variant ${variantNames[0]} from ${itemName}`);
      } else {
        parts.push(
          `${userName} deleted variants ${variantNames.join(', ')} from ${itemName}`
        );
      }
    }
  }

  if (parts.length === 0) {
    return `${userName} performed actions on ${itemName}`;
  }

  return parts.join('; ');
}

/**
 * Converts a camelCase attribute name to a human-readable form.
 * e.g., "sellingPrice" -> "selling price"
 * e.g., "properties.size" -> "property size"
 */
function humanizeAttribute(attr: string): string {
  if (attr.startsWith('properties.')) {
    return `property ${attr.slice(11)}`;
  }

  // Convert camelCase to space-separated
  return attr
    .replace(/([A-Z])/g, ' $1')
    .toLowerCase()
    .trim();
}

/**
 * Formats a list of items with "and" before the last item.
 * e.g., ["a", "b", "c"] -> "a, b and c"
 */
function formatList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

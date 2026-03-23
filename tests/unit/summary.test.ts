import { generateSummary } from '../../src/utils/summaryGenerator';
import { AuditAction, AuditEntityType, IAttributeChange } from '../../src/types';

interface SummaryAction {
  action: AuditAction;
  entityType: AuditEntityType;
  entityName: string;
  changes: IAttributeChange[];
}

describe('generateSummary', () => {
  it('generates summary for single variant price update', () => {
    const actions: SummaryAction[] = [
      {
        action: 'UPDATE',
        entityType: 'VARIANT',
        entityName: 'Large',
        changes: [
          { attribute: 'sellingPrice', oldValue: '10', newValue: '15' },
        ],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('Alice Manager');
    expect(summary).toContain('updated');
    expect(summary).toContain('selling price');
    expect(summary).toContain('Chicken Burger');
    expect(summary).toContain('Variant: Large');
  });

  it('generates summary for multi-variant price update (lists variant names)', () => {
    const actions: SummaryAction[] = [
      {
        action: 'UPDATE',
        entityType: 'VARIANT',
        entityName: 'Large',
        changes: [
          { attribute: 'sellingPrice', oldValue: '10', newValue: '15' },
        ],
      },
      {
        action: 'UPDATE',
        entityType: 'VARIANT',
        entityName: 'XL',
        changes: [
          { attribute: 'sellingPrice', oldValue: '12', newValue: '18' },
        ],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('Alice Manager');
    expect(summary).toContain('updated');
    expect(summary).toContain('selling price');
    expect(summary).toContain('Variants:');
    expect(summary).toContain('Large');
    expect(summary).toContain('XL');
  });

  it('generates summary for multi-attribute update', () => {
    const actions: SummaryAction[] = [
      {
        action: 'UPDATE',
        entityType: 'VARIANT',
        entityName: 'Regular',
        changes: [
          { attribute: 'sellingPrice', oldValue: '10', newValue: '15' },
          { attribute: 'quantity', oldValue: '100', newValue: '50' },
        ],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('selling price');
    expect(summary).toContain('quantity');
    expect(summary).toContain('and');
  });

  it('generates summary for create operation (item only)', () => {
    const actions: SummaryAction[] = [
      {
        action: 'CREATE',
        entityType: 'ITEM',
        entityName: 'Chicken Burger',
        changes: [
          { attribute: 'name', oldValue: null, newValue: 'Chicken Burger' },
        ],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('Alice Manager');
    expect(summary).toContain('created');
    expect(summary).toContain('Chicken Burger');
  });

  it('generates summary for create operation (item with variants)', () => {
    const actions: SummaryAction[] = [
      {
        action: 'CREATE',
        entityType: 'ITEM',
        entityName: 'Chicken Burger',
        changes: [],
      },
      {
        action: 'CREATE',
        entityType: 'VARIANT',
        entityName: 'Large',
        changes: [],
      },
      {
        action: 'CREATE',
        entityType: 'VARIANT',
        entityName: 'XL',
        changes: [],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('created');
    expect(summary).toContain('Chicken Burger');
    expect(summary).toContain('2 variants');
  });

  it('generates summary for delete operation', () => {
    const actions: SummaryAction[] = [
      {
        action: 'DELETE',
        entityType: 'ITEM',
        entityName: 'Chicken Burger',
        changes: [
          { attribute: 'name', oldValue: 'Chicken Burger', newValue: null },
        ],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('Alice Manager');
    expect(summary).toContain('deleted');
    expect(summary).toContain('Chicken Burger');
  });

  it('generates summary for variant delete', () => {
    const actions: SummaryAction[] = [
      {
        action: 'DELETE',
        entityType: 'VARIANT',
        entityName: 'XL',
        changes: [],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('deleted');
    expect(summary).toContain('variant');
    expect(summary).toContain('XL');
    expect(summary).toContain('Chicken Burger');
  });

  it('handles empty actions array', () => {
    const summary = generateSummary('Alice Manager', 'Chicken Burger', []);
    expect(summary).toContain('Alice Manager');
    expect(summary).toContain('performed actions');
    expect(summary).toContain('Chicken Burger');
  });

  it('generates summary for property update', () => {
    const actions: SummaryAction[] = [
      {
        action: 'UPDATE',
        entityType: 'VARIANT_PROPERTY',
        entityName: 'Large',
        changes: [
          { attribute: 'properties.size', oldValue: 'L', newValue: 'XL' },
        ],
      },
    ];

    const summary = generateSummary('Alice Manager', 'Chicken Burger', actions);
    expect(summary).toContain('property size');
    expect(summary).toContain('Chicken Burger');
  });
});

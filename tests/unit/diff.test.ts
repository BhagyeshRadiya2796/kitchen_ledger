import { computeDiff, computeMapDiff, extractAllFields } from '../../src/utils/diff';

describe('computeDiff', () => {
  it('detects added attributes (old is null/undefined, new has value)', () => {
    const oldDoc = { name: 'Burger', brand: undefined } as unknown as Record<string, unknown>;
    const newDoc = { name: 'Burger', brand: 'BurgerKing' };

    const changes = computeDiff(oldDoc, newDoc, ['name', 'brand']);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      attribute: 'brand',
      oldValue: null,
      newValue: 'BurgerKing',
    });
  });

  it('detects modified attributes', () => {
    const oldDoc = { sellingPrice: 10, costPrice: 5 };
    const newDoc = { sellingPrice: 15, costPrice: 5 };

    const changes = computeDiff(oldDoc, newDoc, ['sellingPrice', 'costPrice']);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      attribute: 'sellingPrice',
      oldValue: '10',
      newValue: '15',
    });
  });

  it('detects removed attributes (old has value, new is null)', () => {
    const oldDoc = { name: 'Burger', brand: 'BK' };
    const newDoc = { name: 'Burger', brand: null } as unknown as Record<string, unknown>;

    const changes = computeDiff(oldDoc, newDoc, ['name', 'brand']);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      attribute: 'brand',
      oldValue: 'BK',
      newValue: null,
    });
  });

  it('handles nested properties via dot notation (Map)', () => {
    const oldDoc = {
      properties: new Map([['size', 'Large'], ['color', 'Red']]),
    };
    const newDoc = {
      properties: new Map([['size', 'XL'], ['color', 'Red']]),
    };

    const changes = computeDiff(
      oldDoc as unknown as Record<string, unknown>,
      newDoc as unknown as Record<string, unknown>,
      ['properties.size', 'properties.color']
    );
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      attribute: 'properties.size',
      oldValue: 'Large',
      newValue: 'XL',
    });
  });

  it('returns empty array for identical objects', () => {
    const doc = { name: 'Burger', brand: 'BK', sellingPrice: 10 };
    const changes = computeDiff(doc, { ...doc }, ['name', 'brand', 'sellingPrice']);
    expect(changes).toEqual([]);
  });

  it('handles null and undefined values correctly', () => {
    const oldDoc = { a: null, b: undefined } as unknown as Record<string, unknown>;
    const newDoc = { a: null, b: undefined } as unknown as Record<string, unknown>;

    const changes = computeDiff(oldDoc, newDoc, ['a', 'b']);
    expect(changes).toEqual([]);
  });

  it('handles transition from undefined to value', () => {
    const oldDoc = {} as Record<string, unknown>;
    const newDoc = { name: 'Pizza' };

    const changes = computeDiff(oldDoc, newDoc, ['name']);
    expect(changes).toHaveLength(1);
    expect(changes[0].oldValue).toBeNull();
    expect(changes[0].newValue).toBe('Pizza');
  });
});

describe('computeMapDiff', () => {
  it('detects added keys in the map', () => {
    const oldMap = new Map<string, string>([['size', 'Large']]);
    const newMap = new Map<string, string>([['size', 'Large'], ['spice', 'Hot']]);

    const changes = computeMapDiff(oldMap, newMap, 'properties');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      attribute: 'properties.spice',
      oldValue: null,
      newValue: 'Hot',
    });
  });

  it('detects removed keys in the map', () => {
    const oldMap = new Map<string, string>([['size', 'Large'], ['spice', 'Hot']]);
    const newMap = new Map<string, string>([['size', 'Large']]);

    const changes = computeMapDiff(oldMap, newMap, 'properties');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      attribute: 'properties.spice',
      oldValue: 'Hot',
      newValue: null,
    });
  });

  it('detects modified keys in the map', () => {
    const oldMap = { size: 'Large' };
    const newMap = { size: 'XL' };

    const changes = computeMapDiff(oldMap, newMap, 'properties');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toEqual({
      attribute: 'properties.size',
      oldValue: 'Large',
      newValue: 'XL',
    });
  });

  it('returns empty array when maps are identical', () => {
    const map = new Map<string, string>([['a', '1'], ['b', '2']]);
    const changes = computeMapDiff(map, new Map(map), 'p');
    expect(changes).toEqual([]);
  });

  it('handles null/undefined maps', () => {
    const changes = computeMapDiff(null, undefined, 'properties');
    expect(changes).toEqual([]);
  });
});

describe('extractAllFields', () => {
  it('extracts all fields in create mode (oldValue=null)', () => {
    const doc = { name: 'Burger', brand: 'BK', sellingPrice: 10 };
    const changes = extractAllFields(doc, ['name', 'brand', 'sellingPrice'], 'create');
    expect(changes).toHaveLength(3);
    expect(changes[0]).toEqual({ attribute: 'name', oldValue: null, newValue: 'Burger' });
    expect(changes[1]).toEqual({ attribute: 'brand', oldValue: null, newValue: 'BK' });
    expect(changes[2]).toEqual({ attribute: 'sellingPrice', oldValue: null, newValue: '10' });
  });

  it('extracts all fields in delete mode (newValue=null)', () => {
    const doc = { name: 'Burger', brand: 'BK' };
    const changes = extractAllFields(doc, ['name', 'brand'], 'delete');
    expect(changes).toHaveLength(2);
    expect(changes[0]).toEqual({ attribute: 'name', oldValue: 'Burger', newValue: null });
    expect(changes[1]).toEqual({ attribute: 'brand', oldValue: 'BK', newValue: null });
  });

  it('skips null/undefined fields', () => {
    const doc = { name: 'Burger', brand: null } as unknown as Record<string, unknown>;
    const changes = extractAllFields(doc, ['name', 'brand'], 'create');
    expect(changes).toHaveLength(1);
    expect(changes[0].attribute).toBe('name');
  });
});

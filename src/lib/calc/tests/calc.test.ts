import { describe, expect, it } from 'vitest';
import { AcSizeError, baseCapacity, calculateAcSize, nextCommonSize } from '../acSize';
import { btuToTons, btuToWatts, convertAll, sqmToSqft, wattsToBtu } from '../units';

describe('unit conversions', () => {
  it('converts 12,000 BTU/h to exactly 1 ton', () => {
    expect(btuToTons(12000)).toBe(1);
  });
  it('converts 1 W to 3.412142 BTU/h', () => {
    expect(wattsToBtu(1)).toBeCloseTo(3.412142, 6);
  });
  it('converts 12,000 BTU/h to about 3,517 W', () => {
    expect(btuToWatts(12000)).toBeCloseTo(3516.85, 1);
  });
  it('converts 10 sq m to about 107.64 sq ft', () => {
    expect(sqmToSqft(10)).toBeCloseTo(107.639, 3);
  });
  it('converts 3 tons to every unit', () => {
    const r = convertAll(3, 'tons');
    expect(r.btu).toBe(36000);
    expect(r.kw).toBeCloseTo(10.55, 2);
  });
});

describe('ENERGY STAR base capacity', () => {
  it.each([
    [100, 5000],
    [149.9, 5000],
    [150, 6000],
    [224, 6000],
    [300, 8000],
    [450, 12000],
    [699, 14000],
    [1000, 21000],
    [2499, 34000],
    [2500, 34000],
  ])('%s sq ft needs %s BTU/h', (area, btu) => {
    expect(baseCapacity(area)).toBe(btu);
  });

  it('uses the smallest chart size below 100 sq ft', () => {
    expect(baseCapacity(80)).toBe(5000);
  });

  it('rejects areas above the chart', () => {
    expect(() => baseCapacity(2600)).toThrow(AcSizeError);
  });
});

describe('calculateAcSize', () => {
  it('returns the chart value for an average room with two people', () => {
    const r = calculateAcSize({ areaSqft: 224, sun: 'average', occupants: 2, kitchen: false });
    expect(r.totalBtu).toBe(6000);
    expect(r.tons).toBe(0.5);
  });

  it('adds 10 percent for a very sunny room', () => {
    const r = calculateAcSize({ areaSqft: 400, sun: 'sunny', occupants: 2, kitchen: false });
    expect(r.totalBtu).toBeCloseTo(11000, 6);
  });

  it('takes 10 percent off a shaded room', () => {
    const r = calculateAcSize({ areaSqft: 400, sun: 'shaded', occupants: 1, kitchen: false });
    expect(r.totalBtu).toBeCloseTo(9000, 6);
  });

  it('adds 600 BTU/h per person above two', () => {
    const r = calculateAcSize({ areaSqft: 300, sun: 'average', occupants: 5, kitchen: false });
    expect(r.occupantBtu).toBe(1800);
    expect(r.totalBtu).toBe(9800);
  });

  it('adds 4,000 BTU/h for a kitchen', () => {
    const r = calculateAcSize({ areaSqft: 200, sun: 'average', occupants: 2, kitchen: true });
    expect(r.totalBtu).toBe(10000);
  });

  it('applies sun to the chart value only, then adds people and kitchen', () => {
    const r = calculateAcSize({ areaSqft: 500, sun: 'sunny', occupants: 4, kitchen: true });
    expect(r.totalBtu).toBeCloseTo(12000 * 1.1 + 1200 + 4000, 6);
  });

  it('matches the worked example on the page (sunny 14 x 16, four people)', () => {
    const r = calculateAcSize({ areaSqft: 14 * 16, sun: 'sunny', occupants: 4, kitchen: false });
    expect(r.totalBtu).toBeCloseTo(7800, 6);
    expect(r.tons).toBeCloseTo(0.65, 6);
    expect(nextCommonSize(r.totalBtu)).toBe(8000);
  });

  it('flags ceilings above 8 ft', () => {
    const r = calculateAcSize({ areaSqft: 300, sun: 'average', occupants: 2, kitchen: false, ceilingFt: 10 });
    expect(r.highCeiling).toBe(true);
  });

  it('rejects zero, negative and non numeric areas', () => {
    for (const a of [0, -5, Number.NaN]) {
      expect(() => calculateAcSize({ areaSqft: a, sun: 'average', occupants: 2, kitchen: false })).toThrow(AcSizeError);
    }
  });

  it('rejects fractional occupants', () => {
    expect(() => calculateAcSize({ areaSqft: 300, sun: 'average', occupants: 2.5, kitchen: false })).toThrow(AcSizeError);
  });
});

describe('nextCommonSize', () => {
  it('rounds 6,600 BTU/h up to an 8,000 BTU unit', () => {
    expect(nextCommonSize(6600)).toBe(8000);
  });
  it('returns null above the largest window unit', () => {
    expect(nextCommonSize(30000)).toBeNull();
  });
});

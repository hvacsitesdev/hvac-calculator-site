import { describe, it, expect } from 'vitest';
import { calculateGarageLoad, likelyVoltage, GarageError, GARAGE_PRESETS, type GarageInput } from '../garage';

const g = (o: Partial<GarageInput> = {}) =>
  calculateGarageLoad({
    areaSqft: 400,
    ceilingFt: 8,
    climate: 'mixed',
    construction: 'bare',
    detached: false,
    sun: 'sunny',
    occupants: 0,
    watts: 0,
    ...o,
  });
const r = (v: number) => Math.round(v);

describe('presets', () => {
  it('uses 264, 400, and 704 sq ft for 1-, 2-, and 3-car garages', () => {
    const area = (p: keyof typeof GARAGE_PRESETS) => GARAGE_PRESETS[p].length * GARAGE_PRESETS[p].width;
    expect([area('one'), area('two'), area('three')]).toEqual([264, 400, 704]);
  });
});

describe('page examples', () => {
  it('bare 2-car, mixed, sunny, 8 ft: 17,600 BTU/h; finished 11,000', () => {
    const x = g();
    expect(r(x.totalBtu)).toBe(17600);
    expect(r(x.finishedBtu)).toBe(11000);
    expect(x.miniSplit).toEqual({ lower: 15000, upper: 18000 });
    expect(x.window).toEqual({ lower: 15000, upper: 18000 });
    expect(x.portableOk).toBe(false);
  });
  it('same garage in a hot climate: 21,120; finished 13,200', () => {
    const x = g({ climate: 'hot' });
    expect(r(x.totalBtu)).toBe(21120);
    expect(r(x.finishedBtu)).toBe(13200);
    expect(x.miniSplit).toEqual({ lower: 18000, upper: 24000 });
  });
  it('bare 1-car (264 sq ft), mixed, average sun: 11,200; finished 7,000; portable can work', () => {
    const x = g({ areaSqft: 264, sun: 'average' });
    expect(r(x.totalBtu)).toBe(11200);
    expect(r(x.finishedBtu)).toBe(7000);
    expect(x.portableOk).toBe(true);
  });
  it('bare detached 3-car (704 sq ft), mixed, average sun: 31,680; finished 19,800', () => {
    const x = g({ areaSqft: 704, sun: 'average', detached: true });
    expect(r(x.totalBtu)).toBe(31680);
    expect(r(x.finishedBtu)).toBe(19800);
  });
  it('partly insulated 2-car, mixed, sunny: 14,300', () => {
    expect(r(g({ construction: 'partial' }).totalBtu)).toBe(14300);
  });
  it('workshop: bare 2-car, 3 people, 1,500 W of tools: about 23,318 BTU/h, a 24,000 head', () => {
    const x = g({ occupants: 3, watts: 1500 });
    expect(r(x.totalBtu)).toBe(23318);
    expect(x.miniSplit.upper).toBe(24000);
  });
  it('a 10-foot ceiling on a bare 2-car, average sun: 18,000', () => {
    expect(r(g({ ceilingFt: 10, sun: 'average' }).totalBtu)).toBe(18000);
  });
  it('lists the steps that changed the load', () => {
    expect(g().items.map((i) => i.key)).toEqual(['base', 'construction', 'sun']);
  });
});

describe('chart on the page', () => {
  it('attached, mixed, some sun, 8 ft: finished, partly insulated, and bare', () => {
    const row = (area: number) =>
      (['finished', 'partial', 'bare'] as const).map((c) => r(g({ areaSqft: area, sun: 'average', construction: c }).totalBtu));
    expect(row(264)).toEqual([7000, 9100, 11200]);
    expect(row(400)).toEqual([10000, 13000, 16000]);
    expect(row(704)).toEqual([18000, 23400, 28800]);
  });
});

describe('voltage guidance', () => {
  it('maps sizes to the likely outlet', () => {
    expect(likelyVoltage(12000)).toBe('115');
    expect(likelyVoltage(15000)).toBe('either');
    expect(likelyVoltage(18000)).toBe('230');
  });
});

describe('errors', () => {
  it('rejects bad input', () => {
    expect(() => g({ areaSqft: 0 })).toThrow(GarageError);
    expect(() => g({ areaSqft: 3000 })).toThrow(GarageError);
    expect(() => g({ ceilingFt: 25 })).toThrow(GarageError);
  });
});

import { describe, it, expect } from 'vitest';
import { calculateMobileHomeLoad, checkDucts, MobileHomeError, MH_PRESETS, type MobileHomeInput } from '../mobileHome';
import { airflowForBtu, checkSystem } from '../central';

const mh = (o: Partial<MobileHomeInput> = {}) =>
  calculateMobileHomeLoad({ widthFt: 16, lengthFt: 80, climate: 'mixed', age: '1994-later', ceiling: 'flat', sun: 'average', ...o });
const r = (v: number) => Math.round(v);

describe('page examples', () => {
  it('16x80, mixed, 1994 or later: 26,880 BTU/h (2.24 tons), 2 or 2.5 tons', () => {
    const x = mh();
    expect(x.areaSqft).toBe(1280);
    expect(r(x.totalBtu)).toBe(26880);
    expect(x.tons.toFixed(2)).toBe('2.24');
    expect(x.sizes).toEqual({ lower: 24000, upper: 30000 });
  });
  it('16x80 in a hot climate: 30,720, 2.5 or 3 tons', () => {
    const x = mh({ climate: 'hot' });
    expect(r(x.totalBtu)).toBe(30720);
    expect(x.sizes).toEqual({ lower: 30000, upper: 36000 });
  });
  it('14x70 built in 1985, hot, full sun: 29,753, 2.5 tons as the size up', () => {
    const x = mh({ widthFt: 14, lengthFt: 70, climate: 'hot', age: '1976-1993', sun: 'sunny' });
    expect(r(x.totalBtu)).toBe(29753);
    expect(x.sizes.upper).toBe(30000);
  });
  it('28x60 ENERGY STAR, mixed: 31,752', () => {
    expect(r(mh({ widthFt: 28, lengthFt: 60, age: 'energy-star' }).totalBtu)).toBe(31752);
  });
  it('16x80 built before 1976: 34,944; vaulted 1994 home: 29,568', () => {
    expect(r(mh({ age: 'pre-1976' }).totalBtu)).toBe(34944);
    expect(r(mh({ ceiling: 'vaulted' }).totalBtu)).toBe(29568);
  });
  it('28x76, hot, 1994 or later: 51,072, 4 or 5 tons, above a 3-ton duct rating', () => {
    const x = mh({ widthFt: 28, lengthFt: 76, climate: 'hot' });
    expect(r(x.totalBtu)).toBe(51072);
    expect(x.sizes).toEqual({ lower: 48000, upper: 60000 });
    const d = checkDucts(x.totalBtu, 36000, x.sizes);
    expect(d).toEqual({ limit: 36000, loadOver: true, upperOver: true });
  });
  it('lists the steps that changed the load', () => {
    expect(mh({ age: '1976-1993', sun: 'sunny' }).items.map((i) => i.key)).toEqual(['base', 'age', 'sun']);
  });
});

describe('chart (1994 or later, flat ceiling, partial sun)', () => {
  const row = (w: number, l: number) =>
    (['cool', 'mixed', 'hot'] as const).map((climate) => {
      const x = mh({ widthFt: w, lengthFt: l, climate });
      return [r(x.totalBtu), x.sizes.lower, x.sizes.upper];
    });
  it('matches the published rows', () => {
    expect(row(14, 70)).toEqual([[17640, null, 18000], [20580, 18000, 24000], [23520, 18000, 24000]]);
    expect(row(16, 80)).toEqual([[23040, 18000, 24000], [26880, 24000, 30000], [30720, 30000, 36000]]);
    expect(row(18, 80)).toEqual([[25920, 24000, 30000], [30240, 30000, 36000], [34560, 30000, 36000]]);
    expect(row(28, 56)).toEqual([[28224, 24000, 30000], [32928, 30000, 36000], [37632, 36000, 42000]]);
    expect(row(28, 64)).toEqual([[32256, 30000, 36000], [37632, 36000, 42000], [43008, 42000, 48000]]);
    expect(row(28, 76)).toEqual([[38304, 36000, 42000], [44688, 42000, 48000], [51072, 48000, 60000]]);
  });
});

describe('checks', () => {
  it('ducts: a 2.5-ton rating under a 26,880 load is fine, but the size up is over', () => {
    const x = mh();
    expect(checkDucts(x.totalBtu, 30000, x.sizes)).toEqual({ limit: 30000, loadOver: false, upperOver: false });
    expect(checkDucts(x.totalBtu, 28000, x.sizes)).toEqual({ limit: 24000, loadOver: false, upperOver: true });
  });
  it('current unit: a 3-ton unit on a 26,880 load is 134%, oversized', () => {
    expect(checkSystem(mh().totalBtu, 36000)).toEqual({ fit: 'over', diff: 9120, percent: 134 });
    expect(checkSystem(mh().totalBtu, 30000).fit).toBe('close');
  });
  it('airflow for 2.5 tons is about 1,000 CFM', () => {
    expect(airflowForBtu(30000).nominal).toBe(1000);
  });
  it('presets', () => {
    expect(MH_PRESETS['sw-16x80']).toEqual({ width: 16, length: 80 });
  });
  it('rejects bad input', () => {
    expect(() => mh({ widthFt: 0 })).toThrow(MobileHomeError);
    expect(() => mh({ lengthFt: 200 })).toThrow(MobileHomeError);
  });
});

describe('FAQ: 1,200 sq ft home (30 by 40 ft equivalent area)', () => {
  it('cool 21,600, mixed 25,200, hot 28,800', () => {
    const a = (climate: 'cool' | 'mixed' | 'hot') => r(mh({ widthFt: 24, lengthFt: 50, climate }).totalBtu);
    expect([a('cool'), a('mixed'), a('hot')]).toEqual([21600, 25200, 28800]);
  });
});

describe('review additions', () => {
  it('nominal sizes vs the 26,880 load: 2 tons 10.7% below, 2.5 tons 11.6% above', async () => {
    const { percentFromLoad } = await import('../mobileHome');
    expect(percentFromLoad(24000, 26880)).toBe(-10.7);
    expect(percentFromLoad(30000, 26880)).toBe(11.6);
    expect(percentFromLoad(36000, 26880)).toBe(33.9);
  });
  it('a measured floor area replaces width times length', () => {
    const x = mh({ areaSqft: 1216 });
    expect(x.areaSqft).toBe(1216);
    expect(r(x.totalBtu)).toBe(25536);
    expect(() => mh({ areaSqft: 50 })).toThrow(MobileHomeError);
  });
  it('2.24 tons shown to two decimals', () => {
    expect(mh().tons.toFixed(2)).toBe('2.24');
  });
});

describe('model code table', () => {
  it('codes 018 to 060 map to 1.5 to 5 tons', async () => {
    const { CENTRAL_SIZES } = await import('../central');
    expect(CENTRAL_SIZES.map((b) => [String(b / 1000).padStart(3, '0'), b / 12000])).toEqual([
      ['018', 1.5], ['024', 2], ['030', 2.5], ['036', 3], ['042', 3.5], ['048', 4], ['060', 5],
    ]);
  });
});

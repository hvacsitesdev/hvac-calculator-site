import { describe, it, expect } from 'vitest';
import { calculateRvLoad, rooftopSetup, roundLoad, powerCheck, rvArea, RV_PRESETS, RvError, POWER_WATTS, type RvInput } from '../rv';

const rv = (o: Partial<RvInput> = {}) =>
  calculateRvLoad({
    lengthFt: 26,
    widthFt: 8,
    slides: 0,
    conditions: 'hot',
    insulation: 'standard',
    sun: 'sunny',
    occupants: 4,
    ...o,
  });
const r = (v: number) => Math.round(v);

describe('page examples', () => {
  it('30 ft travel trailer (26 by 8 inside), hot, full sun, four people: 14,928, one 15,000', () => {
    const x = rv();
    expect(x.areaSqft).toBe(208);
    expect(r(x.totalBtu)).toBe(14928);
    expect(x.setup.units).toEqual([15000]);
    expect(x.setup.smaller).toBe(13500);
  });
  it('same trailer in warm weather: 12,640, one 13,500', () => {
    const x = rv({ conditions: 'warm' });
    expect(r(x.totalBtu)).toBe(12640);
    expect(x.setup.units).toEqual([13500]);
  });
  it('same trailer parked in shade on a hot day: 12,432, one 13,500', () => {
    expect(r(rv({ sun: 'shaded' }).totalBtu)).toBe(12432);
  });
  it('36 ft fifth wheel, two slides (316 sq ft), hot, full sun, four people: 22,056, two 13,500 units', () => {
    const x = rv({ lengthFt: 32, slides: 2 });
    expect(x.areaSqft).toBe(316);
    expect(r(x.totalBtu)).toBe(22056);
    expect(x.setup.units).toEqual([13500, 13500]);
    expect(x.setup.totalBtu).toBe(27000);
  });
  it('Class B van, 16 by 6, hot, full sun, two people: 6,336, below the smallest rooftop', () => {
    const x = rv({ lengthFt: 16, widthFt: 6, occupants: 2 });
    expect(r(x.totalBtu)).toBe(6336);
    expect(x.setup.belowSmallest).toBe(true);
  });
  it('older travel trailer in the desert: 19,618, two units', () => {
    const x = rv({ conditions: 'desert', insulation: 'thin' });
    expect(r(x.totalBtu)).toBe(19618);
    expect(x.setup.units.length).toBe(2);
  });
  it('lists the steps that changed the load', () => {
    expect(rv().items.map((i) => i.key)).toEqual(['base', 'sun', 'people']);
  });
});

describe('chart on the page (standard insulation, partial sun, two people, 8 ft wide)', () => {
  const row = (l: number, s = 0) =>
    (['mild', 'warm', 'hot', 'desert'] as const).map((c) => {
      const x = rv({ lengthFt: l, slides: s, conditions: c, sun: 'average', occupants: 2 });
      return [r(x.totalBtu), x.setup.units.length === 2 ? 2 : x.setup.units[0]];
    });
  it('matches the published rows', () => {
    expect(row(16)).toEqual([[5120, 11000], [6400, 11000], [7680, 11000], [8960, 11000]]);
    expect(row(20)).toEqual([[6400, 11000], [8000, 11000], [9600, 11000], [11200, 13500]]);
    expect(row(24)).toEqual([[7680, 11000], [9600, 11000], [11520, 13500], [13440, 13500]]);
    expect(row(28)).toEqual([[8960, 11000], [11200, 13500], [13440, 13500], [15680, 2]]);
    expect(row(32)).toEqual([[10240, 11000], [12800, 13500], [15360, 2], [17920, 2]]);
    expect(row(32, 2)).toEqual([[12640, 13500], [15800, 2], [18960, 2], [22120, 2]]);
  });
});

describe('rooftop setups', () => {
  it('picks the smallest single or pair at or above the load', () => {
    expect(rooftopSetup(13500).units).toEqual([13500]);
    expect(rooftopSetup(13501).units).toEqual([15000]);
    expect(rooftopSetup(15001).units).toEqual([13500, 13500]);
    expect(rooftopSetup(27001).units).toEqual([15000, 13500]);
    expect(rooftopSetup(28501).units).toEqual([15000, 15000]);
    expect(rooftopSetup(30001).beyondTwo).toBe(true);
  });
  it('flags loads just above one 15,000 unit', () => {
    expect(rooftopSetup(16500).nearSingle).toBe(true);
    expect(rooftopSetup(16501).nearSingle).toBe(false);
  });
  it('presets and slides', () => {
    expect(rvArea(RV_PRESETS['fifth-wheel'].length, 8, RV_PRESETS['fifth-wheel'].slides)).toBe(316);
    expect(rvArea(26, 8, 0)).toBe(208);
  });
});

describe('power', () => {
  it('uses 120 volts times amps', () => {
    expect(POWER_WATTS).toEqual({ outlet: 1800, '30a': 3600, '50a': 12000 });
  });
  it('maps setups to power guidance', () => {
    expect(powerCheck(1, '30a')).toBe('ok');
    expect(powerCheck(2, '30a')).toBe('soft-start');
    expect(powerCheck(1, 'outlet')).toBe('soft-start');
    expect(powerCheck(2, 'outlet')).toBe('no');
    expect(powerCheck(2, '50a')).toBe('ok');
    expect(powerCheck(1, 'generator')).toBe('soft-start');
    expect(powerCheck(2, 'generator')).toBe('check');
  });
});

describe('errors', () => {
  it('rejects bad input', () => {
    expect(() => rv({ lengthFt: 0 })).toThrow(RvError);
    expect(() => rv({ widthFt: 12 })).toThrow(RvError);
    expect(() => rv({ slides: 1.5 })).toThrow(RvError);
  });
});

describe('slide-out FAQ', () => {
  it('each open slide adds about 1,980 BTU/h in hot weather with full sun', () => {
    expect(r(rv({ slides: 1 }).totalBtu - rv().totalBtu)).toBe(1980);
  });
});

describe('review additions', () => {
  it('a 30 sq ft slide in hot weather adds 1,800 BTU/h before insulation and sun', () => {
    const a = rv({ slides: 1, sun: 'average' }).items[0].btu - rv({ sun: 'average' }).items[0].btu;
    expect(r(a)).toBe(1800);
  });
  it('uses entered slide sizes: two 12 by 3 ft slides add 72 sq ft', () => {
    expect(rv({ slides: 2, slideSqft: 36 }).areaSqft).toBe(280);
    expect(() => rv({ slides: 1, slideSqft: 0 })).toThrow(RvError);
  });
  it('flags a single unit with under 5% headroom', () => {
    expect(rv().setup.tight).toBe(true);
    expect(rv({ conditions: 'warm' }).setup.tight).toBe(false);
    expect(rv({ lengthFt: 16, widthFt: 6, occupants: 2 }).setup.tight).toBe(false);
  });
  it('rounds the headline to the nearest 100', () => {
    expect(roundLoad(14928)).toBe(14900);
    expect(roundLoad(22056)).toBe(22100);
    expect(roundLoad(6336)).toBe(6300);
  });
});

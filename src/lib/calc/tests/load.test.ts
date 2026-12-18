import { describe, it, expect } from 'vitest';
import { calculateRoomLoad, calculateHomeLoad, ceilingFactor, miniSplitSize, CLIMATE_FACTOR, type RoomInput } from '../load';
import { AcSizeError } from '../acSize';
import { WholeHomeError } from '../wholeHome';

const room: RoomInput = {
  areaSqft: 224, ceilingFt: 8, climate: 'mixed', insulation: 'average', above: 'room',
  sun: 'average', occupants: 2, kitchen: false, applianceWatts: 0,
};

describe('ceilingFactor', () => {
  it('is 1 at 8 ft', () => expect(ceilingFactor(8)).toBe(1));
  it('adds half the extra volume', () => {
    expect(ceilingFactor(10)).toBeCloseTo(1.125);
    expect(ceilingFactor(12)).toBeCloseTo(1.25);
  });
  it('reduces for low ceilings', () => expect(ceilingFactor(7)).toBeCloseTo(0.9375));
});

describe('calculateRoomLoad', () => {
  it('matches the plain ENERGY STAR chart with neutral inputs', () => {
    const r = calculateRoomLoad(room);
    expect(r.totalBtu).toBe(6000);
    expect(r.items).toHaveLength(1);
    expect(r.windowUnit).toBe(6000);
    expect(r.miniSplit).toBe(6000);
  });
  it('uses climate factors derived from the whole home rates', () => {
    expect(CLIMATE_FACTOR.hot).toBeCloseTo(1.2);
    expect(CLIMATE_FACTOR.cool).toBeCloseTo(0.8);
    expect(calculateRoomLoad({ ...room, climate: 'hot' }).totalBtu).toBeCloseTo(7200);
    expect(calculateRoomLoad({ ...room, climate: 'cool' }).totalBtu).toBeCloseTo(4800);
  });
  it('compounds multipliers in order and adds fixed loads after', () => {
    // 6000 × 1.2 × 1.1 × 1.1 × 1.125 × 1.1 = 10,780.2 ; + 600 + 4000 + 200 W × 3.412142
    const r = calculateRoomLoad({
      ...room, climate: 'hot', insulation: 'poor', above: 'attic', ceilingFt: 10, sun: 'sunny',
      occupants: 3, kitchen: true, applianceWatts: 200,
    });
    expect(r.totalBtu).toBeCloseTo(6000 * 1.2 * 1.1 * 1.1 * 1.125 * 1.1 + 600 + 4000 + 682.4284, 3);
    const sum = r.items.reduce((a, i) => a + i.btu, 0);
    expect(sum).toBeCloseTo(r.totalBtu, 6);
    expect(r.items.map((i) => i.key)).toEqual(['base', 'climate', 'insulation', 'above', 'ceiling', 'sun', 'people', 'kitchen', 'appliances']);
  });
  it('good insulation and shade reduce the load', () => {
    expect(calculateRoomLoad({ ...room, insulation: 'good', sun: 'shaded' }).totalBtu).toBeCloseTo(6000 * 0.9 * 0.9);
  });
  it('reports no window unit above 24,000 BTU', () => {
    const r = calculateRoomLoad({ ...room, areaSqft: 2400, climate: 'hot' });
    expect(r.totalBtu).toBeCloseTo(40800);
    expect(r.windowUnit).toBeNull();
    expect(r.miniSplit).toBeNull();
  });
  it('rejects bad input', () => {
    expect(() => calculateRoomLoad({ ...room, areaSqft: 0 })).toThrow(AcSizeError);
    expect(() => calculateRoomLoad({ ...room, ceilingFt: 25 })).toThrow(AcSizeError);
    expect(() => calculateRoomLoad({ ...room, occupants: 1.5 })).toThrow(AcSizeError);
    expect(() => calculateRoomLoad({ ...room, applianceWatts: -1 })).toThrow(AcSizeError);
    expect(() => calculateRoomLoad({ ...room, areaSqft: 3000 })).toThrow(AcSizeError);
  });
});

describe('miniSplitSize', () => {
  it('picks the smallest size at or above the load', () => {
    expect(miniSplitSize(5000)).toBe(6000);
    expect(miniSplitSize(6001)).toBe(9000);
    expect(miniSplitSize(9000)).toBe(9000);
    expect(miniSplitSize(9001)).toBe(12000);
  });
});

describe('calculateHomeLoad', () => {
  it('matches the plain rule of thumb with neutral inputs', () => {
    const r = calculateHomeLoad({ areaSqft: 2000, ceilingFt: 8, climate: 'mixed', insulation: 'average' });
    expect(r.totalBtu).toBe(50000);
    expect(r.tons).toBeCloseTo(4.1667, 3);
    expect(r.standardTons).toBe(4);
  });
  it('applies insulation and ceiling height', () => {
    const r = calculateHomeLoad({ areaSqft: 2000, ceilingFt: 10, climate: 'hot', insulation: 'poor' });
    expect(r.totalBtu).toBeCloseTo(60000 * 1.1 * 1.125);
    expect(r.standardTons).toBeNull();
    expect(r.aboveLargest).toBe(true);
  });
  it('rejects bad input', () => {
    expect(() => calculateHomeLoad({ areaSqft: -5, ceilingFt: 8, climate: 'mixed', insulation: 'average' })).toThrow(WholeHomeError);
    expect(() => calculateHomeLoad({ areaSqft: 1000, ceilingFt: 6, climate: 'mixed', insulation: 'average' })).toThrow(WholeHomeError);
  });
});

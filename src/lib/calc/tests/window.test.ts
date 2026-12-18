import { describe, it, expect } from 'vitest';
import { nearbyWindowSizes, windowPlug, calculateRoomLoad, type RoomInput } from '../load';

const room: RoomInput = {
  areaSqft: 224, ceilingFt: 8, climate: 'mixed', insulation: 'average', above: 'room',
  sun: 'average', occupants: 2, kitchen: false, applianceWatts: 0,
};

describe('nearbyWindowSizes', () => {
  it('returns one size when the load matches it', () => {
    expect(nearbyWindowSizes(6000)).toEqual({ lower: 6000, upper: 6000 });
  });
  it('brackets a load between two sizes', () => {
    expect(nearbyWindowSizes(8712)).toEqual({ lower: 8000, upper: 9000 });
    expect(nearbyWindowSizes(10500)).toEqual({ lower: 10000, upper: 12000 });
  });
  it('has no lower size under 5,000 and no upper size over 24,000', () => {
    expect(nearbyWindowSizes(3000)).toEqual({ lower: null, upper: 5000 });
    expect(nearbyWindowSizes(26000)).toEqual({ lower: 24000, upper: null });
  });
});

describe('windowPlug', () => {
  it('maps sizes to typical electrical bands', () => {
    expect(windowPlug(10000)).toBe('standard');
    expect(windowPlug(12000)).toBe('dedicated');
    expect(windowPlug(15000)).toBe('dedicated');
    expect(windowPlug(18000)).toBe('high-voltage');
  });
});

describe('page examples', () => {
  const load = (o: Partial<RoomInput>) => Math.round(calculateRoomLoad({ ...room, ...o }).totalBtu);
  it('match the numbers written in the page content', () => {
    expect(load({ areaSqft: 144 })).toBe(5000);
    expect(load({ areaSqft: 224 })).toBe(6000);
    expect(load({ areaSqft: 224, climate: 'hot', above: 'attic', sun: 'sunny' })).toBe(8712);
    expect(load({ areaSqft: 144, climate: 'hot', above: 'attic', sun: 'sunny' })).toBe(7260);
    expect(load({ areaSqft: 290 })).toBe(7000);
    expect(load({ areaSqft: 290, kitchen: true })).toBe(11000);
    expect(load({ areaSqft: 299, occupants: 4 })).toBe(8200);
    expect(load({ areaSqft: 350, occupants: 4 })).toBe(10200);
    expect(load({ areaSqft: 500 })).toBe(12000);
    expect(load({ areaSqft: 500, occupants: 4, applianceWatts: 100 })).toBe(13541);
    expect(load({ areaSqft: 500, climate: 'hot' })).toBe(14400);
  });
});

describe('chart boundaries', () => {
  it('uses the higher row where two rows meet, as the page states', () => {
    const at = (a: number) => calculateRoomLoad({ ...room, areaSqft: a }).totalBtu;
    expect(at(150)).toBe(6000);
    expect(at(250)).toBe(7000);
    expect(at(300)).toBe(8000);
    expect(at(249.9)).toBe(6000);
  });
});

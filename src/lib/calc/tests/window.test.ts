import { describe, it, expect } from 'vitest';
import { matchWindowUnit, windowPlug, calculateRoomLoad, type RoomInput } from '../load';

const room: RoomInput = {
  areaSqft: 224, ceilingFt: 8, climate: 'mixed', insulation: 'average', above: 'room',
  sun: 'average', occupants: 2, kitchen: false, applianceWatts: 0,
};

describe('matchWindowUnit', () => {
  it('returns the exact size when the load matches a size', () => {
    expect(matchWindowUnit(6000)).toEqual({ size: 6000, nextUp: 7000 });
  });
  it('allows up to 5% under the load', () => {
    expect(matchWindowUnit(7260)).toEqual({ size: 7000, nextUp: 8000 });
    expect(matchWindowUnit(14400)).toEqual({ size: 14000, nextUp: 15000 });
  });
  it('steps up when the smaller size is more than 5% under', () => {
    expect(matchWindowUnit(8712)).toEqual({ size: 9000, nextUp: 10000 });
    expect(matchWindowUnit(11000)).toEqual({ size: 12000, nextUp: 14000 });
  });
  it('uses 5,000 BTU for small loads', () => {
    expect(matchWindowUnit(2000).size).toBe(5000);
  });
  it('has no next size at the top and no size past it', () => {
    expect(matchWindowUnit(24000)).toEqual({ size: 24000, nextUp: null });
    expect(matchWindowUnit(26000)).toEqual({ size: null, nextUp: null });
  });
});

describe('windowPlug', () => {
  it('maps sizes to typical plugs', () => {
    expect(windowPlug(5000)).toBe('standard');
    expect(windowPlug(10000)).toBe('standard');
    expect(windowPlug(12000)).toBe('dedicated');
    expect(windowPlug(15000)).toBe('dedicated');
    expect(windowPlug(18000)).toBe('high-voltage');
  });
});

describe('page examples', () => {
  const size = (o: Partial<RoomInput>) => matchWindowUnit(calculateRoomLoad({ ...room, ...o }).totalBtu).size;
  it('match the numbers written in the page content', () => {
    expect(size({ areaSqft: 144 })).toBe(5000);
    expect(size({ areaSqft: 224 })).toBe(6000);
    expect(size({ areaSqft: 224, climate: 'hot', above: 'attic', sun: 'sunny' })).toBe(9000);
    expect(size({ areaSqft: 144, climate: 'hot', above: 'attic', sun: 'sunny' })).toBe(7000);
    expect(size({ areaSqft: 290 })).toBe(7000);
    expect(size({ areaSqft: 290, kitchen: true })).toBe(12000);
    expect(size({ areaSqft: 299, occupants: 4 })).toBe(8000);
    expect(size({ areaSqft: 350, occupants: 4 })).toBe(10000);
    expect(size({ areaSqft: 500 })).toBe(12000);
    expect(size({ areaSqft: 500, occupants: 4, applianceWatts: 100 })).toBe(14000);
    expect(size({ areaSqft: 500, climate: 'hot' })).toBe(14000);
  });
});

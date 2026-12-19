import { describe, it, expect } from 'vitest';
import { calculateRoomLoad, nearbyPortableSacc, saccTarget, checkSacc, PORTABLE_MAX_SACC, type RoomInput } from '../load';

const room: RoomInput = {
  areaSqft: 224, ceilingFt: 8, climate: 'mixed', insulation: 'average', above: 'room',
  sun: 'average', occupants: 2, kitchen: false, applianceWatts: 0,
};
const load = (o: Partial<RoomInput>) => Math.round(calculateRoomLoad({ ...room, ...o }).totalBtu);

describe('portable helpers', () => {
  it('rounds the SACC target up to the next 100', () => {
    expect(saccTarget(8712)).toBe(8800);
    expect(saccTarget(6000)).toBe(6000);
    expect(saccTarget(6000.4)).toBe(6000);
    expect(saccTarget(6001)).toBe(6100);
  });
  it('brackets loads against common SACC ratings', () => {
    expect(nearbyPortableSacc(8712)).toEqual({ lower: 8000, upper: 9000 });
    expect(nearbyPortableSacc(4000)).toEqual({ lower: null, upper: 5000 });
    expect(nearbyPortableSacc(14400)).toEqual({ lower: 12000, upper: null });
    expect(PORTABLE_MAX_SACC).toBe(12000);
  });
  it('checks a unit against the load', () => {
    expect(checkSacc(8712, 9200)).toEqual({ covers: true, diff: 488 });
    expect(checkSacc(8712, 6500)).toEqual({ covers: false, diff: -2212 });
  });
});

describe('portable page examples', () => {
  it('match the numbers in the page content', () => {
    expect(load({})).toBe(6000);
    expect(load({ climate: 'hot', above: 'attic', sun: 'sunny' })).toBe(8712);
    expect(load({ areaSqft: 500 })).toBe(12000);
    expect(load({ areaSqft: 500, climate: 'hot' })).toBe(14400);
    expect(load({ areaSqft: 425 })).toBe(10000);
    expect(load({ areaSqft: 300, kitchen: true })).toBe(12000);
    expect(load({ areaSqft: 350 })).toBe(9000);
  });
});

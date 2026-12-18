import { describe, it, expect } from 'vitest';
import {
  calculateRoomLoad,
  calculateZones,
  nearbyHeadSizes,
  nearbyOutdoorSizes,
  COLD_CLIMATE_CAPACITY_RATIO,
  type RoomInput,
} from '../load';

const room: RoomInput = {
  areaSqft: 300, ceilingFt: 8, climate: 'mixed', insulation: 'average', above: 'room',
  sun: 'average', occupants: 2, kitchen: false, applianceWatts: 0,
};
const load = (o: Partial<RoomInput>) => Math.round(calculateRoomLoad({ ...room, ...o }).totalBtu);

describe('nearbyHeadSizes', () => {
  it('returns one size when the load matches a head', () => {
    expect(nearbyHeadSizes(12000)).toEqual({ lower: 12000, upper: 12000 });
  });
  it('brackets a load between two heads', () => {
    expect(nearbyHeadSizes(8000)).toEqual({ lower: 6000, upper: 9000 });
    expect(nearbyHeadSizes(12200)).toEqual({ lower: 12000, upper: 15000 });
  });
  it('has no lower head under 6,000 and no upper head over 36,000', () => {
    expect(nearbyHeadSizes(5000)).toEqual({ lower: null, upper: 6000 });
    expect(nearbyHeadSizes(40000)).toEqual({ lower: 36000, upper: null });
  });
});

describe('nearbyOutdoorSizes', () => {
  it('brackets a total load', () => {
    expect(nearbyOutdoorSizes(23200)).toEqual({ lower: 18000, upper: 24000 });
    expect(nearbyOutdoorSizes(15000)).toEqual({ lower: null, upper: 18000 });
    expect(nearbyOutdoorSizes(50000)).toEqual({ lower: 48000, upper: null });
  });
});

describe('calculateZones', () => {
  it('adds room loads, sums next-size heads and brackets the outdoor unit', () => {
    const z = calculateZones([
      { ...room, areaSqft: 440, sun: 'sunny', occupants: 4 },
      { ...room, areaSqft: 224 },
      { ...room, areaSqft: 144 },
    ]);
    expect(z.rooms.map((r) => Math.round(r.totalBtu))).toEqual([12200, 6000, 5000]);
    expect(Math.round(z.totalBtu)).toBe(23200);
    expect(z.headSum).toBe(27000);
    expect(z.outdoor).toEqual({ lower: 18000, upper: 24000 });
  });
  it('returns no head sum when a room is above the largest head', () => {
    const z = calculateZones([{ ...room, areaSqft: 2400, climate: 'hot' }, room]);
    expect(z.headSum).toBeNull();
  });
});

describe('mini split page examples', () => {
  it('match the numbers written in the page content', () => {
    expect(load({})).toBe(8000);
    expect(load({ climate: 'hot', above: 'attic', sun: 'sunny' })).toBe(11616);
    expect(load({ areaSqft: 500 })).toBe(12000);
    expect(load({ areaSqft: 500, climate: 'hot' })).toBe(14400);
    expect(load({ areaSqft: 1000 })).toBe(21000);
    expect(nearbyHeadSizes(21000)).toEqual({ lower: 18000, upper: 24000 });
    expect(nearbyHeadSizes(11616)).toEqual({ lower: 9000, upper: 12000 });
    expect(nearbyHeadSizes(14400)).toEqual({ lower: 12000, upper: 15000 });
    expect(12000 * COLD_CLIMATE_CAPACITY_RATIO).toBeCloseTo(8400);
    expect(27000 / 24000).toBeCloseTo(1.125);
  });
});

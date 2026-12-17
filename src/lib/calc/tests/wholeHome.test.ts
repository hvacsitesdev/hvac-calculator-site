import { describe, expect, it } from 'vitest';
import { calculateWholeHome, nearestStandardTons, WholeHomeError } from '../wholeHome';

describe('calculateWholeHome', () => {
  it('matches the worked example: 2,000 sq ft, mixed climate', () => {
    const r = calculateWholeHome(2000, 'mixed');
    expect(r.btu).toBe(50000);
    expect(r.tons).toBeCloseTo(4.1667, 4);
    expect(r.standardTons).toBe(4);
  });

  it('gives 5 tons for 2,000 sq ft in a hot climate', () => {
    const r = calculateWholeHome(2000, 'hot');
    expect(r.btu).toBe(60000);
    expect(r.standardTons).toBe(5);
  });

  it('gives about 3.3 tons for 2,000 sq ft in a cool climate, nearest 3.5', () => {
    const r = calculateWholeHome(2000, 'cool');
    expect(r.tons).toBeCloseTo(3.333, 3);
    expect(r.standardTons).toBe(3.5);
  });

  it.each([
    [600, 'cool', 1.0],
    [1000, 'mixed', 2.1],
    [1500, 'hot', 3.8],
    [1800, 'mixed', 3.8],
    [2500, 'hot', 6.3],
    [3000, 'hot', 7.5],
  ] as const)('chart row %s sq ft %s = %s tons', (area, climate, tons) => {
    expect(Math.round(calculateWholeHome(area, climate).tons * 10) / 10).toBeCloseTo(tons, 5);
  });

  it('flags homes above 5 tons', () => {
    const r = calculateWholeHome(3000, 'mixed');
    expect(r.aboveLargest).toBe(true);
    expect(r.standardTons).toBeNull();
  });

  it('flags homes below the smallest central size', () => {
    expect(calculateWholeHome(500, 'cool').belowSmallest).toBe(true);
  });

  it('rejects bad areas', () => {
    expect(() => calculateWholeHome(0, 'mixed')).toThrow(WholeHomeError);
    expect(() => calculateWholeHome(Number.NaN, 'mixed')).toThrow(WholeHomeError);
  });
});

describe('nearestStandardTons', () => {
  it.each([
    [1.0, 1.5],
    [2.24, 2],
    [3.75, 3.5],
    [4.4, 4],
    [4.6, 5],
  ])('%s tons rounds to %s', (t, s) => {
    expect(nearestStandardTons(t)).toBe(s);
  });
});

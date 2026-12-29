import { type Climate } from './wholeHome';
import { SUN_FACTOR, type SunExposure } from './acSize';
import { type LoadItem, type Nearby } from './load';
import { CENTRAL_SIZES, nearbyCentralSizes } from './central';
import { BTU_PER_TON } from './units';

/**
 * Manufactured (mobile) home cooling estimate. The rates are this site's own assumptions, set against
 * published manufactured home starting ranges rather than taken from a standard:
 *  - Climate: cool 18, mixed 21, hot 24 BTU/h per sq ft of floor, for a home built to the 1994 HUD
 *    thermal standards with a flat 7 to 8 ft ceiling.
 *  - Year built: before mid-1976 (pre-HUD Code) 1.3, 1976 to 1993 1.15, 1994 or later 1.0,
 *    ENERGY STAR 0.9.
 *  - Vaulted ceiling 1.1.
 * Sun (shade 0.9, full sun 1.1) follows ENERGY STAR's room guidance.
 */

export type HomeAge = 'pre-1976' | '1976-1993' | '1994-later' | 'energy-star';
export type MhCeiling = 'flat' | 'vaulted';
export type MhPreset = 'sw-14x70' | 'sw-16x80' | 'sw-18x80' | 'dw-28x56' | 'dw-28x64' | 'dw-28x76';

export const MH_CLIMATE_RATE: Record<Climate, number> = { cool: 18, mixed: 21, hot: 24 };
export const AGE_FACTOR: Record<HomeAge, number> = { 'pre-1976': 1.3, '1976-1993': 1.15, '1994-later': 1, 'energy-star': 0.9 };
export const MH_CEILING_FACTOR: Record<MhCeiling, number> = { flat: 1, vaulted: 1.1 };

export const MH_PRESETS: Record<MhPreset, { width: number; length: number }> = {
  'sw-14x70': { width: 14, length: 70 },
  'sw-16x80': { width: 16, length: 80 },
  'sw-18x80': { width: 18, length: 80 },
  'dw-28x56': { width: 28, length: 56 },
  'dw-28x64': { width: 28, length: 64 },
  'dw-28x76': { width: 28, length: 76 },
};

export class MobileHomeError extends Error {}

export interface MobileHomeInput {
  widthFt: number;
  lengthFt: number;
  climate: Climate;
  age: HomeAge;
  ceiling: MhCeiling;
  sun: SunExposure;
  /** Measured conditioned floor area, sq ft. When given, it replaces width × length. */
  areaSqft?: number;
}

export interface MobileHomeResult {
  areaSqft: number;
  items: LoadItem[];
  totalBtu: number;
  tons: number;
  sizes: Nearby;
}

function step(items: LoadItem[], running: number, factor: number, key: string, label: string): number {
  const next = running * factor;
  if (Math.abs(next - running) > 1e-9) items.push({ key, label, btu: next - running, source: key === 'sun' ? 'energy-star' : 'estimate' });
  return next;
}

export function calculateMobileHomeLoad(input: MobileHomeInput): MobileHomeResult {
  const { widthFt, lengthFt, climate, age, ceiling, sun, areaSqft: measured } = input;
  if (measured !== undefined && (!Number.isFinite(measured) || measured < 200 || measured > 4000))
    throw new MobileHomeError('Enter a floor area between 200 and 4,000 sq ft.');
  if (measured === undefined && (!Number.isFinite(widthFt) || widthFt < 8 || widthFt > 48)) throw new MobileHomeError('Enter a width between 8 and 48 ft.');
  if (measured === undefined && (!Number.isFinite(lengthFt) || lengthFt < 20 || lengthFt > 100)) throw new MobileHomeError('Enter a length between 20 and 100 ft.');
  if (!(climate in MH_CLIMATE_RATE)) throw new MobileHomeError('Choose a climate.');
  if (!(age in AGE_FACTOR)) throw new MobileHomeError('Choose when the home was built.');
  if (!(ceiling in MH_CEILING_FACTOR)) throw new MobileHomeError('Choose a ceiling type.');
  if (!(sun in SUN_FACTOR)) throw new MobileHomeError('Choose a sun exposure option.');

  const areaSqft = measured ?? widthFt * lengthFt;
  const base = areaSqft * MH_CLIMATE_RATE[climate];
  const items: LoadItem[] = [{ key: 'base', label: 'Floor area and climate', btu: base, source: 'estimate' }];
  let running = base;
  running = step(items, running, AGE_FACTOR[age], 'age', 'Year built');
  running = step(items, running, MH_CEILING_FACTOR[ceiling], 'ceiling', 'Vaulted ceiling');
  running = step(items, running, SUN_FACTOR[sun], 'sun', 'Sun exposure');
  return { areaSqft, items, totalBtu: running, tons: running / BTU_PER_TON, sizes: nearbyCentralSizes(running) };
}

export interface DuctCheck {
  /** Largest common central AC size at or below the duct rating, BTU/h (null if below 1.5 tons). */
  limit: number | null;
  /** The estimated load is above what the ducts are rated for. */
  loadOver: boolean;
  /** The next size up from the load is above the duct rating. */
  upperOver: boolean;
}

/** Compares the estimate with the duct capacity printed on the home's Comfort Cooling Certificate. */
export function checkDucts(loadBtu: number, ductBtu: number, sizes: Nearby): DuctCheck {
  const limit = [...CENTRAL_SIZES].reverse().find((s) => s <= ductBtu) ?? null;
  return {
    limit,
    loadOver: Math.round(loadBtu) > ductBtu,
    upperOver: sizes.upper !== null && sizes.upper > ductBtu,
  };
}

/** How far a nominal size sits from the load, in percent (negative = below), to one decimal. */
export function percentFromLoad(sizeBtu: number, loadBtu: number): number {
  return Math.round((sizeBtu / loadBtu - 1) * 1000) / 10;
}

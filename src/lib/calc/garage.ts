import { baseCapacity, AcSizeError, SUN_FACTOR, PERSON_BTU, COMMON_WINDOW_SIZES, type SunExposure } from './acSize';
import { CLIMATE_FACTOR, ceilingFactor, nearby, nearbyHeadSizes, MIN_CEILING_FT, MAX_CEILING_FT, type LoadItem, type Nearby } from './load';
import { type Climate } from './wholeHome';
import { wattsToBtu } from './units';

/**
 * Garage cooling estimate. Starts from the ENERGY STAR room chart (published) and the site's climate
 * and ceiling factors, then applies garage factors that are this site's own assumptions:
 *  - Construction: finished (walls, ceiling, and door insulated) 1.0, partly insulated 1.3, bare 1.6.
 *  - Detached garage: 1.1, because every wall faces outdoors.
 * Sun (±10%) and 600 BTU/h per person above two come from ENERGY STAR; watts use 3.412 BTU/h per W.
 */

export type Construction = 'finished' | 'partial' | 'bare';
export type GarageSizePreset = 'one' | 'two' | 'three';

export const CONSTRUCTION_FACTOR: Record<Construction, number> = { finished: 1, partial: 1.3, bare: 1.6 };
export const DETACHED_FACTOR = 1.1;

/** Typical floor sizes used by the presets, in feet. */
export const GARAGE_PRESETS: Record<GarageSizePreset, { length: number; width: number }> = {
  one: { length: 22, width: 12 },
  two: { length: 20, width: 20 },
  three: { length: 22, width: 32 },
};

/** A single portable unit rarely goes above this SACC rating. */
export const PORTABLE_LIMIT = 12000;

export class GarageError extends Error {}

export interface GarageInput {
  areaSqft: number;
  ceilingFt: number;
  climate: Climate;
  construction: Construction;
  detached: boolean;
  sun: SunExposure;
  occupants: number;
  watts: number;
}

export interface GarageResult {
  items: LoadItem[];
  totalBtu: number;
  /** The same garage with walls, ceiling, and door insulated. */
  finishedBtu: number;
  window: Nearby;
  miniSplit: Nearby;
  portableOk: boolean;
}

function step(items: LoadItem[], running: number, factor: number, key: string, label: string): number {
  const next = running * factor;
  if (Math.abs(next - running) > 1e-9) items.push({ key, label, btu: next - running, source: 'estimate' });
  return next;
}

export function calculateGarageLoad(input: GarageInput): GarageResult {
  const { areaSqft, ceilingFt, climate, construction, detached, sun, occupants, watts } = input;
  if (!Number.isFinite(areaSqft) || areaSqft <= 0) throw new GarageError('Enter a garage area greater than zero.');
  if (!Number.isFinite(ceilingFt) || ceilingFt < MIN_CEILING_FT || ceilingFt > MAX_CEILING_FT) {
    throw new GarageError(`Enter a ceiling height between ${MIN_CEILING_FT} and ${MAX_CEILING_FT} ft.`);
  }
  if (!(climate in CLIMATE_FACTOR)) throw new GarageError('Choose a climate.');
  if (!(construction in CONSTRUCTION_FACTOR)) throw new GarageError('Choose how the garage is built.');
  if (!(sun in SUN_FACTOR)) throw new GarageError('Choose a sun exposure option.');
  if (!Number.isInteger(occupants) || occupants < 0) throw new GarageError('Enter the number of people as a whole number.');
  if (!Number.isFinite(watts) || watts < 0) throw new GarageError('Enter tool and appliance watts as zero or more.');

  let base: number;
  try {
    base = baseCapacity(areaSqft);
  } catch (e) {
    if (e instanceof AcSizeError) throw new GarageError('Garages above 2,500 sq ft are outside this calculator. Ask for a load calculation.');
    throw e;
  }

  const envelope = (c: Construction, items: LoadItem[]) => {
    let r = base;
    r = step(items, r, CLIMATE_FACTOR[climate], 'climate', 'Climate');
    r = step(items, r, CONSTRUCTION_FACTOR[c], 'construction', 'Construction');
    r = step(items, r, detached ? DETACHED_FACTOR : 1, 'detached', 'Detached garage');
    r = step(items, r, ceilingFactor(ceilingFt), 'ceiling', 'Ceiling height');
    r = step(items, r, SUN_FACTOR[sun], 'sun', 'Sun exposure');
    return r;
  };

  const items: LoadItem[] = [{ key: 'base', label: 'Floor area', btu: base, source: 'energy-star' }];
  const running = envelope(construction, items);
  const people = Math.max(0, occupants - 2) * PERSON_BTU;
  if (people) items.push({ key: 'people', label: 'Extra people', btu: people, source: 'energy-star' });
  const toolBtu = wattsToBtu(watts);
  if (toolBtu) items.push({ key: 'watts', label: 'Tools and appliances', btu: toolBtu, source: 'physics' });

  const totalBtu = running + people + toolBtu;
  const finishedBtu = envelope('finished', []) + people + toolBtu;

  return {
    items,
    totalBtu,
    finishedBtu,
    window: nearby(COMMON_WINDOW_SIZES, totalBtu),
    miniSplit: nearbyHeadSizes(totalBtu),
    portableOk: Math.round(totalBtu) <= PORTABLE_LIMIT,
  };
}

export type Voltage = '115' | 'either' | '230';

/**
 * General outlet guidance for a unit size. Units up to 12,000 BTU/h commonly plug into a standard
 * 115-volt outlet; 14,000 and 15,000 BTU/h models come in both; 18,000 BTU/h and up usually need 230 volts.
 */
export function likelyVoltage(btu: number): Voltage {
  if (btu <= 12000) return '115';
  if (btu <= 15000) return 'either';
  return '230';
}

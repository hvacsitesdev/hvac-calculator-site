import { btuToTons, wattsToBtu } from './units';
import { baseCapacity, AcSizeError, nextCommonSize, PERSON_BTU, KITCHEN_BTU, SUN_FACTOR, type SunExposure } from './acSize';
import { CLIMATE_RATES, nearestStandardTons, STANDARD_TONS, MAX_SINGLE_SYSTEM_TONS, WholeHomeError, type Climate } from './wholeHome';

/**
 * Cooling load engine used by the homepage calculator.
 *
 * Published values:
 *  - ENERGY STAR room chart, sun factor (±10%), 600 BTU/h per person above two, kitchen +4,000 BTU/h.
 *  - Whole home climate rates: 20 / 25 / 30 BTU/h per sq ft (see wholeHome.ts).
 *  - Watts to BTU/h: 1 W = 3.412142 BTU/h (NIST).
 *
 * Site estimates (labelled "estimate" in the result breakdown, documented in docs/FORMULAS.md):
 *  - Room climate factor: the whole home rate divided by the mixed rate (0.8 / 1.0 / 1.2).
 *  - Insulation: good -10%, average 0, poor +10%.
 *  - Attic or roof directly above: +10%.
 *  - Ceiling height: half of the extra (or missing) volume relative to 8 ft, because wall area and air
 *    leakage grow with height while the floor and roof do not.
 */

export type Source = 'energy-star' | 'rule-of-thumb' | 'physics' | 'estimate';
export type Insulation = 'good' | 'average' | 'poor';
export type Above = 'room' | 'attic';

export const INSULATION_FACTOR: Record<Insulation, number> = { good: 0.9, average: 1, poor: 1.1 };
export const ABOVE_FACTOR: Record<Above, number> = { room: 1, attic: 1.1 };
export const CLIMATE_FACTOR: Record<Climate, number> = {
  cool: CLIMATE_RATES.cool / CLIMATE_RATES.mixed,
  mixed: 1,
  hot: CLIMATE_RATES.hot / CLIMATE_RATES.mixed,
};

export const MIN_CEILING_FT = 7;
export const MAX_CEILING_FT = 20;

export function ceilingFactor(ceilingFt: number): number {
  return 1 + 0.5 * (ceilingFt / 8 - 1);
}

export const MINI_SPLIT_SIZES = [9000, 12000, 15000, 18000, 24000, 30000, 36000];
export function miniSplitSize(btu: number): number | null {
  return MINI_SPLIT_SIZES.find((s) => s >= btu) ?? null;
}

export interface LoadItem {
  key: string;
  label: string;
  btu: number;
  source: Source;
}

function checkCeiling(ceilingFt: number, Err: new (m: string) => Error) {
  if (!Number.isFinite(ceilingFt) || ceilingFt < MIN_CEILING_FT || ceilingFt > MAX_CEILING_FT) {
    throw new Err(`Enter a ceiling height between ${MIN_CEILING_FT} and ${MAX_CEILING_FT} ft.`);
  }
}

/** Applies a multiplier step and records the change it made. */
function step(items: LoadItem[], running: number, factor: number, key: string, label: string, source: Source): number {
  const next = running * factor;
  if (Math.abs(next - running) > 1e-9) items.push({ key, label, btu: next - running, source });
  return next;
}

export interface RoomInput {
  areaSqft: number;
  ceilingFt: number;
  climate: Climate;
  insulation: Insulation;
  above: Above;
  sun: SunExposure;
  occupants: number;
  kitchen: boolean;
  applianceWatts: number;
}

export interface RoomResult {
  areaSqft: number;
  items: LoadItem[];
  totalBtu: number;
  tons: number;
  windowUnit: number | null;
  miniSplit: number | null;
  belowChart: boolean;
}

export function calculateRoomLoad(input: RoomInput): RoomResult {
  const { areaSqft, ceilingFt, climate, insulation, above, sun, occupants, kitchen, applianceWatts } = input;
  if (!Number.isFinite(areaSqft) || areaSqft <= 0) throw new AcSizeError('Enter a room area greater than zero.');
  checkCeiling(ceilingFt, AcSizeError);
  if (!(climate in CLIMATE_FACTOR)) throw new AcSizeError('Choose a climate.');
  if (!(insulation in INSULATION_FACTOR)) throw new AcSizeError('Choose an insulation level.');
  if (!(above in ABOVE_FACTOR)) throw new AcSizeError('Choose what is above the room.');
  if (!(sun in SUN_FACTOR)) throw new AcSizeError('Choose a sun exposure option.');
  if (!Number.isInteger(occupants) || occupants < 0) throw new AcSizeError('Enter the number of people as a whole number.');
  if (!Number.isFinite(applianceWatts) || applianceWatts < 0) throw new AcSizeError('Enter appliance watts as zero or more.');

  const base = baseCapacity(areaSqft);
  const items: LoadItem[] = [{ key: 'base', label: 'Room area', btu: base, source: 'energy-star' }];
  let running = base;
  running = step(items, running, CLIMATE_FACTOR[climate], 'climate', 'Climate', 'estimate');
  running = step(items, running, INSULATION_FACTOR[insulation], 'insulation', 'Insulation', 'estimate');
  running = step(items, running, ABOVE_FACTOR[above], 'above', 'Attic or roof above', 'estimate');
  running = step(items, running, ceilingFactor(ceilingFt), 'ceiling', 'Ceiling height', 'estimate');
  running = step(items, running, SUN_FACTOR[sun], 'sun', 'Sun exposure', 'energy-star');

  const people = Math.max(0, occupants - 2) * PERSON_BTU;
  if (people) items.push({ key: 'people', label: 'Extra people', btu: people, source: 'energy-star' });
  if (kitchen) items.push({ key: 'kitchen', label: 'Kitchen', btu: KITCHEN_BTU, source: 'energy-star' });
  const appliances = wattsToBtu(applianceWatts);
  if (appliances) items.push({ key: 'appliances', label: 'Electronics', btu: appliances, source: 'physics' });

  const totalBtu = running + people + (kitchen ? KITCHEN_BTU : 0) + appliances;
  return {
    areaSqft,
    items,
    totalBtu,
    tons: btuToTons(totalBtu),
    windowUnit: nextCommonSize(totalBtu),
    miniSplit: miniSplitSize(totalBtu),
    belowChart: areaSqft < 100,
  };
}

export interface HomeInput {
  areaSqft: number;
  ceilingFt: number;
  climate: Climate;
  insulation: Insulation;
}

export interface HomeResult {
  areaSqft: number;
  rate: number;
  items: LoadItem[];
  totalBtu: number;
  tons: number;
  standardTons: number | null;
  belowSmallest: boolean;
  aboveLargest: boolean;
}

export function calculateHomeLoad(input: HomeInput): HomeResult {
  const { areaSqft, ceilingFt, climate, insulation } = input;
  if (!Number.isFinite(areaSqft) || areaSqft <= 0) throw new WholeHomeError('Enter a floor area greater than zero.');
  if (!(climate in CLIMATE_RATES)) throw new WholeHomeError('Choose a climate.');
  if (!(insulation in INSULATION_FACTOR)) throw new WholeHomeError('Choose an insulation level.');
  checkCeiling(ceilingFt, WholeHomeError);

  const rate = CLIMATE_RATES[climate];
  const base = areaSqft * rate;
  const items: LoadItem[] = [{ key: 'base', label: `Floor area × ${rate}`, btu: base, source: 'rule-of-thumb' }];
  let running = base;
  running = step(items, running, INSULATION_FACTOR[insulation], 'insulation', 'Insulation', 'estimate');
  running = step(items, running, ceilingFactor(ceilingFt), 'ceiling', 'Ceiling height', 'estimate');

  const tons = btuToTons(running);
  return {
    areaSqft,
    rate,
    items,
    totalBtu: running,
    tons,
    standardTons: nearestStandardTons(tons),
    belowSmallest: tons < STANDARD_TONS[0],
    aboveLargest: tons > MAX_SINGLE_SYSTEM_TONS,
  };
}

/** Typical running watts for common heat sources. Approximate; users can override with their own total. */
export const APPLIANCE_WATTS = { tv: 100, computer: 150, console: 150, lights: 60, fridge: 100 } as const;

/**
 * Window unit matching. Site rule: the smallest common window size that covers at least 95% of the load,
 * because a single-speed unit slightly under the load dries the air better than one a full size over.
 */
export const WINDOW_SIZES = [5000, 6000, 7000, 8000, 9000, 10000, 12000, 14000, 15000, 18000, 24000];
export const WINDOW_MATCH_SHARE = 0.95;

export interface WindowMatch {
  size: number | null;
  nextUp: number | null;
}

export function matchWindowUnit(loadBtu: number): WindowMatch {
  const i = WINDOW_SIZES.findIndex((s) => s >= loadBtu * WINDOW_MATCH_SHARE);
  if (i === -1) return { size: null, nextUp: null };
  return { size: WINDOW_SIZES[i], nextUp: WINDOW_SIZES[i + 1] ?? null };
}

export type PlugNote = 'standard' | 'dedicated' | 'high-voltage';

/** Typical plug for a window unit of this size. Model dependent: always check the spec sheet. */
export function windowPlug(sizeBtu: number): PlugNote {
  if (sizeBtu <= 10000) return 'standard';
  if (sizeBtu <= 15000) return 'dedicated';
  return 'high-voltage';
}

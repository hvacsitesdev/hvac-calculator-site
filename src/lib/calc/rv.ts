import { SUN_FACTOR, PERSON_BTU, type SunExposure } from './acSize';
import { type LoadItem } from './load';

/**
 * RV cooling estimate. RVs have thin walls, lots of glass, and a metal or fiberglass skin in full sun,
 * so they need far more cooling per square foot than a house. The rates below are this site's own
 * assumptions, set by where the RV is camped:
 *  - Camping conditions: mild (highs below 85°F) 40, warm (85 to 95°F) 50, hot (95 to 105°F) 60,
 *    desert (above 105°F) 70 BTU/h per sq ft of interior floor.
 *  - Insulation: four-season package 0.85, standard 1.0, older or thin walls 1.15.
 *  - Each open slide-out adds about 30 sq ft of floor.
 * Sun (shade 0.9, full sun 1.1) and 600 BTU/h per person above two follow ENERGY STAR's room guidance.
 */

export type CampConditions = 'mild' | 'warm' | 'hot' | 'desert';
export type RvInsulation = 'four-season' | 'standard' | 'thin';
export type RvType = 'travel-trailer' | 'fifth-wheel' | 'toy-hauler' | 'class-a' | 'class-c' | 'class-b';
export type PowerSource = 'outlet' | '30a' | '50a' | 'generator';

export const CAMP_RATE: Record<CampConditions, number> = { mild: 40, warm: 50, hot: 60, desert: 70 };
export const RV_INSULATION_FACTOR: Record<RvInsulation, number> = { 'four-season': 0.85, standard: 1, thin: 1.15 };
export const SLIDE_SQFT = 30;
export const MAX_SLIDES = 6;

/** Typical interior living space for each preset, in feet (not hitch-to-bumper length). */
export const RV_PRESETS: Record<RvType, { length: number; width: number; slides: number }> = {
  'travel-trailer': { length: 26, width: 8, slides: 0 },
  'fifth-wheel': { length: 32, width: 8, slides: 2 },
  'toy-hauler': { length: 22, width: 8, slides: 1 },
  'class-a': { length: 33, width: 8, slides: 2 },
  'class-c': { length: 22, width: 7.5, slides: 1 },
  'class-b': { length: 16, width: 6, slides: 0 },
};

/** Common rooftop air conditioner sizes, BTU/h. */
export const ROOFTOP_SIZES = [11000, 13500, 15000];

/** Two-unit setups, smallest total first. */
export const TWO_UNIT_SETUPS: [number, number][] = [
  [13500, 13500],
  [15000, 13500],
  [15000, 15000],
];

/** Power available at each hookup, in watts (120 volts × amps; 50 amp service has two 120-volt legs). */
export const POWER_WATTS: Record<Exclude<PowerSource, 'generator'>, number> = {
  outlet: 1800,
  '30a': 3600,
  '50a': 12000,
};

/** Loads up to this share of one 15,000 BTU/h unit get a note that one unit may still cope. */
export const NEAR_SINGLE_LIMIT = 1.1;

/** Single-unit results with less than this share of headroom get a near-capacity note. */
export const TIGHT_MARGIN = 1.05;

export class RvError extends Error {}

export interface RvInput {
  lengthFt: number;
  widthFt: number;
  slides: number;
  conditions: CampConditions;
  insulation: RvInsulation;
  sun: SunExposure;
  occupants: number;
  /** Floor added by each open slide, sq ft. Defaults to SLIDE_SQFT. */
  slideSqft?: number;
}

export interface RvSetup {
  /** Units in the setup, largest first. Empty when the load is beyond two rooftop units. */
  units: number[];
  totalBtu: number;
  /** Load is below the smallest common rooftop unit. */
  belowSmallest: boolean;
  /** Load is beyond two 15,000 BTU/h units. */
  beyondTwo: boolean;
  /** The next size down, as a shopping reference (single-unit results only). */
  smaller: number | null;
  /** Load is only a little above one 15,000 BTU/h unit (up to 10% over). */
  nearSingle: boolean;
  /** A single unit's nominal capacity is less than 5% above the load. */
  tight: boolean;
}

export interface RvResult {
  areaSqft: number;
  items: LoadItem[];
  totalBtu: number;
  setup: RvSetup;
}

function step(items: LoadItem[], running: number, factor: number, key: string, label: string): number {
  const next = running * factor;
  if (Math.abs(next - running) > 1e-9) items.push({ key, label, btu: next - running, source: 'estimate' });
  return next;
}

export function rvArea(lengthFt: number, widthFt: number, slides: number, slideSqft = SLIDE_SQFT): number {
  return lengthFt * widthFt + slides * slideSqft;
}

export function rooftopSetup(loadBtu: number): RvSetup {
  const load = Math.round(loadBtu);
  const single = ROOFTOP_SIZES.find((s) => s >= load);
  if (single !== undefined) {
    const i = ROOFTOP_SIZES.indexOf(single);
    return {
      units: [single],
      totalBtu: single,
      belowSmallest: load < ROOFTOP_SIZES[0],
      beyondTwo: false,
      smaller: i > 0 ? ROOFTOP_SIZES[i - 1] : null,
      nearSingle: false,
      tight: load >= ROOFTOP_SIZES[0] && single < load * TIGHT_MARGIN,
    };
  }
  const top = ROOFTOP_SIZES[ROOFTOP_SIZES.length - 1];
  const nearSingle = load <= top * NEAR_SINGLE_LIMIT;
  const pair = TWO_UNIT_SETUPS.find(([a, b]) => a + b >= load);
  if (pair) return { units: [...pair], totalBtu: pair[0] + pair[1], belowSmallest: false, beyondTwo: false, smaller: null, nearSingle, tight: false };
  return { units: [], totalBtu: 0, belowSmallest: false, beyondTwo: true, smaller: null, nearSingle: false, tight: false };
}

export function calculateRvLoad(input: RvInput): RvResult {
  const { lengthFt, widthFt, slides, conditions, insulation, sun, occupants, slideSqft = SLIDE_SQFT } = input;
  if (!Number.isFinite(lengthFt) || lengthFt <= 0 || lengthFt > 45) throw new RvError('Enter an interior length between 1 and 45 ft.');
  if (!Number.isFinite(widthFt) || widthFt <= 0 || widthFt > 10) throw new RvError('Enter an interior width between 1 and 10 ft.');
  if (!Number.isInteger(slides) || slides < 0 || slides > MAX_SLIDES) throw new RvError(`Enter 0 to ${MAX_SLIDES} open slide-outs.`);
  if (!Number.isFinite(slideSqft) || slideSqft <= 0 || slideSqft > 150) throw new RvError('Enter a slide size between 1 and 150 sq ft.');
  if (!(conditions in CAMP_RATE)) throw new RvError('Choose where you camp.');
  if (!(insulation in RV_INSULATION_FACTOR)) throw new RvError('Choose the insulation level.');
  if (!(sun in SUN_FACTOR)) throw new RvError('Choose a sun exposure option.');
  if (!Number.isInteger(occupants) || occupants < 0 || occupants > 12) throw new RvError('Enter 0 to 12 people.');

  const areaSqft = rvArea(lengthFt, widthFt, slides, slideSqft);
  const base = areaSqft * CAMP_RATE[conditions];
  const items: LoadItem[] = [{ key: 'base', label: 'Floor area and conditions', btu: base, source: 'estimate' }];
  let running = base;
  running = step(items, running, RV_INSULATION_FACTOR[insulation], 'insulation', 'Insulation');
  running = step(items, running, SUN_FACTOR[sun], 'sun', 'Sun exposure');
  const people = Math.max(0, occupants - 2) * PERSON_BTU;
  if (people) items.push({ key: 'people', label: 'Extra people', btu: people, source: 'energy-star' });
  const totalBtu = running + people;
  return { areaSqft, items, totalBtu, setup: rooftopSetup(totalBtu) };
}

export type PowerStatus = 'ok' | 'soft-start' | 'no' | 'check';

/**
 * Plain guidance on whether a power source can start and run the setup. Rooftop units draw a large
 * surge for a moment at start-up; a soft start lowers that surge so smaller supplies can cope.
 */
export function powerCheck(units: number, source: PowerSource): PowerStatus {
  if (units <= 0) return 'check';
  if (source === '50a') return units <= 3 ? 'ok' : 'check';
  if (source === '30a') return units === 1 ? 'ok' : units === 2 ? 'soft-start' : 'no';
  if (source === 'outlet') return units === 1 ? 'soft-start' : 'no';
  return units === 1 ? 'soft-start' : 'check';
}

/** Headline value: the load rounded to the nearest 100 BTU/h, since the factors are approximate. */
export function roundLoad(btu: number): number {
  return Math.round(btu / 100) * 100;
}

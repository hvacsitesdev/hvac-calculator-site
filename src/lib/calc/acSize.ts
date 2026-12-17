import { btuToTons } from './units';

/**
 * Room air conditioner sizing based on the ENERGY STAR room AC sizing chart.
 * Source: https://www.energystar.gov/products/room_air_conditioners
 * Capacities assume an 8 ft ceiling.
 */
export const ENERGY_STAR_CHART: ReadonlyArray<{ min: number; max: number; btu: number }> = [
  { min: 100, max: 150, btu: 5000 },
  { min: 150, max: 250, btu: 6000 },
  { min: 250, max: 300, btu: 7000 },
  { min: 300, max: 350, btu: 8000 },
  { min: 350, max: 400, btu: 9000 },
  { min: 400, max: 450, btu: 10000 },
  { min: 450, max: 550, btu: 12000 },
  { min: 550, max: 700, btu: 14000 },
  { min: 700, max: 1000, btu: 18000 },
  { min: 1000, max: 1200, btu: 21000 },
  { min: 1200, max: 1400, btu: 23000 },
  { min: 1400, max: 1500, btu: 24000 },
  { min: 1500, max: 2000, btu: 30000 },
  { min: 2000, max: 2500, btu: 34000 },
];

export const CHART_MIN_SQFT = 100;
export const CHART_MAX_SQFT = 2500;

export const PERSON_BTU = 600;
export const KITCHEN_BTU = 4000;
export const SUN_FACTOR = { shaded: 0.9, average: 1, sunny: 1.1 } as const;

export type SunExposure = keyof typeof SUN_FACTOR;

export interface AcSizeInput {
  areaSqft: number;
  sun: SunExposure;
  occupants: number;
  kitchen: boolean;
  ceilingFt?: number;
}

export interface AcSizeResult {
  areaSqft: number;
  baseBtu: number;
  sunAdjustmentBtu: number;
  occupantBtu: number;
  kitchenBtu: number;
  totalBtu: number;
  tons: number;
  highCeiling: boolean;
  belowChart: boolean;
}

export class AcSizeError extends Error {}

export function baseCapacity(areaSqft: number): number {
  if (areaSqft < CHART_MIN_SQFT) return ENERGY_STAR_CHART[0].btu;
  for (const row of ENERGY_STAR_CHART) {
    if (areaSqft >= row.min && areaSqft < row.max) return row.btu;
  }
  if (areaSqft === CHART_MAX_SQFT) return ENERGY_STAR_CHART[ENERGY_STAR_CHART.length - 1].btu;
  throw new AcSizeError(
    `Areas above ${CHART_MAX_SQFT} sq ft are outside the room AC chart. Size a whole house system instead.`,
  );
}

export function calculateAcSize(input: AcSizeInput): AcSizeResult {
  const { areaSqft, sun, occupants, kitchen, ceilingFt = 8 } = input;

  if (!Number.isFinite(areaSqft) || areaSqft <= 0) {
    throw new AcSizeError('Enter a room area greater than zero.');
  }
  if (!Number.isInteger(occupants) || occupants < 0) {
    throw new AcSizeError('Enter the number of people as a whole number.');
  }
  if (!(sun in SUN_FACTOR)) {
    throw new AcSizeError('Choose a sun exposure option.');
  }

  const baseBtu = baseCapacity(areaSqft);
  const sunAdjustmentBtu = baseBtu * (SUN_FACTOR[sun] - 1);
  const occupantBtu = Math.max(0, occupants - 2) * PERSON_BTU;
  const kitchenBtu = kitchen ? KITCHEN_BTU : 0;
  const totalBtu = baseBtu + sunAdjustmentBtu + occupantBtu + kitchenBtu;

  return {
    areaSqft,
    baseBtu,
    sunAdjustmentBtu,
    occupantBtu,
    kitchenBtu,
    totalBtu,
    tons: btuToTons(totalBtu),
    highCeiling: ceilingFt > 8,
    belowChart: areaSqft < CHART_MIN_SQFT,
  };
}

export const COMMON_WINDOW_SIZES = [5000, 6000, 8000, 10000, 12000, 14000, 15000, 18000, 24000];

export function nextCommonSize(btu: number): number | null {
  return COMMON_WINDOW_SIZES.find((s) => s >= btu) ?? null;
}

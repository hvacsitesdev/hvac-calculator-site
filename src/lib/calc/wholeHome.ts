import { btuToTons } from './units';

/**
 * Whole home cooling estimate from published rules of thumb.
 * cool:  20 BTU/h per sq ft (Carrier sizing rule)
 * mixed: 25 BTU/h per sq ft (Angi AC tonnage formula)
 * hot:   30 BTU/h per sq ft (1 ton per 400 sq ft hot climate rule)
 */
export const CLIMATE_RATES = { cool: 20, mixed: 25, hot: 30 } as const;
export type Climate = keyof typeof CLIMATE_RATES;

export const STANDARD_TONS = [1.5, 2, 2.5, 3, 3.5, 4, 5] as const;
export const MAX_SINGLE_SYSTEM_TONS = 5;

export class WholeHomeError extends Error {}

export interface WholeHomeResult {
  areaSqft: number;
  rate: number;
  btu: number;
  tons: number;
  standardTons: number | null;
  belowSmallest: boolean;
  aboveLargest: boolean;
}

export function nearestStandardTons(tons: number): number | null {
  if (tons > MAX_SINGLE_SYSTEM_TONS) return null;
  let best: number = STANDARD_TONS[0];
  for (const size of STANDARD_TONS) {
    if (Math.abs(size - tons) < Math.abs(best - tons) - 1e-9) best = size;
  }
  return best;
}

export function calculateWholeHome(areaSqft: number, climate: Climate): WholeHomeResult {
  if (!Number.isFinite(areaSqft) || areaSqft <= 0) {
    throw new WholeHomeError('Enter a floor area greater than zero.');
  }
  if (!(climate in CLIMATE_RATES)) {
    throw new WholeHomeError('Choose a climate.');
  }
  const rate = CLIMATE_RATES[climate];
  const btu = areaSqft * rate;
  const tons = btuToTons(btu);
  return {
    areaSqft,
    rate,
    btu,
    tons,
    standardTons: nearestStandardTons(tons),
    belowSmallest: tons < STANDARD_TONS[0],
    aboveLargest: tons > MAX_SINGLE_SYSTEM_TONS,
  };
}

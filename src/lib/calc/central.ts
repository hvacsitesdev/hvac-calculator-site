import { nearby, type Nearby } from './load';
import { STANDARD_TONS } from './wholeHome';
import { BTU_PER_TON } from './units';

/** Nominal central AC capacities, BTU/h (1.5 to 5 tons, without the uncommon 4.5-ton size). */
export const CENTRAL_SIZES = STANDARD_TONS.map((t) => t * BTU_PER_TON);

/** Capacity codes (thousands of BTU/h) that commonly appear in residential AC model numbers. */
export const MODEL_CODES = [18, 24, 30, 36, 42, 48, 60] as const;

/** Rule-of-thumb airflow per ton of cooling: 400 nominal, 350 to 450 typical. */
export const CFM_PER_TON = { low: 350, nominal: 400, high: 450 } as const;

/** Manual S generally keeps cooling capacity within 115% of the calculated load. */
export const MANUAL_S_COOLING_LIMIT = 1.15;

export function nearbyCentralSizes(loadBtu: number): Nearby {
  return nearby(CENTRAL_SIZES, loadBtu);
}

/**
 * Finds likely capacity codes in a model number. Looks inside each run of digits for a two digit
 * code (36) or a zero padded three digit code (036). Returns every distinct code found, in order.
 * Conventions vary by manufacturer, so more than one match means the user must confirm.
 */
export function decodeModelNumber(model: string): number[] {
  const found: number[] = [];
  const groups = model.toUpperCase().match(/\d+/g) ?? [];
  const add = (n: number) => {
    if ((MODEL_CODES as readonly number[]).includes(n) && !found.includes(n)) found.push(n);
  };
  for (const g of groups) {
    for (let i = 0; i + 2 <= g.length; i++) {
      if (i + 3 <= g.length && g[i] === '0') add(Number(g.slice(i + 1, i + 3)));
      add(Number(g.slice(i, i + 2)));
    }
  }
  return found;
}

export type SystemFit = 'under' | 'close' | 'over';

export interface SystemCheck {
  fit: SystemFit;
  /** Current capacity minus the estimated load, BTU/h. */
  diff: number;
  /** Current capacity as a share of the estimated load, rounded to a whole percent. */
  percent: number;
}

/** Compares an existing system's nominal capacity with the estimated load. */
export function checkSystem(loadBtu: number, systemBtu: number): SystemCheck {
  const load = Math.round(loadBtu);
  const ratio = systemBtu / load;
  const fit: SystemFit = ratio < 1 ? 'under' : ratio <= MANUAL_S_COOLING_LIMIT + 1e-9 ? 'close' : 'over';
  return { fit, diff: systemBtu - load, percent: Math.round(ratio * 100) };
}

export interface Airflow {
  low: number;
  nominal: number;
  high: number;
}

export function airflowForBtu(btu: number): Airflow {
  const tons = btu / BTU_PER_TON;
  return {
    low: Math.round(tons * CFM_PER_TON.low),
    nominal: Math.round(tons * CFM_PER_TON.nominal),
    high: Math.round(tons * CFM_PER_TON.high),
  };
}

export const BTU_PER_TON = 12000;
export const BTU_PER_WATT = 3.412142;
export const SQFT_PER_SQM = 10.7639104;
export const FT_PER_M = 3.2808399;

export function btuToTons(btu: number): number {
  return btu / BTU_PER_TON;
}

export function tonsToBtu(tons: number): number {
  return tons * BTU_PER_TON;
}

export function btuToWatts(btu: number): number {
  return btu / BTU_PER_WATT;
}

export function wattsToBtu(watts: number): number {
  return watts * BTU_PER_WATT;
}

export function metersToFeet(m: number): number {
  return m * FT_PER_M;
}

export function sqmToSqft(sqm: number): number {
  return sqm * SQFT_PER_SQM;
}

export type EnergyUnit = 'btu' | 'tons' | 'watts' | 'kw';

export function toBtu(value: number, unit: EnergyUnit): number {
  switch (unit) {
    case 'btu':
      return value;
    case 'tons':
      return tonsToBtu(value);
    case 'watts':
      return wattsToBtu(value);
    case 'kw':
      return wattsToBtu(value * 1000);
  }
}

export function convertAll(value: number, unit: EnergyUnit) {
  const btu = toBtu(value, unit);
  const watts = btuToWatts(btu);
  return {
    btu,
    tons: btuToTons(btu),
    watts,
    kw: watts / 1000,
  };
}

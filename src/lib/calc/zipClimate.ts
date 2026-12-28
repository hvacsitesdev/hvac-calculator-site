/**
 * ZIP code to IECC climate zone. Data: ZIP codes joined to counties (zipcodes-nrviens, BSD-2-Clause)
 * and counties to IECC zones (U.S. Department of Energy county climate zone data). ZIPs with no
 * county of their own, such as PO boxes, take the zone of the nearest ZIP in the same state.
 * The file stores runs of consecutive ZIPs that share a zone: "gap.length.codeIndex" in base 36,
 * where gap counts from the end of the previous run.
 */
export interface ZipData {
  v: number;
  codes: string[];
  runs: string;
}

export type ClimateGroup = 'cool' | 'mixed' | 'hot';

export interface ZipIndex {
  starts: number[];
  ends: number[];
  code: number[];
  codes: string[];
}

export function buildIndex(data: ZipData): ZipIndex {
  const starts: number[] = [];
  const ends: number[] = [];
  const code: number[] = [];
  let prev = 0;
  for (const part of data.runs.split(',')) {
    const [gap, len, c] = part.split('.').map((x) => parseInt(x, 36));
    const s = prev + gap;
    starts.push(s);
    ends.push(s + len);
    code.push(c);
    prev = s + len;
  }
  return { starts, ends, code, codes: data.codes };
}

/** Returns the zone code (for example "3A") or null when the ZIP isn't in the data. */
export function lookupZip(index: ZipIndex, zip: string): string | null {
  if (!/^\d{5}$/.test(zip)) return null;
  const n = Number(zip);
  let lo = 0;
  let hi = index.starts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (index.starts[mid] > n) hi = mid - 1;
    else if (index.ends[mid] < n) lo = mid + 1;
    else return index.codes[index.code[mid]];
  }
  return null;
}

/** Our calculator groups: zones 1 and 2 hot, 3 and 4 mixed, 5 to 8 cool. */
export function groupForZone(zone: string): ClimateGroup {
  const n = parseInt(zone, 10);
  return n <= 2 ? 'hot' : n <= 4 ? 'mixed' : 'cool';
}

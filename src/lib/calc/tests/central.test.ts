import { describe, it, expect } from 'vitest';
import { calculateHomeLoad } from '../load';
import { decodeModelNumber, checkSystem, airflowForBtu, nearbyCentralSizes, CENTRAL_SIZES } from '../central';

const home = (o: Partial<Parameters<typeof calculateHomeLoad>[0]>) =>
  calculateHomeLoad({ areaSqft: 1600, ceilingFt: 8, climate: 'mixed', insulation: 'average', ...o });

describe('central AC sizes', () => {
  it('lists nominal sizes from 1.5 to 5 tons without 4.5', () => {
    expect(CENTRAL_SIZES).toEqual([18000, 24000, 30000, 36000, 42000, 48000, 60000]);
  });
  it('brackets a load with nearby nominal sizes', () => {
    expect(nearbyCentralSizes(36000)).toEqual({ lower: 36000, upper: 36000 });
    expect(nearbyCentralSizes(37500)).toEqual({ lower: 36000, upper: 42000 });
    expect(nearbyCentralSizes(54000)).toEqual({ lower: 48000, upper: 60000 });
    expect(nearbyCentralSizes(15000)).toEqual({ lower: null, upper: 18000 });
    expect(nearbyCentralSizes(66000)).toEqual({ lower: 60000, upper: null });
  });
});

describe('page examples', () => {
  it('1,600 sq ft, mixed climate, good insulation, 8 ft: 36,000 BTU/h, 3 tons', () => {
    const r = home({ insulation: 'good' });
    expect(Math.round(r.totalBtu)).toBe(36000);
    expect(r.tons).toBe(3);
  });
  it('an existing 4-ton system is 133% of that estimate, 12,000 BTU/h over', () => {
    expect(checkSystem(36000, 48000)).toEqual({ fit: 'over', diff: 12000, percent: 133 });
  });
  it('a 3-ton system matches it', () => {
    expect(checkSystem(36000, 36000)).toEqual({ fit: 'close', diff: 0, percent: 100 });
  });
  it('1,500 sq ft, mixed, average, 8 ft: 37,500 BTU/h; a 3-ton is 96%, 1,500 under', () => {
    const r = home({ areaSqft: 1500 });
    expect(Math.round(r.totalBtu)).toBe(37500);
    expect(checkSystem(r.totalBtu, 36000)).toEqual({ fit: 'under', diff: -1500, percent: 96 });
    expect(checkSystem(r.totalBtu, 42000)).toEqual({ fit: 'close', diff: 4500, percent: 112 });
  });
  it('1,800 sq ft, hot, average, 8 ft: 54,000 BTU/h, 4.5 tons; a 5-ton is 111%', () => {
    const r = home({ areaSqft: 1800, climate: 'hot' });
    expect(Math.round(r.totalBtu)).toBe(54000);
    expect(r.tons).toBe(4.5);
    expect(checkSystem(r.totalBtu, 60000).percent).toBe(111);
  });
  it('a 9-foot ceiling raises 36,000 to 38,250 BTU/h', () => {
    expect(Math.round(home({ insulation: 'good', ceilingFt: 9 }).totalBtu)).toBe(38250);
  });
  it('treats exactly 115% as close and anything above as over', () => {
    expect(checkSystem(40000, 46000).fit).toBe('close');
    expect(checkSystem(40000, 46001).fit).toBe('over');
  });
});

describe('airflow', () => {
  it('uses 350, 400, and 450 CFM per ton', () => {
    expect(airflowForBtu(36000)).toEqual({ low: 1050, nominal: 1200, high: 1350 });
    expect(airflowForBtu(48000)).toEqual({ low: 1400, nominal: 1600, high: 1800 });
    expect(airflowForBtu(30000)).toEqual({ low: 875, nominal: 1000, high: 1125 });
  });
});

describe('model number decoding', () => {
  it('finds a two digit code', () => {
    expect(decodeModelNumber('XC36-A1B2')).toEqual([36]);
    expect(decodeModelNumber('RA1436AJ1NA')).toEqual([36]);
  });
  it('finds a zero padded code', () => {
    expect(decodeModelNumber('13HPX-048')).toEqual([48]);
    expect(decodeModelNumber('56BAB0042000A0')).toEqual([42]);
    expect(decodeModelNumber('gsx140601')).toEqual([60]);
  });
  it('returns every candidate when more than one code appears', () => {
    expect(decodeModelNumber('24ACC636A003')).toEqual([24, 36]);
  });
  it('returns nothing when no code appears', () => {
    expect(decodeModelNumber('ABC-1157')).toEqual([]);
    expect(decodeModelNumber('')).toEqual([]);
  });
});

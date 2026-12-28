import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildIndex, lookupZip, groupForZone, type ZipData } from '../zipClimate';

const data = JSON.parse(readFileSync(new URL('../../../../public/data/zip-climate.json', import.meta.url), 'utf8')) as ZipData;
const idx = buildIndex(data);
const z = (zip: string) => lookupZip(idx, zip);

describe('ZIP lookup matches the cities named on our climate options', () => {
  it.each([
    ['60601', 'Chicago', '5A', 'cool'],
    ['80202', 'Denver', '5B', 'cool'],
    ['02108', 'Boston', '5A', 'cool'],
    ['55401', 'Minneapolis', '6A', 'cool'],
    ['30303', 'Atlanta', '3A', 'mixed'],
    ['75201', 'Dallas', '3A', 'mixed'],
    ['37201', 'Nashville', '4A', 'mixed'],
    ['20001', 'Washington, DC', '4A', 'mixed'],
    ['33130', 'Miami', '1A', 'hot'],
    ['77002', 'Houston', '2A', 'hot'],
    ['70112', 'New Orleans', '2A', 'hot'],
    ['85004', 'Phoenix', '2B', 'hot'],
  ])('%s (%s) is zone %s, %s', (zip, _city, zone, group) => {
    expect(z(zip)).toBe(zone);
    expect(groupForZone(zone)).toBe(group);
  });
  it('covers Alaska and Hawaii', () => {
    expect(groupForZone(z('99501')!)).toBe('cool');
    expect(groupForZone(z('96813')!)).toBe('hot');
  });
  it('fills a PO box ZIP from its town', () => {
    expect(z('85001')).toBe('2B');
  });
  it('returns null for bad or unknown input', () => {
    expect(z('00000')).toBeNull();
    expect(z('1234')).toBeNull();
    expect(z('abcde')).toBeNull();
    expect(z('09001')).toBeNull();
  });
});

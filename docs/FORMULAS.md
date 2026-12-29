# Formulas and sources

Every live calculator is listed here with its formula, source and test file.

## Homepage AC Tonnage Calculator (`src/lib/calc/load.ts`)

Every result lists each step with its source tag: ENERGY STAR, Rule of thumb, Watts to BTU or Estimate.

Whole home mode:
1. Floor area × climate rate (cool 20, mixed 25, hot 30 BTU/h per sq ft, see `wholeHome.ts`).
2. Insulation: good × 0.9, average × 1.0, poor × 1.1. Site estimate.
3. Ceiling height factor: 1 + 0.5 × (height ÷ 8 − 1). Site estimate: wall area and air leakage grow with height, floor and roof do not, so half the extra volume is counted. Allowed range 7 to 20 ft.
4. Tons = BTU/h ÷ 12,000; reference size = nearest of 1.5, 2, 2.5, 3, 3.5, 4, 5 tons.

Single room mode:
1. ENERGY STAR chart capacity for the floor area (same chart as the AC Size Calculator).
2. Climate factor: whole home rate ÷ mixed rate (cool 0.8, mixed 1.0, hot 1.2). Site estimate.
3. Insulation (as above), attic or roof directly above × 1.1, ceiling height factor (as above). Site estimates.
4. Sun: shaded × 0.9, very sunny × 1.1. ENERGY STAR.
5. Add 600 BTU/h per person above two and 4,000 BTU/h for a kitchen. ENERGY STAR.
6. Electronics: running watts × 3.412142 BTU/h (NIST). Typical watts used for counts: TV 100, computer 150, game console 150, mini fridge 100. Users can add their own watts.
7. Reference sizes: window or portable unit = smallest of 5,000, 6,000, 8,000, 10,000, 12,000, 14,000, 15,000, 18,000, 24,000 BTU/h at or above the load. Ductless mini split = smallest of 9,000, 12,000, 15,000, 18,000, 24,000, 30,000, 36,000 BTU/h at or above the load (most brands start at 9,000).

Climate bands map to IECC climate zones: hot = zones 1 and 2, mixed = zones 3 and 4, cool = zones 5 to 8.

Tests: `src/lib/calc/tests/load.test.ts`.

## Window AC Size Calculator (`/window-ac-size-calculator/`, `src/lib/calc/load.ts`)

1. Room load: `calculateRoomLoad`, the same engine as the homepage single-room mode (ENERGY STAR chart, ENERGY STAR adjustments, labelled site estimates, electronics at 3.412142 BTU/h per watt).
2. Nearby sizes: `nearbyWindowSizes` returns the largest of 5,000, 6,000, 7,000, 8,000, 9,000, 10,000, 12,000, 14,000, 15,000, 18,000 and 24,000 BTU/h at or below the load and the smallest at or above it. They are shopping references, not a recommendation. Above 24,000 BTU/h there is no upper size.
3. Typical electrical requirements: `windowPlug` uses the upper nearby size: 5,000 to 10,000 BTU/h many models use 115 volts; 12,000 to 15,000 BTU/h both 115-volt and 230-volt models exist; 18,000 BTU/h and up many models need 208/230 volts (retailer listings for 18,000 to 24,000 BTU units state a special 230V outlet is required).
4. The old `/ac-size-calculator/` URL redirects here (301, `public/_redirects`).

Tests: `src/lib/calc/tests/window.test.ts` checks the nearby sizes, the electrical bands and every example number written on the page.

## AC Size Calculator (engine kept in `acSize.ts`; the page was replaced by the Window AC Size Calculator) (`src/lib/calc/acSize.ts`)

Source: ENERGY STAR, Room Air Conditioners, https://www.energystar.gov/products/room_air_conditioners (checked December 17, 2026).

1. Floor area in sq ft picks a row in the ENERGY STAR chart (100 to 2,500 sq ft, 5,000 to 34,000 BTU/h). Each row covers "min up to max"; the upper value belongs to the next row, except 2,500 sq ft.
2. Heavily shaded: chart capacity × 0.9. Very sunny: chart capacity × 1.1.
3. Add 600 BTU/h for each regular occupant above two.
4. Kitchen: add 4,000 BTU/h.
5. Tons = BTU/h ÷ 12,000.

Site choices, not from ENERGY STAR:

- The sun factor applies to the chart value only, then people and kitchen are added. ENERGY STAR does not state an order.
- Areas under 100 sq ft get the smallest row, 5,000 BTU/h.
- Areas over 2,500 sq ft return an error pointing to whole house sizing.
- The chart assumes an 8 ft ceiling; higher ceilings show a note, not a change in the number.
- The "closest common size" uses typical window unit sizes: 5,000, 6,000, 8,000, 10,000, 12,000, 14,000, 15,000, 18,000 and 24,000 BTU/h.

## BTU to Tons Converter (`src/lib/calc/units.ts`)

- 1 ton of refrigeration = 12,000 BTU/h.
- 1 BTU (IT)/h = 0.2930711 W, so 1 W = 3.412142 BTU/h. Source: NIST conversion factor tables, https://www.nist.gov/node/777661.
- 1 m = 3.2808399 ft; 1 sq m = 10.7639104 sq ft.

## Tests

`src/lib/calc/tests/calc.test.ts` covers every chart boundary, each adjustment, the worked example on the page, invalid inputs and the unit factors. Run `npm test`.

## Mini split size calculator (/mini-split-size-calculator/)

- Room load: same `calculateRoomLoad` engine as the window page.
- Indoor head sizes (`MINI_SPLIT_SIZES`): 6,000, 9,000, 12,000, 15,000, 18,000, 24,000, 30,000, 36,000 BTU/h. `nearbyHeadSizes` returns the largest size at or below the load and the smallest at or above it.
- Multi-zone (`calculateZones`): sums the room loads; `headSum` adds the next head size up for each room; `nearbyOutdoorSizes` brackets the total against 18,000 to 48,000 BTU/h outdoor units.
- Combination tables decide the final match. Example on the page: LG Multi F accepts connected indoor capacity from 40% to 133% of outdoor nominal capacity.
- Cold climate note: ENERGY STAR cold-climate heat pumps keep at least 70% of 47°F heating capacity at 5°F (`COLD_CLIMATE_CAPACITY_RATIO`).
- Metric ceilings are rounded to 0.1 ft after conversion so 2.44 m reads as 8.0 ft (applies to all room calculators).
- Every number in the page copy is checked in `src/lib/calc/tests/miniSplit.test.ts`.

## Portable AC size calculator (/portable-ac-size-calculator/)

- Room load: same `calculateRoomLoad` engine as the window and mini split pages.
- Compare the load with the unit's SACC rating (DOE test procedure, 10 CFR 430 Appendix CC), not the ASHRAE number.
- `saccTarget`: the load rounded up to the next 100 BTU/h, shown as the minimum SACC.
- `nearbyPortableSacc`: brackets the load against common ratings 5,000 to 12,000 BTU/h; `PORTABLE_MAX_SACC` = 12,000 (largest found: Midea Duo, Whynter ARC-1230WN, Danby inverter).
- `checkSacc`: optional unit check, returns spare or missing BTU/h.
- No single-hose penalty: the SACC test already accounts for infiltration air.
- Page numbers are checked in `src/lib/calc/tests/portable.test.ts`.

## Central AC Size Calculator

- Load: same as whole-home mode (`calculateHomeLoad`): area × climate rate (20/25/30), × insulation (0.9/1/1.1), × ceiling factor `1 + 0.5 × (h/8 − 1)`.
- Nominal sizes (`CENTRAL_SIZES`): 18,000, 24,000, 30,000, 36,000, 42,000, 48,000, 60,000 BTU/h (no 4.5 tons).
- Model number (`decodeModelNumber`): inside each digit run, a 2-digit code or a zero-padded 3-digit code from 18, 24, 30, 36, 42, 48, 60. Every distinct match is returned; more than one asks the user to confirm.
- Size check (`checkSystem`): ratio = system ÷ round(load). Under 1.0 = under; up to 1.15 (Manual S cooling limit) = close; above = over.
- Airflow (`airflowForBtu`): tons × 350 / 400 / 450 CFM.
- Page examples (tested): 1,600 sq ft mixed good 8 ft = 36,000 (3 tons); 4-ton = 133%, +12,000; 9 ft = 38,250; 1,500 mixed average = 37,500, 3-ton 96% (−1,500), 3.5-ton 112%; 1,800 hot average = 54,000 (4.5 tons), 5-ton 111%.

## Garage AC Size Calculator

- Base: ENERGY STAR room chart by floor area (higher row at boundaries).
- Steps: climate (0.8/1/1.2) × construction (finished 1.0, partial 1.3, bare 1.6; site assumption) × detached 1.1 (site assumption) × ceiling `1 + 0.5 × (h/8 − 1)` × sun (0.9/1/1.1, ENERGY STAR); then + 600 per person past two + watts × 3.412.
- Finished what-if: same steps with construction 1.0.
- Presets: 1-car 12×22 (264 sq ft), 2-car 20×20 (400), 3-car 32×22 (704).
- Nearby sizes: window ladder and mini split heads (shopping references). Portable flag above 12,000 BTU/h. Typical electrical label: ≤12,000 → "Often 115 V"; ≤15,000 → "115 V or 208/230 V"; above → "Usually 208/230 V".
- Page examples (tested): bare 2-car mixed sunny 17,600 / finished 11,000; hot 21,120 / 13,200; partial 14,300; workshop (3 people, 1,500 W) 23,318; 10 ft ceiling average sun 18,000; bare 1-car 11,200 / 7,000; bare detached 3-car 31,680 / 19,800; chart rows 7,000/9,100/11,200, 10,000/13,000/16,000, 18,000/23,400/28,800.

## Mobile Home AC Size Calculator (`src/lib/calc/mobileHome.ts`)

- Area: width × length (listed size by default).
- Base: area × climate rate (cool 18, mixed 21, hot 24 BTU/h per sq ft; site assumption set against Filterbuy, PickHVAC, HVACDirect, MHRA ranges).
- Steps: year built (pre-1976 1.3, 1976-1993 1.15, 1994+ 1.0, ENERGY STAR 0.9; site assumption) × ceiling (flat 1.0, vaulted 1.1) × sun (0.9/1/1.1, ENERGY STAR).
- Sizes: nearbyCentralSizes (1.5 to 5 tons, no 4.5); airflow 400 CFM/ton.
- Duct check vs Comfort Cooling Certificate rating: limit = largest size ≤ rating; flags load over rating and next size up over rating.
- Current unit: checkSystem (115% Manual S cooling limit).
- Page examples (tested): 16x80 mixed 26,880 (2.24 t, 2 or 2.5); hot 30,720; 14x70 1976-1993 hot full sun 29,753; 28x60 ENERGY STAR mixed 31,752; 16x80 pre-1976 34,944; vaulted 29,568; 28x76 hot 51,072 vs 36,000 ducts; 3-ton on 26,880 = 134%; 2.5 tons = 1,000 CFM; 1,200 sq ft = 21,600 / 25,200 / 28,800; chart rows.

## RV AC Size Calculator (`src/lib/calc/rv.ts`)

- Area: inside length × width + slides × slide floor (entered length × depth, or 30 sq ft default; site assumption).
- Base: area × camping rate (mild 40, warm 50, hot 60, desert 70 BTU/h per sq ft; site assumption).
- Steps: insulation (four-season 0.85, standard 1.0, thin 1.15; site assumption) × sun (0.9/1/1.1, ENERGY STAR); then + 600 per person past two (ENERGY STAR).
- Setup: smallest of 11,000 / 13,500 / 15,000 at or above the rounded load; above 15,000 the smallest pair of 13,500+13,500, 15,000+13,500, 15,000+15,000; above 30,000 "three or more". Loads up to 16,500 get a "one unit may keep up" note. Single units with under 5% headroom get a near-capacity note. Loads below 11,000 show "11,000 BTU/h or smaller" with a variable-speed / lower capacity note. Headline rounds to the nearest 100.
- Power: outlet 1,800 W, 30 A 3,600 W, 50 A 12,000 W. One unit: 30 A and 50 A ok, outlet and generator need a soft start. Two units: 50 A ok, 30 A needs soft starts, outlet no, generator check.
- Presets (inside ft): travel trailer 26×8, fifth wheel 32×8 + 2 slides, toy hauler 22×8 + 1, Class A 33×8 + 2, Class C 22×7.5 + 1, Class B 16×6.
- Page examples (tested): 26×8 hot full sun 4 people 14,928 → 15,000; warm 12,640 → 13,500; shaded 12,432; fifth wheel 316 sq ft 22,056 → two 13,500; Class B 6,336; thin desert 19,618; each slide hot full sun +1,980; chart rows at 8 ft wide, standard, partial sun, 2 people; 30 sq ft slide in hot = 1,800 before adjustments; two 12×3 slides = 280 sq ft.

## ZIP code climate lookup

- Data: `public/data/zip-climate.json` (about 5.6 KB gzipped), built from zipcodes-nrviens (ZIP → county FIPS, BSD-2-Clause) and DOE county IECC zones. Renamed counties mapped (46113 → 46102, 02270 → 02158). ZIPs with no county take the nearest matched ZIP's zone in the same state (within ~0.5°). Military and territory ZIPs are left out.
- Encoding: runs of consecutive ZIPs with the same zone, split at gaps over 60; `gap.length.codeIndex` in base 36.
- Group: zones 1–2 hot, 3–4 mixed, 5–8 cool (`groupForZone`). Tested on each city named in the climate options.

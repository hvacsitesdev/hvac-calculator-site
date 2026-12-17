# Formulas and sources

Every live calculator is listed here with its formula, source and test file.

## AC Size Calculator (`src/lib/calc/acSize.ts`)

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

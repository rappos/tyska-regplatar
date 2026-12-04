import test from 'node:test';
import assert from 'node:assert/strict';
import { PLATES } from '../data/plates';
import {
  searchPlates,
  filterPlatePool,
  sortPlatesBy,
  getAvailableIndexLetters,
  groupPlatesByState,
  pushRecentSearch,
  buildGoogleMapsUrl,
} from './plateSearch';

test('dataset contains at least 250 unique German license plate codes with valid schema', () => {
  assert.ok(PLATES.length >= 250, `Expected >= 250 codes, got ${PLATES.length}`);

  const seenCodes = new Set<string>();
  const validTypes = new Set([
    'Stadtkreis',
    'Landkreis',
    'Specialskylt',
    'Historisk / Återinförd',
  ]);

  for (const plate of PLATES) {
    assert.ok(plate.code.length > 0, 'Code must be non-empty');
    assert.ok(!seenCodes.has(plate.code), `Duplicate code found: ${plate.code}`);
    seenCodes.add(plate.code);

    assert.ok(plate.city.length > 0, `City missing for ${plate.code}`);
    assert.ok(plate.origin.length > 0, `Origin missing for ${plate.code}`);
    assert.ok(plate.state.length > 0, `State missing for ${plate.code}`);
    assert.ok(validTypes.has(plate.type), `Invalid type "${plate.type}" for ${plate.code}`);
    assert.equal(typeof plate.isSpecial, 'boolean');
  }
});

test('dataset includes all required major cities, capitals, Landkreise, Altkennzeichen, and special codes', () => {
  const codeSet = new Set(PLATES.map((p) => p.code));
  const required = [
    'B', 'HH', 'M', 'K', 'F', 'S', 'D', 'DO', 'E', 'HB', 'H', 'DD', 'L', 'N',
    'DU', 'BO', 'W', 'BI', 'MA', 'KA', 'MS', 'WI', 'KI', 'HL', 'HRO', 'MD', 'EF', 'P', 'SN',
    'FL', 'SL', 'RÜG', 'OAL', 'GAP', 'BGL', 'LOS', 'MOL', 'BAR', 'OHV', 'PM', 'TF',
    'Y', 'BD', 'BP', 'THW', 'X',
  ];

  for (const code of required) {
    assert.ok(codeSet.has(code), `Missing required code: ${code}`);
  }
});

test('dataset covers all 16 German Bundesländer plus Federal special codes', () => {
  const states = new Set(PLATES.map((p) => p.state));
  const expectedStates = [
    'Baden-Württemberg', 'Bayern', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg',
    'Hessen', 'Mecklenburg-Vorpommern', 'Niedersachsen', 'Nordrhein-Westfalen',
    'Rheinland-Pfalz', 'Saarland', 'Sachsen', 'Sachsen-Anhalt', 'Schleswig-Holstein',
    'Thüringen', 'Federal',
  ];

  for (const st of expectedStates) {
    assert.ok(states.has(st), `Missing state: ${st}`);
  }
});

test('strict relevance ranking puts exact code match "B" (Berlin) at index 0 followed by B-prefix codes', () => {
  const results = searchPlates(PLATES, 'B', true);
  assert.ok(results.length > 10);
  assert.equal(results[0].code, 'B');
  assert.equal(results[0].city, 'Berlin');
  // Next items should start with B before cities starting with B that have non-B codes
  assert.ok(results[1].code.startsWith('B'));
  assert.ok(results[2].code.startsWith('B'));
});

test('diacritic-tolerant search matches Lübeck, München, and RÜG without umlauts', () => {
  const lubeck = searchPlates(PLATES, 'Lubeck', true);
  assert.equal(lubeck[0]?.code, 'HL');

  const munchen = searchPlates(PLATES, 'Munchen', true);
  assert.equal(munchen[0]?.code, 'M');

  const rug = searchPlates(PLATES, 'RUG', true);
  assert.equal(rug[0]?.code, 'RÜG');
});

test('special & historic filter excludes Y, BD, BP, THW, X, and Altkennzeichen when unchecked', () => {
  const standardOnly = filterPlatePool(PLATES, false);
  const codes = new Set(standardOnly.map((p) => p.code));
  assert.equal(codes.has('Y'), false);
  assert.equal(codes.has('BD'), false);
  assert.equal(codes.has('BP'), false);
  assert.equal(codes.has('THW'), false);
  assert.equal(codes.has('X'), false);
  assert.equal(codes.has('RÜG'), false);
  assert.equal(codes.has('HL'), true);
  assert.equal(codes.has('B'), true);
});

test('sorting and A–Ö index extraction work cleanly for codes and cities', () => {
  const byCode = sortPlatesBy(PLATES, 'code');
  assert.equal(byCode[0].code, '0');
  const codeLetters = getAvailableIndexLetters(byCode, 'code');
  assert.ok(codeLetters.includes('A'));
  assert.ok(codeLetters.includes('H'));
  assert.ok(codeLetters.includes('Ö'));

  const byCity = sortPlatesBy(PLATES, 'city');
  assert.equal(byCity[0].city, 'Aachen');
});

test('groupPlatesByState puts all 16 states alphabetically and Federal special codes last', () => {
  const groups = groupPlatesByState(PLATES);
  assert.equal(groups.length, 17);
  assert.equal(groups[0].state, 'Baden-Württemberg');
  assert.equal(groups[groups.length - 1].state, 'Federal');
  assert.equal(groups[groups.length - 1].displayLabel, 'Specialskyltar (Federala)');
});

test('pushRecentSearch prepends, deduplicates, and caps at 6 items', () => {
  let recent = ['HL', 'M', 'B', 'HH'];
  recent = pushRecentSearch(recent, 'K');
  assert.deepEqual(recent, ['K', 'HL', 'M', 'B', 'HH']);
  recent = pushRecentSearch(recent, 'F');
  assert.deepEqual(recent, ['F', 'K', 'HL', 'M', 'B', 'HH']);
  recent = pushRecentSearch(recent, 'S');
  assert.deepEqual(recent, ['S', 'F', 'K', 'HL', 'M', 'B']);
  // Deduplicate existing entry moves it to front
  recent = pushRecentSearch(recent, 'HL');
  assert.deepEqual(recent, ['HL', 'S', 'F', 'K', 'M', 'B']);
});

test('buildGoogleMapsUrl generates valid Google Maps search URL', () => {
  const hl = PLATES.find((p) => p.code === 'HL')!;
  const url = buildGoogleMapsUrl(hl);
  assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.ok(url.includes('L%C3%BCbeck'));
});

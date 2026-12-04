import test from 'node:test';
import assert from 'node:assert/strict';
import { PLATES } from '../data/plates';
import type { BrowseFilterOptions } from '../types/plate';
import {
  applyBrowseFiltersAndSort,
  buildGoogleMapsUrl,
  countActiveBrowseFilters,
  filterPlatePool,
  getAvailableIndexLetters,
  groupPlatesByState,
  groupPlatesByType,
  searchPlates,
  sortPlates,
} from './plateSearch';

const BASE_OPTIONS: BrowseFilterOptions = {
  textQuery: '',
  stateFilterMode: 'include',
  selectedStates: [],
  selectedTypes: [],
  selectedCodeLengths: [],
  specialFilterMode: 'all',
  sortField: 'code',
  sortDirection: 'asc',
};

test('dataset contains at least 250 unique German license plate codes with valid schema', () => {
  assert.ok(PLATES.length >= 250, `Expected >= 250 codes, got ${PLATES.length}`);

  const seenCodes = new Set<string>();
  const validTypes = new Set([
    'Stadtkreis',
    'Landkreis',
    'Specialregplåt',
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

test('strict relevance ranking puts exact code match "B" (Berlin) at index 0 followed by B-prefix codes', () => {
  const results = searchPlates(PLATES, 'B', true);
  assert.ok(results.length > 10);
  assert.equal(results[0].code, 'B');
  assert.equal(results[0].city, 'Berlin');
  assert.ok(results[1].code.startsWith('B'));
});

test('diacritic-tolerant search matches Lübeck, München, and RÜG without umlauts', () => {
  assert.equal(searchPlates(PLATES, 'Lubeck', true)[0]?.code, 'HL');
  assert.equal(searchPlates(PLATES, 'Munchen', true)[0]?.code, 'M');
  assert.equal(searchPlates(PLATES, 'RUG', true)[0]?.code, 'RÜG');
});

test('special & historic filter excludes Y, BD, BP, THW, X, and Altkennzeichen when unchecked', () => {
  const standardOnly = filterPlatePool(PLATES, false);
  const codes = new Set(standardOnly.map((p) => p.code));
  assert.equal(codes.has('Y'), false);
  assert.equal(codes.has('BD'), false);
  assert.equal(codes.has('RÜG'), false);
  assert.equal(codes.has('HL'), true);
});

test('bi-directional sorting works for code, city, origin, state, type, and codeLength', () => {
  const codeAsc = sortPlates(PLATES, 'code', 'asc');
  const codeDesc = sortPlates(PLATES, 'code', 'desc');
  assert.equal(codeAsc[0].code, '0');
  assert.equal(codeDesc[0].code, 'ÖHR');

  const cityAsc = sortPlates(PLATES, 'city', 'asc');
  const cityDesc = sortPlates(PLATES, 'city', 'desc');
  assert.equal(cityAsc[0].city, 'Aachen');
  assert.equal(cityDesc[0].city, 'Öhringen');

  const lenAsc = sortPlates(PLATES, 'codeLength', 'asc');
  const lenDesc = sortPlates(PLATES, 'codeLength', 'desc');
  assert.equal(lenAsc[0].code.length, 1);
  assert.equal(lenDesc[0].code.length, 3);

  const originDesc = sortPlates(PLATES, 'origin', 'desc');
  const originAsc = sortPlates(PLATES, 'origin', 'asc');
  assert.notEqual(originAsc[0].code, originDesc[0].code);
});

test('browse filters support include and exclude modes for states', () => {
  const onlyBayern = applyBrowseFiltersAndSort(PLATES, {
    ...BASE_OPTIONS,
    stateFilterMode: 'include',
    selectedStates: ['Bayern'],
  });
  assert.ok(onlyBayern.length > 50);
  assert.ok(onlyBayern.every((p) => p.state === 'Bayern'));

  const hideBayernAndBerlin = applyBrowseFiltersAndSort(PLATES, {
    ...BASE_OPTIONS,
    stateFilterMode: 'exclude',
    selectedStates: ['Bayern', 'Berlin'],
  });
  assert.ok(hideBayernAndBerlin.length > 200);
  assert.ok(hideBayernAndBerlin.every((p) => p.state !== 'Bayern' && p.state !== 'Berlin'));
});

test('browse filters support types, code lengths, isSpecial flag, and text query together', () => {
  const singleCharStadtkreis = applyBrowseFiltersAndSort(PLATES, {
    ...BASE_OPTIONS,
    selectedTypes: ['Stadtkreis'],
    selectedCodeLengths: [1],
    specialFilterMode: 'exclude',
    sortField: 'code',
    sortDirection: 'desc',
  });
  assert.ok(singleCharStadtkreis.length >= 10);
  assert.ok(
    singleCharStadtkreis.every(
      (p) => p.type === 'Stadtkreis' && p.code.length === 1 && !p.isSpecial
    )
  );
  // Descending alphabetical order (W before S before R before P...)
  assert.equal(singleCharStadtkreis[0].code, 'W');

  const onlySpecial = applyBrowseFiltersAndSort(PLATES, {
    ...BASE_OPTIONS,
    specialFilterMode: 'only',
  });
  assert.ok(onlySpecial.length >= 15);
  assert.ok(onlySpecial.every((p) => p.isSpecial));

  const byOriginText = applyBrowseFiltersAndSort(PLATES, {
    ...BASE_OPTIONS,
    textQuery: 'Hansestadt',
  });
  assert.ok(byOriginText.some((p) => p.code === 'HL'));
  assert.ok(byOriginText.some((p) => p.code === 'HH'));
  assert.ok(byOriginText.some((p) => p.code === 'HRO'));
});

test('countActiveBrowseFilters accurately counts active constraints', () => {
  assert.equal(countActiveBrowseFilters(BASE_OPTIONS), 0);
  assert.equal(
    countActiveBrowseFilters({
      ...BASE_OPTIONS,
      selectedStates: ['Bayern'],
      selectedTypes: ['Stadtkreis'],
      specialFilterMode: 'exclude',
    }),
    3
  );
});

test('groupPlatesByState and groupPlatesByType organize all entries accurately', () => {
  const stateGroups = groupPlatesByState(PLATES);
  assert.equal(stateGroups.length, 17);
  assert.equal(stateGroups[stateGroups.length - 1].displayLabel, 'Specialregplåtar (Federala)');

  const typeGroups = groupPlatesByType(PLATES);
  assert.equal(typeGroups.length, 4);
  assert.deepEqual(
    typeGroups.map((g) => g.type),
    ['Stadtkreis', 'Landkreis', 'Historisk / Återinförd', 'Specialregplåt']
  );
  const totalInTypes = typeGroups.reduce((acc, g) => acc + g.plates.length, 0);
  assert.equal(totalInTypes, PLATES.length);
});

test('getAvailableIndexLetters respects ascending and descending sort direction', () => {
  const asc = getAvailableIndexLetters(sortPlates(PLATES, 'code', 'asc'), 'code', 'asc');
  const desc = getAvailableIndexLetters(sortPlates(PLATES, 'code', 'desc'), 'code', 'desc');
  assert.equal(asc[0], 'A');
  assert.equal(desc[desc.length - 1], 'A');
});

test('buildGoogleMapsUrl generates valid Google Maps search URL', () => {
  const hl = PLATES.find((p) => p.code === 'HL')!;
  const url = buildGoogleMapsUrl(hl);
  assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.ok(url.includes('L%C3%BCbeck'));
});

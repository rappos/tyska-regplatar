import type {
  BrowseFilterOptions,
  LicensePlate,
  PlateType,
  SortDirection,
  SortField,
} from '../types/plate';

export const ALL_PLATE_TYPES: PlateType[] = [
  'Stadtkreis',
  'Landkreis',
  'Historisk / Återinförd',
  'Specialregplåt',
];

export const PLATE_TYPE_DESCRIPTIONS: Record<PlateType, string> = {
  Stadtkreis: 'Kretsfria städer med egen förvaltning och egna regplåtar.',
  Landkreis: 'Regionala distrikt och landsbygdskretsar i Tysklands förbundsländer.',
  'Historisk / Återinförd':
    'Tidigare avskaffade regplåtar (Altkennzeichen) som har återinförts lokalt.',
  Specialregplåt:
    'Icke-regionala myndighets-, militär-, polis-, diplomat- och delstatsregplåtar.',
};

/**
 * Strip diacritics/umlauts for forgiving fallback search (e.g. "Lubeck" -> "lubeck", "Munchen" -> "munchen").
 */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .trim();
}

/**
 * Filter pool based on whether special and historic/reintroduced codes are included.
 */
export function filterPlatePool(
  plates: readonly LicensePlate[],
  includeSpecialAndHistoric: boolean
): LicensePlate[] {
  if (includeSpecialAndHistoric) {
    return [...plates];
  }
  return plates.filter(
    (p) => !p.isSpecial && p.type !== 'Specialregplåt' && p.type !== 'Historisk / Återinförd'
  );
}

/**
 * Strict relevance ranking:
 * 1: Exact code match (case-insensitive, exact diacritics first, then normalized)
 * 2: Code starts with query
 * 3: City starts with query
 * 4: Code contains query
 * 5: City, origin, or state contains query
 */
export function scorePlateMatch(plate: LicensePlate, rawQuery: string): number {
  const q = rawQuery.trim();
  if (!q) return 100;

  const upperQ = q.toUpperCase();
  const lowerQ = q.toLowerCase();
  const normQ = normalizeText(q);

  const codeUpper = plate.code.toUpperCase();
  const codeNorm = normalizeText(plate.code);
  const cityLower = plate.city.toLowerCase();
  const cityNorm = normalizeText(plate.city);
  const originLower = plate.origin.toLowerCase();
  const originNorm = normalizeText(plate.origin);
  const stateLower = plate.state.toLowerCase();
  const stateNorm = normalizeText(plate.state);

  if (codeUpper === upperQ) return 1;
  if (codeNorm === normQ) return 1.5;

  if (codeUpper.startsWith(upperQ)) return 2;
  if (codeNorm.startsWith(normQ)) return 2.5;

  if (cityLower.startsWith(lowerQ)) return 3;
  if (cityNorm.startsWith(normQ)) return 3.5;

  if (codeUpper.includes(upperQ) || codeNorm.includes(normQ)) return 4;

  if (
    cityLower.includes(lowerQ) ||
    cityNorm.includes(normQ) ||
    originLower.includes(lowerQ) ||
    originNorm.includes(normQ) ||
    stateLower.includes(lowerQ) ||
    stateNorm.includes(normQ)
  ) {
    return 5;
  }

  return 999;
}

/**
 * Search and sort license plates by strict relevance.
 */
export function searchPlates(
  plates: readonly LicensePlate[],
  query: string,
  includeSpecialAndHistoric: boolean
): LicensePlate[] {
  const pool = filterPlatePool(plates, includeSpecialAndHistoric);
  const trimmed = query.trim();
  if (!trimmed) {
    return pool;
  }

  return pool
    .map((item) => ({ item, score: scorePlateMatch(item, trimmed) }))
    .filter((entry) => entry.score < 999)
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (a.score <= 2.5 && a.item.code.length !== b.item.code.length) {
        return a.item.code.length - b.item.code.length;
      }
      return a.item.code.localeCompare(b.item.code, 'sv');
    })
    .map((entry) => entry.item);
}

/**
 * Compare two plates by any supported SortField and SortDirection.
 */
export function sortPlates(
  plates: readonly LicensePlate[],
  field: SortField,
  direction: SortDirection = 'asc'
): LicensePlate[] {
  const factor = direction === 'asc' ? 1 : -1;
  return [...plates].sort((a, b) => {
    let cmp = 0;
    if (field === 'codeLength') {
      cmp = a.code.length - b.code.length;
    } else if (field === 'state') {
      const stateA = a.state === 'Federal' ? 'Specialregplåtar (Federala)' : a.state;
      const stateB = b.state === 'Federal' ? 'Specialregplåtar (Federala)' : b.state;
      cmp = stateA.localeCompare(stateB, 'sv');
    } else {
      cmp = a[field].localeCompare(b[field], 'sv');
    }

    if (cmp !== 0) return cmp * factor;
    return a.code.localeCompare(b.code, 'sv') * factor;
  });
}

/**
 * Apply multi-dimensional filtering (text, states include/exclude, types, code lengths, isSpecial)
 * and bi-directional sorting across every data property of LicensePlate.
 */
export function applyBrowseFiltersAndSort(
  plates: readonly LicensePlate[],
  options: BrowseFilterOptions
): LicensePlate[] {
  const {
    textQuery,
    stateFilterMode,
    selectedStates,
    selectedTypes,
    selectedCodeLengths,
    specialFilterMode,
    sortField,
    sortDirection,
  } = options;

  const trimmedQuery = textQuery.trim();
  const normQuery = trimmedQuery ? normalizeText(trimmedQuery) : '';
  const stateSet = new Set(selectedStates);
  const typeSet = new Set(selectedTypes);
  const lengthSet = new Set(selectedCodeLengths);

  const filtered = plates.filter((plate) => {
    // 1. Text filter across code, city, origin, state, type
    if (normQuery) {
      const hay =
        normalizeText(plate.code) +
        ' ' +
        normalizeText(plate.city) +
        ' ' +
        normalizeText(plate.origin) +
        ' ' +
        normalizeText(plate.state) +
        ' ' +
        normalizeText(plate.type);
      if (!hay.includes(normQuery)) {
        return false;
      }
    }

    // 2. State filter (include only selected states OR exclude selected states)
    if (stateSet.size > 0) {
      const inSet = stateSet.has(plate.state);
      if (stateFilterMode === 'include' && !inSet) return false;
      if (stateFilterMode === 'exclude' && inSet) return false;
    }

    // 3. Type filter
    if (typeSet.size > 0 && !typeSet.has(plate.type)) {
      return false;
    }

    // 4. Code length filter (1, 2, or 3 characters)
    if (lengthSet.size > 0 && !lengthSet.has(plate.code.length)) {
      return false;
    }

    // 5. Special flag filter (isSpecial)
    if (specialFilterMode === 'only' && !plate.isSpecial) {
      return false;
    }
    if (specialFilterMode === 'exclude' && plate.isSpecial) {
      return false;
    }

    return true;
  });

  return sortPlates(filtered, sortField, sortDirection);
}

/**
 * Count how many active filter constraints are currently applied in BrowseFilterOptions.
 */
export function countActiveBrowseFilters(options: BrowseFilterOptions): number {
  let count = 0;
  if (options.textQuery.trim().length > 0) count += 1;
  if (options.selectedStates.length > 0) count += 1;
  if (options.selectedTypes.length > 0 && options.selectedTypes.length < ALL_PLATE_TYPES.length) {
    count += 1;
  }
  if (options.selectedCodeLengths.length > 0 && options.selectedCodeLengths.length < 3) {
    count += 1;
  }
  if (options.specialFilterMode !== 'all') count += 1;
  return count;
}

/**
 * Compute starting index letter for A–Ö navigation bar.
 * Maps German Ü to U so Swedish A–Ö bar stays compact and intuitive while keeping Ä and Ö.
 */
export function getIndexLetter(text: string): string {
  const first = text.trim().charAt(0).toUpperCase();
  if (first === 'Ü') return 'U';
  if (/[0-9]/.test(first)) return '0';
  return first;
}

/**
 * Extract unique sorted index letters from a list of plates.
 */
export function getAvailableIndexLetters(
  plates: readonly LicensePlate[],
  field: 'code' | 'city',
  direction: SortDirection = 'asc'
): string[] {
  const seen = new Set<string>();
  const letters: string[] = [];
  for (const plate of plates) {
    const letter = getIndexLetter(plate[field]);
    if (!seen.has(letter)) {
      seen.add(letter);
      letters.push(letter);
    }
  }
  const sorted = letters.sort((a, b) => {
    if (a === '0') return 1;
    if (b === '0') return -1;
    return a.localeCompare(b, 'sv');
  });
  return direction === 'desc' ? sorted.reverse() : sorted;
}

export interface StateGroup {
  state: string;
  displayLabel: string;
  plates: LicensePlate[];
}

/**
 * Group plates by German Bundesland (alphabetical in Swedish),
 * placing non-regional federal special codes ("Federal") at the end.
 */
export function groupPlatesByState(plates: readonly LicensePlate[]): StateGroup[] {
  const map = new Map<string, LicensePlate[]>();
  for (const plate of plates) {
    const list = map.get(plate.state) ?? [];
    list.push(plate);
    map.set(plate.state, list);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => {
      if (a === 'Federal') return 1;
      if (b === 'Federal') return -1;
      return a.localeCompare(b, 'sv');
    })
    .map(([state, list]) => ({
      state,
      displayLabel: state === 'Federal' ? 'Specialregplåtar (Federala)' : state,
      plates: [...list].sort((a, b) => a.code.localeCompare(b.code, 'sv')),
    }));
}

export interface TypeGroup {
  type: PlateType;
  description: string;
  plates: LicensePlate[];
}

/**
 * Group plates by PlateType in canonical order.
 */
export function groupPlatesByType(plates: readonly LicensePlate[]): TypeGroup[] {
  const map = new Map<PlateType, LicensePlate[]>();
  for (const plate of plates) {
    const list = map.get(plate.type) ?? [];
    list.push(plate);
    map.set(plate.type, list);
  }

  return ALL_PLATE_TYPES.filter((type) => (map.get(type)?.length ?? 0) > 0).map((type) => ({
    type,
    description: PLATE_TYPE_DESCRIPTIONS[type],
    plates: [...(map.get(type) ?? [])].sort((a, b) => a.code.localeCompare(b.code, 'sv')),
  }));
}

/**
 * Format a realistic German plate registration suffix for the preview graphic.
 */
export function formatPlateSuffix(plate: LicensePlate): string {
  if (plate.code === 'Y') return '412 890';
  if (plate.code === 'BD') return '16 42';
  if (plate.code === 'BP') return '16 420';
  if (plate.code === 'THW') return '82410';
  if (plate.code === 'X') return '4201';
  if (plate.code === '0') return '17 1';
  if (plate.code === 'CD' || plate.code === 'CC') return '0-17 1';
  if (plate.isSpecial) return '4 201';
  return 'AB 123';
}

/**
 * Build Google Maps search link for the plate's city/region.
 */
export function buildGoogleMapsUrl(plate: LicensePlate): string {
  const query =
    plate.state === 'Federal'
      ? 'Berlin, Germany'
      : `${plate.city}, ${plate.state}, Germany`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

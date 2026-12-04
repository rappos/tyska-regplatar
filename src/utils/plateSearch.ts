import type { LicensePlate } from '../types/plate';

export const MAX_RECENT_SEARCHES = 6;
export const DEFAULT_RECENT_CODES = ['HL', 'M', 'B', 'HH'];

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
    (p) => !p.isSpecial && p.type !== 'Specialskylt' && p.type !== 'Historisk / Återinförd'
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
 * Sort plates alphabetically by code or city using Swedish collation.
 */
export function sortPlatesBy(
  plates: readonly LicensePlate[],
  field: 'code' | 'city'
): LicensePlate[] {
  return [...plates].sort((a, b) => {
    const primary = a[field].localeCompare(b[field], 'sv');
    if (primary !== 0) return primary;
    return a.code.localeCompare(b.code, 'sv');
  });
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
 * Extract unique sorted index letters from a sorted list of plates.
 */
export function getAvailableIndexLetters(
  plates: readonly LicensePlate[],
  field: 'code' | 'city'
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
  return letters.sort((a, b) => {
    if (a === '0') return 1;
    if (b === '0') return -1;
    return a.localeCompare(b, 'sv');
  });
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
      displayLabel: state === 'Federal' ? 'Specialskyltar (Federala)' : state,
      plates: [...list].sort((a, b) => a.code.localeCompare(b.code, 'sv')),
    }));
}

/**
 * Add a plate code to the front of recent searches, deduplicated, capped at 6.
 */
export function pushRecentSearch(current: readonly string[], code: string): string[] {
  const normalized = code.trim();
  if (!normalized) return [...current];
  return [normalized, ...current.filter((c) => c !== normalized)].slice(0, MAX_RECENT_SEARCHES);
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

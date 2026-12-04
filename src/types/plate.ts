export type PlateType =
  | 'Stadtkreis'
  | 'Landkreis'
  | 'Specialregplåt'
  | 'Historisk / Återinförd';

export interface LicensePlate {
  code: string;
  city: string;
  origin: string;
  type: PlateType;
  state: string;
  isSpecial: boolean;
}

export type TabId = 'search' | 'codes' | 'cities' | 'states' | 'types';

export type SortField = 'code' | 'city' | 'origin' | 'state' | 'type' | 'codeLength';
export type SortDirection = 'asc' | 'desc';
export type StateFilterMode = 'include' | 'exclude';
export type SpecialFilterMode = 'all' | 'only' | 'exclude';

export interface BrowseFilterOptions {
  textQuery: string;
  stateFilterMode: StateFilterMode;
  selectedStates: string[];
  selectedTypes: PlateType[];
  selectedCodeLengths: number[];
  specialFilterMode: SpecialFilterMode;
  sortField: SortField;
  sortDirection: SortDirection;
}

export type PlateType =
  | 'Stadtkreis'
  | 'Landkreis'
  | 'Specialskylt'
  | 'Historisk / Återinförd';

export interface LicensePlate {
  code: string;
  city: string;
  origin: string;
  type: PlateType;
  state: string;
  isSpecial: boolean;
}

export type TabId = 'search' | 'codes' | 'cities' | 'states';

export type PlantCategory =
  | 'Indoor Foliage'
  | 'Outdoor & Flowering'
  | 'Palms & Trees'
  | 'Succulents & Cacti'
  | 'Planters & Pots';

export type CollectionTag = 'new' | 'bestseller' | 'easy-care';

export type StockStatus = 'in-stock' | 'low-stock' | 'sold-out';

export type LightRequirement =
  | 'Low to Bright Indirect'
  | 'Bright Indirect'
  | 'Partial Sun'
  | 'Full Sun';

export interface PlantVariant {
  /** Unique alphanumeric display tag code printed on the single master pot QR stake */
  code: string;
  label: string;
  potSize: string;
  potFinish: string;
  /** Hex swatch for the pot finish selector */
  swatchHex: string;
  heightRange: string;
  price: number;
  compareAtPrice?: number;
  stockStatus: StockStatus;
  /** Approximate count of matching pots on the nursery bench */
  benchCount: number;
  stockNote?: string;
  image: string;
}

export interface PlantCare {
  light: LightRequirement;
  lightDetail: string;
  water: string;
  humidity: string;
  soil: string;
  temperature: string;
  petSafe: boolean;
  difficulty: 'Easy' | 'Moderate' | 'Specialist';
  matureHeight: string;
  feedSchedule: string;
}

export interface NurseryLocation {
  zoneId: string;
  zoneName: string;
  area: string;
  bench: string;
  summary: string;
}

export interface Plant {
  id: string;
  name: string;
  botanicalName: string;
  category: PlantCategory;
  collections: CollectionTag[];
  shortDescription: string;
  description: string;
  careTips: string[];
  location: NurseryLocation;
  care: PlantCare;
  variants: PlantVariant[];
  gallery: string[];
  isActive?: boolean;
}

export interface NurseryZone {
  id: string;
  code: string;
  name: string;
  environment: string;
  description: string;
  highlights: string[];
  image: string;
}

export interface ListItem {
  variantCode: string;
  plantId: string;
  quantity: number;
}

export type AppRoute =
  | { view: 'home' }
  | { view: 'catalogue'; category?: string; collection?: string; zone?: string }
  | { view: 'plant'; code: string; fromScan?: boolean }
  | { view: 'zones' }
  | { view: 'tags' }
  | { view: 'admin' };

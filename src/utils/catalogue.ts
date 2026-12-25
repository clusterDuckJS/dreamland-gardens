import type { Plant, PlantVariant } from '../types/catalogue';
import { STORE_CONFIG } from '../config/store';

export interface ResolvedVariant {
  plant: Plant;
  variant: PlantVariant;
}

export type PriceOverrides = Record<string, { price: number; compareAtPrice?: number }>;

/** Normalize user-entered alphanumeric tag codes (handles lowercase, spaces, missing hyphen) */
export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Extract a tag code if a QR payload is either a URL (?code=MON-06 or #/plant/MON-06) or a bare code */
export function extractCodeFromQrPayload(payload: string): string {
  const trimmed = payload.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed, window.location.origin);
    const paramCode = parsed.searchParams.get('code');
    if (paramCode) return paramCode.trim();

    const hashMatch = parsed.hash.match(/#\/?plant\/([^/?#]+)/i);
    if (hashMatch?.[1]) return decodeURIComponent(hashMatch[1]).trim();
  } catch {
    // Not a URL — treat raw string as code
  }

  return trimmed;
}

export function applyPriceOverrides(plants: Plant[], overrides: PriceOverrides): Plant[] {
  if (!Object.keys(overrides).length) return plants;
  return plants.map((plant) => ({
    ...plant,
    variants: plant.variants.map((variant) => {
      const patch = overrides[variant.code];
      if (!patch) return variant;
      return {
        ...variant,
        price: patch.price,
        compareAtPrice: patch.compareAtPrice,
      };
    }),
  }));
}

export function getAllTagEntries(plants: Plant[]): ResolvedVariant[] {
  return plants.flatMap((plant) =>
    plant.variants.map((variant) => ({ plant, variant }))
  );
}

export function findVariantByCode(plants: Plant[], input: string): ResolvedVariant | null {
  const normalized = normalizeCode(input);
  if (!normalized) return null;

  for (const plant of plants) {
    for (const variant of plant.variants) {
      if (normalizeCode(variant.code) === normalized) {
        return { plant, variant };
      }
    }
  }
  return null;
}

export function getSuggestions(plants: Plant[], input: string, limit = 6): ResolvedVariant[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  const qNorm = normalizeCode(trimmed);
  const qLower = trimmed.toLowerCase();

  const matches: Array<{ entry: ResolvedVariant; score: number }> = [];

  for (const plant of plants) {
    for (const variant of plant.variants) {
      const codeNorm = normalizeCode(variant.code);
      const haystack = `${plant.name} ${plant.botanicalName} ${variant.label} ${variant.potFinish} ${plant.location.summary}`.toLowerCase();

      let score = 0;
      if (codeNorm === qNorm) score = 100;
      else if (qNorm && codeNorm.startsWith(qNorm)) score = 80;
      else if (qNorm && codeNorm.includes(qNorm)) score = 60;
      else if (plant.name.toLowerCase().startsWith(qLower)) score = 50;
      else if (haystack.includes(qLower)) score = 30;

      if (score > 0) {
        matches.push({ entry: { plant, variant }, score });
      }
    }
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((m) => m.entry);
}

export function getPlantPriceSummary(plant: Plant): {
  minPrice: number;
  maxPrice: number;
  hasSale: boolean;
  allSoldOut: boolean;
  hasLowStock: boolean;
  compareAtSingle?: number;
} {
  const prices = plant.variants.map((v) => v.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const hasSale = plant.variants.some(
    (v) => typeof v.compareAtPrice === 'number' && v.compareAtPrice > v.price
  );
  const allSoldOut = plant.variants.every((v) => v.stockStatus === 'sold-out');
  const hasLowStock =
    !allSoldOut && plant.variants.some((v) => v.stockStatus === 'low-stock');
  const firstSale = plant.variants.find(
    (v) => typeof v.compareAtPrice === 'number' && v.compareAtPrice > v.price
  );

  return {
    minPrice,
    maxPrice,
    hasSale,
    allSoldOut,
    hasLowStock,
    compareAtSingle:
      plant.variants.length === 1 || (minPrice === maxPrice && firstSale)
        ? firstSale?.compareAtPrice
        : undefined,
  };
}

export function buildTagDeepLink(code: string): string {
  const url = new URL(window.location.href);
  url.search = `?code=${encodeURIComponent(code)}`;
  url.hash = `#/plant/${encodeURIComponent(code)}`;
  return url.toString();
}

export function readStoredOverrides(): PriceOverrides {
  try {
    const raw = localStorage.getItem(STORE_CONFIG.storageKeys.priceOverrides);
    return raw ? (JSON.parse(raw) as PriceOverrides) : {};
  } catch {
    return {};
  }
}

export function saveStoredOverrides(overrides: PriceOverrides): void {
  try {
    localStorage.setItem(
      STORE_CONFIG.storageKeys.priceOverrides,
      JSON.stringify(overrides)
    );
  } catch {
    // Ignore storage quota errors
  }
}

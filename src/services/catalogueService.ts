import { supabase } from '../lib/supabase';
import type {
  CollectionTag,
  LightRequirement,
  NurseryZone,
  Plant,
  PlantCategory,
  PlantVariant,
  StockStatus,
} from '../types/catalogue';

interface DbZoneRow {
  id: string;
  code: string;
  name: string;
  environment: string;
  description: string;
  highlights: string[] | null;
  image_url: string;
  sort_order: number;
}

interface DbPlantRow {
  id: string;
  name: string;
  botanical_name: string;
  category: string;
  collections: string[] | null;
  short_description: string;
  description: string;
  care_tips: string[] | null;
  zone_id: string;
  zone_area: string;
  bench: string;
  light: string;
  light_detail: string;
  water: string;
  humidity: string;
  soil: string;
  temperature: string;
  pet_safe: boolean;
  difficulty: string;
  mature_height: string;
  feed_schedule: string;
  gallery: string[] | null;
  is_active: boolean;
  sort_order: number;
  plant_variants?: DbVariantRow[];
}

interface DbVariantRow {
  code: string;
  plant_id: string;
  label: string;
  pot_size: string;
  pot_finish: string;
  swatch_hex: string;
  height_range: string;
  price: number | string;
  compare_at_price: number | string | null;
  stock_status: StockStatus;
  bench_count: number;
  stock_note: string | null;
  image_url: string;
  sort_order: number;
}

function mapZone(row: DbZoneRow): NurseryZone {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    environment: row.environment,
    description: row.description,
    highlights: row.highlights ?? [],
    image: row.image_url,
  };
}

function mapVariant(row: DbVariantRow): PlantVariant {
  return {
    code: row.code,
    label: row.label,
    potSize: row.pot_size,
    potFinish: row.pot_finish,
    swatchHex: row.swatch_hex || '#518432',
    heightRange: row.height_range,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price !== null ? Number(row.compare_at_price) : undefined,
    stockStatus: row.stock_status,
    benchCount: Number(row.bench_count),
    stockNote: row.stock_note ?? undefined,
    image: row.image_url,
  };
}

function mapPlant(row: DbPlantRow, zonesById: Map<string, NurseryZone>): Plant {
  const zone = zonesById.get(row.zone_id);
  const zoneCode = zone?.code ?? row.zone_id;
  const zoneName = zone?.name ?? 'Nursery';
  const shortBench = row.bench ? `, ${row.bench.split('·')[0].trim()}` : '';
  const variants = [...(row.plant_variants ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(mapVariant);

  return {
    id: row.id,
    name: row.name,
    botanicalName: row.botanical_name,
    category: row.category as PlantCategory,
    collections: (row.collections ?? []) as CollectionTag[],
    shortDescription: row.short_description,
    description: row.description,
    careTips: row.care_tips ?? [],
    location: {
      zoneId: row.zone_id,
      zoneName,
      area: row.zone_area,
      bench: row.bench,
      summary: `${zoneCode} · ${zoneName.split('&')[0].trim()}${shortBench}`,
    },
    care: {
      light: row.light as LightRequirement,
      lightDetail: row.light_detail,
      water: row.water,
      humidity: row.humidity,
      soil: row.soil,
      temperature: row.temperature,
      petSafe: row.pet_safe,
      difficulty: (row.difficulty as Plant['care']['difficulty']) || 'Easy',
      matureHeight: row.mature_height,
      feedSchedule: row.feed_schedule,
    },
    gallery: row.gallery?.length ? row.gallery : variants.map((v) => v.image).filter(Boolean),
    variants,
    isActive: row.is_active,
  };
}

export async function fetchCatalogueFromSupabase(): Promise<{
  zones: NurseryZone[];
  plants: Plant[];
}> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const [zonesRes, plantsRes] = await Promise.all([
    supabase.from('zones').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('plants')
      .select('*, plant_variants(*)')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (zonesRes.error) throw zonesRes.error;
  if (plantsRes.error) throw plantsRes.error;

  const zones = ((zonesRes.data ?? []) as DbZoneRow[]).map(mapZone);
  const zonesById = new Map(zones.map((z) => [z.id, z]));
  const plants = ((plantsRes.data ?? []) as DbPlantRow[]).map((row) =>
    mapPlant(row, zonesById)
  );

  return { zones, plants };
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return false;
  return Boolean(data);
}

export interface PlantWritePayload {
  id: string;
  name: string;
  botanicalName: string;
  category: PlantCategory;
  collections: CollectionTag[];
  shortDescription: string;
  description: string;
  careTips: string[];
  zoneId: string;
  zoneArea: string;
  bench: string;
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
  gallery: string[];
  isActive: boolean;
  variants: PlantVariant[];
}

export async function savePlantWithVariants(
  payload: PlantWritePayload,
  removedVariantCodes: string[]
): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');

  const plantRow = {
    id: payload.id,
    name: payload.name.trim(),
    botanical_name: payload.botanicalName.trim(),
    category: payload.category,
    collections: payload.collections,
    short_description: payload.shortDescription.trim(),
    description: payload.description.trim(),
    care_tips: payload.careTips.filter(Boolean),
    zone_id: payload.zoneId,
    zone_area: payload.zoneArea.trim(),
    bench: payload.bench.trim(),
    light: payload.light,
    light_detail: payload.lightDetail.trim(),
    water: payload.water.trim(),
    humidity: payload.humidity.trim(),
    soil: payload.soil.trim(),
    temperature: payload.temperature.trim(),
    pet_safe: payload.petSafe,
    difficulty: payload.difficulty,
    mature_height: payload.matureHeight.trim(),
    feed_schedule: payload.feedSchedule.trim(),
    gallery: payload.gallery.filter(Boolean),
    is_active: payload.isActive,
  };

  const { error: plantError } = await supabase
    .from('plants')
    .upsert(plantRow, { onConflict: 'id' });
  if (plantError) throw plantError;

  if (removedVariantCodes.length > 0) {
    const { error: delError } = await supabase
      .from('plant_variants')
      .delete()
      .in('code', removedVariantCodes);
    if (delError) throw delError;
  }

  const variantRows = payload.variants.map((v, idx) => ({
    code: v.code.trim().toUpperCase(),
    plant_id: payload.id,
    label: v.label.trim(),
    pot_size: v.potSize.trim(),
    pot_finish: v.potFinish.trim(),
    swatch_hex: v.swatchHex || '#518432',
    height_range: v.heightRange.trim(),
    price: Number(v.price),
    compare_at_price:
      v.compareAtPrice !== undefined && Number.isFinite(v.compareAtPrice) && v.compareAtPrice > 0
        ? Number(v.compareAtPrice)
        : null,
    stock_status: v.stockStatus,
    bench_count: Math.max(0, Math.round(Number(v.benchCount) || 0)),
    stock_note: v.stockNote?.trim() || null,
    image_url: v.image.trim(),
    sort_order: idx,
  }));

  const { error: varError } = await supabase
    .from('plant_variants')
    .upsert(variantRows, { onConflict: 'code' });
  if (varError) throw varError;
}

export async function updateVariantPriceInSupabase(
  code: string,
  price: number,
  compareAtPrice?: number
): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const { error } = await supabase
    .from('plant_variants')
    .update({
      price,
      compare_at_price: compareAtPrice && compareAtPrice > price ? compareAtPrice : null,
    })
    .eq('code', code);
  if (error) throw error;
}

export async function togglePlantActiveInSupabase(
  plantId: string,
  isActive: boolean
): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const { error } = await supabase
    .from('plants')
    .update({ is_active: isActive })
    .eq('id', plantId);
  if (error) throw error;
}

export async function deletePlantInSupabase(plantId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const { error } = await supabase.from('plants').delete().eq('id', plantId);
  if (error) throw error;
}

export async function uploadPlantImage(file: File, slugHint: string): Promise<string> {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or AVIF image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeSlug = slugHint.toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 40) || 'plant';
  const objectPath = `${safeSlug}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('plant-images')
    .upload(objectPath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('plant-images').getPublicUrl(objectPath);
  return data.publicUrl;
}

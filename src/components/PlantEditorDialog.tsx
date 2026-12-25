import { useEffect, useRef, useState } from 'react';
import { ImageUp, Plus, Trash2, X } from 'lucide-react';
import type {
  CollectionTag,
  LightRequirement,
  NurseryZone,
  Plant,
  PlantCategory,
  PlantVariant,
  StockStatus,
} from '../types/catalogue';
import { uploadPlantImage, type PlantWritePayload } from '../services/catalogueService';
import { useDialogLightDismiss } from '../utils/dialog';

interface PlantEditorDialogProps {
  open: boolean;
  plant: Plant | null;
  zones: NurseryZone[];
  existingCodes: string[];
  onClose: () => void;
  onSave: (payload: PlantWritePayload, removedCodes: string[]) => Promise<void>;
}

const CATEGORY_OPTIONS: PlantCategory[] = [
  'Indoor Foliage',
  'Outdoor & Flowering',
  'Palms & Trees',
  'Succulents & Cacti',
  'Planters & Pots',
];

const LIGHT_OPTIONS: LightRequirement[] = [
  'Low to Bright Indirect',
  'Bright Indirect',
  'Partial Sun',
  'Full Sun',
];

const COLLECTION_OPTIONS: Array<{ key: CollectionTag; label: string }> = [
  { key: 'new', label: 'New Arrivals' },
  { key: 'bestseller', label: 'Best Sellers' },
  { key: 'easy-care', label: 'Easy Care' },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function makeSuggestedCode(name: string, potSize: string, idx: number): string {
  const letters = name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3) || 'PLT';
  const numMatch = potSize.match(/\d+/);
  const suffix = numMatch ? numMatch[0].padStart(2, '0') : `0${idx + 1}`;
  return `${letters}${suffix}`;
}

function createEmptyVariant(defaultCode = ''): PlantVariant {
  return {
    code: defaultCode,
    label: '6" Grow Pot',
    potSize: '6 inch',
    potFinish: 'Matte Terracotta',
    swatchHex: '#b56c4d',
    heightRange: '35 – 50 cm',
    price: 450,
    compareAtPrice: undefined,
    stockStatus: 'in-stock',
    benchCount: 10,
    stockNote: '',
    image: './images/monstera.jpg',
  };
}

export function PlantEditorDialog({
  open,
  plant,
  zones,
  existingCodes,
  onClose,
  onSave,
}: PlantEditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const isEditing = Boolean(plant);

  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [botanicalName, setBotanicalName] = useState('');
  const [category, setCategory] = useState<PlantCategory>('Indoor Foliage');
  const [collections, setCollections] = useState<CollectionTag[]>(['new']);
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [careTipsText, setCareTipsText] = useState('');
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? 'zone-a');
  const [zoneArea, setZoneArea] = useState('');
  const [bench, setBench] = useState('');
  const [light, setLight] = useState<LightRequirement>('Bright Indirect');
  const [lightDetail, setLightDetail] = useState('');
  const [water, setWater] = useState('');
  const [humidity, setHumidity] = useState('');
  const [soil, setSoil] = useState('');
  const [temperature, setTemperature] = useState('');
  const [petSafe, setPetSafe] = useState(false);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Moderate' | 'Specialist'>('Easy');
  const [matureHeight, setMatureHeight] = useState('');
  const [feedSchedule, setFeedSchedule] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [variants, setVariants] = useState<PlantVariant[]>([createEmptyVariant()]);
  const [originalCodes, setOriginalCodes] = useState<string[]>([]);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useDialogLightDismiss(dialogRef, open, onClose);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (plant) {
      setId(plant.id);
      setName(plant.name);
      setBotanicalName(plant.botanicalName);
      setCategory(plant.category);
      setCollections(plant.collections);
      setShortDescription(plant.shortDescription);
      setDescription(plant.description);
      setCareTipsText(plant.careTips.join('\n'));
      setZoneId(plant.location.zoneId);
      setZoneArea(plant.location.area);
      setBench(plant.location.bench);
      setLight(plant.care.light);
      setLightDetail(plant.care.lightDetail);
      setWater(plant.care.water);
      setHumidity(plant.care.humidity);
      setSoil(plant.care.soil);
      setTemperature(plant.care.temperature);
      setPetSafe(plant.care.petSafe);
      setDifficulty(plant.care.difficulty);
      setMatureHeight(plant.care.matureHeight);
      setFeedSchedule(plant.care.feedSchedule);
      setIsActive(plant.isActive !== false);
      setVariants(plant.variants.map((v) => ({ ...v })));
      setOriginalCodes(plant.variants.map((v) => v.code));
    } else {
      setId('');
      setName('');
      setBotanicalName('');
      setCategory('Indoor Foliage');
      setCollections(['new']);
      setShortDescription('');
      setDescription('');
      setCareTipsText('');
      setZoneId(zones[0]?.id ?? 'zone-a');
      setZoneArea('');
      setBench('');
      setLight('Bright Indirect');
      setLightDetail('');
      setWater('Every 7–10 days when top soil dries.');
      setHumidity('45%–65%');
      setSoil('Well-draining indoor potting mix.');
      setTemperature('18°C – 30°C');
      setPetSafe(false);
      setDifficulty('Easy');
      setMatureHeight('60 – 120 cm');
      setFeedSchedule('Balanced liquid feed monthly.');
      setIsActive(true);
      setVariants([createEmptyVariant('')]);
      setOriginalCodes([]);
    }
  }, [open, plant, zones]);

  const toggleCollection = (key: CollectionTag) => {
    setCollections((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const updateVariant = (idx: number, patch: Partial<PlantVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      createEmptyVariant(makeSuggestedCode(name, '', prev.length)),
    ]);
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleImageUpload = async (idx: number, file: File | undefined) => {
    if (!file) return;
    setError('');
    setUploadingIdx(idx);
    try {
      const publicUrl = await uploadPlantImage(file, id || name || 'plant');
      updateVariant(idx, { image: publicUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanId = slugify(id || cleanName);
    if (!cleanName) {
      setError('Plant name is required.');
      return;
    }
    if (!cleanId) {
      setError('A valid URL slug ID is required.');
      return;
    }
    if (variants.length === 0) {
      setError('Add at least one variant / display tag code.');
      return;
    }

    const seenLocal = new Set<string>();
    const otherCodes = new Set(
      existingCodes
        .filter((c) => !originalCodes.includes(c))
        .map((c) => c.toUpperCase())
    );

    const cleanVariants: PlantVariant[] = [];
    for (const [idx, v] of variants.entries()) {
      const upperCode = v.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[A-Z0-9]{2,24}$/.test(upperCode)) {
        setError(
          `Variant ${idx + 1}: Tag code "${v.code}" must be 2–24 letters or numbers only (no hyphens or spaces).`
        );
        return;
      }
      if (seenLocal.has(upperCode)) {
        setError(`Duplicate tag code "${upperCode}" in this form. Each variant needs a unique QR code.`);
        return;
      }
      if (otherCodes.has(upperCode)) {
        setError(`Tag code "${upperCode}" is already used by another plant in the nursery.`);
        return;
      }
      if (!v.label.trim()) {
        setError(`Variant ${idx + 1}: Label (e.g. 6" Grow Pot) is required.`);
        return;
      }
      if (!Number.isFinite(Number(v.price)) || Number(v.price) < 0) {
        setError(`Variant ${idx + 1}: Enter a valid price.`);
        return;
      }
      seenLocal.add(upperCode);
      cleanVariants.push({
        ...v,
        code: upperCode,
        price: Number(v.price),
        compareAtPrice:
          v.compareAtPrice !== undefined && Number(v.compareAtPrice) > 0
            ? Number(v.compareAtPrice)
            : undefined,
        image: v.image.trim() || './images/monstera.jpg',
      });
    }

    const currentCodeSet = new Set(cleanVariants.map((v) => v.code));
    const removedCodes = originalCodes.filter((c) => !currentCodeSet.has(c));

    const payload: PlantWritePayload = {
      id: cleanId,
      name: cleanName,
      botanicalName,
      category,
      collections,
      shortDescription: shortDescription || `${cleanName} grown at Dreamland Gardens.`,
      description: description || shortDescription || `${cleanName} available in our nursery.`,
      careTips: careTipsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      zoneId,
      zoneArea,
      bench,
      light,
      lightDetail: lightDetail || light,
      water,
      humidity,
      soil,
      temperature,
      petSafe,
      difficulty,
      matureHeight,
      feedSchedule,
      gallery: Array.from(new Set(cleanVariants.map((v) => v.image).filter(Boolean))),
      isActive,
      variants: cleanVariants,
    };

    setSaving(true);
    try {
      await onSave(payload, removedCodes);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save plant.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog admin-editor-dialog"
      aria-labelledby="plant-editor-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id="plant-editor-title">{isEditing ? `Edit ${plant?.name}` : 'Add New Plant'}</h1>
        <form method="dialog">
          <button type="submit" className="icon-btn" aria-label="Close plant editor">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </form>
      </div>

      <form className="admin-editor-form" onSubmit={handleSubmit}>
        <div className="admin-editor-scroll">
        {error && (
          <p role="alert" className="admin-alert-error">
            {error}
          </p>
        )}

        <fieldset className="admin-fieldset">
          <legend className="admin-legend">Basic Plant Information</legend>
          <div className="admin-form-grid">
            <div className="admin-field">
              <label htmlFor="pe-name">Plant Name *</label>
              <input
                id="pe-name"
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!isEditing) {
                    setId(slugify(val));
                  }
                }}
                placeholder="e.g. Rubber Plant Burgundy"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="pe-botanical">Botanical Name</label>
              <input
                id="pe-botanical"
                type="text"
                value={botanicalName}
                onChange={(e) => setBotanicalName(e.target.value)}
                placeholder="e.g. Ficus elastica"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="pe-id">Slug ID {isEditing ? '(locked)' : '*'}</label>
              <input
                id="pe-id"
                type="text"
                required
                disabled={isEditing}
                value={id}
                onChange={(e) => setId(slugify(e.target.value))}
                placeholder="rubber-plant-burgundy"
                className="mono-code"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="pe-category">Category</label>
              <select
                id="pe-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PlantCategory)}
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="admin-field" style={{ marginTop: '0.85rem' }}>
            <span className="admin-inline-label">Homepage Collections</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem' }}>
              {COLLECTION_OPTIONS.map((opt) => (
                <label key={opt.key} className="admin-check-label">
                  <input
                    type="checkbox"
                    checked={collections.includes(opt.key)}
                    onChange={() => toggleCollection(opt.key)}
                  />
                  {opt.label}
                </label>
              ))}
              <label className="admin-check-label">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Visible in public catalogue
              </label>
            </div>
          </div>

          <div className="admin-field" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="pe-short-desc">Short Description</label>
            <input
              id="pe-short-desc"
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Concise one-line highlight for cards and summaries"
            />
          </div>

          <div className="admin-field" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="pe-desc">Full Description</label>
            <textarea
              id="pe-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe foliage, growth habit, and placement tips..."
            />
          </div>
        </fieldset>

        {/* Variants / Master QR Display Tags */}
        <fieldset className="admin-fieldset">
          <legend className="admin-legend">
            Variants &amp; Unique Master QR Tag Codes ({variants.length})
          </legend>
          <p className="admin-hint">
            Each row gets its own unique alphanumeric code and printable display QR stake (only 1
            stake per variant).
          </p>

          <div className="admin-variants-list">
            {variants.map((variant, idx) => (
              <div key={idx} className="admin-variant-card">
                <div className="admin-variant-head">
                  <strong style={{ fontSize: '0.8rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    Variant #{idx + 1}
                    {variant.code ? ` · ${variant.code.toUpperCase()}` : ''}
                  </strong>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => removeVariantRow(idx)}
                      aria-label={`Remove variant ${idx + 1}`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="admin-form-grid admin-form-grid-3">
                  <div className="admin-field">
                    <label htmlFor={`var-code-${idx}`}>Tag Code *</label>
                    <input
                      id={`var-code-${idx}`}
                      type="text"
                      required
                      value={variant.code}
                      onChange={(e) =>
                        updateVariant(idx, {
                          code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                        })
                      }
                      placeholder={makeSuggestedCode(name, variant.potSize, idx)}
                      className="mono-code"
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor={`var-label-${idx}`}>Variant Label *</label>
                    <input
                      id={`var-label-${idx}`}
                      type="text"
                      required
                      value={variant.label}
                      onChange={(e) => updateVariant(idx, { label: e.target.value })}
                      placeholder='e.g. 6" Grow Pot'
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor={`var-price-${idx}`}>Price (₹) *</label>
                    <input
                      id={`var-price-${idx}`}
                      type="number"
                      required
                      min={0}
                      step="1"
                      value={variant.price}
                      onChange={(e) => updateVariant(idx, { price: Number(e.target.value) })}
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor={`var-compare-${idx}`}>Sale Compare-At (₹)</label>
                    <input
                      id={`var-compare-${idx}`}
                      type="number"
                      min={0}
                      step="1"
                      value={variant.compareAtPrice ?? ''}
                      onChange={(e) =>
                        updateVariant(idx, {
                          compareAtPrice: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      placeholder="Optional"
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor={`var-pot-size-${idx}`}>Pot Size</label>
                    <input
                      id={`var-pot-size-${idx}`}
                      type="text"
                      value={variant.potSize}
                      onChange={(e) => updateVariant(idx, { potSize: e.target.value })}
                      placeholder="6 inch"
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor={`var-finish-${idx}`}>Pot Finish</label>
                    <input
                      id={`var-finish-${idx}`}
                      type="text"
                      value={variant.potFinish}
                      onChange={(e) => updateVariant(idx, { potFinish: e.target.value })}
                      placeholder="Matte Terracotta"
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor={`var-status-${idx}`}>Stock Status</label>
                    <select
                      id={`var-status-${idx}`}
                      value={variant.stockStatus}
                      onChange={(e) =>
                        updateVariant(idx, { stockStatus: e.target.value as StockStatus })
                      }
                    >
                      <option value="in-stock">In Stock</option>
                      <option value="low-stock">Low Stock</option>
                      <option value="sold-out">Sold Out</option>
                    </select>
                  </div>
                  <div className="admin-field">
                    <label htmlFor={`var-count-${idx}`}>Pots on Bench</label>
                    <input
                      id={`var-count-${idx}`}
                      type="number"
                      min={0}
                      value={variant.benchCount}
                      onChange={(e) => updateVariant(idx, { benchCount: Number(e.target.value) })}
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor={`var-height-${idx}`}>Height Range</label>
                    <input
                      id={`var-height-${idx}`}
                      type="text"
                      value={variant.heightRange}
                      onChange={(e) => updateVariant(idx, { heightRange: e.target.value })}
                      placeholder="40 – 55 cm"
                    />
                  </div>
                </div>

                <div className="admin-variant-media-row">
                  <img
                    src={variant.image || './images/monstera.jpg'}
                    alt=""
                    className="admin-variant-thumb"
                  />
                  <div style={{ flex: 1, minInlineSize: 0 }}>
                    <label htmlFor={`var-img-${idx}`} style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                      Photo URL or Upload to Supabase Storage
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <input
                        id={`var-img-${idx}`}
                        type="text"
                        value={variant.image}
                        onChange={(e) => updateVariant(idx, { image: e.target.value })}
                        placeholder="./images/monstera.jpg or https://..."
                        style={{ flex: '1 1 180px' }}
                      />
                      <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                        <ImageUp size={14} aria-hidden="true" />
                        {uploadingIdx === idx ? 'Uploading...' : 'Upload Photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="visually-hidden"
                          onChange={(e) => {
                            void handleImageUpload(idx, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div className="admin-field" style={{ inlineSize: '64px' }}>
                    <label htmlFor={`var-swatch-${idx}`}>Swatch</label>
                    <input
                      id={`var-swatch-${idx}`}
                      type="color"
                      value={variant.swatchHex}
                      onChange={(e) => updateVariant(idx, { swatchHex: e.target.value })}
                      style={{ padding: '2px', inlineSize: '100%', blockSize: '40px' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={addVariantRow}
            style={{ marginTop: '0.75rem' }}
          >
            <Plus size={14} aria-hidden="true" />
            Add Another Size / Variant
          </button>
        </fieldset>

        {/* Location & Care */}
        <fieldset className="admin-fieldset">
          <legend className="admin-legend">Nursery Location &amp; Care Guide</legend>
          <div className="admin-form-grid admin-form-grid-3">
            <div className="admin-field">
              <label htmlFor="pe-zone">Nursery Zone</label>
              <select
                id="pe-zone"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.code} — {z.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-field">
              <label htmlFor="pe-area">Area / Bay</label>
              <input
                id="pe-area"
                type="text"
                value={zoneArea}
                onChange={(e) => setZoneArea(e.target.value)}
                placeholder="Indoor Foliage Bay"
              />
            </div>
            <div className="admin-field">
              <label htmlFor="pe-bench">Bench / Row</label>
              <input
                id="pe-bench"
                type="text"
                value={bench}
                onChange={(e) => setBench(e.target.value)}
                placeholder="Row 2 · Bench B"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="pe-light">Light</label>
              <select
                id="pe-light"
                value={light}
                onChange={(e) => setLight(e.target.value as LightRequirement)}
              >
                {LIGHT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-field">
              <label htmlFor="pe-difficulty">Care Level</label>
              <select
                id="pe-difficulty"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'Easy' | 'Moderate' | 'Specialist')
                }
              >
                <option value="Easy">Easy</option>
                <option value="Moderate">Moderate</option>
                <option value="Specialist">Specialist</option>
              </select>
            </div>
            <div className="admin-field">
              <label htmlFor="pe-mature">Mature Height</label>
              <input
                id="pe-mature"
                type="text"
                value={matureHeight}
                onChange={(e) => setMatureHeight(e.target.value)}
                placeholder="1.0 – 2.0 m"
              />
            </div>
          </div>

          <div className="admin-form-grid" style={{ marginTop: '0.85rem' }}>
            <div className="admin-field">
              <label htmlFor="pe-light-detail">Light Detail</label>
              <input
                id="pe-light-detail"
                type="text"
                value={lightDetail}
                onChange={(e) => setLightDetail(e.target.value)}
                placeholder="Bright filtered window light..."
              />
            </div>
            <div className="admin-field">
              <label htmlFor="pe-water">Watering Schedule</label>
              <input
                id="pe-water"
                type="text"
                value={water}
                onChange={(e) => setWater(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="pe-soil">Soil Mix</label>
              <input
                id="pe-soil"
                type="text"
                value={soil}
                onChange={(e) => setSoil(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="pe-humidity">Humidity</label>
              <input
                id="pe-humidity"
                type="text"
                value={humidity}
                onChange={(e) => setHumidity(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="pe-temp">Temperature</label>
              <input
                id="pe-temp"
                type="text"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="pe-feed">Feeding Schedule</label>
              <input
                id="pe-feed"
                type="text"
                value={feedSchedule}
                onChange={(e) => setFeedSchedule(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-field" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="pe-tips">Gardener Tips (one per line)</label>
            <textarea
              id="pe-tips"
              rows={2}
              value={careTipsText}
              onChange={(e) => setCareTipsText(e.target.value)}
              placeholder={'Rotate a quarter-turn every two weeks.\nWipe leaves monthly.'}
            />
          </div>

          <label className="admin-check-label" style={{ marginTop: '0.75rem' }}>
            <input
              type="checkbox"
              checked={petSafe}
              onChange={(e) => setPetSafe(e.target.checked)}
            />
            Pet-safe foliage (non-toxic to cats &amp; dogs)
          </label>
        </fieldset>
        </div>

        <div className="admin-editor-footer">
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-brand" disabled={saving || uploadingIdx !== null}>
            {saving ? 'Saving to Supabase...' : isEditing ? 'Save Changes' : 'Create Plant & QR Tags'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

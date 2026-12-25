import { useMemo, useState } from 'react';
import { QrCode as QrIcon } from 'lucide-react';
import { CATEGORIES } from '../data/plants';
import type { NurseryZone, Plant } from '../types/catalogue';
import { getPlantPriceSummary, normalizeCode } from '../utils/catalogue';
import { PlantCard } from '../components/PlantCard';

interface CatalogueViewProps {
  plants: Plant[];
  zones: NurseryZone[];
  initialCategory?: string;
  initialCollection?: string;
  initialZone?: string;
  onOpenPlant: (code: string, fromScan?: boolean) => void;
  onQuickAdd: (plant: Plant) => void;
  onShowQrTag: (code: string) => void;
  onOpenScanner: () => void;
}

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name';

export function CatalogueView({
  plants,
  zones,
  initialCategory,
  initialCollection,
  initialZone,
  onOpenPlant,
  onQuickAdd,
  onShowQrTag,
  onOpenScanner,
}: CatalogueViewProps) {
  const [category, setCategory] = useState<string>(initialCategory ?? 'All Plants');
  const [collection, setCollection] = useState<string>(initialCollection ?? 'all');
  const [zone, setZone] = useState<string>(initialZone ?? 'all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('featured');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qNorm = normalizeCode(search);

    const list = plants.filter((plant) => {
      if (category !== 'All Plants' && plant.category !== category) return false;
      if (collection !== 'all' && !plant.collections.includes(collection as never)) return false;
      if (zone !== 'all' && plant.location.zoneId !== zone) return false;

      if (q) {
        const textMatch =
          plant.name.toLowerCase().includes(q) ||
          plant.botanicalName.toLowerCase().includes(q) ||
          plant.category.toLowerCase().includes(q) ||
          plant.location.summary.toLowerCase().includes(q);
        const codeMatch = plant.variants.some((v) =>
          qNorm ? normalizeCode(v.code).includes(qNorm) : false
        );
        if (!textMatch && !codeMatch) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort(
        (a, b) => getPlantPriceSummary(a).minPrice - getPlantPriceSummary(b).minPrice
      );
    }
    if (sortBy === 'price-desc') {
      return [...list].sort(
        (a, b) => getPlantPriceSummary(b).minPrice - getPlantPriceSummary(a).minPrice
      );
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [plants, category, collection, zone, search, sortBy]);

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-heading" style={{ textAlign: 'start', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem' }}>
          <div>
            <p className="hero-eyebrow" style={{ marginBottom: '0.35rem' }}>Live Inventory</p>
            <h1 id="main-heading" tabIndex={-1} className="section-title-green">
              Plant Catalogue
            </h1>
            <p className="section-lead">
              Showing {filtered.length} of {plants.length} plant varieties ({plants.reduce((n, p) => n + p.variants.length, 0)} master QR tag codes).
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onOpenScanner}>
            <QrIcon size={15} aria-hidden="true" />
            Scan Pot QR
          </button>
        </div>

        <search>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <label htmlFor="catalogue-search" className="visually-hidden">
              Search plants by name, botanical name, zone, or tag code
            </label>
            <input
              id="catalogue-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by plant name, zone, or code (e.g. MON10)"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              style={{
                flex: '1 1 280px',
                minBlockSize: '46px',
                padding: '0.6rem 1rem',
                border: '1px solid var(--color-border-strong)',
                background: 'var(--color-bg)',
                fontSize: '0.9rem',
              }}
            />

            <label htmlFor="catalogue-zone" className="visually-hidden">
              Filter by nursery zone
            </label>
            <select
              id="catalogue-zone"
              className="filter-select"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              style={{ minBlockSize: '46px' }}
            >
              <option value="all">All Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code} — {z.name}
                </option>
              ))}
            </select>

            <label htmlFor="catalogue-sort" className="visually-hidden">
              Sort plants
            </label>
            <select
              id="catalogue-sort"
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              style={{ minBlockSize: '46px' }}
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </search>

        <div className="filter-bar">
          <div className="filter-pills" role="group" aria-label="Plant categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className="filter-pill"
                aria-pressed={category === cat}
                onClick={() => {
                  setCategory(cat);
                  setCollection('all');
                }}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              className="filter-pill"
              aria-pressed={collection === 'easy-care'}
              onClick={() =>
                setCollection((prev) => (prev === 'easy-care' ? 'all' : 'easy-care'))
              }
            >
              Easy Care
            </button>
          </div>

          {(category !== 'All Plants' || collection !== 'all' || zone !== 'all' || search) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCategory('All Plants');
                setCollection('all');
                setZone('all');
                setSearch('');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', paddingBlock: '4rem', color: 'var(--color-ink-muted)' }}>
            <p style={{ fontSize: '1.05rem', color: 'var(--color-ink)', marginBottom: '0.5rem' }}>
              No plants match your current filters.
            </p>
            <p style={{ fontSize: '0.875rem', marginBottom: '1.25rem' }}>
              Try clearing your search or checking a different nursery zone.
            </p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setCategory('All Plants');
                setCollection('all');
                setZone('all');
                setSearch('');
              }}
            >
              Show All Plants
            </button>
          </div>
        ) : (
          <div className="plant-grid">
            {filtered.map((plant) => (
              <PlantCard
                key={plant.id}
                plant={plant}
                onOpenPlant={(code) => onOpenPlant(code, false)}
                onQuickAdd={onQuickAdd}
                onShowQrTag={onShowQrTag}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

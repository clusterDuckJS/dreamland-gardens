import { useMemo, useState } from 'react';
import { ExternalLink, Printer, RotateCcw } from 'lucide-react';
import { formatPrice, STORE_CONFIG } from '../config/store';
import type { AppRoute, NurseryZone, Plant } from '../types/catalogue';
import { buildTagDeepLink, getAllTagEntries, type PriceOverrides } from '../utils/catalogue';
import { BrandLeafIcon } from '../components/BrandLogo';
import { QrCode } from '../components/QrCode';

interface DisplayTagsViewProps {
  plants: Plant[];
  zones: NurseryZone[];
  isAdmin: boolean;
  overrides: PriceOverrides;
  onUpdatePrice: (code: string, price: number, compareAtPrice?: number) => Promise<void> | void;
  onResetPrices: () => void;
  onOpenPlant: (code: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function DisplayTagsView({
  plants,
  zones,
  isAdmin,
  overrides,
  onUpdatePrice,
  onResetPrices,
  onOpenPlant,
  onNavigate,
}: DisplayTagsViewProps) {
  const [zoneFilter, setZoneFilter] = useState('all');
  const [showPricesOnStake, setShowPricesOnStake] = useState(false);
  const [mode, setMode] = useState<'stakes' | 'pricing'>('stakes');
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});

  const entries = useMemo(() => {
    const all = getAllTagEntries(plants);
    if (zoneFilter === 'all') return all;
    return all.filter((entry) => entry.plant.location.zoneId === zoneFilter);
  }, [plants, zoneFilter]);

  const overrideCount = Object.keys(overrides).length;

  const handleSavePrice = (code: string, fallbackPrice: number, compareAt?: number) => {
    const raw = draftPrices[code];
    const parsed = raw !== undefined ? Number(raw) : fallbackPrice;
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onUpdatePrice(code, Math.round(parsed), compareAt);
  };

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-heading no-print" style={{ textAlign: 'start' }}>
          <p className="hero-eyebrow" style={{ marginBottom: '0.35rem' }}>
            Nursery Staff Tools · 1 Master Tag per Variant
          </p>
          <h1 id="main-heading" tabIndex={-1} className="section-title-green">
            Display QR Tags &amp; Live Pricing
          </h1>
          <p className="section-lead" style={{ maxWidth: '68ch' }}>
            Only print <strong>one weather-proof stake per plant type and variant</strong> (
            {entries.length} tags shown). Leave prices off the printed stakes so you can update
            pricing right here without ever reprinting labels.
          </p>
        </div>

        <div className="tags-toolbar no-print">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className={`filter-pill${mode === 'stakes' ? '' : ''}`}
              aria-pressed={mode === 'stakes'}
              onClick={() => setMode('stakes')}
            >
              Printable QR Stakes ({entries.length})
            </button>
            <button
              type="button"
              className="filter-pill"
              aria-pressed={mode === 'pricing'}
              onClick={() => setMode('pricing')}
            >
              Quick Price Editor {overrideCount > 0 ? `(${overrideCount} edited)` : ''}
            </button>

            <label htmlFor="tags-zone-filter" className="visually-hidden">
              Filter tags by zone
            </label>
            <select
              id="tags-zone-filter"
              className="filter-select"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
            >
              <option value="all">All Nursery Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code} — {z.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.9rem' }}>
            {mode === 'stakes' && (
              <>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8125rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={showPricesOnStake}
                    onChange={(e) => setShowPricesOnStake(e.target.checked)}
                    style={{ accentColor: 'var(--color-brand)' }}
                  />
                  Show price on printed tag
                </label>

                <button
                  type="button"
                  className="btn btn-solid btn-sm"
                  onClick={() => window.print()}
                >
                  <Printer size={15} aria-hidden="true" />
                  Print Sheet
                </button>
              </>
            )}

            {mode === 'pricing' && !isAdmin && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onNavigate({ view: 'admin' })}
              >
                Sign In to Sync Live
              </button>
            )}

            {mode === 'pricing' && !isAdmin && overrideCount > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onResetPrices}>
                <RotateCcw size={14} aria-hidden="true" />
                Reset Demo Prices
              </button>
            )}
          </div>
        </div>

        {mode === 'stakes' ? (
          <div className="tags-print-grid">
            {entries.map(({ plant, variant }) => (
              <article key={variant.code} className="tag-stake-card">
                <span className="tag-stake-brand">
                  <BrandLeafIcon className="brand-leaf" />
                  {STORE_CONFIG.name}
                </span>
                <h2 className="tag-stake-name">{plant.name}</h2>
                <p className="tag-stake-variant">
                  {variant.label} · {variant.potFinish}
                </p>

                <QrCode
                  value={buildTagDeepLink(variant.code)}
                  size={136}
                  label={`QR code for ${plant.name} ${variant.label}, code ${variant.code}`}
                />

                <p className="tag-stake-code">{variant.code}</p>

                {showPricesOnStake ? (
                  <p className="tag-stake-price price-text">{formatPrice(variant.price)}</p>
                ) : (
                  <p className="tag-stake-hint">Scan QR or enter code for live price &amp; care</p>
                )}

                <p className="tag-stake-hint" style={{ marginTop: '0.25rem' }}>
                  {plant.location.summary}
                </p>

                <div className="tag-stake-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onOpenPlant(variant.code)}
                  >
                    <ExternalLink size={13} aria-hidden="true" />
                    Preview Scan
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <caption>
                {isAdmin
                  ? 'Signed in as Admin — saving a price writes directly to Supabase Postgres for every customer scanning that QR tag.'
                  : 'Preview mode — changes stay in this browser until you sign in via Admin Console to publish live to Supabase.'}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Tag Code</th>
                  <th scope="col">Plant &amp; Variant</th>
                  <th scope="col">Zone</th>
                  <th scope="col">Current Price</th>
                  <th scope="col">Update Price ({STORE_CONFIG.currencySymbol})</th>
                  <th scope="col">Preview</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(({ plant, variant }) => {
                  const isEdited = Boolean(overrides[variant.code]);
                  return (
                    <tr key={variant.code}>
                      <td>
                        <span className="mono-code" style={{ color: 'var(--color-brand-text)' }}>
                          {variant.code}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--color-ink-strong)' }}>
                          {plant.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                          {variant.label} · {variant.potFinish}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--color-ink-secondary)' }}>
                        {plant.location.zoneName}
                      </td>
                      <td className="price-text">
                        <strong>{formatPrice(variant.price)}</strong>
                        {isEdited && (
                          <span
                            style={{
                              display: 'inline-block',
                              marginLeft: '0.45rem',
                              fontSize: '0.68rem',
                              color: 'var(--color-brand-text)',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                            }}
                          >
                            Edited
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <label htmlFor={`price-${variant.code}`} className="visually-hidden">
                            New price for {plant.name} {variant.label}
                          </label>
                          <input
                            id={`price-${variant.code}`}
                            type="number"
                            min={1}
                            step={10}
                            className="price-edit-input"
                            value={draftPrices[variant.code] ?? String(variant.price)}
                            onChange={(e) =>
                              setDraftPrices((prev) => ({
                                ...prev,
                                [variant.code]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-brand btn-sm"
                            onClick={() =>
                              handleSavePrice(variant.code, variant.price, variant.compareAtPrice)
                            }
                          >
                            Save
                          </button>
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onOpenPlant(variant.code)}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

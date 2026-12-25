import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Droplets,
  Leaf,
  MapPin,
  Minus,
  Plus,
  QrCode as QrIcon,
  Share2,
  ShieldCheck,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { formatPrice } from '../config/store';
import type { AppRoute, Plant } from '../types/catalogue';
import { buildTagDeepLink, findVariantByCode } from '../utils/catalogue';
import { PlantCard } from '../components/PlantCard';

interface PlantDetailViewProps {
  plants: Plant[];
  code: string;
  fromScan?: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenPlant: (code: string, fromScan?: boolean) => void;
  onAddToList: (plantId: string, variantCode: string, qty: number) => void;
  onShowQrTag: (code: string) => void;
  onOpenLookup: () => void;
}

type PdpTab = 'care' | 'specs' | 'tags';

export function PlantDetailView({
  plants,
  code,
  fromScan,
  onNavigate,
  onOpenPlant,
  onAddToList,
  onShowQrTag,
  onOpenLookup,
}: PlantDetailViewProps) {
  const resolved = findVariantByCode(plants, code);
  const [selectedCode, setSelectedCode] = useState(resolved?.variant.code ?? code);
  const [activeImage, setActiveImage] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<PdpTab>('care');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const match = findVariantByCode(plants, code);
    if (match) {
      setSelectedCode(match.variant.code);
      setActiveImage(match.variant.image);
      setQty(1);
    }
  }, [code, plants]);

  if (!resolved) {
    return (
      <section className="section">
        <div className="container" style={{ textAlign: 'center', maxWidth: '520px' }}>
          <h1 id="main-heading" tabIndex={-1} className="section-title-green" style={{ marginBottom: '0.75rem' }}>
            Tag Code Not Found
          </h1>
          <p style={{ color: 'var(--color-ink-secondary)', marginBottom: '1.75rem' }}>
            We could not find a display tag matching <span className="mono-code">{code}</span>.
            Double-check the alphanumeric code on the stake or try browsing our catalogue.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center' }}>
            <button type="button" className="btn btn-solid" onClick={onOpenLookup}>
              Enter Another Code
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => onNavigate({ view: 'catalogue' })}
            >
              Browse Catalogue
            </button>
          </div>
        </div>
      </section>
    );
  }

  const { plant } = resolved;
  const activeVariant =
    plant.variants.find((v) => v.code === selectedCode) ?? resolved.variant;

  const thumbnails = Array.from(
    new Set([activeVariant.image, ...plant.variants.map((v) => v.image), ...plant.gallery])
  );
  const mainImage = activeImage || activeVariant.image;

  const related = plants
    .filter((p) => p.id !== plant.id)
    .sort((a, b) =>
      Number(b.category === plant.category) - Number(a.category === plant.category)
    )
    .slice(0, 4);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeVariant.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleShare = async () => {
    const link = buildTagDeepLink(activeVariant.code);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${plant.name} (${activeVariant.label})`,
          text: `${plant.name} — ${formatPrice(activeVariant.price)} [Tag: ${activeVariant.code}]`,
          url: link,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <section className="section-tight">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ view: 'home' });
            }}
          >
            Home
          </a>
          <span aria-hidden="true">›</span>
          <a
            href="#/catalogue"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ view: 'catalogue', category: plant.category });
            }}
          >
            {plant.category}
          </a>
          <span aria-hidden="true">›</span>
          <span aria-current="page" style={{ color: 'var(--color-ink)' }}>
            {plant.name}
          </span>
        </nav>

        {fromScan && (
          <div className="scan-match-banner" role="status">
            <span>
              Matched display tag{' '}
              <strong className="mono-code" style={{ color: 'var(--color-brand-text)' }}>
                {activeVariant.code}
              </strong>{' '}
              — live nursery price for <strong>{activeVariant.label}</strong> is shown below.
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onOpenLookup}
              style={{ background: '#fff' }}
            >
              Scan Another
            </button>
          </div>
        )}

        {/* 3-Column Upper PDP matching MinPlant */}
        <div className="pdp-upper">
          {/* Column 1: Main image + vertical thumbnail rail */}
          <div className="pdp-gallery">
            <div className="pdp-main-image">
              {activeVariant.stockStatus === 'sold-out' && (
                <span className="badge-soldout plant-badge-tl">Sold Out</span>
              )}
              {activeVariant.stockStatus === 'low-stock' && (
                <span className="badge-lowstock plant-badge-tl">Low Stock</span>
              )}
              {activeVariant.compareAtPrice &&
                activeVariant.compareAtPrice > activeVariant.price &&
                activeVariant.stockStatus !== 'sold-out' && (
                  <span className="badge-sale plant-badge-tr">Sale</span>
                )}
              <img
                src={mainImage}
                alt={`${plant.name} — ${activeVariant.label} in ${activeVariant.potFinish}`}
                width={800}
                height={800}
              />
            </div>

            <div className="pdp-thumbs" aria-label="Plant photos">
              {thumbnails.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  className="pdp-thumb-btn"
                  aria-current={mainImage === src ? 'true' : undefined}
                  aria-label={`View photo ${idx + 1} of ${plant.name}`}
                  onClick={() => setActiveImage(src)}
                >
                  <img src={src} alt="" width={120} height={120} />
                </button>
              ))}
            </div>
          </div>

          {/* Column 2: Price, Tag Code, Variant Selectors, Actions */}
          <div>
            <h1 id="main-heading" tabIndex={-1} className="pdp-title">
              {plant.name}
            </h1>
            <p className="pdp-botanical">{plant.botanicalName}</p>

            <div className="pdp-price-row">
              {activeVariant.compareAtPrice &&
                activeVariant.compareAtPrice > activeVariant.price && (
                  <span className="pdp-compare">
                    {formatPrice(activeVariant.compareAtPrice)}
                  </span>
                )}
              <span className="pdp-price">{formatPrice(activeVariant.price)}</span>
            </div>

            <div className="pdp-tag-box">
              <div>
                <span className="pdp-tag-label">Display Tag Code (1 QR per variant)</span>
                <span className="pdp-tag-value">{activeVariant.code}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleCopyCode}
                  aria-label={`Copy tag code ${activeVariant.code}`}
                >
                  {copiedCode ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onShowQrTag(activeVariant.code)}
                >
                  <QrIcon size={14} aria-hidden="true" />
                  QR Tag
                </button>
              </div>
            </div>

            <div className="pdp-option-group">
              <div>
                <span className="pdp-option-label">Pot Size &amp; Variant</span>
                <span className="pdp-option-hint">{activeVariant.heightRange}</span>
              </div>
              <div className="variant-chips" role="group" aria-label="Select pot size or variant">
                {plant.variants.map((variant) => (
                  <button
                    key={variant.code}
                    type="button"
                    className="variant-chip"
                    aria-pressed={variant.code === activeVariant.code}
                    onClick={() => {
                      setSelectedCode(variant.code);
                      setActiveImage(variant.image);
                      onOpenPlant(variant.code, false);
                    }}
                  >
                    {variant.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pdp-option-group">
              <div>
                <span className="pdp-option-label">Pot Finish</span>
                <span className="pdp-option-hint">{activeVariant.potFinish}</span>
              </div>
              <div className="pdp-swatch-row" role="group" aria-label="Pot finishes">
                {plant.variants.map((variant) => (
                  <button
                    key={variant.code}
                    type="button"
                    className="swatch-ring"
                    aria-pressed={variant.code === activeVariant.code}
                    aria-label={`${variant.potFinish} (${variant.label})`}
                    onClick={() => {
                      setSelectedCode(variant.code);
                      setActiveImage(variant.image);
                    }}
                  >
                    <span style={{ backgroundColor: variant.swatchHex }} />
                  </button>
                ))}
              </div>
            </div>

            <div className="pdp-actions">
              <button
                type="button"
                className="btn btn-solid"
                style={{ flex: '1 1 200px' }}
                disabled={activeVariant.stockStatus === 'sold-out'}
                onClick={() => onAddToList(plant.id, activeVariant.code, qty)}
              >
                {activeVariant.stockStatus === 'sold-out'
                  ? 'Currently Sold Out'
                  : 'Add to Nursery List'}
              </button>

              <div className="qty-stepper" aria-label="Quantity">
                <button
                  type="button"
                  onClick={() => setQty((n) => Math.max(1, n - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} aria-hidden="true" />
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((n) => n + 1)}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="pdp-meta-list">
              <p>
                <strong>Category</strong> {plant.category}
              </p>
              <p>
                <strong>Bench</strong> {plant.location.summary} · {plant.location.bench}
              </p>
              <p>
                <strong>Pet Safety</strong>{' '}
                {plant.care.petSafe ? 'Pet-friendly foliage' : 'Keep out of reach of pets'}
              </p>
              <div style={{ marginTop: '0.4rem' }}>
                <button
                  type="button"
                  onClick={handleShare}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    border: 0,
                    padding: 0,
                    background: 'transparent',
                    color: 'var(--color-ink)',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                  }}
                >
                  <Share2 size={14} aria-hidden="true" />
                  {copiedLink ? 'Direct Tag Link Copied' : 'Share Direct Link'}
                </button>
              </div>
            </div>
          </div>

          {/* Column 3: 3 Stacked Hairline Cards echoing MinPlant */}
          <aside className="pdp-side-cards" aria-label="Nursery bench summary">
            <div className="pdp-side-card">
              <MapPin size={24} strokeWidth={1.4} className="trust-card-icon" aria-hidden="true" />
              <div>
                <h3>Nursery Location</h3>
                <p>{plant.location.summary}</p>
                <p style={{ color: 'var(--color-ink-secondary)', marginTop: '0.15rem' }}>
                  {plant.location.area} · {plant.location.bench}
                </p>
              </div>
            </div>

            <div className="pdp-side-card">
              <ShieldCheck size={24} strokeWidth={1.4} className="trust-card-icon" aria-hidden="true" />
              <div>
                <h3>Bench Stock</h3>
                <p className={`stock-dot ${activeVariant.stockStatus}`}>
                  {activeVariant.stockStatus === 'in-stock'
                    ? `In Stock · ~${activeVariant.benchCount} pots available`
                    : activeVariant.stockStatus === 'low-stock'
                    ? `Low Stock · Only ${activeVariant.benchCount} left`
                    : 'Sold Out on Bench'}
                </p>
                {activeVariant.stockNote && (
                  <p style={{ marginTop: '0.2rem' }}>{activeVariant.stockNote}</p>
                )}
              </div>
            </div>

            <div className="pdp-side-card">
              <Sun size={24} strokeWidth={1.4} className="trust-card-icon" aria-hidden="true" />
              <div>
                <h3>Quick Care</h3>
                <p>{plant.care.light}</p>
                <p style={{ marginTop: '0.15rem' }}>
                  Level: {plant.care.difficulty} · {plant.care.matureHeight}
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* Lower PDP Tabs */}
        <div className="pdp-tabs-section">
          <div className="tab-bar" role="tablist" aria-label="Plant details">
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={tab === 'care'}
              onClick={() => setTab('care')}
            >
              Care Guide
            </button>
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={tab === 'specs'}
              onClick={() => setTab('specs')}
            >
              Specifications
            </button>
            <button
              type="button"
              role="tab"
              className="tab-btn"
              aria-selected={tab === 'tags'}
              onClick={() => setTab('tags')}
            >
              All Variant Codes ({plant.variants.length})
            </button>
          </div>

          {tab === 'care' && (
            <div>
              <p style={{ maxWidth: '68ch', marginInline: 'auto', textAlign: 'center', color: 'var(--color-ink-secondary)', marginBottom: '2rem', fontSize: '0.94rem' }}>
                {plant.description}
              </p>

              <div className="care-grid">
                <div className="care-cell">
                  <div className="care-cell-head">
                    <Sun size={15} aria-hidden="true" /> Light
                  </div>
                  <p>{plant.care.lightDetail}</p>
                </div>
                <div className="care-cell">
                  <div className="care-cell-head">
                    <Droplets size={15} aria-hidden="true" /> Watering
                  </div>
                  <p>{plant.care.water}</p>
                </div>
                <div className="care-cell">
                  <div className="care-cell-head">
                    <Wind size={15} aria-hidden="true" /> Humidity
                  </div>
                  <p>{plant.care.humidity}</p>
                </div>
                <div className="care-cell">
                  <div className="care-cell-head">
                    <Thermometer size={15} aria-hidden="true" /> Temperature
                  </div>
                  <p>{plant.care.temperature}</p>
                </div>
              </div>

              <div style={{ maxWidth: '68ch', marginInline: 'auto' }}>
                <h2 style={{ fontSize: '0.82rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem', color: 'var(--color-ink-strong)' }}>
                  Gardener Notes
                </h2>
                <ul style={{ display: 'grid', gap: '0.6rem', fontSize: '0.9rem', color: 'var(--color-ink-secondary)' }}>
                  {plant.careTips.map((tip) => (
                    <li key={tip} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                      <Leaf size={15} style={{ flexShrink: 0, marginTop: '0.28rem', color: 'var(--color-brand)' }} aria-hidden="true" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'specs' && (
            <div className="data-table-wrap">
              <table className="data-table">
                <caption>Horticultural profile for {plant.name} ({plant.botanicalName})</caption>
                <tbody>
                  <tr>
                    <th scope="row">Botanical Name</th>
                    <td><em>{plant.botanicalName}</em></td>
                  </tr>
                  <tr>
                    <th scope="row">Recommended Soil</th>
                    <td>{plant.care.soil}</td>
                  </tr>
                  <tr>
                    <th scope="row">Feeding Schedule</th>
                    <td>{plant.care.feedSchedule}</td>
                  </tr>
                  <tr>
                    <th scope="row">Mature Height</th>
                    <td>{plant.care.matureHeight}</td>
                  </tr>
                  <tr>
                    <th scope="row">Care Difficulty</th>
                    <td>{plant.care.difficulty}</td>
                  </tr>
                  <tr>
                    <th scope="row">Pet Safety</th>
                    <td>{plant.care.petSafe ? 'Safe around cats & dogs' : 'Toxic if chewed — keep elevated'}</td>
                  </tr>
                  <tr>
                    <th scope="row">Nursery Location</th>
                    <td>{plant.location.summary} · {plant.location.bench}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {tab === 'tags' && (
            <div className="data-table-wrap">
              <table className="data-table">
                <caption>
                  Each row below corresponds to one master QR display stake placed with that pot size group.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Tag Code</th>
                    <th scope="col">Pot Size / Variant</th>
                    <th scope="col">Pot Finish</th>
                    <th scope="col">Price</th>
                    <th scope="col">Bench Status</th>
                    <th scope="col">Display Stake</th>
                  </tr>
                </thead>
                <tbody>
                  {plant.variants.map((variant) => (
                    <tr key={variant.code}>
                      <td>
                        <span className="mono-code" style={{ color: 'var(--color-brand-text)' }}>
                          {variant.code}
                        </span>
                      </td>
                      <td>{variant.label}</td>
                      <td>{variant.potFinish}</td>
                      <td className="price-text">
                        <strong>{formatPrice(variant.price)}</strong>
                        {variant.compareAtPrice && variant.compareAtPrice > variant.price && (
                          <span className="price-compare" style={{ marginLeft: '0.45rem' }}>
                            {formatPrice(variant.compareAtPrice)}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`stock-dot ${variant.stockStatus}`}>
                          {variant.stockStatus === 'in-stock'
                            ? `In Stock (~${variant.benchCount})`
                            : variant.stockStatus === 'low-stock'
                            ? `Low (${variant.benchCount})`
                            : 'Sold Out'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onShowQrTag(variant.code)}
                        >
                          <QrIcon size={14} aria-hidden="true" />
                          View QR
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Related Plants */}
        <div style={{ marginTop: 'clamp(3.25rem, 6vw, 5rem)' }}>
          <div className="section-heading">
            <h2 className="section-title-green" style={{ fontSize: 'clamp(1.4rem, 1.1rem + 0.8vw, 1.85rem)' }}>
              You Might Also Like
            </h2>
          </div>
          <div className="plant-grid">
            {related.map((item) => (
              <PlantCard
                key={item.id}
                plant={item}
                onOpenPlant={(nextCode) => onOpenPlant(nextCode, false)}
                onQuickAdd={(p) => onAddToList(p.id, p.variants[0].code, 1)}
                onShowQrTag={onShowQrTag}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

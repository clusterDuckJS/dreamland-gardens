import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  QrCode as QrIcon,
  Send,
  Tag,
} from 'lucide-react';
import { FEATURED_LOOKUP_CODES } from '../data/plants';
import { formatPrice, STORE_CONFIG } from '../config/store';
import type { AppRoute, Plant } from '../types/catalogue';
import { findVariantByCode, getSuggestions } from '../utils/catalogue';
import { PlantCard } from '../components/PlantCard';

interface HomeViewProps {
  plants: Plant[];
  onNavigate: (route: AppRoute) => void;
  onOpenScanner: () => void;
  onOpenPlant: (code: string, fromScan?: boolean) => void;
  onQuickAdd: (plant: Plant) => void;
  onShowQrTag: (code: string) => void;
}

type HomeTab = 'new' | 'bestseller' | 'easy-care' | 'all';

export function HomeView({
  plants,
  onNavigate,
  onOpenScanner,
  onOpenPlant,
  onQuickAdd,
  onShowQrTag,
}: HomeViewProps) {
  const [activeTab, setActiveTab] = useState<HomeTab>('new');
  const [codeQuery, setCodeQuery] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('');

  const suggestions = useMemo(() => {
    if (!codeQuery.trim()) return [];
    return getSuggestions(plants, codeQuery, 5);
  }, [plants, codeQuery]);

  const STUDIO_FIRST_IDS = [
    'monstera-deliciosa',
    'aloe-vera',
    'zz-plant-emerald',
    'peace-lily',
  ];

  const tabPlants = useMemo(() => {
    const base =
      activeTab === 'all'
        ? plants
        : plants.filter((p) => p.collections.includes(activeTab));
    const list = base.length ? base : plants;
    return [...list].sort((a, b) => {
      const ia = STUDIO_FIRST_IDS.indexOf(a.id);
      const ib = STUDIO_FIRST_IDS.indexOf(b.id);
      const ra = ia === -1 ? 99 : ia;
      const rb = ib === -1 ? 99 : ib;
      return ra - rb;
    });
  }, [plants, activeTab]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeQuery.trim();
    if (!cleaned) {
      setLookupError('Enter a plant tag code (for example MON06) or tap Scan QR.');
      return;
    }
    const exact = findVariantByCode(plants, cleaned);
    if (exact) {
      setLookupError('');
      setCodeQuery('');
      onOpenPlant(exact.variant.code, true);
      return;
    }
    if (suggestions.length > 0) {
      const first = suggestions[0];
      setLookupError('');
      setCodeQuery('');
      onOpenPlant(first.variant.code, false);
      return;
    }
    setLookupError(`No tag matched "${cleaned}". Check the stake code (e.g. MON06, SNK04).`);
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setNewsletterStatus('Please enter a valid email address.');
      return;
    }
    try {
      localStorage.setItem(STORE_CONFIG.storageKeys.newsletter, cleaned);
    } catch {
      // Ignore storage error
    }
    setNewsletterStatus('You are on the list for seasonal arrivals and weekend offers.');
    setNewsletterEmail('');
  };

  return (
    <>
      {/* Hero Section — MinPlant Studio Aesthetic with Instant Tag Lookup */}
      <section className="hero-section" aria-label="Nursery catalogue lookup">
        <img
          src="./images/hero-pothos.jpg"
          alt=""
          className="hero-bg-desktop"
          width={1600}
          height={900}
          fetchPriority="high"
        />

        <div className="container-wide hero-grid">
          <div className="hero-copy">
            <p className="hero-eyebrow">{STORE_CONFIG.location} · Open Daily</p>
            <h1 className="hero-title" id="main-heading" tabIndex={-1}>
              Live Nursery<br />Catalogue
            </h1>
            <p className="hero-subtitle">
              Look for the single display QR tag per plant variant, scan it with your phone, or
              enter the alphanumeric code below to view live prices and care notes.
            </p>

            <div className="hero-lookup-card">
              <search>
                <form className="hero-lookup-form" onSubmit={handleLookupSubmit}>
                  <label htmlFor="hero-code-input" className="visually-hidden">
                    Plant tag code or plant name
                  </label>
                  <input
                    id="hero-code-input"
                    type="search"
                    className="hero-lookup-input"
                    value={codeQuery}
                    onChange={(e) => {
                      setCodeQuery(e.target.value);
                      if (lookupError) setLookupError('');
                    }}
                    placeholder="Tag code (e.g. MON06) or name"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="search"
                    aria-describedby={lookupError ? 'hero-lookup-error' : undefined}
                  />
                  <button type="submit" className="hero-lookup-submit">
                    Find Price
                  </button>
                </form>
              </search>

              {lookupError && (
                <p id="hero-lookup-error" role="alert" className="hero-error">
                  {lookupError}
                </p>
              )}

              {suggestions.length > 0 && (
                <ul className="hero-suggestions" aria-label="Matching plant tags">
                  {suggestions.map(({ plant, variant }) => (
                    <li key={variant.code}>
                      <button
                        type="button"
                        className="suggestion-item"
                        onClick={() => {
                          setCodeQuery('');
                          onOpenPlant(variant.code, true);
                        }}
                      >
                        <span className="suggestion-meta">
                          <img src={variant.image} alt="" className="suggestion-thumb" />
                          <span>
                            <span className="suggestion-title" style={{ display: 'block' }}>
                              {plant.name}
                            </span>
                            <span className="suggestion-sub">
                              {variant.label} · {plant.location.zoneName}
                            </span>
                          </span>
                        </span>
                        <span className="suggestion-right">
                          <span className="suggestion-code">{variant.code}</span>
                          <span className="suggestion-price price-text">
                            {formatPrice(variant.price)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="hero-actions-row">
                <button type="button" className="btn btn-outline" onClick={onOpenScanner}>
                  <QrIcon size={17} strokeWidth={1.7} aria-hidden="true" />
                  Scan Pot QR
                </button>
                <div className="hero-sample-codes">
                  <span>Try:</span>
                  {FEATURED_LOOKUP_CODES.slice(0, 3).map((code) => (
                    <button
                      key={code}
                      type="button"
                      className="sample-chip"
                      onClick={() => onOpenPlant(code, true)}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div aria-hidden="true" />
        </div>

        <div className="hero-media hero-media-mobile">
          <img
            src="./images/hero-pothos.jpg"
            alt="Trailing golden pothos plant in a matte terracotta pot"
            width={1200}
            height={675}
          />
        </div>
      </section>

      {/* 2-Column Category Promo Cards — Mirrors MinPlant */}
      <section className="promo-section" aria-label="Featured collections">
        <div className="container-wide promo-grid">
          <div className="promo-card">
            <div className="promo-copy">
              <p className="promo-eyebrow">Zone A · Shade House</p>
              <h2 className="promo-title">Indoor<br />Foliage</h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onNavigate({ view: 'catalogue', category: 'Indoor Foliage' })}
              >
                Browse Plants
              </button>
            </div>
            <div className="promo-media">
              <img
                src="./images/promo-indoor.jpg"
                alt="Sculptural green aloe plant inside a pale stoneware pot"
                width={800}
                height={450}
              />
            </div>
          </div>

          <div className="promo-card">
            <div className="promo-copy">
              <p className="promo-eyebrow">Zone C &amp; D · Sun &amp; Arid</p>
              <h2 className="promo-title">Easy Care &amp;<br />Outdoor</h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onNavigate({ view: 'catalogue', collection: 'easy-care' })}
              >
                Explore All
              </button>
            </div>
            <div className="promo-media">
              <img
                src="./images/peace-lily.jpg"
                alt="Peace lily blooming in a matte white ceramic cylinder pot"
                width={800}
                height={800}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Tabbed Product Grid */}
      <section className="section" aria-labelledby="catalogue-heading">
        <div className="container">
          <div className="section-heading">
            <h2 id="catalogue-heading" className="visually-hidden">
              Featured Nursery Plants
            </h2>
            <div className="tab-bar" role="tablist" aria-label="Plant collections">
              {(
                [
                  ['new', 'New Arrivals'],
                  ['bestseller', 'Best Sellers'],
                  ['easy-care', 'Easy Care'],
                  ['all', 'All Plants'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  className="tab-btn"
                  aria-selected={activeTab === key}
                  onClick={() => setActiveTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="plant-grid">
            {tabPlants.map((plant) => (
              <PlantCard
                key={plant.id}
                plant={plant}
                onOpenPlant={(code) => onOpenPlant(code, false)}
                onQuickAdd={onQuickAdd}
                onShowQrTag={onShowQrTag}
              />
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '2.75rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => onNavigate({ view: 'catalogue' })}
            >
              View Full Catalogue ({plants.length} Varieties)
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* How Our Single-Tag QR System Works (3 Hairline Trust Boxes) */}
      <section className="section-tight" aria-labelledby="how-it-works-title">
        <div className="container">
          <div className="section-heading">
            <h2 id="how-it-works-title" className="section-title-green">
              How Pot Tags Work
            </h2>
            <p className="section-lead">
              One master display stake covers every matching pot in a plant group.
            </p>
          </div>

          <div className="steps-grid">
            <article className="trust-card">
              <Tag size={28} strokeWidth={1.4} className="trust-card-icon" aria-hidden="true" />
              <div>
                <h3 className="trust-card-title">01 · Find the Display Stake</h3>
                <p className="trust-card-text">
                  Not every pot carries a sticker. Look for the single weather-proof stake placed
                  with each plant species and pot size.
                </p>
              </div>
            </article>

            <article className="trust-card">
              <QrIcon size={28} strokeWidth={1.4} className="trust-card-icon" aria-hidden="true" />
              <div>
                <h3 className="trust-card-title">02 · Scan QR or Type Code</h3>
                <p className="trust-card-text">
                  Scan with any phone camera, or type the bold alphanumeric code like{' '}
                  <span className="mono-code">MON06</span> if sunlight makes scanning tricky.
                </p>
              </div>
            </article>

            <article className="trust-card">
              <CheckCircle2
                size={28}
                strokeWidth={1.4}
                className="trust-card-icon"
                aria-hidden="true"
              />
              <div>
                <h3 className="trust-card-title">03 · Live Price &amp; Care</h3>
                <p className="trust-card-text">
                  See today&rsquo;s price, alternate pot sizes, exact aisle location, and save
                  favourites to your nursery shortlist for billing.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Alternating Editorial Section — Mirrors MinPlant "Our Blog" */}
      <section className="section" aria-labelledby="nursery-journal-title">
        <div className="container">
          <div className="section-heading">
            <h2 id="nursery-journal-title" className="section-title-green">
              Inside Dreamland Gardens
            </h2>
          </div>

          <div className="editorial-stack">
            <article className="editorial-row">
              <div className="editorial-copy">
                <p className="editorial-eyebrow">Nursery Guide</p>
                <h3 className="editorial-title">
                  Explore Four Acclimatised Zones Before You Carry a Pot
                </h3>
                <p className="editorial-text">
                  Our benches are grouped by actual light and humidity—from the mist-cooled Shade
                  House to the full-sun Terrace—so every plant stays matched to the spot where it
                  will thrive at home.
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onNavigate({ view: 'zones' })}
                >
                  Explore Zones
                </button>
              </div>
              <div className="editorial-media">
                <img
                  src="./images/editorial-shadehouse.jpg"
                  alt="Airy sunlit shade house inside Dreamland Gardens lined with potted plants"
                  width={900}
                  height={675}
                  loading="lazy"
                />
              </div>
            </article>

            <article className="editorial-row is-reversed">
              <div className="editorial-copy">
                <p className="editorial-eyebrow">For Nursery Staff</p>
                <h3 className="editorial-title">
                  Update Prices Digitally Without Reprinting Pot Stakes
                </h3>
                <p className="editorial-text">
                  Print clean, weather-ready master QR stakes once for every plant type and
                  variant. When seasonal prices change, update them centrally and every existing
                  pot tag serves the new price instantly.
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onNavigate({ view: 'tags' })}
                >
                  Open Display Tags
                </button>
              </div>
              <div className="editorial-media">
                <img
                  src="./images/calathea.jpg"
                  alt="Overhead view of a potted Calathea orbifolia with striped silver-green leaves"
                  width={900}
                  height={675}
                  loading="lazy"
                />
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Framed Newsletter Strip — Mirrors MinPlant #518432 bordered Newsletter */}
      <section className="newsletter-section" aria-labelledby="newsletter-heading">
        <div className="container">
          <div className="newsletter-wrap">
            <div className="newsletter-visual">
              <img
                src="./images/monstera-terracotta.jpg"
                alt="Monstera deliciosa in a warm unglazed terracotta pot"
                width={600}
                height={600}
                loading="lazy"
              />
            </div>

            <div className="newsletter-box">
              <h2 id="newsletter-heading" className="newsletter-title">
                Seasonal Arrivals
              </h2>
              <p className="newsletter-text">
                Join our nursery dispatch for rare variegated restocks, flowering bench drops, and
                weekend potting workshops.
              </p>
              <form className="newsletter-form" onSubmit={handleNewsletter}>
                <label htmlFor="home-newsletter-email" className="visually-hidden">
                  Your email address
                </label>
                <input
                  id="home-newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="newsletter-input"
                />
                <button type="submit" className="newsletter-submit" aria-label="Subscribe">
                  <Send size={17} strokeWidth={1.6} aria-hidden="true" />
                </button>
              </form>
              {newsletterStatus && (
                <p role="status" className="newsletter-msg">
                  {newsletterStatus}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

import { ArrowRight, MapPin } from 'lucide-react';
import type { AppRoute, NurseryZone, Plant } from '../types/catalogue';

interface ZonesViewProps {
  plants: Plant[];
  zones: NurseryZone[];
  onNavigate: (route: AppRoute) => void;
}

export function ZonesView({ plants, zones, onNavigate }: ZonesViewProps) {
  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-heading" style={{ textAlign: 'start' }}>
          <p className="hero-eyebrow" style={{ marginBottom: '0.35rem' }}>Nursery Layout</p>
          <h1 id="main-heading" tabIndex={-1} className="section-title-green">
            Walking Zones &amp; Aisles
          </h1>
          <p className="section-lead" style={{ maxWidth: '60ch' }}>
            Every zone holds plants suited to the same light and moisture profile. Look for the
            green-accented display stake at the front of each bench group.
          </p>
        </div>

        <div className="zones-grid">
          {zones.map((zone) => {
            const count = plants.filter((p) => p.location.zoneId === zone.id).length;
            const tagCount = plants
              .filter((p) => p.location.zoneId === zone.id)
              .reduce((n, p) => n + p.variants.length, 0);

            return (
              <article key={zone.id} className="zone-card">
                <div className="zone-card-media">
                  <img
                    src={zone.image}
                    alt={`${zone.name} at Dreamland Gardens`}
                    width={800}
                    height={600}
                    loading="lazy"
                  />
                </div>
                <div className="zone-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span className="mono-code" style={{ fontSize: '0.76rem', color: 'var(--color-brand-text)' }}>
                      {zone.code}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                      {count} varieties · {tagCount} tags
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 500, color: 'var(--color-ink-strong)', marginBottom: '0.25rem' }}>
                    {zone.name}
                  </h2>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--color-ink-secondary)', marginBottom: '0.75rem' }}>
                    <MapPin size={13} aria-hidden="true" />
                    {zone.environment}
                  </p>
                  <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-muted)', marginBottom: '1.1rem', flex: 1 }}>
                    {zone.description}
                  </p>
                  <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.25rem' }}>
                    {zone.highlights.map((item) => (
                      <li
                        key={item}
                        style={{
                          padding: '0.22rem 0.6rem',
                          border: '1px solid var(--color-border)',
                          fontSize: '0.74rem',
                          color: 'var(--color-ink-secondary)',
                        }}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => onNavigate({ view: 'catalogue', zone: zone.id })}
                  >
                    Browse {zone.code}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

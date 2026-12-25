import { useState } from 'react';
import { ArrowRight, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { STORE_CONFIG } from '../config/store';
import type { AppRoute } from '../types/catalogue';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  onOpenScanner: () => void;
  onOpenLookup: () => void;
}

export function Footer({ onNavigate, onOpenScanner, onOpenLookup }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setStatus('Please enter a valid email address.');
      return;
    }
    try {
      localStorage.setItem(STORE_CONFIG.storageKeys.newsletter, cleaned);
    } catch {
      // Ignore storage errors
    }
    setStatus('Subscribed — we will share fresh seasonal stock drops.');
    setEmail('');
  };

  return (
    <footer className="site-footer">
      <div className="container-wide">
        <div className="footer-grid">
          <div>
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ view: 'home' });
              }}
              aria-label="Dreamland Gardens Home"
            >
              <BrandLogo />
            </a>
            <p className="footer-brand-desc">
              Walk our greenhouse aisles, scan the single display tag per plant variant, and check
              live pricing and care notes from your phone.
            </p>
            <div className="footer-social">
              <a
                href={`mailto:${STORE_CONFIG.email}`}
                className="social-circle"
                aria-label="Email Dreamland Gardens"
              >
                <Mail size={15} strokeWidth={1.6} aria-hidden="true" />
              </a>
              <a
                href={`tel:${STORE_CONFIG.phone.replace(/\s+/g, '')}`}
                className="social-circle"
                aria-label="Call Dreamland Gardens"
              >
                <Phone size={15} strokeWidth={1.6} aria-hidden="true" />
              </a>
              <a
                href="#/zones"
                className="social-circle"
                aria-label="View nursery zones and location"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ view: 'zones' });
                }}
              >
                <MapPin size={15} strokeWidth={1.6} aria-hidden="true" />
              </a>
              <a
                href="#/catalogue"
                className="social-circle"
                aria-label="Browse Dreamland Gardens catalogue"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ view: 'catalogue' });
                }}
              >
                <Instagram size={15} strokeWidth={1.6} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div>
            <h2 className="footer-heading">Catalogue</h2>
            <ul className="footer-links">
              <li>
                <a
                  href="#/catalogue"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'catalogue' });
                  }}
                >
                  All Plants
                </a>
              </li>
              <li>
                <a
                  href="#/catalogue"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'catalogue', category: 'Indoor Foliage' });
                  }}
                >
                  Indoor Foliage
                </a>
              </li>
              <li>
                <a
                  href="#/catalogue"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'catalogue', category: 'Outdoor & Flowering' });
                  }}
                >
                  Outdoor &amp; Flowering
                </a>
              </li>
              <li>
                <a
                  href="#/catalogue"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'catalogue', category: 'Palms & Trees' });
                  }}
                >
                  Palms &amp; Trees
                </a>
              </li>
              <li>
                <a
                  href="#/catalogue"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'catalogue', category: 'Succulents & Cacti' });
                  }}
                >
                  Succulents &amp; Cacti
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading">At the Nursery</h2>
            <ul className="footer-links">
              <li>
                <button type="button" onClick={onOpenScanner}>
                  Scan Pot QR Code
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenLookup}>
                  Enter Tag Code
                </button>
              </li>
              <li>
                <a
                  href="#/zones"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'zones' });
                  }}
                >
                  Zone Map &amp; Aisles
                </a>
              </li>
              <li>
                <a
                  href="#/tags"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'tags' });
                  }}
                >
                  Staff: Printable QR Tags
                </a>
              </li>
              <li>
                <a
                  href="#/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ view: 'admin' });
                  }}
                >
                  Staff: Admin Console
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading">Visit Us</h2>
            <ul className="footer-links">
              <li>{STORE_CONFIG.location}</li>
              <li>{STORE_CONFIG.hours}</li>
              <li>{STORE_CONFIG.phone}</li>
              <li>{STORE_CONFIG.email}</li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading">Seasonal Updates</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', marginBottom: '0.85rem' }}>
              Hear when fresh tropical batches and flowering climbers land on our benches.
            </p>
            <form onSubmit={handleSubscribe} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <label htmlFor="footer-newsletter-email" className="visually-hidden">
                Email address for seasonal updates
              </label>
              <input
                id="footer-newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                style={{
                  minBlockSize: '42px',
                  padding: '0.5rem 0.85rem',
                  border: '1px solid var(--color-border-strong)',
                  background: 'var(--color-surface)',
                  fontSize: '0.84rem',
                }}
              />
              <button type="submit" className="btn btn-brand btn-sm" style={{ alignSelf: 'flex-start' }}>
                Sign Up
                <ArrowRight size={14} aria-hidden="true" />
              </button>
              {status && (
                <p role="status" style={{ fontSize: '0.78rem', color: 'var(--color-brand-text)' }}>
                  {status}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {STORE_CONFIG.name}. All rights reserved.</span>
          <span>Live digital pricing · One display QR tag per plant type &amp; variant.</span>
        </div>
      </div>
    </footer>
  );
}

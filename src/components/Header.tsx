import { useEffect, useRef, useState } from 'react';
import { Menu, QrCode as QrIcon, Search, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { AppRoute } from '../types/catalogue';

interface HeaderProps {
  route: AppRoute;
  listCount: number;
  isAdmin: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenScanner: () => void;
  onOpenList: () => void;
  onOpenLookup: () => void;
}

export function Header({
  route,
  listCount,
  isAdmin,
  onNavigate,
  onOpenScanner,
  onOpenList,
  onOpenLookup,
}: HeaderProps) {
  const menuRef = useRef<HTMLUListElement | null>(null);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = Math.max(
        0,
        Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight)
      );
      if (Math.abs(y - lastY) < 6) return;
      setHiddenOnScroll(y > lastY && y > 120);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMobileMenu = () => {
    const el = menuRef.current;
    if (el && el.matches(':popover-open')) {
      try {
        el.hidePopover();
      } catch {
        // Ignore if popover unsupported
      }
    }
  };

  const navClick = (next: AppRoute) => (e: React.MouseEvent) => {
    e.preventDefault();
    closeMobileMenu();
    onNavigate(next);
  };

  const isWideLinkActive = (view: AppRoute['view']) => route.view === view;

  return (
    <header className={`site-header${hiddenOnScroll ? ' is-scrolled-hidden' : ''}`}>
      <div className="container-wide header-inner">
        <div className="header-left">
          <button
            className="menu-button"
            type="button"
            aria-label="Open navigation menu"
            aria-controls="mobile-site-menu"
            onClick={() => {
              const el = menuRef.current;
              if (!el) return;
              if (el.matches(':popover-open')) {
                el.hidePopover?.();
              } else {
                el.showPopover?.();
              }
            }}
          >
            <Menu size={22} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <a href="#/" onClick={navClick({ view: 'home' })} aria-label="Dreamland Gardens Home">
            <BrandLogo />
          </a>
        </div>

        <nav className="site-nav" aria-label="Primary">
          <ul className="site-menu">
            <li>
              <a
                href="#/"
                className="site-menu-link"
                aria-current={isWideLinkActive('home') ? 'page' : undefined}
                onClick={navClick({ view: 'home' })}
              >
                Home
              </a>
            </li>
            <li>
              <a
                href="#/catalogue"
                className="site-menu-link"
                aria-current={
                  isWideLinkActive('catalogue') || isWideLinkActive('plant') ? 'page' : undefined
                }
                onClick={navClick({ view: 'catalogue' })}
              >
                Catalogue
                <span className="nav-pill nav-pill-amber">Live</span>
              </a>
            </li>
            <li>
              <a
                href="#/zones"
                className="site-menu-link"
                aria-current={isWideLinkActive('zones') ? 'page' : undefined}
                onClick={navClick({ view: 'zones' })}
              >
                Zones
              </a>
            </li>
            <li>
              <a
                href="#/tags"
                className="site-menu-link"
                aria-current={isWideLinkActive('tags') ? 'page' : undefined}
                onClick={navClick({ view: 'tags' })}
              >
                Display Tags
                <span className="nav-pill nav-pill-green">QR</span>
              </a>
            </li>
            {isAdmin && (
              <li>
                <a
                  href="#/admin"
                  className="site-menu-link"
                  aria-current={isWideLinkActive('admin') ? 'page' : undefined}
                  onClick={navClick({ view: 'admin' })}
                >
                  Admin Console
                </a>
              </li>
            )}
          </ul>

          <ul
            ref={menuRef}
            id="mobile-site-menu"
            className="mobile-menu-popover"
            {...({ popover: 'auto' } as Record<string, string>)}
          >
            <li
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '0.75rem',
                marginBottom: '0.5rem',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <span style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600 }}>
                Menu
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close menu"
                onClick={closeMobileMenu}
              >
                <X size={20} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </li>
            <li>
              <a
                href="#/"
                className="site-menu-link"
                aria-current={isWideLinkActive('home') ? 'page' : undefined}
                onClick={navClick({ view: 'home' })}
              >
                Home
              </a>
            </li>
            <li>
              <a
                href="#/catalogue"
                className="site-menu-link"
                aria-current={isWideLinkActive('catalogue') ? 'page' : undefined}
                onClick={navClick({ view: 'catalogue' })}
              >
                Catalogue
                <span className="nav-pill nav-pill-amber">Live</span>
              </a>
            </li>
            <li>
              <a
                href="#/zones"
                className="site-menu-link"
                aria-current={isWideLinkActive('zones') ? 'page' : undefined}
                onClick={navClick({ view: 'zones' })}
              >
                Nursery Zones
              </a>
            </li>
            <li>
              <a
                href="#/tags"
                className="site-menu-link"
                aria-current={isWideLinkActive('tags') ? 'page' : undefined}
                onClick={navClick({ view: 'tags' })}
              >
                Display Tags
                <span className="nav-pill nav-pill-green">QR</span>
              </a>
            </li>
            {isAdmin && (
              <li>
                <a
                  href="#/admin"
                  className="site-menu-link"
                  aria-current={isWideLinkActive('admin') ? 'page' : undefined}
                  onClick={navClick({ view: 'admin' })}
                >
                  Admin Console
                </a>
              </li>
            )}
            <li style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
              <button
                type="button"
                className="btn btn-solid"
                style={{ width: '100%' }}
                onClick={() => {
                  closeMobileMenu();
                  onOpenScanner();
                }}
              >
                <QrIcon size={17} strokeWidth={1.7} aria-hidden="true" />
                Scan Pot QR
              </button>
            </li>
          </ul>
        </nav>

        <div className="header-actions">
          {isAdmin && (
            <button
              type="button"
              className="icon-btn header-admin-btn"
              onClick={() => onNavigate({ view: 'admin' })}
              aria-label="Open admin console"
              aria-current={route.view === 'admin' ? 'page' : undefined}
              title="Admin Console"
            >
              <ShieldCheck size={20} strokeWidth={1.7} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="icon-btn icon-btn-with-label"
            onClick={onOpenScanner}
            aria-label="Scan pot QR code"
          >
            <QrIcon size={18} strokeWidth={1.6} aria-hidden="true" />
            <span className="header-scan-label">Scan QR</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenLookup}
            aria-label="Find plant by code or name"
          >
            <Search size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenList}
            aria-label={`Open nursery shortlist, ${listCount} items`}
          >
            <ShoppingBag size={20} strokeWidth={1.6} aria-hidden="true" />
            <span className="list-count" aria-hidden="true">
              {listCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

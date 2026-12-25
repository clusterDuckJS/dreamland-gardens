import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowUp } from 'lucide-react';
import { NURSERY_ZONES, PLANTS } from './data/plants';
import { STORE_CONFIG } from './config/store';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  checkIsAdmin,
  fetchCatalogueFromSupabase,
  updateVariantPriceInSupabase,
} from './services/catalogueService';
import type { AppRoute, ListItem, NurseryZone, Plant } from './types/catalogue';
import {
  applyPriceOverrides,
  findVariantByCode,
  type PriceOverrides,
  readStoredOverrides,
  saveStoredOverrides,
} from './utils/catalogue';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ScannerDialog } from './components/ScannerDialog';
import { LookupDialog } from './components/LookupDialog';
import { TagPreviewDialog } from './components/TagPreviewDialog';
import { NurseryListDialog } from './components/NurseryListDialog';
import { HomeView } from './views/HomeView';
import { CatalogueView } from './views/CatalogueView';
import { PlantDetailView } from './views/PlantDetailView';
import { ZonesView } from './views/ZonesView';
import { DisplayTagsView } from './views/DisplayTagsView';
import { AdminView } from './views/AdminView';

function parseRouteFromLocation(): AppRoute {
  const url = new URL(window.location.href);
  const hash = url.hash.replace(/^#\/?/, '');
  const codeParam = url.searchParams.get('code');

  if (hash.startsWith('plant/')) {
    const code = decodeURIComponent(hash.slice('plant/'.length));
    return { view: 'plant', code, fromScan: Boolean(codeParam) };
  }
  if (hash.startsWith('catalogue')) {
    return { view: 'catalogue' };
  }
  if (hash.startsWith('zones')) {
    return { view: 'zones' };
  }
  if (hash.startsWith('tags')) {
    return { view: 'tags' };
  }
  if (hash.startsWith('admin')) {
    return { view: 'admin' };
  }
  if (codeParam) {
    return { view: 'plant', code: codeParam, fromScan: true };
  }
  return { view: 'home' };
}

function readStoredList(): ListItem[] {
  try {
    const raw = localStorage.getItem(STORE_CONFIG.storageKeys.nurseryList);
    return raw ? (JSON.parse(raw) as ListItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [remotePlants, setRemotePlants] = useState<Plant[] | null>(null);
  const [remoteZones, setRemoteZones] = useState<NurseryZone[] | null>(null);
  const [dataSource, setDataSource] = useState<'supabase' | 'local'>('local');

  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  const [overrides, setOverrides] = useState<PriceOverrides>(() => readStoredOverrides());
  const [listItems, setListItems] = useState<ListItem[]>(() => readStoredList());

  const [scannerOpen, setScannerOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [tagPreviewCode, setTagPreviewCode] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);

  const loadLiveCatalogue = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { zones, plants } = await fetchCatalogueFromSupabase();
      if (zones.length > 0) setRemoteZones(zones);
      if (plants.length > 0 || isAdmin) {
        setRemotePlants(plants);
        setDataSource('supabase');
      }
    } catch {
      // Fallback gracefully to bundled local data when offline
      setDataSource('local');
    }
  }, [isAdmin]);

  // Listen to Supabase auth state
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const nextSession = data.session ?? null;
      setSession(nextSession);
      if (nextSession) {
        const adminFlag = await checkIsAdmin(nextSession.user.id);
        if (active) setIsAdmin(adminFlag);
      } else {
        setIsAdmin(false);
      }
      if (active) setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        void checkIsAdmin(nextSession.user.id).then((adminFlag) => {
          setIsAdmin(adminFlag);
          void loadLiveCatalogue();
        });
      } else {
        setIsAdmin(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadLiveCatalogue]);

  // Initial live catalogue load
  useEffect(() => {
    void loadLiveCatalogue();
  }, [loadLiveCatalogue]);

  const zones = remoteZones ?? NURSERY_ZONES;

  // All plants (including hidden drafts for signed-in Admin)
  const allPlants = useMemo(() => {
    const base = remotePlants ?? PLANTS;
    if (isAdmin && dataSource === 'supabase') {
      return base;
    }
    return applyPriceOverrides(base, overrides);
  }, [dataSource, isAdmin, overrides, remotePlants]);

  // Publicly visible plants for storefront routes
  const publicPlants = useMemo(
    () => allPlants.filter((p) => p.isActive !== false),
    [allPlants]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_CONFIG.storageKeys.nurseryList, JSON.stringify(listItems));
    } catch {
      // Ignore storage failures
    }
  }, [listItems]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (e.key === '/' && !inField && !scannerOpen && !lookupOpen && !listOpen) {
        e.preventDefault();
        setLookupOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listOpen, lookupOpen, scannerOpen]);

  // Dynamic page titles per route for accessibility (WCAG 2.4.2)
  useEffect(() => {
    if (route.view === 'plant') {
      const match = findVariantByCode(publicPlants, route.code);
      document.title = match
        ? `${match.plant.name} (${match.variant.code}) | ${STORE_CONFIG.name}`
        : `Tag Not Found | ${STORE_CONFIG.name}`;
    } else if (route.view === 'catalogue') {
      document.title = `Plant Catalogue | ${STORE_CONFIG.name}`;
    } else if (route.view === 'zones') {
      document.title = `Nursery Zones | ${STORE_CONFIG.name}`;
    } else if (route.view === 'tags') {
      document.title = `Display QR Tags & Pricing | ${STORE_CONFIG.name}`;
    } else if (route.view === 'admin') {
      document.title = `Admin Console | ${STORE_CONFIG.name}`;
    } else {
      document.title = `${STORE_CONFIG.name} — Nursery Catalogue & QR Price Finder`;
    }
  }, [publicPlants, route]);

  const navigate = useCallback((next: AppRoute) => {
    const url = new URL(window.location.href);
    url.search = '';
    if (next.view === 'home') {
      url.hash = '#/';
    } else if (next.view === 'catalogue') {
      url.hash = '#/catalogue';
    } else if (next.view === 'zones') {
      url.hash = '#/zones';
    } else if (next.view === 'tags') {
      url.hash = '#/tags';
    } else if (next.view === 'admin') {
      url.hash = '#/admin';
    } else if (next.view === 'plant') {
      url.hash = `#/plant/${encodeURIComponent(next.code)}`;
    }
    window.history.pushState(null, '', url.toString());
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openPlantByCode = useCallback(
    (code: string, fromScan = false) => {
      navigate({ view: 'plant', code, fromScan });
    },
    [navigate]
  );

  const handleAddToList = useCallback(
    (plantId: string, variantCode: string, qty: number) => {
      const match = findVariantByCode(publicPlants, variantCode);
      setListItems((prev) => {
        const existing = prev.find((i) => i.variantCode === variantCode);
        if (existing) {
          return prev.map((i) =>
            i.variantCode === variantCode ? { ...i, quantity: i.quantity + qty } : i
          );
        }
        return [...prev, { plantId, variantCode, quantity: qty }];
      });
      if (match) {
        showToast(`Saved ${match.plant.name} (${match.variant.code}) to your nursery list`);
      }
    },
    [publicPlants, showToast]
  );

  const handleQuickAdd = useCallback(
    (plant: Plant) => {
      const available =
        plant.variants.find((v) => v.stockStatus !== 'sold-out') ?? plant.variants[0];
      if (!available || available.stockStatus === 'sold-out') return;
      handleAddToList(plant.id, available.code, 1);
    },
    [handleAddToList]
  );

  const handleUpdateListQty = useCallback((variantCode: string, delta: number) => {
    setListItems((prev) =>
      prev
        .map((item) =>
          item.variantCode === variantCode
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveListItem = useCallback((variantCode: string) => {
    setListItems((prev) => prev.filter((item) => item.variantCode !== variantCode));
  }, []);

  const handleUpdatePrice = useCallback(
    async (code: string, price: number, compareAtPrice?: number) => {
      if (isAdmin && dataSource === 'supabase') {
        try {
          await updateVariantPriceInSupabase(code, price, compareAtPrice);
          await loadLiveCatalogue();
          showToast(`Updated ${code} live in Supabase`);
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Failed to update price');
        }
        return;
      }

      setOverrides((prev) => {
        const next = { ...prev, [code]: { price, compareAtPrice } };
        saveStoredOverrides(next);
        return next;
      });
      showToast(`Preview updated for ${code} (sign in to Admin to publish live)`);
    },
    [dataSource, isAdmin, loadLiveCatalogue, showToast]
  );

  const handleResetPrices = useCallback(() => {
    setOverrides({});
    saveStoredOverrides({});
    showToast('Restored default preview prices');
  }, [showToast]);

  const handleRefreshAll = useCallback(async () => {
    if (session && supabase) {
      const adminFlag = await checkIsAdmin(session.user.id);
      setIsAdmin(adminFlag);
    }
    await loadLiveCatalogue();
  }, [loadLiveCatalogue, session]);

  const tagPreviewMatch = tagPreviewCode
    ? findVariantByCode(allPlants, tagPreviewCode)
    : null;

  const listCount = listItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <a href="#main-heading" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Header
        route={route}
        listCount={listCount}
        isAdmin={isAdmin}
        onNavigate={navigate}
        onOpenScanner={() => setScannerOpen(true)}
        onOpenList={() => setListOpen(true)}
        onOpenLookup={() => setLookupOpen(true)}
      />

      <main id="main-content">
        {route.view === 'home' && (
          <HomeView
            plants={publicPlants}
            onNavigate={navigate}
            onOpenScanner={() => setScannerOpen(true)}
            onOpenPlant={openPlantByCode}
            onQuickAdd={handleQuickAdd}
            onShowQrTag={(c) => setTagPreviewCode(c)}
          />
        )}

        {route.view === 'catalogue' && (
          <CatalogueView
            key={`${route.category ?? ''}-${route.collection ?? ''}-${route.zone ?? ''}`}
            plants={publicPlants}
            zones={zones}
            initialCategory={route.category}
            initialCollection={route.collection}
            initialZone={route.zone}
            onOpenPlant={openPlantByCode}
            onQuickAdd={handleQuickAdd}
            onShowQrTag={(c) => setTagPreviewCode(c)}
            onOpenScanner={() => setScannerOpen(true)}
          />
        )}

        {route.view === 'plant' && (
          <PlantDetailView
            plants={publicPlants}
            code={route.code}
            fromScan={route.fromScan}
            onNavigate={navigate}
            onOpenPlant={openPlantByCode}
            onAddToList={handleAddToList}
            onShowQrTag={(c) => setTagPreviewCode(c)}
            onOpenLookup={() => setLookupOpen(true)}
          />
        )}

        {route.view === 'zones' && (
          <ZonesView plants={publicPlants} zones={zones} onNavigate={navigate} />
        )}

        {route.view === 'tags' && (
          <DisplayTagsView
            plants={publicPlants}
            zones={zones}
            isAdmin={isAdmin && dataSource === 'supabase'}
            overrides={overrides}
            onUpdatePrice={handleUpdatePrice}
            onResetPrices={handleResetPrices}
            onOpenPlant={(c) => openPlantByCode(c, true)}
            onNavigate={navigate}
          />
        )}

        {route.view === 'admin' && (
          <AdminView
            session={session}
            isAdmin={isAdmin}
            authLoading={authLoading}
            plants={allPlants}
            zones={zones}
            dataSource={dataSource}
            onRefresh={handleRefreshAll}
            onNavigate={navigate}
            onShowQrTag={(c) => setTagPreviewCode(c)}
            onToast={showToast}
          />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onOpenScanner={() => setScannerOpen(true)}
        onOpenLookup={() => setLookupOpen(true)}
      />

      {showScrollTop && (
        <button
          type="button"
          className="scroll-top-btn"
          aria-label="Scroll to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUp size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
      )}

      <ScannerDialog
        open={scannerOpen}
        plants={publicPlants}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => openPlantByCode(code, true)}
      />

      <LookupDialog
        open={lookupOpen}
        plants={publicPlants}
        onClose={() => setLookupOpen(false)}
        onSelectCode={(code, fromScan) => openPlantByCode(code, fromScan)}
        onSwitchToScanner={() => setScannerOpen(true)}
      />

      <TagPreviewDialog
        open={Boolean(tagPreviewCode)}
        plant={tagPreviewMatch?.plant ?? null}
        variant={tagPreviewMatch?.variant ?? null}
        onClose={() => setTagPreviewCode(null)}
        onOpenPlant={(code) => openPlantByCode(code, true)}
      />

      <NurseryListDialog
        open={listOpen}
        items={listItems}
        plants={publicPlants}
        onClose={() => setListOpen(false)}
        onUpdateQty={handleUpdateListQty}
        onRemove={handleRemoveListItem}
        onClear={() => setListItems([])}
        onOpenPlant={(code) => openPlantByCode(code, false)}
      />

      {toast && (
        <div role="status" aria-live="polite" className="toast-region">
          {toast}
        </div>
      )}
    </>
  );
}

import { useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Pencil,
  Plus,
  QrCode as QrIcon,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { formatPrice } from '../config/store';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { AppRoute, NurseryZone, Plant } from '../types/catalogue';
import {
  deletePlantInSupabase,
  savePlantWithVariants,
  togglePlantActiveInSupabase,
  type PlantWritePayload,
} from '../services/catalogueService';
import { getPlantPriceSummary, normalizeCode } from '../utils/catalogue';
import { PlantEditorDialog } from '../components/PlantEditorDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface AdminViewProps {
  session: Session | null;
  isAdmin: boolean;
  authLoading: boolean;
  plants: Plant[];
  zones: NurseryZone[];
  dataSource: 'supabase' | 'local';
  onRefresh: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onShowQrTag: (code: string) => void;
  onToast: (msg: string) => void;
}

export function AdminView({
  session,
  isAdmin,
  authLoading,
  plants,
  zones,
  dataSource,
  onRefresh,
  onNavigate,
  onShowQrTag,
  onToast,
}: AdminViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState<Plant | null>(null);
  const [deletingPlant, setDeletingPlant] = useState<Plant | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const allVariantCodes = useMemo(
    () => plants.flatMap((p) => p.variants.map((v) => v.code)),
    [plants]
  );

  const filteredPlants = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qNorm = normalizeCode(search);
    return plants.filter((plant) => {
      if (zoneFilter !== 'all' && plant.location.zoneId !== zoneFilter) return false;
      if (!q) return true;
      const hitText =
        plant.name.toLowerCase().includes(q) ||
        plant.botanicalName.toLowerCase().includes(q) ||
        plant.category.toLowerCase().includes(q);
      const hitCode = plant.variants.some((v) =>
        qNorm ? normalizeCode(v.code).includes(qNorm) : false
      );
      return hitText || hitCode;
    });
  }, [plants, search, zoneFilter]);

  const totalTags = plants.reduce((n, p) => n + p.variants.length, 0);
  const attentionCount = plants.reduce(
    (n, p) =>
      n +
      p.variants.filter((v) => v.stockStatus === 'low-stock' || v.stockStatus === 'sold-out')
        .length,
    0
  );

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setPassword('');
        onToast('Signed in to Dreamland Gardens Admin');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    onToast('Signed out');
  };

  const handleSavePlant = async (payload: PlantWritePayload, removedCodes: string[]) => {
    await savePlantWithVariants(payload, removedCodes);
    await onRefresh();
    onToast(`Saved "${payload.name}" (${payload.variants.length} QR tags) to Supabase`);
  };

  const handleToggleActive = async (plant: Plant) => {
    try {
      const nextActive = plant.isActive === false;
      await togglePlantActiveInSupabase(plant.id, nextActive);
      await onRefresh();
      onToast(
        nextActive
          ? `"${plant.name}" is now visible in the public catalogue`
          : `"${plant.name}" hidden from the public catalogue`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update visibility');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPlant) return;
    setDeleteBusy(true);
    try {
      await deletePlantInSupabase(deletingPlant.id);
      await onRefresh();
      onToast(`Deleted "${deletingPlant.name}" and its variant tags`);
      setDeletingPlant(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to delete plant');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
      onToast('Synced live catalogue from Supabase');
    } finally {
      setRefreshing(false);
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: '540px', textAlign: 'center' }}>
          <h1 id="main-heading" tabIndex={-1} className="section-title-green" style={{ marginBottom: '0.75rem' }}>
            Supabase Not Configured
          </h1>
          <p style={{ color: 'var(--color-ink-secondary)' }}>
            Add <span className="mono-code">VITE_SUPABASE_URL</span> and{' '}
            <span className="mono-code">VITE_SUPABASE_ANON_KEY</span> to{' '}
            <span className="mono-code">.env.local</span> and restart the dev server to enable the
            Admin Console.
          </p>
        </div>
      </section>
    );
  }

  if (authLoading) {
    return (
      <section className="section">
        <div className="container" style={{ textAlign: 'center', color: 'var(--color-ink-muted)' }}>
          Checking admin session…
        </div>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: '460px' }}>
          <div className="admin-auth-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.6rem', color: 'var(--color-brand-text)' }}>
              <Lock size={18} strokeWidth={1.7} aria-hidden="true" />
              <span style={{ fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                Nursery Staff Only
              </span>
            </div>
            <h1 id="main-heading" tabIndex={-1} style={{ fontSize: '1.65rem', fontWeight: 400, color: 'var(--color-ink-strong)', marginBottom: '0.4rem' }}>
              Admin Console
            </h1>
            <p style={{ fontSize: '0.88rem', color: 'var(--color-ink-secondary)', marginBottom: '1.5rem' }}>
              Sign in to add plants, upload photos, update live prices, and manage master QR display
              tags in Supabase.
            </p>

            {authError && (
              <p role="alert" className="admin-alert-error">
                {authError}
              </p>
            )}

            <form onSubmit={handleSignIn} style={{ display: 'grid', gap: '1rem' }}>
              <div className="admin-field">
                <label htmlFor="admin-email">Email</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@dreamlandgardens.in"
                />
              </div>

              <div className="admin-field">
                <label htmlFor="admin-password">Password</label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-solid" disabled={signingIn} style={{ width: '100%' }}>
                {signingIn ? 'Signing in…' : 'Sign In'}
              </button>
            </form>

            <p style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)', marginTop: '1.25rem', lineHeight: 1.55 }}>
              First time setup? Create an email user in your Supabase Dashboard under{' '}
              <strong>Authentication → Users</strong> and add them to the{' '}
              <span className="mono-code">public.admins</span> table.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    const grantSql = `INSERT INTO public.admins (user_id, email) VALUES ('${session.user.id}', '${session.user.email ?? ''}') ON CONFLICT (user_id) DO NOTHING;`;
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: '580px' }}>
          <div className="admin-auth-card">
            <h1 id="main-heading" tabIndex={-1} style={{ fontSize: '1.5rem', fontWeight: 400, marginBottom: '0.5rem' }}>
              Admin Access Required
            </h1>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-ink-secondary)', marginBottom: '1rem' }}>
              Signed in as <strong>{session.user.email}</strong>, which is not yet authorized in{' '}
              <span className="mono-code">public.admins</span>. Run this SQL once in Supabase SQL
              Editor to grant admin access:
            </p>
            <pre className="admin-code-block">{grantSql}</pre>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(grantSql);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 1800);
                }}
              >
                {copiedSql ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copiedSql ? 'SQL Copied' : 'Copy SQL'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleManualRefresh}>
                Re-check Access
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section-tight">
      <div className="container">
        <div
          className="section-heading"
          style={{
            textAlign: 'start',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '1rem',
          }}
        >
          <div>
            <p className="hero-eyebrow" style={{ marginBottom: '0.35rem' }}>
              Signed in as {session.user.email} · {dataSource === 'supabase' ? 'Supabase Live' : 'Offline Fallback'}
            </p>
            <h1 id="main-heading" tabIndex={-1} className="section-title-green">
              Nursery Admin Console
            </h1>
            <p className="section-lead">
              Add new plants, manage pot variants and unique QR tag codes, upload photos, and sync
              prices directly to every customer&rsquo;s phone.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button
              type="button"
              className="btn btn-brand"
              onClick={() => {
                setEditingPlant(null);
                setEditorOpen(true);
              }}
            >
              <Plus size={16} aria-hidden="true" />
              Add Plant
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate({ view: 'tags' })}
            >
              <QrIcon size={15} aria-hidden="true" />
              Print QR Tags
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleManualRefresh}
              disabled={refreshing}
              aria-label="Refresh from Supabase"
            >
              <RefreshCw size={14} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
              <LogOut size={14} aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <span className="admin-stat-label">Plant Varieties</span>
            <strong className="admin-stat-value price-text">{plants.length}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Master QR Tags</span>
            <strong className="admin-stat-value price-text">{totalTags}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Low / Sold Out Tags</span>
            <strong className="admin-stat-value price-text">{attentionCount}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Active Zones</span>
            <strong className="admin-stat-value price-text">{zones.length}</strong>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="tags-toolbar" style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', flex: 1 }}>
            <label htmlFor="admin-search" className="visually-hidden">
              Search inventory by plant name or tag code
            </label>
            <input
              id="admin-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plant name or tag code (e.g. MON06)"
              style={{
                flex: '1 1 240px',
                minBlockSize: '42px',
                padding: '0.5rem 0.85rem',
                border: '1px solid var(--color-border-strong)',
                background: '#fff',
                fontSize: '0.88rem',
              }}
            />
            <label htmlFor="admin-zone-filter" className="visually-hidden">
              Filter inventory by zone
            </label>
            <select
              id="admin-zone-filter"
              className="filter-select"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
            >
              <option value="all">All Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code} — {z.name}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>
            Showing {filteredPlants.length} of {plants.length} plants
          </span>
        </div>

        {/* Inventory Table */}
        <div className="data-table-wrap">
          <table className="data-table">
            <caption>Live plants synced from Supabase Postgres (`plants` + `plant_variants`).</caption>
            <thead>
              <tr>
                <th scope="col">Plant</th>
                <th scope="col">Zone / Bench</th>
                <th scope="col">QR Tag Codes</th>
                <th scope="col">Price Range</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPlants.map((plant) => {
                const summary = getPlantPriceSummary(plant);
                const firstVariant = plant.variants[0];
                const hidden = plant.isActive === false;
                return (
                  <tr key={plant.id} style={{ opacity: hidden ? 0.62 : 1 }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img
                          src={firstVariant?.image || './images/monstera.jpg'}
                          alt=""
                          style={{
                            inlineSize: '48px',
                            blockSize: '48px',
                            objectFit: 'cover',
                            background: 'var(--color-surface-card)',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 500, color: 'var(--color-ink-strong)' }}>
                            {plant.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                            {plant.category} · <em>{plant.botanicalName || '—'}</em>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--color-ink-secondary)' }}>
                      {plant.location.summary}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {plant.variants.map((v) => (
                          <button
                            key={v.code}
                            type="button"
                            className="sample-chip"
                            onClick={() => onShowQrTag(v.code)}
                            title={`Preview QR tag for ${v.label}`}
                          >
                            {v.code}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="price-text" style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                      {summary.minPrice === summary.maxPrice
                        ? formatPrice(summary.minPrice)
                        : `${formatPrice(summary.minPrice)} – ${formatPrice(summary.maxPrice)}`}
                    </td>
                    <td>
                      {hidden ? (
                        <span className="badge-lowstock" style={{ background: '#e5e5e5', color: '#333' }}>
                          Hidden
                        </span>
                      ) : summary.allSoldOut ? (
                        <span className="badge-soldout">Sold Out</span>
                      ) : summary.hasLowStock ? (
                        <span className="badge-lowstock">Low Stock</span>
                      ) : (
                        <span className="stock-dot in-stock">Live</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Edit ${plant.name}`}
                          onClick={() => {
                            setEditingPlant(plant);
                            setEditorOpen(true);
                          }}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={hidden ? `Show ${plant.name}` : `Hide ${plant.name}`}
                          onClick={() => handleToggleActive(plant)}
                        >
                          {hidden ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Delete ${plant.name}`}
                          onClick={() => setDeletingPlant(plant)}
                          style={{ color: 'var(--color-danger)' }}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <PlantEditorDialog
        open={editorOpen}
        plant={editingPlant}
        zones={zones}
        existingCodes={allVariantCodes}
        onClose={() => setEditorOpen(false)}
        onSave={handleSavePlant}
      />

      <ConfirmDialog
        open={Boolean(deletingPlant)}
        title={`Delete ${deletingPlant?.name ?? 'Plant'}?`}
        message={`This permanently removes "${deletingPlant?.name ?? ''}" and its ${
          deletingPlant?.variants.length ?? 0
        } master QR tag code(s) from Supabase. Existing printed stakes for those codes will stop resolving.`}
        confirmLabel="Delete Plant"
        busy={deleteBusy}
        onCancel={() => setDeletingPlant(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}

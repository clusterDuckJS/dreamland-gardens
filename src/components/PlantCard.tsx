import { Eye, Plus, QrCode as QrIcon } from 'lucide-react';
import { formatPrice } from '../config/store';
import type { Plant } from '../types/catalogue';
import { getPlantPriceSummary } from '../utils/catalogue';

interface PlantCardProps {
  plant: Plant;
  onOpenPlant: (code: string) => void;
  onQuickAdd: (plant: Plant) => void;
  onShowQrTag: (code: string) => void;
}

export function PlantCard({ plant, onOpenPlant, onQuickAdd, onShowQrTag }: PlantCardProps) {
  const defaultVariant = plant.variants[0];
  const summary = getPlantPriceSummary(plant);

  const handleOpen = (e: React.MouseEvent) => {
    e.preventDefault();
    onOpenPlant(defaultVariant.code);
  };

  return (
    <article className="plant-card">
      <div className="plant-card-media">
        {summary.allSoldOut ? (
          <span className="badge-soldout plant-badge-tl">Sold Out</span>
        ) : summary.hasLowStock ? (
          <span className="badge-lowstock plant-badge-tl">Low Stock</span>
        ) : null}

        {summary.hasSale && !summary.allSoldOut && (
          <span className="badge-sale plant-badge-tr">Sale</span>
        )}

        <img
          src={defaultVariant.image}
          alt={`${plant.name} in ${defaultVariant.potFinish} pot`}
          width={600}
          height={600}
          loading="lazy"
        />

        <div className="plant-quick-actions" aria-label={`Quick actions for ${plant.name}`}>
          <button
            type="button"
            className="quick-circle-btn"
            onClick={() => onShowQrTag(defaultVariant.code)}
            aria-label={`View display QR tag ${defaultVariant.code} for ${plant.name}`}
          >
            <QrIcon size={16} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="quick-circle-btn"
            onClick={() => onQuickAdd(plant)}
            aria-label={`Add ${plant.name} to nursery list`}
            disabled={summary.allSoldOut}
          >
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="quick-circle-btn"
            onClick={() => onOpenPlant(defaultVariant.code)}
            aria-label={`Inspect details for ${plant.name}`}
          >
            <Eye size={16} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="plant-card-code">
        {defaultVariant.code}
        {plant.variants.length > 1 ? ` · ${plant.variants.length} sizes` : ''}
      </p>

      <h3 className="plant-card-title">
        <a
          href={`#/plant/${encodeURIComponent(defaultVariant.code)}`}
          className="plant-card-link"
          onClick={handleOpen}
        >
          {plant.name}
        </a>
      </h3>

      <p className="plant-card-price price-text">
        {summary.compareAtSingle && (
          <span className="price-compare">{formatPrice(summary.compareAtSingle)}</span>
        )}
        <span>
          {summary.minPrice === summary.maxPrice
            ? formatPrice(summary.minPrice)
            : `${formatPrice(summary.minPrice)} – ${formatPrice(summary.maxPrice)}`}
        </span>
      </p>

      {plant.variants.length > 1 && (
        <div className="swatch-dots" aria-hidden="true">
          {plant.variants.map((v) => (
            <span
              key={v.code}
              className="swatch-dot"
              style={{ backgroundColor: v.swatchHex }}
              title={v.potFinish}
            />
          ))}
        </div>
      )}
    </article>
  );
}

import { Bookmark, Check, ShoppingCart, Star, Truck } from 'lucide-react';
import {
  formatINR,
  FREE_SHIPPING_THRESHOLD,
  getDiscountPercent,
  getEstimatedDeliveryLabel,
} from '../data/catalog';
import { DeliveryLocation, Product, ViewMode } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  viewMode: ViewMode;
  location: DeliveryLocation;
  isSaved: boolean;
  isCompared: boolean;
  onToggleSave: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onOpenDetail: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  viewMode,
  location,
  isSaved,
  isCompared,
  onToggleSave,
  onToggleCompare,
  onOpenDetail,
  onQuickAdd,
}: ProductCardProps) {
  const defaultVariant = product.variants[0];
  const discountPct = getDiscountPercent(product.price, product.mrp);
  const deliveryDate = getEstimatedDeliveryLabel(
    product.deliveryDays,
    location.expressAvailable && product.expressEligible
  );

  if (viewMode === 'list') {
    return (
      <article className="group bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row gap-5 hover:border-zinc-300 hover:shadow-md transition-all duration-200">
        <div className="relative w-full sm:w-56 aspect-[4/3] rounded-md overflow-hidden bg-[#ECEEEF] shrink-0">
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="w-full h-full block text-left"
          >
            <ProductVisual product={product} variantHex={defaultVariant?.swatchHex} />
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(product.id)}
            aria-label={isSaved ? 'Remove from saved' : 'Save item'}
            className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-md flex items-center justify-center transition-colors ${
              isSaved
                ? 'bg-[#0F172A] text-white'
                : 'bg-white/90 text-zinc-600 hover:text-[#111827]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8 space-y-2">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold uppercase tracking-wider text-zinc-700">
                  {product.brand}
                </span>
                <span aria-hidden="true">·</span>
                <span>{product.category}</span>
                {product.statusTag && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#2874F0]">{product.statusTag}</span>
                  </>
                )}
              </div>

              <h3 className="text-base sm:text-lg font-semibold text-[#111827] leading-snug">
                <button
                  type="button"
                  onClick={() => onOpenDetail(product)}
                  className="text-left hover:text-[#2874F0] transition-colors"
                >
                  {product.name}
                </button>
              </h3>

              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#388E3C] text-white text-[11px] font-bold tabular-nums">
                  <span>{product.rating.toFixed(1)}</span>
                  <Star className="w-3 h-3 fill-white text-white" />
                </span>
                <span className="text-zinc-500 tabular-nums">
                  ({product.reviewCount.toLocaleString('en-IN')} ratings)
                </span>
              </div>

              <ul className="pt-1 space-y-1 text-xs text-zinc-600">
                {product.highlights.slice(0, 3).map((hl) => (
                  <li key={hl} className="truncate">
                    • {hl}
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 flex flex-col justify-between md:items-end md:text-right gap-3">
              <div>
                <div className="flex md:justify-end items-baseline gap-2">
                  <span className="font-mono text-xl font-bold text-[#111827] tabular-nums">
                    {formatINR(product.price)}
                  </span>
                  {discountPct > 0 && (
                    <span className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                      {formatINR(product.mrp)}
                    </span>
                  )}
                </div>
                {discountPct > 0 && (
                  <p className="text-xs font-semibold text-[#388E3C] mt-0.5 tabular-nums">
                    {discountPct}% off · Save {formatINR(product.mrp - product.price)}
                  </p>
                )}
                <p className="mt-2 text-xs text-zinc-600 inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#2874F0] shrink-0" />
                  <span>
                    {product.price >= FREE_SHIPPING_THRESHOLD ? 'FREE' : 'Fast'} delivery{' '}
                    <strong>{deliveryDate}</strong>
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => onToggleCompare(product.id)}
                  className={`px-3 h-10 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    isCompared
                      ? 'border-[#2874F0] bg-blue-50 text-[#2874F0]'
                      : 'border-zinc-200 text-zinc-600 hover:border-zinc-400'
                  }`}
                >
                  {isCompared && <Check className="w-3.5 h-3.5" />}
                  <span>{isCompared ? 'Compared' : 'Compare'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAdd(product)}
                  className="flex-1 md:flex-initial px-4 h-10 bg-[#FF9F00] hover:bg-amber-400 text-[#111827] text-xs font-bold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Add to Cart</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-white border border-zinc-200 rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(15,23,42,0.14)]">
      <div className="relative aspect-[4/3] w-full bg-[#ECEEEF] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          aria-label={`View ${product.name}`}
          className="w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2874F0]"
        >
          <ProductVisual product={product} variantHex={defaultVariant?.swatchHex} />
        </button>

        {product.statusTag && (
          <span className="pointer-events-none absolute top-3 left-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#111827]">
            {product.statusTag}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleSave(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          aria-pressed={isSaved}
          className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-md flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0] ${
            isSaved
              ? 'bg-[#2874F0] text-white'
              : 'bg-white/90 text-zinc-700 hover:bg-white hover:text-[#111827]'
          }`}
        >
          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-zinc-500">
            <span className="font-semibold text-zinc-700">{product.brand}</span>
            {product.expressEligible && location.expressAvailable && (
              <span className="text-[#2874F0] font-semibold">Express</span>
            )}
          </div>

          <h3 className="mt-1 text-[15px] font-semibold text-[#111827] leading-snug line-clamp-2 min-h-[2.6rem]">
            <button
              type="button"
              onClick={() => onOpenDetail(product)}
              className="text-left hover:text-[#2874F0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0] rounded"
            >
              {product.name}
            </button>
          </h3>

          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#388E3C] text-white text-[11px] font-bold tabular-nums">
              <span>{product.rating.toFixed(1)}</span>
              <Star className="w-3 h-3 fill-white text-white" />
            </span>
            <span className="text-zinc-500 tabular-nums">
              ({product.reviewCount.toLocaleString('en-IN')})
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-zinc-100 space-y-2.5">
          <div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-mono text-lg font-bold text-[#111827] tabular-nums">
                {formatINR(product.price)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="font-mono text-xs text-zinc-400 line-through tabular-nums">
                    {formatINR(product.mrp)}
                  </span>
                  <span className="text-xs font-semibold text-[#388E3C] tabular-nums">
                    {discountPct}% off
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500 truncate">
              {product.price >= FREE_SHIPPING_THRESHOLD ? 'FREE delivery' : 'Delivery'}{' '}
              <span className="text-[#111827] font-medium">{deliveryDate}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onQuickAdd(product)}
              className="flex-1 h-10 px-3 bg-[#FF9F00] hover:bg-amber-400 text-[#111827] text-xs font-bold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0]"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              aria-pressed={isCompared}
              title="Compare side-by-side"
              className={`h-10 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0] ${
                isCompared
                  ? 'border-[#2874F0] bg-blue-50 text-[#2874F0]'
                  : 'border-zinc-200 text-zinc-600 hover:border-zinc-400'
              }`}
            >
              {isCompared && <Check className="w-3 h-3" />}
              <span>Compare</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

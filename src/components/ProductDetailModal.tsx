import { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import {
  formatINR,
  FREE_SHIPPING_THRESHOLD,
  getDiscountPercent,
  getEstimatedDeliveryLabel,
  PRODUCTS,
} from '../data/catalog';
import { DeliveryLocation, Product } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product | null;
  location: DeliveryLocation;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (productId: string) => void;
  onAddToCart: (product: Product, variantId: string, quantity: number) => void;
  onBuyNow: (product: Product, variantId: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  location,
  isSaved,
  onClose,
  onToggleSave,
  onAddToCart,
  onBuyNow,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [addedAccessoryIds, setAddedAccessoryIds] = useState<string[]>([]);

  useEffect(() => {
    if (product) {
      const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
      setSelectedVariantId(firstAvailable?.id ?? '');
      setQuantity(1);
      setAddedFeedback(false);
      setAddedAccessoryIds([]);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const discountPct = getDiscountPercent(product.price, product.mrp);
  const deliveryDate = getEstimatedDeliveryLabel(
    product.deliveryDays,
    location.expressAvailable && product.expressEligible
  );

  const handleAdd = () => {
    if (!activeVariant || !activeVariant.inStock) return;
    onAddToCart(product, activeVariant.id, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleBuyNow = () => {
    if (!activeVariant || !activeVariant.inStock) return;
    onBuyNow(product, activeVariant.id, quantity);
  };

  const compatibleAccessories = (product.compatibleAccessoryIds ?? [])
    .map((accId) => PRODUCTS.find((item) => item.id === accId))
    .filter((item): item is Product => Boolean(item));

  const handleAddAccessory = (accessory: Product) => {
    const accVariant = accessory.variants.find((v) => v.inStock) ?? accessory.variants[0];
    if (!accVariant) return;
    onAddToCart(accessory, accVariant.id, 1);
    setAddedAccessoryIds((prev) => (prev.includes(accessory.id) ? prev : [...prev, accessory.id]));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl max-h-[94vh] sm:max-h-[90vh] bg-white sm:rounded-xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-zinc-200 bg-white shrink-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="font-semibold text-zinc-700">{product.category}</span>
            <span aria-hidden="true">/</span>
            <span>{product.brand}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="w-9 h-9 -mr-1.5 flex items-center justify-center rounded-md text-zinc-500 hover:text-[#111827] hover:bg-zinc-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-8 border-b lg:border-b-0 lg:border-r border-zinc-200">
              <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-zinc-200 bg-[#ECEEEF]">
                <ProductVisual product={product} variantHex={activeVariant?.swatchHex} />
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Key Highlights
                </h3>
                <ul className="space-y-2 text-sm text-zinc-700">
                  {product.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#2874F0] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-zinc-200">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                  Specifications
                </h3>
                <dl className="divide-y divide-zinc-200 border-t border-b border-zinc-200 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-zinc-500">Brand</dt>
                    <dd className="font-medium text-[#111827] text-right">{product.brand}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-zinc-500">Dimensions</dt>
                    <dd className="font-mono text-xs sm:text-sm text-[#111827] text-right tabular-nums">
                      {product.specs.dimensions}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-zinc-500">Weight</dt>
                    <dd className="font-mono text-xs sm:text-sm text-[#111827] text-right tabular-nums">
                      {product.specs.weight}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-zinc-500">Warranty</dt>
                    <dd className="text-[#111827] text-right">{product.specs.warranty}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-zinc-500">Origin</dt>
                    <dd className="text-[#111827] text-right">{product.specs.origin}</dd>
                  </div>
                </dl>
              </div>

              <div className="pt-4 border-t border-zinc-200 space-y-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Customer Ratings &amp; Reviews
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center bg-[#F8FAFC] border border-zinc-200 rounded-lg p-5">
                  <div className="sm:col-span-4 text-center sm:text-left">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#388E3C] text-white">
                      <span className="font-mono text-2xl font-bold tabular-nums">
                        {product.rating.toFixed(1)}
                      </span>
                      <Star className="w-4 h-4 fill-white text-white" />
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                      {product.reviewCount.toLocaleString('en-IN')} verified ratings
                    </p>
                  </div>

                  <div className="sm:col-span-8 space-y-1.5">
                    {[5, 4, 3, 2, 1].map((stars, idx) => {
                      const pct = product.ratingDistribution[idx] ?? 0;
                      return (
                        <div key={stars} className="flex items-center gap-2.5 text-xs">
                          <span className="w-7 font-mono text-zinc-600 tabular-nums">{stars}★</span>
                          <div className="flex-1 h-2 bg-zinc-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                stars >= 3 ? 'bg-[#388E3C]' : stars === 2 ? 'bg-[#FF9F00]' : 'bg-[#D84315]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono text-zinc-500 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="divide-y divide-zinc-200">
                  {product.reviews.map((rev) => (
                    <div key={rev.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5 font-mono text-xs font-semibold text-[#111827]">
                            {rev.rating}.0
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          </span>
                          <span className="text-sm font-semibold text-[#111827]">{rev.title}</span>
                        </div>
                        <span className="text-xs text-zinc-400">{rev.date}</span>
                      </div>
                      <p className="text-sm text-zinc-600 leading-relaxed">{rev.comment}</p>
                      <p className="text-xs text-zinc-500">
                        {rev.author} · {rev.location} ·{' '}
                        <span className="text-emerald-700 font-medium">Verified Purchase</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8">
              <div className="lg:sticky lg:top-6 space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2874F0]">
                    {product.brand} Official
                  </p>
                  <h2
                    id="pdp-title"
                    className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[#111827] leading-tight text-balance"
                  >
                    {product.name}
                  </h2>

                  <div className="mt-2.5 flex items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#388E3C] text-white text-[11px] font-bold tabular-nums">
                      <span>{product.rating.toFixed(1)}</span>
                      <Star className="w-3 h-3 fill-white text-white" />
                    </span>
                    <span className="text-zinc-500 tabular-nums">
                      {product.reviewCount.toLocaleString('en-IN')} ratings
                    </span>
                    <span aria-hidden="true" className="text-zinc-300">
                      ·
                    </span>
                    <span className="text-[#388E3C] font-semibold">In Stock</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-200">
                  <div className="flex items-baseline gap-2.5">
                    {discountPct > 0 && (
                      <span className="font-mono text-lg font-semibold text-[#388E3C] tabular-nums">
                        −{discountPct}%
                      </span>
                    )}
                    <span className="font-mono text-3xl font-bold text-[#111827] tabular-nums">
                      {formatINR(product.price)}
                    </span>
                  </div>
                  {discountPct > 0 && (
                    <p className="mt-1 text-xs text-zinc-500 tabular-nums">
                      M.R.P.: <span className="line-through">{formatINR(product.mrp)}</span> ·
                      Inclusive of all taxes (GST)
                    </p>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-zinc-600">{product.description}</p>

                <div className="pt-3 border-t border-zinc-200">
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="font-semibold text-[#111827]">Select Option</span>
                    <span className="text-zinc-500">{activeVariant?.name}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const isSelected = variant.id === activeVariant?.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`inline-flex items-center gap-2 px-3 py-2 min-h-[40px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                            isSelected
                              ? 'border-[#2874F0] bg-blue-50/70 text-[#111827] ring-1 ring-[#2874F0]'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-zinc-300 shrink-0"
                            style={{ backgroundColor: variant.swatchHex }}
                          />
                          <span>{variant.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {activeVariant && (
                    <p className="mt-2 text-xs text-zinc-500">{activeVariant.materialNote}</p>
                  )}
                </div>

                {compatibleAccessories.length > 0 && (
                  <div className="pt-3 border-t border-zinc-200 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#111827]">
                        Recommended Accessories &amp; Add-ons
                      </span>
                      <span className="text-[#2874F0] font-medium">
                        Pairs with {product.brand}
                      </span>
                    </div>
                    <ul className="space-y-2">
                      {compatibleAccessories.map((acc) => {
                        const isAdded = addedAccessoryIds.includes(acc.id);
                        return (
                          <li
                            key={acc.id}
                            className="p-2.5 rounded-md border border-zinc-200 bg-[#F8FAFC] flex items-center gap-3"
                          >
                            <div className="w-12 aspect-[4/3] rounded overflow-hidden bg-[#ECEEEF] border border-zinc-200 shrink-0">
                              <ProductVisual product={acc} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-[#111827] truncate">
                                {acc.name}
                              </p>
                              <p className="text-[11px] font-mono font-bold text-[#111827] tabular-nums mt-0.5">
                                {formatINR(acc.price)}{' '}
                                {acc.mrp > acc.price && (
                                  <span className="text-zinc-400 line-through font-normal">
                                    {formatINR(acc.mrp)}
                                  </span>
                                )}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAddAccessory(acc)}
                              className={`px-3 h-8 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                isAdded
                                  ? 'bg-[#388E3C] text-white'
                                  : 'bg-[#FF9F00] hover:bg-amber-400 text-[#111827]'
                              }`}
                            >
                              {isAdded ? 'Added' : '+ Add'}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                <div className="p-4 bg-[#F8FAFC] border border-zinc-200 rounded-lg space-y-2.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#2874F0] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[#111827] font-medium">
                        Delivering to {location.city} ({location.pincode})
                      </p>
                      <p className="text-zinc-600 mt-0.5">
                        {product.price >= FREE_SHIPPING_THRESHOLD ? 'FREE' : 'Standard'} delivery
                        by <strong className="text-[#111827]">{deliveryDate}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2 border-t border-zinc-200/80 text-zinc-600">
                    <Store className="w-4 h-4 text-zinc-500 shrink-0" />
                    <span>
                      Sold by <strong className="text-[#111827]">{product.sellerName}</strong> ·{' '}
                      {product.sellerRating.toFixed(1)}★ Seller Rating
                    </span>
                  </div>
                </div>

                <div className="hidden sm:block space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-zinc-600">Qty:</span>
                    <div className="inline-flex items-center border border-zinc-300 rounded-md h-10">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="w-9 h-full flex items-center justify-center text-zinc-600 hover:bg-zinc-50 rounded-l-md"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-sm tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                        aria-label="Increase quantity"
                        className="w-9 h-full flex items-center justify-center text-zinc-600 hover:bg-zinc-50 rounded-r-md"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleAdd}
                      className={`h-11 px-4 rounded-md text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                        addedFeedback
                          ? 'bg-[#388E3C] text-white'
                          : 'bg-[#FF9F00] hover:bg-amber-400 text-[#111827]'
                      }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{addedFeedback ? 'Added!' : 'Add to Cart'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="h-11 px-4 rounded-md bg-[#D84315] hover:bg-[#BF360C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Zap className="w-4 h-4 text-[#FFE500]" />
                      <span>Buy Now</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSave(product.id)}
                    className="w-full h-10 px-4 border border-zinc-200 rounded-md text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-[#111827] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                    <span>{isSaved ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-zinc-200 flex items-center gap-4 text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-zinc-500" />
                    <span>{product.specs.warranty}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-zinc-500" />
                    <span>30-day returns</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="sm:hidden border-t border-zinc-200 bg-white px-4 py-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(product.id)}
            aria-label="Toggle wishlist"
            className="w-11 h-11 flex items-center justify-center border border-zinc-300 rounded-md text-zinc-700 shrink-0"
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={handleAdd}
            className="flex-1 h-11 px-3 rounded-md bg-[#FF9F00] text-[#111827] text-xs font-bold"
          >
            {addedFeedback ? 'Added!' : 'Add to Cart'}
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            className="flex-1 h-11 px-3 rounded-md bg-[#D84315] text-white text-xs font-bold"
          >
            Buy Now · {formatINR(product.price)}
          </button>
        </div>
      </div>
    </div>
  );
}

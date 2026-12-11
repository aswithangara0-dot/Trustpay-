import { useEffect } from 'react';
import { ShoppingCart, Star, X } from 'lucide-react';
import { formatINR, getDiscountPercent } from '../data/catalog';
import { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface CompareModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

export function CompareModal({
  isOpen,
  products,
  onClose,
  onRemove,
  onAddToCart,
}: CompareModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || products.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compare products side by side"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] bg-white rounded-lg border border-zinc-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#111827]">
              Compare Specifications
            </h2>
            <p className="text-xs text-zinc-500">Side-by-side comparison of {products.length} items</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="w-9 h-9 -mr-1.5 flex items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-[#111827]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200">
                <th className="w-40 py-3 pr-4 align-top text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Product
                </th>
                {products.map((product) => (
                  <th key={product.id} className="py-3 px-4 align-top font-normal">
                    <div className="relative bg-[#ECEEEF] rounded-md aspect-[4/3] overflow-hidden mb-3">
                      <ProductVisual product={product} />
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        aria-label={`Remove ${product.name} from comparison`}
                        className="absolute top-2 right-2 w-7 h-7 bg-white/90 rounded flex items-center justify-center text-zinc-600 hover:text-[#111827]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                      {product.brand}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#111827] line-clamp-2 min-h-[2.5rem]">
                      {product.name}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-xs sm:text-sm">
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Price</td>
                {products.map((p) => {
                  const pct = getDiscountPercent(p.price, p.mrp);
                  return (
                    <td key={p.id} className="py-3 px-4">
                      <span className="font-mono font-bold text-[#111827] tabular-nums">
                        {formatINR(p.price)}
                      </span>
                      {pct > 0 && (
                        <span className="ml-2 text-xs text-emerald-700 font-medium tabular-nums">
                          ({pct}% off)
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Customer Rating</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 tabular-nums">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#388E3C] text-white text-[11px] font-bold">
                      {p.rating.toFixed(1)}
                      <Star className="w-3 h-3 fill-white text-white" />
                    </span>
                    <span className="ml-1.5 text-xs text-zinc-500">
                      ({p.reviewCount.toLocaleString('en-IN')})
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Department</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 text-[#111827]">
                    {p.category}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Delivery</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 text-[#111827]">
                    {p.expressEligible ? 'Express Next-Day' : `Standard (${p.deliveryDays} days)`}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Seller</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 text-[#111827]">
                    {p.sellerName} ({p.sellerRating.toFixed(1)}★)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Dimensions</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-mono text-xs text-zinc-700 tabular-nums">
                    {p.specs.dimensions}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Weight</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-mono text-xs text-zinc-700 tabular-nums">
                    {p.specs.weight}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-zinc-500">Warranty</td>
                {products.map((p) => (
                  <td key={p.id} className="py-3 px-4 text-zinc-700">
                    {p.specs.warranty}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4" />
                {products.map((p) => (
                  <td key={p.id} className="py-4 px-4">
                    <button
                      type="button"
                      onClick={() => onAddToCart(p)}
                      className="w-full h-10 px-4 bg-[#FF9F00] hover:bg-amber-400 text-[#111827] text-xs font-bold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

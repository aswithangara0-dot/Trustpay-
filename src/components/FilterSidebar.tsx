import { FormEvent, useState } from 'react';
import { Star, X } from 'lucide-react';
import { ACCESSORY_TYPES, ALL_BRANDS, PRODUCTS } from '../data/catalog';

export interface MarketplaceFilters {
  expressOnly: boolean;
  minRating: number;
  minPrice: number | null;
  maxPrice: number | null;
  selectedBrands: string[];
  minDiscount: number;
  accessoryType: string;
}

interface FilterSidebarProps {
  filters: MarketplaceFilters;
  onChange: (next: MarketplaceFilters) => void;
  onReset: () => void;
  activeCount: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const PRICE_PRESETS: { label: string; min: number | null; max: number | null }[] = [
  { label: 'All Prices', min: null, max: null },
  { label: 'Under ₹10,000', min: null, max: 10000 },
  { label: '₹10,000 – ₹25,000', min: 10000, max: 25000 },
  { label: '₹25,000 – ₹60,000', min: 25000, max: 60000 },
  { label: 'Over ₹60,000', min: 60000, max: null },
];

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  activeCount,
  mobileOpen = false,
  onCloseMobile,
}: FilterSidebarProps) {
  const [customMin, setCustomMin] = useState('');
  const [customMax, setCustomMax] = useState('');

  const handleToggleBrand = (brand: string) => {
    const exists = filters.selectedBrands.includes(brand);
    const nextBrands = exists
      ? filters.selectedBrands.filter((b) => b !== brand)
      : [...filters.selectedBrands, brand];
    onChange({ ...filters, selectedBrands: nextBrands });
  };

  const handleCustomPrice = (e: FormEvent) => {
    e.preventDefault();
    const min = customMin.trim() ? Number(customMin) : null;
    const max = customMax.trim() ? Number(customMax) : null;
    onChange({
      ...filters,
      minPrice: min !== null && !Number.isNaN(min) ? min : null,
      maxPrice: max !== null && !Number.isNaN(max) ? max : null,
    });
  };

  const sidebarBody = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
        <h2 className="text-sm font-semibold text-[#111827]">Filters</h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setCustomMin('');
              setCustomMax('');
              onReset();
            }}
            className="text-xs font-medium text-[#2874F0] hover:underline"
          >
            Clear all ({activeCount})
          </button>
        )}
      </div>

      {/* Delivery Speed */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Delivery Speed
        </h3>
        <label className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filters.expressOnly}
            onChange={(e) => onChange({ ...filters, expressOnly: e.target.checked })}
            className="w-4 h-4 rounded border-zinc-300 text-[#2874F0] focus:ring-[#2874F0]"
          />
          <span>Express Next-Day Eligible</span>
        </label>
      </div>

      {/* Customer Rating */}
      <div className="space-y-2.5 pt-4 border-t border-zinc-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Customer Rating
        </h3>
        <div className="space-y-1.5">
          {[4.8, 4.5, 4.0, 0].map((ratingVal) => {
            const isSelected = filters.minRating === ratingVal;
            return (
              <button
                key={ratingVal}
                type="button"
                onClick={() => onChange({ ...filters, minRating: ratingVal })}
                className={`w-full px-2.5 py-1.5 rounded text-left text-xs flex items-center gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-blue-50 text-[#2874F0] font-semibold'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {ratingVal > 0 ? (
                  <>
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
                    <span className="tabular-nums">{ratingVal.toFixed(1)} &amp; above</span>
                  </>
                ) : (
                  <span>All Ratings</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2.5 pt-4 border-t border-zinc-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Price (₹)</h3>
        <div className="space-y-1">
          {PRICE_PRESETS.map((preset) => {
            const active =
              filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setCustomMin(preset.min !== null ? String(preset.min) : '');
                  setCustomMax(preset.max !== null ? String(preset.max) : '');
                  onChange({ ...filters, minPrice: preset.min, maxPrice: preset.max });
                }}
                className={`w-full px-2.5 py-1.5 rounded text-left text-xs transition-colors ${
                  active
                    ? 'bg-blue-50 text-[#2874F0] font-semibold'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCustomPrice} className="pt-1 flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
            placeholder="₹ Min"
            aria-label="Minimum price in rupees"
            className="w-full h-8 px-2 text-xs font-mono border border-zinc-300 rounded focus:outline-none focus:border-[#2874F0]"
          />
          <span className="text-zinc-400 text-xs">–</span>
          <input
            type="number"
            min={0}
            value={customMax}
            onChange={(e) => setCustomMax(e.target.value)}
            placeholder="₹ Max"
            aria-label="Maximum price in rupees"
            className="w-full h-8 px-2 text-xs font-mono border border-zinc-300 rounded focus:outline-none focus:border-[#2874F0]"
          />
          <button
            type="submit"
            className="h-8 px-2.5 text-xs font-medium bg-zinc-100 hover:bg-zinc-200 text-[#111827] rounded border border-zinc-200 shrink-0"
          >
            Go
          </button>
        </form>
      </div>

      {/* Discount / Offers */}
      <div className="space-y-2 pt-4 border-t border-zinc-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Savings &amp; Offers
        </h3>
        {[
          { label: 'All Deals', pct: 0 },
          { label: '10% Off or more', pct: 10 },
          { label: '15% Off or more', pct: 15 },
        ].map((item) => (
          <button
            key={item.pct}
            type="button"
            onClick={() => onChange({ ...filters, minDiscount: item.pct })}
            className={`w-full px-2.5 py-1.5 rounded text-left text-xs transition-colors ${
              filters.minDiscount === item.pct
                ? 'bg-blue-50 text-[#2874F0] font-semibold'
                : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Accessory Type */}
      <div className="space-y-2 pt-4 border-t border-zinc-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Accessory Type
        </h3>
        <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
          {['All', ...ACCESSORY_TYPES].map((accType) => {
            const active = filters.accessoryType === accType;
            const count =
              accType === 'All'
                ? PRODUCTS.filter((p) => p.category === 'Accessories').length
                : PRODUCTS.filter((p) => p.accessoryType === accType).length;
            return (
              <button
                key={accType}
                type="button"
                onClick={() => onChange({ ...filters, accessoryType: accType })}
                className={`w-full px-2.5 py-1.5 rounded text-left text-xs flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-blue-50 text-[#2874F0] font-semibold'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <span className="truncate">{accType === 'All' ? 'All Accessory Types' : accType}</span>
                <span className="font-mono text-[11px] text-zinc-400 tabular-nums ml-1.5">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Brands */}
      <div className="space-y-2.5 pt-4 border-t border-zinc-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Brand</h3>
        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
          {ALL_BRANDS.map((brand) => {
            const count = PRODUCTS.filter((p) => p.brand === brand).length;
            const checked = filters.selectedBrands.includes(brand);
            return (
              <label
                key={brand}
                className="flex items-center justify-between gap-2 text-xs text-zinc-700 cursor-pointer select-none"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleBrand(brand)}
                    className="w-4 h-4 rounded border-zinc-300 text-[#2874F0] focus:ring-[#2874F0]"
                  />
                  <span className={checked ? 'font-semibold text-[#111827]' : ''}>{brand}</span>
                </span>
                <span className="font-mono text-[11px] text-zinc-400 tabular-nums">{count}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 bg-white border border-zinc-200 rounded-lg p-5 self-start sticky top-20">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
          onClick={onCloseMobile}
        >
          <div
            className="w-80 max-w-[85vw] bg-white h-full p-5 overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-[#111827]">Refine Results</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close filters"
                className="p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}

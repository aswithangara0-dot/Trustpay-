import { FormEvent, useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronDown, MapPin, Package, Search, ShoppingCart, Star, X } from 'lucide-react';
import { formatINR, PRESET_LOCATIONS, PRODUCTS } from '../data/catalog';
import { DeliveryLocation, DepartmentFilter, Product, ProductCategory } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface NavbarProps {
  activeDepartment: DepartmentFilter;
  onSelectDepartment: (dept: DepartmentFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchScope: 'All' | ProductCategory;
  onSearchScopeChange: (scope: 'All' | ProductCategory) => void;
  location: DeliveryLocation;
  onChangeLocation: (loc: DeliveryLocation) => void;
  cartCount: number;
  savedCount: number;
  ordersCount: number;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onSelectProduct: (product: Product) => void;
}

const DEPARTMENTS: { id: DepartmentFilter; label: string }[] = [
  { id: 'All', label: 'All Departments' },
  { id: 'Mobiles & Tablets', label: 'Mobiles & Tablets' },
  { id: 'Electronics', label: 'Electronics' },
  { id: 'Fashion', label: 'Fashion' },
  { id: 'Accessories', label: 'Accessories' },
  { id: 'Audio & Wearables', label: 'Audio & Wearables' },
  { id: 'Home & Furniture', label: 'Home & Furniture' },
  { id: 'Kitchen', label: 'Kitchen' },
  { id: 'Beauty & Grooming', label: 'Beauty & Grooming' },
  { id: 'Sports & Fitness', label: 'Sports & Fitness' },
  { id: 'Books & Stationery', label: 'Books & Stationery' },
  { id: 'Grocery & Gourmet', label: 'Grocery & Gourmet' },
  { id: 'Deals', label: 'Top Offers' },
];

export function Navbar({
  activeDepartment,
  onSelectDepartment,
  searchQuery,
  onSearchChange,
  searchScope,
  onSearchScopeChange,
  location,
  onChangeLocation,
  cartCount,
  savedCount,
  ordersCount,
  onOpenCart,
  onOpenOrders,
  onSelectProduct,
}: NavbarProps) {
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [customCity, setCustomCity] = useState('');
  const [customPin, setCustomPin] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const locationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
      if (locationRef.current && !locationRef.current.contains(e.target as Node)) {
        setIsLocationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions =
    searchQuery.trim().length >= 1
      ? PRODUCTS.filter((p) => {
          const matchesScope = searchScope === 'All' || p.category === searchScope;
          const q = searchQuery.trim().toLowerCase();
          return (
            matchesScope &&
            (p.name.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q) ||
              p.materialSummary.toLowerCase().includes(q))
          );
        }).slice(0, 6)
      : [];

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (searchScope !== 'All') {
      onSelectDepartment(searchScope);
    }
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleApplyCustomLocation = (e: FormEvent) => {
    e.preventDefault();
    if (!customPin.trim()) return;
    onChangeLocation({
      city: customCity.trim() || 'Metro Area',
      pincode: customPin.trim().toUpperCase(),
      expressAvailable: true,
    });
    setCustomCity('');
    setCustomPin('');
    setIsLocationOpen(false);
  };

  const handleDepartmentClick = (dept: DepartmentFilter) => {
    onSelectDepartment(dept);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-white border-b border-zinc-200">
      {/* Flipkart Royal Blue Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-[#2874F0] text-white shadow-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-6">
          <div className="flex items-center gap-4 shrink-0">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onSelectDepartment('All');
                onSearchChange('');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-editorial text-xl sm:text-2xl italic font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE500] rounded"
            >
              ZestKart
            </a>

            {/* Deliver-to PIN Picker */}
            <div ref={locationRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setIsLocationOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-white/15 transition-colors text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE500]"
              >
                <MapPin className="w-4 h-4 text-[#FFE500] shrink-0" />
                <div className="leading-tight">
                  <span className="block text-[10px] text-blue-100">Deliver to</span>
                  <span className="block text-xs font-semibold text-white">
                    {location.city} {location.pincode}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-blue-100 ml-0.5" />
              </button>

              {isLocationOpen && (
                <div className="absolute left-0 top-full mt-2 w-72 bg-white text-[#111827] rounded-lg shadow-xl border border-zinc-200 p-4 z-50">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2.5">
                    Choose Delivery PIN Code
                  </h3>
                  <div className="space-y-1.5 mb-3">
                    {PRESET_LOCATIONS.map((loc) => {
                      const active =
                        loc.city === location.city && loc.pincode === location.pincode;
                      return (
                        <button
                          key={`${loc.city}-${loc.pincode}`}
                          type="button"
                          onClick={() => {
                            onChangeLocation(loc);
                            setIsLocationOpen(false);
                          }}
                          className={`w-full px-3 py-2 rounded-md text-left text-xs flex items-center justify-between transition-colors ${
                            active
                              ? 'bg-blue-50 text-[#2874F0] font-semibold'
                              : 'hover:bg-zinc-100 text-zinc-700'
                          }`}
                        >
                          <span>
                            {loc.city} · <span className="font-mono">{loc.pincode}</span>
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            {loc.expressAvailable ? 'Next-Day' : 'Standard'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <form
                    onSubmit={handleApplyCustomLocation}
                    className="pt-3 border-t border-zinc-200 space-y-2"
                  >
                    <p className="text-[11px] font-medium text-zinc-600">Or enter custom PIN code</p>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={customCity}
                        onChange={(e) => setCustomCity(e.target.value)}
                        placeholder="City"
                        className="w-1/2 h-9 px-2.5 text-xs border border-zinc-300 rounded focus:outline-none focus:border-[#2874F0]"
                      />
                      <input
                        type="text"
                        value={customPin}
                        onChange={(e) => setCustomPin(e.target.value)}
                        placeholder="PIN Code"
                        className="w-1/2 h-9 px-2.5 font-mono text-xs border border-zinc-300 rounded focus:outline-none focus:border-[#2874F0]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full h-9 bg-[#2874F0] text-white text-xs font-semibold rounded hover:bg-blue-700 transition-colors"
                    >
                      Apply PIN Code
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Desktop Integrated Search Bar */}
          <div ref={searchContainerRef} className="hidden md:block flex-1 max-w-2xl relative">
            <form
              onSubmit={handleSearchSubmit}
              className="flex h-10 bg-white rounded-md overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-[#FFE500]"
            >
              <select
                value={searchScope}
                onChange={(e) => onSearchScopeChange(e.target.value as 'All' | ProductCategory)}
                aria-label="Search department"
                className="h-full px-3 bg-zinc-100 text-zinc-700 text-xs font-medium border-r border-zinc-200 focus:outline-none shrink-0"
              >
                <option value="All">All</option>
                <option value="Mobiles & Tablets">Mobiles &amp; Tablets</option>
                <option value="Electronics">Electronics</option>
                <option value="Fashion">Fashion</option>
                <option value="Accessories">Accessories</option>
                <option value="Audio & Wearables">Audio &amp; Watches</option>
                <option value="Home & Furniture">Home &amp; Furniture</option>
                <option value="Kitchen">Kitchen</option>
                <option value="Beauty & Grooming">Beauty &amp; Grooming</option>
                <option value="Sports & Fitness">Sports &amp; Fitness</option>
                <option value="Books & Stationery">Books &amp; Stationery</option>
                <option value="Grocery & Gourmet">Grocery &amp; Gourmet</option>
              </select>

              <div className="relative flex-1">
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search for mobiles, electronics, fashion, accessories and more..."
                  aria-label="Search marketplace products"
                  className="w-full h-full px-3.5 pr-8 text-sm text-[#111827] placeholder:text-zinc-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search query"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                aria-label="Submit search"
                className="px-4 bg-[#FFE500] hover:bg-yellow-300 text-[#111827] flex items-center justify-center transition-colors shrink-0"
              >
                <Search className="w-4 h-4 stroke-[2.25]" />
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white text-[#111827] rounded-lg shadow-2xl border border-zinc-200 overflow-hidden z-50">
                <div className="px-3.5 py-2 bg-zinc-50 border-b border-zinc-200 text-[11px] font-medium text-zinc-500">
                  Matching Products
                </div>
                <ul className="divide-y divide-zinc-100">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSuggestions(false);
                          onSelectProduct(item);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-blue-50/70 text-left transition-colors"
                      >
                        <div className="w-12 aspect-[4/3] rounded overflow-hidden bg-zinc-100 shrink-0">
                          <ProductVisual product={item} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#111827] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-zinc-500 flex items-center gap-1.5 mt-0.5">
                            <span>{item.brand}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 text-[#388E3C] font-semibold">
                              {item.rating.toFixed(1)}
                              <Star className="w-3 h-3 fill-[#388E3C] text-[#388E3C]" />
                            </span>
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#111827] tabular-nums shrink-0">
                          {formatINR(item.price)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Marketplace Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenOrders}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md text-xs font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE500]"
            >
              <Package className="w-4 h-4" />
              <span className="hidden sm:inline">Orders{ordersCount > 0 ? ` (${ordersCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => handleDepartmentClick('Saved')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE500] ${
                activeDepartment === 'Saved'
                  ? 'bg-white/20 text-white'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={savedCount > 0 ? 'currentColor' : 'none'} />
              <span className="hidden sm:inline">Wishlist ({savedCount})</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] bg-white hover:bg-blue-50 text-[#2874F0] text-xs font-bold rounded-md shadow-sm transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE500]"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart ({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Search Bar */}
      <div className="md:hidden bg-[#2874F0] border-t border-white/15 px-4 py-2.5">
        <form onSubmit={handleSearchSubmit} className="flex h-10 bg-white rounded-md overflow-hidden">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search mobiles, fashion, accessories..."
            aria-label="Search products"
            className="flex-1 px-3 text-sm text-[#111827] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="px-3.5 bg-[#FFE500] text-[#111827] flex items-center justify-center"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Department Navigation Strip */}
      <nav aria-label="Marketplace departments" className="bg-white border-t border-zinc-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-11 flex items-center gap-1.5 overflow-x-auto">
          {DEPARTMENTS.map((dept) => {
            const isActive = activeDepartment === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => handleDepartmentClick(dept.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0] ${
                  isActive
                    ? 'bg-[#2874F0] text-white'
                    : 'text-zinc-700 hover:bg-blue-50 hover:text-[#2874F0]'
                }`}
              >
                {dept.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

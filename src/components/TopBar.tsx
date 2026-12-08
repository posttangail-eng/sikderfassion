import { Search, ShoppingBag, X } from 'lucide-react';
import { NavTab, ProductCategory } from '../types/store';

interface TopBarProps {
  activeTab: NavTab;
  activeCategory: ProductCategory;
  bagCount: number;
  wishlistCount: number;
  searchQuery: string;
  mobileSearchOpen: boolean;
  onSelectHomeCategory: (category: ProductCategory) => void;
  onNavigateTab: (tab: NavTab) => void;
  onSearchChange: (q: string) => void;
  onToggleMobileSearch: () => void;
}

export function TopBar({
  activeTab,
  activeCategory,
  bagCount,
  wishlistCount,
  searchQuery,
  mobileSearchOpen,
  onSelectHomeCategory,
  onNavigateTab,
  onSearchChange,
  onToggleMobileSearch,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand heading & logo */}
        <button
          type="button"
          onClick={() => onSelectHomeCategory('all')}
          aria-label="SIKDER FASSION Home"
          className="flex items-center gap-2 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#236B19] rounded-sm"
        >
          <img
            src="/assets/aistudio/file_00000000dae0821190da617b11f5f342_dcd76bc0.png"
            alt=""
            aria-hidden="true"
            className="h-8 md:h-9 w-auto object-contain shrink-0"
          />
          <span className="font-display text-base sm:text-lg md:text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap">
            SIKDER FASSION
          </span>
        </button>

        {/* Zone 2 (Desktop): 5 clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600" aria-label="Primary">
          <button
            type="button"
            onClick={() => onSelectHomeCategory('all')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-900 pb-0.5 border-b-2 ${
              activeTab === 'home' && activeCategory === 'all'
                ? 'text-zinc-900 border-[#236B19]'
                : 'border-transparent'
            }`}
          >
            All Combos
          </button>
          <button
            type="button"
            onClick={() => onSelectHomeCategory('striped')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-900 pb-0.5 border-b-2 ${
              activeTab === 'home' && activeCategory === 'striped'
                ? 'text-zinc-900 border-[#236B19]'
                : 'border-transparent'
            }`}
          >
            Striped
          </button>
          <button
            type="button"
            onClick={() => onSelectHomeCategory('solid')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-900 pb-0.5 border-b-2 ${
              activeTab === 'home' && activeCategory === 'solid'
                ? 'text-zinc-900 border-[#236B19]'
                : 'border-transparent'
            }`}
          >
            Solid
          </button>
          <button
            type="button"
            onClick={() => onSelectHomeCategory('dual-tone')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-900 pb-0.5 border-b-2 ${
              activeTab === 'home' && activeCategory === 'dual-tone'
                ? 'text-zinc-900 border-[#236B19]'
                : 'border-transparent'
            }`}
          >
            Dual Tone
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('wishlist')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-900 pb-0.5 border-b-2 tabular-nums ${
              activeTab === 'wishlist' ? 'text-zinc-900 border-[#236B19]' : 'border-transparent'
            }`}
          >
            Wishlist ({wishlistCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('me')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-900 pb-0.5 border-b-2 ${
              activeTab === 'me' ? 'text-zinc-900 border-[#236B19]' : 'border-transparent'
            }`}
          >
            Track Order
          </button>
        </nav>

        {/* Zone 3: Single primary action button (Desktop) & compact Search icon (Mobile) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileSearch}
            aria-label={mobileSearchOpen ? 'Close search' : 'Search products'}
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-zinc-700 hover:bg-zinc-100 transition-colors"
          >
            {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('bag')}
            className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors active:scale-[0.98] tabular-nums"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag ({bagCount})</span>
          </button>
        </div>
      </div>

      {/* Expandable mobile search bar (only opens when user taps search) */}
      {mobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 pt-1 bg-white border-t border-zinc-100">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search jackets, dual tone, camel..."
              autoFocus
              className="w-full h-10 pl-9 pr-9 rounded-md border border-zinc-200 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#236B19] focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

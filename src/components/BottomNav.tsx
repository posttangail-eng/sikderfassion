import { Heart, Home, Phone, ShoppingCart, User } from 'lucide-react';
import { NavTab } from '../types/store';

interface BottomNavProps {
  activeTab: NavTab;
  wishlistCount: number;
  bagCount: number;
  onSelectTab: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, wishlistCount, bagCount, onSelectTab }: BottomNavProps) {
  const items: {
    id: NavTab;
    label: string;
    badge?: number;
    icon: typeof Home;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'wishlist', label: 'Wishlist', badge: wishlistCount, icon: Heart },
    { id: 'bag', label: 'BAG', badge: bagCount, icon: ShoppingCart },
    { id: 'call', label: 'Call', icon: Phone },
    { id: 'me', label: 'ME', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Store Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-14">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#236B19] ${
                isActive ? 'text-[#236B19]' : 'text-zinc-800 hover:text-zinc-950'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon
                  className="w-5 h-5"
                  strokeWidth={isActive ? 2.4 : 1.9}
                  fill={isActive && item.id === 'wishlist' ? 'currentColor' : 'none'}
                />
                {typeof item.badge === 'number' && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold leading-4 text-center tabular-nums ${
                      item.badge > 0
                        ? 'bg-[#236B19] text-white'
                        : 'bg-zinc-900 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium tracking-tight leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

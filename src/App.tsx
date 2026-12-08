import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Phone, RefreshCw, Search, ShieldCheck, Truck } from 'lucide-react';
import { BagCheckoutDrawer } from './components/BagCheckoutDrawer';
import { BottomNav } from './components/BottomNav';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { AccountOrdersView, CallSheet, WishlistView } from './components/SupportAccountViews';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_BKASH_NUMBER,
  DEFAULT_WHATSAPP_NUMBER,
  PRODUCTS,
  STORE_HOTLINE,
} from './data/products';
import {
  auth,
  isOwnerUser,
  signInWithGoogle,
  signOutAccount,
} from './lib/firebase';
import {
  createCustomerOrder,
  deleteProductInDb,
  saveStoreSettingsInDb,
  seedProductsBatchInDb,
  subscribeCustomerOrders,
  subscribeOwnerOrders,
  subscribeProducts,
  subscribeStoreSettings,
  updateOrderStatusInDb,
  upsertProductInDb,
} from './lib/storeDb';
import {
  CartItem,
  CustomerProfile,
  JacketSize,
  NavTab,
  OrderRecord,
  Product,
  ProductCategory,
  SortOption,
  StoreSettings,
} from './types/store';

const STORAGE_KEYS = {
  bag: 'deen_fashion_bag_v1',
  wishlist: 'deen_fashion_wishlist_v1',
  localOrders: 'deen_fashion_orders_v1',
  profile: 'deen_fashion_profile_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const isOwner = isOwnerUser(user);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [sortOption, setSortOption] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [meInitialSection, setMeInitialSection] = useState<'orders' | 'manager'>('orders');

  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [cloudSeeded, setCloudSeeded] = useState(false);

  const [storeSettings, setStoreSettings] = useState<StoreSettings>({
    bkashNumber: DEFAULT_BKASH_NUMBER,
    hotline: STORE_HOTLINE,
  });

  const [bag, setBag] = useState<CartItem[]>(() => readJson<CartItem[]>(STORAGE_KEYS.bag, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.wishlist, [])
  );
  const [localOrders, setLocalOrders] = useState<OrderRecord[]>(() =>
    readJson<OrderRecord[]>(STORAGE_KEYS.localOrders, [])
  );
  const [cloudCustomerOrders, setCloudCustomerOrders] = useState<OrderRecord[]>([]);
  const [ownerOrders, setOwnerOrders] = useState<OrderRecord[]>([]);

  const [profile, setProfile] = useState<CustomerProfile>(() =>
    readJson<CustomerProfile>(STORAGE_KEYS.profile, {
      name: '',
      phone: '',
      address: '',
      zone: 'inside-dhaka',
    })
  );

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [expressItem, setExpressItem] = useState<{
    product: Product;
    size: JacketSize;
    quantity: number;
  } | null>(null);
  const [callOpen, setCallOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Public products & store settings listeners
  useEffect(() => {
    const unsubProducts = subscribeProducts((items) => {
      setCloudProducts(items);
      setCloudSeeded(items.length > 0);
    });
    const unsubSettings = subscribeStoreSettings((next) => {
      if (next) {
        setStoreSettings({
          bkashNumber: next.bkashNumber || DEFAULT_BKASH_NUMBER,
          hotline: next.hotline || STORE_HOTLINE,
        });
      }
    });
    return () => {
      unsubProducts();
      unsubSettings();
    };
  }, []);

  // Role-gated orders listener
  useEffect(() => {
    if (!authReady || !user) {
      setOwnerOrders([]);
      setCloudCustomerOrders([]);
      return;
    }
    if (isOwner) {
      return subscribeOwnerOrders(setOwnerOrders);
    }
    return subscribeCustomerOrders(user.uid, setCloudCustomerOrders);
  }, [authReady, user, isOwner]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bag, JSON.stringify(bag));
    } catch {
      // Ignore storage quota issues
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.localOrders, JSON.stringify(localOrders));
    } catch {
      // Ignore storage quota issues
    }
  }, [localOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage quota issues
    }
  }, [profile]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 2400);
  };

  const products = cloudSeeded ? cloudProducts : PRODUCTS;

  const customerOrders = useMemo(() => {
    const byId = new Map<string, OrderRecord>();
    for (const o of localOrders) byId.set(o.orderId, o);
    for (const o of cloudCustomerOrders) byId.set(o.orderId, o);
    return Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [localOrders, cloudCustomerOrders]);

  const bagCount = useMemo(() => bag.reduce((sum, item) => sum + item.quantity, 0), [bag]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat = activeCategory === 'all' || p.category === activeCategory;
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.shortTitle.toLowerCase().includes(q) ||
        p.jacketColor.toLowerCase().includes(q) ||
        p.teeColor.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    if (sortOption === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortOption === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortOption === 'discount') {
      return [...list].sort((a, b) => b.discountPercent - a.discountPercent);
    }
    return list;
  }, [products, activeCategory, searchQuery, sortOption]);

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from Wishlist' : 'Saved to Wishlist');
      return next;
    });
  };

  const handleAddToBag = (productId: string, size: JacketSize, quantity: number) => {
    setBag((prev) => {
      const idx = prev.findIndex((i) => i.productId === productId && i.size === size);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: Math.min(10, item.quantity + quantity) } : item
        );
      }
      return [...prev, { productId, size, quantity }];
    });
    showToast('Added combo to Shopping Bag');
  };

  const handleUpdateBagQty = (productId: string, size: JacketSize, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveBagItem = (productId: string, size: JacketSize) => {
    setBag((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  };

  const handleOrderNow = (product: Product, size: JacketSize = 'L', quantity = 1) => {
    setExpressItem({ product, size, quantity });
    setBagDrawerOpen(true);
  };

  const handleNavigateTab = (tab: NavTab) => {
    if (tab === 'bag') {
      setExpressItem(null);
      setBagDrawerOpen(true);
      return;
    }
    if (tab === 'call') {
      setCallOpen(true);
      return;
    }
    if (tab === 'me') {
      setMeInitialSection(isOwner ? 'manager' : 'orders');
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOwnerPortal = () => {
    setMeInitialSection('manager');
    setActiveTab('me');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectHomeCategory = (category: ProductCategory) => {
    setActiveCategory(category);
    setActiveTab('home');
  };

  const handlePlaceOrder = (order: OrderRecord) => {
    setLocalOrders((prev) => [order, ...prev]);
    setProfile(order.customer);
    if (!expressItem) {
      setBag([]);
    } else {
      setExpressItem(null);
    }
    void createCustomerOrder(order, user?.uid).catch(() => {
      showToast('Order saved locally. Connection issue syncing to store.');
    });
  };

  // Owner-only database mutations
  const handleSyncDefaultCatalog = async () => {
    if (!isOwner) return;
    await seedProductsBatchInDb(PRODUCTS);
    showToast('Catalog synced to cloud');
  };

  const handleAddProduct = async (product: Product) => {
    if (!isOwner) return;
    if (!cloudSeeded) {
      await seedProductsBatchInDb(PRODUCTS);
    }
    await upsertProductInDb(product);
    showToast('New product added to store');
  };

  const handleUpdateProduct = async (updated: Product) => {
    if (!isOwner) return;
    if (!cloudSeeded) {
      const merged = PRODUCTS.map((p) => (p.id === updated.id ? updated : p));
      await seedProductsBatchInDb(merged);
    } else {
      await upsertProductInDb(updated);
    }
    showToast('Product price updated');
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!isOwner) return;
    if (!cloudSeeded) {
      const remaining = PRODUCTS.filter((p) => p.id !== productId);
      await seedProductsBatchInDb(remaining);
    } else {
      await deleteProductInDb(productId);
    }
    showToast('Product removed');
  };

  const handleResetCatalog = async () => {
    if (!isOwner) return;
    await seedProductsBatchInDb(PRODUCTS);
    showToast('Default catalog restored');
  };

  const handleUpdateSettings = async (next: StoreSettings) => {
    if (!isOwner) return;
    await saveStoreSettingsInDb(next);
    setStoreSettings(next);
    showToast('Payment settings updated');
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderRecord['status']) => {
    if (!isOwner) return;
    await updateOrderStatusInDb(orderId, status);
    showToast(`Order #${orderId} updated to ${status}`);
  };

  const handleSignInGoogle = async () => {
    try {
      const loggedIn = await signInWithGoogle();
      if (isOwnerUser(loggedIn)) {
        setMeInitialSection('manager');
        showToast('Signed in as Store Owner');
      } else {
        showToast('Signed in');
      }
    } catch {
      showToast('Sign in cancelled');
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setMeInitialSection('orders');
    showToast('Signed out');
  };

  const heroPrimary = products[0] ?? PRODUCTS[0];
  const heroSecondary = products[3] ?? products[1] ?? PRODUCTS[3];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F6] text-zinc-900 pb-20 md:pb-0">
      <TopBar
        activeTab={activeTab}
        activeCategory={activeCategory}
        bagCount={bagCount}
        wishlistCount={wishlistIds.length}
        searchQuery={searchQuery}
        mobileSearchOpen={mobileSearchOpen}
        onSelectHomeCategory={handleSelectHomeCategory}
        onNavigateTab={handleNavigateTab}
        onSearchChange={setSearchQuery}
        onToggleMobileSearch={() => setMobileSearchOpen((o) => !o)}
      />

      <main className="flex-1">
        {activeTab === 'wishlist' ? (
          <WishlistView
            products={products}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenDetail={(p) => setSelectedProduct(p)}
            onAddToBag={(p) => handleAddToBag(p.id, 'L', 1)}
            onOrderNow={(p) => handleOrderNow(p)}
            onBrowseAll={() => setActiveTab('home')}
          />
        ) : activeTab === 'me' ? (
          <AccountOrdersView
            key={`${meInitialSection}-${isOwner ? 'owner' : 'guest'}`}
            initialSection={meInitialSection}
            user={user}
            isOwner={isOwner}
            cloudSeeded={cloudSeeded}
            products={products}
            customerOrders={customerOrders}
            ownerOrders={ownerOrders}
            profile={profile}
            settings={storeSettings}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={handleSignOut}
            onSaveProfile={(next) => {
              setProfile(next);
              showToast('Delivery profile updated');
            }}
            onSyncDefaultCatalog={handleSyncDefaultCatalog}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onResetCatalog={handleResetCatalog}
            onUpdateSettings={handleUpdateSettings}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onBrowseAll={() => setActiveTab('home')}
          />
        ) : (
          <>
            {/* Desktop Storefront Split Hero */}
            <section className="hidden md:block bg-white border-b border-zinc-200/80">
              <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-12 grid grid-cols-12 gap-8 items-stretch">
                <div className="col-span-6 flex flex-col justify-center space-y-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
                    <span>Winter 2026 Drop</span>
                    <span aria-hidden="true">·</span>
                    <span>Jacket + Full-Sleeve Tee Combos</span>
                  </div>

                  <h1 className="font-display text-4xl lg:text-[44px] font-bold tracking-tight text-zinc-900 leading-[1.1] text-balance">
                    Tailored two-piece winter combos built for daily wear.
                  </h1>

                  <p className="text-base text-zinc-600 max-w-lg leading-relaxed">
                    Every set pairs a heavyweight 320–340 GSM zip jacket with a breathable combed cotton full-sleeve tee. Nationwide Cash on Delivery across Bangladesh.
                  </p>

                  <div className="flex items-center gap-4 pt-1">
                    <a
                      href="#catalog-grid"
                      className="px-6 py-3 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-sm font-semibold whitespace-nowrap transition-colors"
                    >
                      Shop All Combos
                    </a>
                    <button
                      type="button"
                      onClick={() => setCallOpen(true)}
                      className="px-4 py-3 rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-900 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#236B19]" />
                      <span>Order Hotline</span>
                    </button>
                  </div>
                </div>

                <div className="col-span-6 grid grid-cols-2 gap-4 items-stretch">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(heroPrimary)}
                    className="relative rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200 group text-left"
                  >
                    <img
                      src={heroPrimary.image}
                      alt={heroPrimary.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-2.5 left-2.5 bg-[#236B19] text-white text-xs font-semibold px-2 py-0.5 rounded-sm tabular-nums">
                      - {heroPrimary.discountPercent}%
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(heroSecondary)}
                    className="relative rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200 group text-left"
                  >
                    <img
                      src={heroSecondary.image}
                      alt={heroSecondary.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-2.5 left-2.5 bg-[#236B19] text-white text-xs font-semibold px-2 py-0.5 rounded-sm tabular-nums">
                      - {heroSecondary.discountPercent}%
                    </span>
                  </button>
                </div>
              </div>
            </section>

            {/* Filter & Catalog Section */}
            <section
              id="catalog-grid"
              className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-8 sm:py-8"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4 sm:mb-6">
                <div
                  className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar"
                  role="tablist"
                  aria-label="Filter jacket categories"
                >
                  {(
                    [
                      { id: 'all', label: 'All Combos' },
                      { id: 'striped', label: 'Striped' },
                      { id: 'solid', label: 'Solid' },
                      { id: 'dual-tone', label: 'Dual Tone' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        activeCategory === cat.id
                          ? 'bg-zinc-900 text-white'
                          : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="hidden md:block relative w-60">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search color or style..."
                      className="w-full h-9 pl-9 pr-3 rounded-md border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#236B19]"
                    />
                  </div>

                  <label htmlFor="sort-select" className="sr-only">
                    Sort products
                  </label>
                  <select
                    id="sort-select"
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value as SortOption)}
                    className="h-9 px-3 rounded-md border border-zinc-200 bg-white text-xs sm:text-sm font-medium text-zinc-800 focus:outline-none focus:border-[#236B19]"
                  >
                    <option value="featured">Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="discount">Highest Discount</option>
                  </select>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="py-16 text-center bg-white rounded-xl border border-zinc-200 space-y-2.5">
                  <p className="font-display text-base font-semibold text-zinc-900">
                    No matching combos found
                  </p>
                  <p className="text-sm text-zinc-500">
                    Clear your search or switch back to All Combos.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="px-4 py-2 rounded-md bg-[#236B19] text-white text-xs font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onOpenDetail={(p) => setSelectedProduct(p)}
                      onAddToBag={(p) => handleAddToBag(p.id, 'L', 1)}
                      onOrderNow={(p) => handleOrderNow(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Craftsmanship & Delivery Assurance Strip */}
            <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-10">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-xl border border-zinc-200 p-5 sm:p-6">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 text-[#236B19]">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-zinc-900">
                      Nationwide Cash on Delivery
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                      ৳70 inside Chattogram and ৳120 outside Chattogram. Free shipping on orders over ৳2,500.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 text-[#236B19]">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-zinc-900">
                      320 GSM Heavyweight Cotton
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                      Color-fast brushed fleece jackets bundled with 190 GSM full-sleeve crew tees.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 text-[#236B19]">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-zinc-900">
                      7-Day Easy Size Exchange
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                      Check fit on delivery across M, L, XL &amp; XXL or swap sizes via our hotline.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="bg-white border-t border-zinc-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div>
            <img
              src="/assets/aistudio/file_00000000dae0821190da617b11f5f342_dcd76bc0.png"
              alt="SIKDER FASSION"
              className="h-11 w-auto object-contain mb-2"
            />
            <p className="font-display text-sm font-bold text-zinc-900">SIKDER FASSION</p>
            <p className="mt-1 tabular-nums">
              1789 Jakir Hossain Road, East Nasirabad, Chattogram · Hotline: {storeSettings.hotline} · WhatsApp: {DEFAULT_WHATSAPP_NUMBER} · bKash: {storeSettings.bkashNumber}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectHomeCategory('all')}
              className="hover:text-zinc-900"
            >
              All Combos
            </button>
            <button
              type="button"
              onClick={() => handleNavigateTab('wishlist')}
              className="hover:text-zinc-900"
            >
              Wishlist
            </button>
            <button
              type="button"
              onClick={() => handleNavigateTab('me')}
              className="hover:text-zinc-900"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={handleOpenOwnerPortal}
              className="font-semibold text-[#236B19] hover:text-[#1C5614]"
            >
              {isOwner ? 'Owner Dashboard' : 'Owner Login'}
            </button>
            <button
              type="button"
              onClick={() => setCallOpen(true)}
              className="hover:text-zinc-900"
            >
              Call Support
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        wishlistCount={wishlistIds.length}
        bagCount={bagCount}
        onSelectTab={handleNavigateTab}
      />

      {/* Product Detail Modal */}
      <ProductModal
        key={selectedProduct?.id ?? 'none'}
        product={selectedProduct}
        isWishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToBag={handleAddToBag}
        onExpressOrder={(prod, size, qty) => handleOrderNow(prod, size, qty)}
      />

      {/* Bag & Express COD Checkout Drawer */}
      <BagCheckoutDrawer
        key={bagDrawerOpen ? 'drawer-open' : 'drawer-closed'}
        open={bagDrawerOpen}
        products={products}
        bag={bag}
        expressItem={expressItem}
        profile={profile}
        bkashNumber={storeSettings.bkashNumber}
        hotline={storeSettings.hotline}
        onClose={() => {
          setBagDrawerOpen(false);
          setExpressItem(null);
        }}
        onQuickAddToBag={(id) => handleAddToBag(id, 'L', 1)}
        onUpdateBagQty={handleUpdateBagQty}
        onRemoveBagItem={handleRemoveBagItem}
        onSwitchExpressToBag={(productId, size, qty) => {
          handleAddToBag(productId, size, qty);
          setExpressItem(null);
          setBagDrawerOpen(false);
        }}
        onUpdateExpressSize={(size) =>
          setExpressItem((prev) => (prev ? { ...prev, size } : null))
        }
        onUpdateExpressQty={(delta) =>
          setExpressItem((prev) =>
            prev ? { ...prev, quantity: Math.min(10, Math.max(1, prev.quantity + delta)) } : null
          )
        }
        onPlaceOrder={handlePlaceOrder}
      />

      {/* Call / WhatsApp Support Modal */}
      <CallSheet
        open={callOpen}
        hotline={storeSettings.hotline}
        bkashNumber={storeSettings.bkashNumber}
        onClose={() => setCallOpen(false)}
      />

      {/* Subtle Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-md bg-zinc-900 text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

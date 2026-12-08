import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  FileDown,
  Heart,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DEFAULT_WHATSAPP_NUMBER, PRODUCTS } from '../data/products';
import { downloadOrderPdf } from '../lib/orderPdf';
import { CustomerProfile, OrderRecord, Product, StoreSettings } from '../types/store';
import { ProductCard } from './ProductCard';
import { StoreManagerView } from './StoreManagerView';

interface WishlistViewProps {
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onOpenDetail: (product: Product) => void;
  onAddToBag: (product: Product) => void;
  onOrderNow: (product: Product) => void;
  onBrowseAll: () => void;
}

export function WishlistView({
  products,
  wishlistIds,
  onToggleWishlist,
  onOpenDetail,
  onAddToBag,
  onOrderNow,
  onBrowseAll,
}: WishlistViewProps) {
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 min-h-[60vh]">
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
            Saved Wishlist
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5 tabular-nums">
            {savedProducts.length} {savedProducts.length === 1 ? 'combo' : 'combos'} saved
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseAll}
          className="px-4 py-2 rounded-md border border-zinc-300 text-xs sm:text-sm font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap"
        >
          Browse Catalog
        </button>
      </div>

      {savedProducts.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <Heart className="w-10 h-10 text-zinc-300 mx-auto" />
          <p className="font-display text-base font-semibold text-zinc-900">
            No saved combos yet
          </p>
          <p className="text-sm text-zinc-500 max-w-sm mx-auto">
            Tap the heart icon on any jacket combo to keep it here for quick ordering.
          </p>
          <button
            type="button"
            onClick={onBrowseAll}
            className="mt-2 px-5 py-2.5 rounded-md bg-[#236B19] text-white text-sm font-semibold"
          >
            Explore Collection
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
          {savedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onOpenDetail={onOpenDetail}
              onAddToBag={onAddToBag}
              onOrderNow={onOrderNow}
            />
          ))}
        </div>
      )}
    </section>
  );
}

interface CallSheetProps {
  open: boolean;
  hotline: string;
  bkashNumber: string;
  onClose: () => void;
}

export function CallSheet({ open, hotline, bkashNumber, onClose }: CallSheetProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(hotline);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Store Support Hotline"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 space-y-5 shadow-2xl border border-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-zinc-900">
            Order by Phone &amp; Support
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support dialog"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
          <p className="text-xs font-medium text-zinc-500">Direct Order Hotline (10 AM – 10 PM)</p>
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-xl font-bold text-zinc-900 tabular-nums">
              {hotline}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#236B19]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-xs text-zinc-600 pt-1 border-t border-zinc-200/80 tabular-nums">
            WhatsApp: <strong className="text-[#236B19]">{DEFAULT_WHATSAPP_NUMBER}</strong> · bKash Personal:{' '}
            <strong className="text-[#E2136E]">{bkashNumber}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <a
            href={`tel:${hotline.replace(/\s+/g, '')}`}
            className="min-h-[46px] px-4 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Phone className="w-4 h-4" />
            <span>Call Now</span>
          </a>
          <a
            href={`https://wa.me/88${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
              'Assalamu Alaikum, I would like to order a Jacket Combo from SIKDER FASSION.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors tabular-nums"
          >
            <MessageCircle className="w-4 h-4 text-[#236B19]" />
            <span>Message on WhatsApp ({DEFAULT_WHATSAPP_NUMBER})</span>
          </a>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-zinc-500 pt-2 border-t border-zinc-100">
          <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-zinc-400" />
          <span>Showroom &amp; Dispatch Hub: 1789 Jakir Hossain Road, East Nasirabad, Chattogram</span>
        </div>
      </div>
    </div>
  );
}

interface AccountOrdersViewProps {
  initialSection?: 'orders' | 'manager';
  user: User | null;
  isOwner: boolean;
  cloudSeeded: boolean;
  products: Product[];
  customerOrders: OrderRecord[];
  ownerOrders: OrderRecord[];
  profile: CustomerProfile;
  settings: StoreSettings;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (profile: CustomerProfile) => void;
  onSyncDefaultCatalog: () => Promise<void>;
  onAddProduct: (product: Product) => Promise<void>;
  onUpdateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onResetCatalog: () => Promise<void>;
  onUpdateSettings: (settings: StoreSettings) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderRecord['status']) => Promise<void>;
  onBrowseAll: () => void;
}

export function AccountOrdersView({
  initialSection = 'orders',
  user,
  isOwner,
  cloudSeeded,
  products,
  customerOrders,
  ownerOrders,
  profile,
  settings,
  onSignInGoogle,
  onSignOut,
  onSaveProfile,
  onSyncDefaultCatalog,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onResetCatalog,
  onUpdateSettings,
  onUpdateOrderStatus,
  onBrowseAll,
}: AccountOrdersViewProps) {
  const [section, setSection] = useState<'orders' | 'manager'>(
    initialSection === 'manager' && isOwner ? 'manager' : 'orders'
  );
  const [orderLookup, setOrderLookup] = useState('');
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [savedNotice, setSavedNotice] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const filteredOrders = customerOrders.filter((order) => {
    const q = orderLookup.trim().toLowerCase();
    if (!q) return true;
    return (
      order.orderId.toLowerCase().includes(q) ||
      order.customer.phone.toLowerCase().includes(q) ||
      order.customer.name.toLowerCase().includes(q)
    );
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...profile,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleGoogleLogin = async () => {
    try {
      setAuthBusy(true);
      await onSignInGoogle();
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 min-h-[60vh]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
            {section === 'manager' && isOwner ? 'Owner Store Manager' : 'My Orders & Account'}
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {section === 'manager' && isOwner
              ? 'View all incoming customer orders, add products, and update prices.'
              : 'Track your orders and manage your delivery address.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isOwner && (
            <div className="inline-flex items-center p-1 rounded-lg bg-zinc-200/70">
              <button
                type="button"
                onClick={() => setSection('orders')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  section === 'orders'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                My Orders
              </button>
              <button
                type="button"
                onClick={() => setSection('manager')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  section === 'manager'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Owner Dashboard ({ownerOrders.length})
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onBrowseAll}
            className="px-4 py-2 rounded-md border border-zinc-300 bg-white text-xs sm:text-sm font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap"
          >
            Back to Shop
          </button>
        </div>
      </div>

      {section === 'manager' && isOwner ? (
        <div className="mt-6">
          <StoreManagerView
            products={products}
            orders={ownerOrders}
            settings={settings}
            cloudSeeded={cloudSeeded}
            onSyncDefaultCatalog={onSyncDefaultCatalog}
            onAddProduct={onAddProduct}
            onUpdateProduct={onUpdateProduct}
            onDeleteProduct={onDeleteProduct}
            onResetCatalog={onResetCatalog}
            onUpdateSettings={onUpdateSettings}
            onUpdateOrderStatus={onUpdateOrderStatus}
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Customer Order History */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-zinc-900">
                Your Order History ({customerOrders.length})
              </h2>
              {customerOrders.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={orderLookup}
                    onChange={(e) => setOrderLookup(e.target.value)}
                    placeholder="Search Order ID or phone..."
                    className="w-full h-9 pl-9 pr-3 rounded-md border border-zinc-300 bg-white text-xs text-zinc-900 focus:outline-none focus:border-[#236B19]"
                  />
                </div>
              )}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-8 rounded-xl bg-white border border-zinc-200 text-center space-y-2.5">
                <Package className="w-9 h-9 text-zinc-300 mx-auto" />
                <p className="font-display text-sm font-semibold text-zinc-900">
                  {customerOrders.length === 0 ? 'No orders placed yet' : 'No matching orders found'}
                </p>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                  {customerOrders.length === 0
                    ? 'Once you confirm an order, your receipt and status will appear here.'
                    : 'Try another Order ID or mobile number.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="p-4 rounded-xl bg-white border border-zinc-200 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-100">
                      <div>
                        <span className="font-display text-sm font-bold text-zinc-900 tabular-nums">
                          Order #{order.orderId}
                        </span>
                        <span className="text-xs text-zinc-500 ml-2">
                          {new Date(order.createdAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#236B19]">
                        {order.status} · {order.paymentMethod.toUpperCase()}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div
                          key={`${item.productId}-${item.size}`}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={
                                item.image ||
                                products.find((p) => p.id === item.productId)?.image ||
                                PRODUCTS[0].image
                              }
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded object-cover bg-zinc-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-medium text-zinc-900 truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-zinc-500">
                                Size {item.size} × {item.quantity}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs sm:text-sm font-semibold text-zinc-900 tabular-nums">
                            ৳{item.unitPrice * item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between gap-2 text-xs text-zinc-600 tabular-nums">
                      <span className="truncate max-w-[55%]">
                        Ship to: {order.customer.address}
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-bold text-sm text-zinc-900">Total ৳{order.total}</span>
                        <button
                          type="button"
                          onClick={() => downloadOrderPdf(order, settings)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-800 whitespace-nowrap"
                        >
                          <FileDown className="w-3.5 h-3.5 text-[#236B19]" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Delivery Profile + Account / Owner Login */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleSave}
              className="p-5 rounded-xl bg-white border border-zinc-200 space-y-4"
            >
              <div>
                <h2 className="font-display text-base font-bold text-zinc-900">
                  Saved Delivery Profile
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Pre-fills your checkout details for 1-tap ordering.
                </p>
              </div>

              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-zinc-700 mb-1">
                  Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-medium text-zinc-700 mb-1">
                  Mobile Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-[#236B19]"
                />
              </div>

              <div>
                <label htmlFor="prof-address" className="block text-xs font-medium text-zinc-700 mb-1">
                  Default Address
                </label>
                <textarea
                  id="prof-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Area, District"
                  className="w-full p-2.5 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[42px] rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors"
              >
                {savedNotice ? 'Profile Saved' : 'Save Delivery Details'}
              </button>
            </form>

            {/* Account & Store Owner Access Card */}
            <div className="p-5 rounded-xl bg-white border border-zinc-200 space-y-3">
              <div className="flex items-center gap-2">
                {isOwner ? (
                  <ShieldCheck className="w-4 h-4 text-[#236B19]" />
                ) : (
                  <Lock className="w-4 h-4 text-zinc-500" />
                )}
                <h2 className="font-display text-sm font-bold text-zinc-900">
                  {isOwner ? 'Store Owner Signed In' : 'Store Owner & Account Sign In'}
                </h2>
              </div>

              {user ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs space-y-1">
                    <p className="font-semibold text-zinc-900">{user.displayName || 'Signed In User'}</p>
                    <p className="text-zinc-500">{user.email}</p>
                    {isOwner ? (
                      <p className="text-[#236B19] font-medium pt-0.5">
                        Owner verified — you can view all customer orders and edit products.
                      </p>
                    ) : (
                      <p className="text-zinc-500 pt-0.5">
                        Customer account — product editing is restricted to the store owner.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => setSection('manager')}
                        className="flex-1 min-h-[40px] rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-xs font-semibold"
                      >
                        Open Owner Dashboard
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-md border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Sign in with Google to sync your orders, or sign in with the store owner email to open the Owner Dashboard and edit products.
                  </p>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleGoogleLogin()}
                    className="w-full min-h-[42px] rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-900 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    {authBusy ? 'Signing in...' : 'Sign in with Google'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

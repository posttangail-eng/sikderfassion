import { ChangeEvent, FormEvent, useState } from 'react';
import { Check, FileDown, ImagePlus, Package, Pencil, Plus, RotateCcw, Save, Trash2, Upload, X } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { compressProductImage } from '../lib/imageUpload';
import { downloadAllOrdersPdf, downloadOrderPdf } from '../lib/orderPdf';
import { JacketSize, OrderRecord, Product, StoreSettings } from '../types/store';

interface StoreManagerViewProps {
  products: Product[];
  orders: OrderRecord[];
  settings: StoreSettings;
  cloudSeeded: boolean;
  onSyncDefaultCatalog: () => Promise<void>;
  onAddProduct: (product: Product) => Promise<void>;
  onUpdateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onResetCatalog: () => Promise<void>;
  onUpdateSettings: (settings: StoreSettings) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderRecord['status']) => Promise<void>;
}

const DEFAULT_SIZES: JacketSize[] = ['M', 'L', 'XL', 'XXL'];

const CATEGORY_MAP: Record<Product['category'], string> = {
  striped: 'Striped Series',
  solid: 'Solid Essential',
  'dual-tone': 'Dual Tone Drop',
};

function computeDiscount(price: number, originalPrice: number): number {
  if (originalPrice <= 0 || price >= originalPrice) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function StoreManagerView({
  products,
  orders,
  settings,
  cloudSeeded,
  onSyncDefaultCatalog,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onResetCatalog,
  onUpdateSettings,
  onUpdateOrderStatus,
}: StoreManagerViewProps) {
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Product Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Product['category']>('striped');
  const [price, setPrice] = useState('1390');
  const [originalPrice, setOriginalPrice] = useState('2000');
  const [jacketColor, setJacketColor] = useState('');
  const [teeColor, setTeeColor] = useState('');
  const [gsm, setGsm] = useState('320 GSM Jacket · 190 GSM Tee');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(PRODUCTS[0].image);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Inline Price Editor State (keyed by productId)
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { price: string; originalPrice: string; title: string }>
  >({});
  const [savedProductId, setSavedProductId] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  // Settings State
  const [bkashInput, setBkashInput] = useState(settings.bkashNumber);
  const [hotlineInput, setHotlineInput] = useState(settings.hotline);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanTitle = title.trim();
    const numericPrice = Number(price);
    const numericOriginal = Number(originalPrice);
    const cleanImg = imageUrl.trim() || PRODUCTS[0].image;

    if (cleanTitle.length < 2) {
      setFormError('Please enter a product title.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('Enter a valid selling price in ৳.');
      return;
    }
    if (cleanImg.length < 5 || cleanImg.length > 200000) {
      setFormError('Please upload a smaller photo or enter a valid image URL.');
      return;
    }

    const safeOriginal =
      Number.isFinite(numericOriginal) && numericOriginal > numericPrice
        ? numericOriginal
        : numericPrice;

    const newProduct: Product = {
      id: `custom-${Date.now()}`,
      sku: `DF-${Math.floor(200 + Math.random() * 799)}`,
      title: cleanTitle.slice(0, 140),
      shortTitle:
        cleanTitle.length > 60 ? `${cleanTitle.slice(0, 57)}...` : cleanTitle,
      category,
      categoryLabel: CATEGORY_MAP[category],
      price: Math.round(numericPrice),
      originalPrice: Math.round(safeOriginal),
      discountPercent: computeDiscount(numericPrice, safeOriginal),
      image: cleanImg,
      jacketColor: jacketColor.trim() || 'Signature Shade',
      teeColor: teeColor.trim() || 'Matched Cotton Tee',
      fabric: 'Brushed Cotton Twill & Combed Jersey',
      gsm: gsm.trim() || '320 GSM Jacket · 190 GSM Tee',
      description:
        description.trim() ||
        'Heavyweight zip jacket paired with a breathable full-sleeve cotton t-shirt.',
      sizes: DEFAULT_SIZES,
      inStock: true,
    };

    try {
      setSubmitting(true);
      await onAddProduct(newProduct);
      setTitle('');
      setPrice('1390');
      setOriginalPrice('2000');
      setJacketColor('');
      setTeeColor('');
      setDescription('');
      setImageUrl(PRODUCTS[0].image);
      setShowAddForm(false);
    } catch {
      setFormError('Could not publish product. Check permissions or fields.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFormError('');
    setUploadingImage(true);
    try {
      const compressedDataUrl = await compressProductImage(file);
      setImageUrl(compressedDataUrl);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not process the selected photo.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const getDraft = (product: Product) =>
    priceDrafts[product.id] ?? {
      price: String(product.price),
      originalPrice: String(product.originalPrice),
      title: product.shortTitle,
    };

  const handleSaveRow = async (product: Product) => {
    const draft = getDraft(product);
    const nextPrice = Math.max(1, Math.round(Number(draft.price) || product.price));
    const nextOriginal = Math.max(
      nextPrice,
      Math.round(Number(draft.originalPrice) || product.originalPrice)
    );
    const nextTitle = draft.title.trim() || product.shortTitle;

    await onUpdateProduct({
      ...product,
      shortTitle: nextTitle.slice(0, 80),
      title: nextTitle.slice(0, 140),
      price: nextPrice,
      originalPrice: nextOriginal,
      discountPercent: computeDiscount(nextPrice, nextOriginal),
    });

    setSavedProductId(product.id);
    setEditingProductId(null);
    setTimeout(() => {
      setSavedProductId((prev) => (prev === product.id ? null : prev));
    }, 1800);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    await onUpdateSettings({
      bkashNumber: bkashInput.trim() || '01714-831813',
      hotline: hotlineInput.trim() || settings.hotline,
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2000);
  };

  const previewDiscount = computeDiscount(Number(price) || 0, Number(originalPrice) || 0);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white border border-zinc-200">
        <div>
          <h2 className="font-display text-base font-bold text-zinc-900">
            Owner Store Manager
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Only your verified Google account can edit prices, publish products, or view all customer orders.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!cloudSeeded && (
            <button
              type="button"
              onClick={() => void onSyncDefaultCatalog()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#236B19] text-xs font-semibold text-[#236B19] hover:bg-[#236B19]/5 whitespace-nowrap"
            >
              <span>Sync Default Catalog</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onResetCatalog()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddForm ? 'Close Form' : 'Add New Product'}</span>
          </button>
        </div>
      </div>

      {/* Add New Product Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateProduct}
          className="p-5 rounded-xl bg-white border border-zinc-200 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <h3 className="font-display text-base font-bold text-zinc-900">
              Add New Product to Cloud Catalog
            </h3>
            {previewDiscount > 0 && (
              <span className="text-xs font-semibold text-[#236B19] tabular-nums">
                Auto Discount: -{previewDiscount}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="new-prod-title" className="block text-xs font-medium text-zinc-700 mb-1">
                Product Name
              </label>
              <input
                id="new-prod-title"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Winter Charcoal Bomber & White Tee Combo"
                className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
              />
            </div>

            <div>
              <label htmlFor="new-prod-cat" className="block text-xs font-medium text-zinc-700 mb-1">
                Category
              </label>
              <select
                id="new-prod-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Product['category'])}
                className="w-full h-10 px-3 rounded-md border border-zinc-300 bg-white text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
              >
                <option value="striped">Striped</option>
                <option value="solid">Solid</option>
                <option value="dual-tone">Dual Tone</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-prod-price" className="block text-xs font-medium text-zinc-700 mb-1">
                  Offer Price (৳)
                </label>
                <input
                  id="new-prod-price"
                  type="number"
                  min={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-[#236B19]"
                />
              </div>
              <div>
                <label htmlFor="new-prod-orig" className="block text-xs font-medium text-zinc-700 mb-1">
                  Regular Price (৳)
                </label>
                <input
                  id="new-prod-orig"
                  type="number"
                  min={1}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-[#236B19]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="new-prod-jcolor" className="block text-xs font-medium text-zinc-700 mb-1">
                Jacket Color
              </label>
              <input
                id="new-prod-jcolor"
                type="text"
                maxLength={60}
                value={jacketColor}
                onChange={(e) => setJacketColor(e.target.value)}
                placeholder="e.g. Jet Black"
                className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
              />
            </div>

            <div>
              <label htmlFor="new-prod-tcolor" className="block text-xs font-medium text-zinc-700 mb-1">
                Tee Color
              </label>
              <input
                id="new-prod-tcolor"
                type="text"
                maxLength={60}
                value={teeColor}
                onChange={(e) => setTeeColor(e.target.value)}
                placeholder="e.g. Crisp White"
                className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
              />
            </div>

            <div className="sm:col-span-2 space-y-2.5">
              <label className="block text-xs font-medium text-zinc-700">
                Product Photo (Upload from Device, Choose Studio Photo, or Paste URL)
              </label>

              <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg border border-dashed border-zinc-300 bg-zinc-50/70">
                <img
                  src={imageUrl || PRODUCTS[0].image}
                  alt="Selected product preview"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-md object-cover border border-zinc-200 bg-white shrink-0"
                />

                <div className="flex-1 min-w-[180px] space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors">
                      {uploadingImage ? (
                        <Upload className="w-3.5 h-3.5 animate-pulse" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingImage ? 'Processing Photo...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        onChange={(e) => void handleImageFileChange(e)}
                        className="sr-only"
                      />
                    </label>

                    {imageUrl.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={() => setImageUrl(PRODUCTS[0].image)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Remove Upload</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 tabular-nums">
                    {imageUrl.startsWith('data:')
                      ? `Uploaded photo ready (${Math.round(imageUrl.length / 1024)} KB)`
                      : 'Choose JPG, PNG, or WebP from phone gallery or computer.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {PRODUCTS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setImageUrl(preset.image)}
                    className={`w-12 h-12 rounded-md overflow-hidden border-2 shrink-0 ${
                      imageUrl === preset.image ? 'border-[#236B19]' : 'border-zinc-200'
                    }`}
                  >
                    <img
                      src={preset.image}
                      alt={preset.shortTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>

              <input
                id="new-prod-img"
                type="text"
                maxLength={500}
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={
                  imageUrl.startsWith('data:')
                    ? 'Using uploaded photo (or paste an image URL to replace)'
                    : 'https://... or /src/assets/images/...'
                }
                className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="new-prod-desc" className="block text-xs font-medium text-zinc-700 mb-1">
                Short Description
              </label>
              <textarea
                id="new-prod-desc"
                rows={2}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric details, fit notes, combo contents..."
                className="w-full p-2.5 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-md border border-zinc-300 text-xs sm:text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-md bg-[#236B19] hover:bg-[#1C5614] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold"
            >
              {submitting ? 'Publishing...' : 'Publish Product'}
            </button>
          </div>
        </form>
      )}

      {/* Incoming Customer Orders (Live from Cloud) */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#236B19]" />
            <h3 className="font-display text-sm font-bold text-zinc-900">
              Customer Orders Received ({orders.length})
            </h3>
          </div>
          {orders.length > 0 ? (
            <button
              type="button"
              onClick={() => downloadAllOrdersPdf(orders)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-800 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 text-[#236B19]" />
              <span>Download All Orders PDF</span>
            </button>
          ) : (
            <span className="text-xs text-zinc-500">Live across all customer devices</span>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            No customer orders yet. Whenever a shopper confirms an order on their phone or PC, it will appear right here immediately.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {orders.map((order) => (
              <div
                key={order.orderId}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-zinc-900 tabular-nums">
                      #{order.orderId}
                    </span>
                    <span className="text-zinc-500">·</span>
                    <span className="font-semibold text-zinc-900">{order.customer.name}</span>
                    <span className="text-zinc-500 tabular-nums">{order.customer.phone}</span>
                    <span className="text-zinc-500">·</span>
                    <span className="font-semibold text-[#236B19] uppercase">
                      {order.paymentMethod}
                      {order.bkashTrxId ? ` (${order.bkashTrxId})` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 truncate">
                    {order.items.map((i) => `${i.title} (${i.size} × ${i.quantity})`).join(', ')}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">
                    Address: {order.customer.address} ({order.customer.zone === 'inside-dhaka' ? 'Inside Chattogram' : 'Outside Chattogram'})
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <span className="text-sm font-bold text-zinc-900 tabular-nums">
                    ৳{order.total}
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadOrderPdf(order, settings)}
                    aria-label={`Download PDF for order ${order.orderId}`}
                    className="h-9 px-2.5 rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-800 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#236B19]" />
                    <span>PDF</span>
                  </button>
                  <select
                    value={order.status}
                    onChange={(e) =>
                      void onUpdateOrderStatus(
                        order.orderId,
                        e.target.value as OrderRecord['status']
                      )
                    }
                    aria-label={`Status for order ${order.orderId}`}
                    className="h-9 px-2.5 rounded-md border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 focus:outline-none focus:border-[#236B19]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Preparing Shipment">Preparing Shipment</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Split: Products List (Left) & bKash / Store Settings (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Editable Product Price Table */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-zinc-900">
              All Products ({products.length}) — Quick Price Editor
            </h3>
            <span className="text-xs text-zinc-500">Syncs live to all visitors</span>
          </div>

          <div className="divide-y divide-zinc-100">
            {products.map((product) => {
              const draft = getDraft(product);
              const isEditing = editingProductId === product.id;
              const isSaved = savedProductId === product.id;

              return (
                <div key={product.id} className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <img
                      src={product.image}
                      alt={product.shortTitle}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-md object-cover bg-zinc-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [product.id]: { ...draft, title: e.target.value },
                            }))
                          }
                          aria-label="Edit product title"
                          className="w-full h-8 px-2 rounded border border-zinc-300 text-sm font-medium text-zinc-900"
                        />
                      ) : (
                        <p className="text-sm font-semibold text-zinc-900 truncate">
                          {product.shortTitle}
                        </p>
                      )}
                      <p className="text-xs text-zinc-500 tabular-nums mt-0.5">
                        {product.sku} · {product.categoryLabel} · -{product.discountPercent}%
                      </p>
                    </div>
                  </div>

                  {/* Quick Price Fields */}
                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    <div className="w-24">
                      <label className="block text-[10px] font-medium text-zinc-500">
                        Price (৳)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={draft.price}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [product.id]: { ...draft, price: e.target.value },
                          }))
                        }
                        aria-label={`Price for ${product.shortTitle}`}
                        className="w-full h-8 px-2 rounded border border-zinc-300 text-xs font-semibold text-zinc-900 tabular-nums focus:outline-none focus:border-[#236B19]"
                      />
                    </div>

                    <div className="w-24">
                      <label className="block text-[10px] font-medium text-zinc-500">
                        Regular (৳)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={draft.originalPrice}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [product.id]: { ...draft, originalPrice: e.target.value },
                          }))
                        }
                        aria-label={`Regular price for ${product.shortTitle}`}
                        className="w-full h-8 px-2 rounded border border-zinc-300 text-xs text-zinc-600 tabular-nums focus:outline-none focus:border-[#236B19]"
                      />
                    </div>

                    <div className="flex items-center gap-1 pt-3.5">
                      <button
                        type="button"
                        onClick={() => void handleSaveRow(product)}
                        className="h-8 px-2.5 rounded bg-[#236B19] hover:bg-[#1C5614] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        {isSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                        <span>{isSaved ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setEditingProductId((prev) => (prev === product.id ? null : product.id))
                        }
                        aria-label={`Rename ${product.shortTitle}`}
                        className="h-8 w-8 flex items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void onDeleteProduct(product.id)}
                        aria-label={`Delete ${product.shortTitle}`}
                        className="h-8 w-8 flex items-center justify-center rounded border border-zinc-200 text-zinc-500 hover:text-red-600 hover:border-red-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Payment Settings */}
        <div className="lg:col-span-4 space-y-5">
          <form
            onSubmit={handleSaveSettings}
            className="p-4 rounded-xl bg-white border border-zinc-200 space-y-3.5"
          >
            <h3 className="font-display text-sm font-bold text-zinc-900">
              bKash &amp; Hotline Settings
            </h3>

            <div>
              <label htmlFor="bkash-num-input" className="block text-xs font-medium text-zinc-700 mb-1">
                bKash Personal / Merchant Number
              </label>
              <input
                id="bkash-num-input"
                type="text"
                maxLength={24}
                value={bkashInput}
                onChange={(e) => setBkashInput(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-zinc-300 text-sm font-semibold text-zinc-900 tabular-nums focus:outline-none focus:border-[#236B19]"
              />
            </div>

            <div>
              <label htmlFor="hotline-num-input" className="block text-xs font-medium text-zinc-700 mb-1">
                Support Hotline
              </label>
              <input
                id="hotline-num-input"
                type="text"
                maxLength={24}
                value={hotlineInput}
                onChange={(e) => setHotlineInput(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-[#236B19]"
              />
            </div>

            <button
              type="submit"
              className="w-full h-9 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold"
            >
              {settingsSaved ? 'Settings Saved' : 'Update Payment Info'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

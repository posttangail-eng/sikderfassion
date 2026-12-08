import { useState } from 'react';
import { Check, Heart, Minus, Plus, Ruler, Shirt, ShoppingBag, X } from 'lucide-react';
import { SIZE_GUIDE } from '../data/products';
import { JacketSize, Product } from '../types/store';

interface ProductModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (productId: string, size: JacketSize, quantity: number) => void;
  onExpressOrder: (product: Product, size: JacketSize, quantity: number) => void;
}

export function ProductModal({
  product,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToBag,
  onExpressOrder,
}: ProductModalProps) {
  const [selectedSize, setSelectedSize] = useState<JacketSize>('L');
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag affordance */}
        <div className="sm:hidden w-10 h-1.5 bg-zinc-300 rounded-full mx-auto mt-2.5" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3 right-3 z-10 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/90 text-zinc-700 hover:bg-zinc-100 border border-zinc-200 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-12">
          {/* Left: Product Image */}
          <div className="sm:col-span-6 bg-zinc-100 relative aspect-square sm:aspect-auto sm:min-h-[420px]">
            {!imgError ? (
              <img
                src={product.image}
                alt={product.title}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-100 text-zinc-500 p-6">
                <Shirt className="w-10 h-10 mb-2" />
                <span className="text-sm font-medium">{product.title}</span>
              </div>
            )}
            <span className="absolute top-3 left-3 bg-[#236B19] text-white text-xs font-semibold px-2.5 py-1 rounded-sm tabular-nums">
              - {product.discountPercent}% OFF
            </span>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="sm:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <span>{product.categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">SKU {product.sku}</span>
                </div>
                <h2
                  id="pdp-title"
                  className="mt-1 font-display text-xl font-bold text-zinc-900 leading-snug"
                >
                  {product.title}
                </h2>
              </div>

              {/* Price Row */}
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-bold text-zinc-900">৳{product.price}</span>
                <span className="text-base text-zinc-400 line-through">
                  ৳{product.originalPrice}
                </span>
                <span className="text-xs font-semibold text-[#236B19]">
                  Save ৳{product.originalPrice - product.price}
                </span>
              </div>

              <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>

              {/* Combo Breakdown (Unboxed Metadata) */}
              <div className="pt-3 border-t border-zinc-100 space-y-1.5 text-xs text-zinc-600">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Combo Pack</span>
                  <span className="font-medium text-zinc-900">1x Jacket + 1x Full-Sleeve Tee</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Colors</span>
                  <span className="font-medium text-zinc-900">
                    {product.jacketColor} / {product.teeColor}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Material</span>
                  <span className="font-medium text-zinc-900">{product.gsm}</span>
                </div>
              </div>

              {/* Size Selector */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-zinc-900">
                    Select Size: <span className="text-[#236B19]">{selectedSize}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 underline underline-offset-2"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{showSizeGuide ? 'Hide Size Chart' : 'Size Chart'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-h-[42px] rounded-md text-sm font-semibold border transition-colors ${
                        selectedSize === size
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-white text-zinc-800 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>

                {showSizeGuide && (
                  <div className="mt-2.5 p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
                    <div className="grid grid-cols-3 font-semibold text-zinc-700 pb-1 border-b border-zinc-200">
                      <span>Size</span>
                      <span>Chest</span>
                      <span>Length</span>
                    </div>
                    {(Object.keys(SIZE_GUIDE) as JacketSize[]).map((sz) => (
                      <div
                        key={sz}
                        className="grid grid-cols-3 py-1 text-zinc-600 tabular-nums border-b border-zinc-100 last:border-none"
                      >
                        <span className="font-medium text-zinc-900">{sz}</span>
                        <span>{SIZE_GUIDE[sz].chest}</span>
                        <span>{SIZE_GUIDE[sz].length}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quantity & Wishlist Row */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center border border-zinc-200 rounded-md">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isWishlisted ? 'fill-[#236B19] text-[#236B19]' : 'text-zinc-500'
                    }`}
                  />
                  <span>{isWishlisted ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => {
                  onAddToBag(product.id, selectedSize, quantity);
                  onClose();
                }}
                className="min-h-[46px] px-4 rounded-md border border-zinc-900 bg-white hover:bg-zinc-50 text-zinc-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Bag</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onExpressOrder(product, selectedSize, quantity);
                  onClose();
                }}
                className="min-h-[46px] px-4 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap active:scale-[0.98]"
              >
                <Check className="w-4 h-4" />
                <span>Order Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Heart, Shirt, ShoppingBag } from 'lucide-react';
import { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenDetail: (product: Product) => void;
  onAddToBag?: (product: Product) => void;
  onOrderNow: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenDetail,
  onAddToBag,
  onOrderNow,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="group bg-white rounded-xl border border-zinc-200/80 p-2.5 sm:p-3.5 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Studio Image Container */}
      <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-zinc-100">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="w-full h-full block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#236B19]"
          aria-label={`View details for ${product.title}`}
        >
          {!imgError ? (
            <img
              src={product.image}
              alt={product.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 text-zinc-500 p-4 text-center">
              <Shirt className="w-8 h-8 mb-2 text-zinc-400" />
              <span className="text-xs font-medium text-zinc-600 line-clamp-2">{product.shortTitle}</span>
            </div>
          )}
        </button>

        {/* Single Top-Left Discount Tag */}
        <span className="pointer-events-none absolute top-2 left-2 bg-[#236B19] text-white text-[11px] sm:text-xs font-semibold px-2 py-0.5 rounded-sm tabular-nums shadow-xs">
          - {product.discountPercent}%
        </span>

        {/* Wishlist Toggle Button */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.shortTitle} from wishlist` : `Save ${product.shortTitle} to wishlist`}
          aria-pressed={isWishlisted}
          className="absolute top-1.5 right-1.5 min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-full bg-white/85 backdrop-blur-xs text-zinc-700 hover:bg-white hover:text-[#236B19] transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#236B19]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isWishlisted ? 'fill-[#236B19] text-[#236B19]' : 'text-zinc-700'
            }`}
          />
        </button>
      </div>

      {/* Product Info */}
      <div className="pt-2.5 sm:pt-3 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="w-full text-left focus-visible:outline-none focus-visible:underline"
          >
            <h3 className="text-[13px] sm:text-[15px] font-medium text-zinc-800 truncate leading-snug">
              {product.shortTitle}
            </h3>
          </button>

          <div className="mt-1.5 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-base sm:text-lg font-bold text-zinc-900">
              ৳{product.price}
            </span>
            <span className="text-xs sm:text-sm text-slate-400 line-through">
              ৳{product.originalPrice}
            </span>
          </div>
        </div>

        {/* Action Row: Quick Add to Bag + Order Now */}
        <div className="flex items-center gap-1.5">
          {onAddToBag && (
            <button
              type="button"
              onClick={() => onAddToBag(product)}
              aria-label={`Add ${product.shortTitle} to bag`}
              title="Add to Bag (Size L)"
              className="min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 flex items-center justify-center shrink-0 transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#236B19]"
            >
              <ShoppingBag className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onOrderNow(product)}
            className="flex-1 min-h-[42px] sm:min-h-[44px] px-3 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-xs sm:text-sm font-semibold tracking-wide transition-colors active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#236B19]"
          >
            Order Now
          </button>
        </div>
      </div>
    </article>
  );
}

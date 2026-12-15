import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Plus } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { ProductImage } from './ui';

export interface ProductSummary {
  id: number;
  name: string;
  price: number;
  imageUrl?: string;
  brandName?: string;
  categoryName?: string;
  stockLevel?: number | null;
}

interface Props {
  product: ProductSummary;
  wishlisted?: boolean;
  onToggleWishlist?: (id: number) => void;
  onAddToCart?: (id: number) => Promise<void> | void;
}

export const ProductCard: React.FC<Props> = ({ product, wishlisted, onToggleWishlist, onAddToCart }) => {
  const { formatPrice } = useCurrency();
  const [added, setAdded] = useState(false);
  const outOfStock = product.stockLevel != null && product.stockLevel <= 0;
  const lowStock = product.stockLevel != null && product.stockLevel > 0 && product.stockLevel <= 10;

  const add = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!onAddToCart) return;
    await onAddToCart(product.id);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <Link to={`/product/${product.id}`} className="group block">
      <div className="relative overflow-hidden rounded bg-subtle">
        <ProductImage src={product.imageUrl} alt={product.name} className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.02]" />
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleWishlist(product.id);
            }}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-fg shadow-sm backdrop-blur transition hover:bg-surface cursor-pointer"
            aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            aria-pressed={wishlisted}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-fg text-fg' : ''}`} />
          </button>
        )}
        {lowStock && <span className="absolute left-3.5 top-3.5 rounded-full bg-surface px-2.5 py-1 text-xs text-fg">Only {product.stockLevel} left</span>}
        {outOfStock && <span className="absolute left-3.5 top-3.5 rounded-full bg-surface px-2.5 py-1 text-xs text-muted">Out of stock</span>}
        {onAddToCart && !outOfStock && (
          <button
            type="button"
            onClick={add}
            className="btn btn-primary btn-sm absolute inset-x-3 bottom-3 translate-y-2 opacity-0 shadow-sm transition-all group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
          >
            {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {added ? 'Added to cart' : 'Add to cart'}
          </button>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4 text-[15px]">
        <h3 className="text-fg">{product.name}</h3>
        <p className="shrink-0 text-fg tabular-nums">{formatPrice(Number(product.price))}</p>
      </div>
      {(product.brandName || product.categoryName) && (
        <p className="mt-1 text-[13px] text-muted">{[product.brandName, product.categoryName].filter(Boolean).join(' · ')}</p>
      )}
    </Link>
  );
};

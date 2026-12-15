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
      <div className="relative overflow-hidden rounded-xl border border-line bg-surface">
        <ProductImage src={product.imageUrl} alt={product.name} className="aspect-square w-full transition-transform duration-300 group-hover:scale-[1.03]" />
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
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-accent text-accent' : ''}`} />
          </button>
        )}
        {lowStock && <span className="badge badge-warning absolute left-3 top-3">Only {product.stockLevel} left</span>}
        {outOfStock && <span className="badge badge-neutral absolute left-3 top-3">Out of stock</span>}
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
      <div className="mt-3 space-y-1">
        {product.brandName && <p className="text-xs text-muted">{product.brandName}</p>}
        <h3 className="text-sm font-medium text-fg group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
        <p className="text-sm font-semibold text-fg tabular-nums">{formatPrice(Number(product.price))}</p>
      </div>
    </Link>
  );
};

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Heart, Package, RotateCcw, ShoppingBag, SlidersHorizontal, Truck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import API from '../services/api';
import { ProductCard, type ProductSummary } from '../components/ProductCard';
import { EmptyState, LoadingBlock, PageHeader, ProductImage, QuantityStepper, Stars, StatusBadge } from '../components/ui';
import { ORDER_STEPS, SORT_OPTIONS, formatDate, parseSearch, type SortKey } from '../lib/shop';

interface Product extends ProductSummary {
  description?: string;
  sku?: string;
  categoryId?: number;
}

interface Category {
  id: number;
  name: string;
}

interface Review {
  id: number;
  rating: number;
  reviewText?: string;
  createdAt?: string;
  customer?: { firstName?: string; lastName?: string };
}

interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  totalAmount: number;
  status: string;
  trackingNumber?: string;
  createdAt?: string;
  items: OrderItem[];
}

interface Coupon {
  code: string;
  discountType: 'PERCENTAGE' | 'FLAT';
  discountValue: number;
}

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string; error?: string } } };
  return e.response?.data?.message || e.response?.data?.error || fallback;
}

/** Wishlist ids for the signed-in customer, with a toggle. Guests are sent to sign in. */
function useWishlist() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ids, setIds] = useState<number[]>([]);
  const customerId = user?.customerId;

  useEffect(() => {
    if (!customerId) {
      setIds([]);
      return;
    }
    API.get(`/wishlist/${customerId}`)
      .then((res) => setIds(res.data.map((w: { product: { id: number } }) => w.product.id)))
      .catch(() => setIds([]));
  }, [customerId]);

  const toggle = useCallback(
    async (productId: number) => {
      if (!customerId) {
        navigate('/login');
        return;
      }
      if (ids.includes(productId)) {
        await API.delete(`/wishlist/${customerId}/remove?productId=${productId}`);
        setIds((prev) => prev.filter((id) => id !== productId));
      } else {
        await API.post(`/wishlist/${customerId}/add?productId=${productId}`);
        setIds((prev) => [...prev, productId]);
      }
    },
    [customerId, ids, navigate],
  );

  return { ids, toggle, enabled: !user || !!customerId };
}

/** Adds to cart, or sends guests and staff accounts to the right place. */
function useAddToCart() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const canBuy = !user || !!user.customerId;

  const add = useCallback(
    async (productId: number, quantity = 1) => {
      if (!user) {
        navigate('/login');
        return;
      }
      await addItem(productId, quantity);
    },
    [user, addItem, navigate],
  );

  return { add, canBuy };
}

/* ------------------------------------------------------------------ */
/* Catalog                                                             */
/* ------------------------------------------------------------------ */

const PAGE_SIZE = 12;

export const Catalog: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const wishlist = useWishlist();
  const cart = useAddToCart();

  const q = params.get('q') ?? '';
  const categoryId = params.get('category') ?? '';
  const sort = (params.get('sort') as SortKey) || 'newest';
  const page = Math.max(0, Number(params.get('page') ?? 0) || 0);
  const minPrice = params.get('min') ?? '';
  const maxPriceParam = params.get('max') ?? '';

  const parsed = useMemo(() => parseSearch(q), [q]);
  const maxPrice = maxPriceParam || (parsed.maxPrice != null ? String(parsed.maxPrice) : '');

  const [products, setProducts] = useState<Product[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPriceParam });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const update = useCallback(
    (changes: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(params);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (resetPage && !('page' in changes)) next.delete('page');
      setParams(next);
    },
    [params, setParams],
  );

  useEffect(() => {
    API.get('/products/categories').then((res) => setCategories(res.data)).catch(() => setCategories([]));
    API.get('/products/frequently-viewed?limit=4').then((res) => setTrending(res.data || [])).catch(() => setTrending([]));
  }, []);

  useEffect(() => {
    setPriceDraft({ min: minPrice, max: maxPriceParam });
  }, [minPrice, maxPriceParam]);

  useEffect(() => {
    const option = SORT_OPTIONS.find((o) => o.key === sort) ?? SORT_OPTIONS[0];
    const search = new URLSearchParams({
      page: String(page),
      size: String(PAGE_SIZE),
      sortBy: option.sortBy,
      direction: option.direction,
    });
    if (parsed.query) search.set('query', parsed.query);
    if (categoryId) search.set('categoryId', categoryId);
    if (minPrice) search.set('minPrice', minPrice);
    if (maxPrice) search.set('maxPrice', maxPrice);

    let cancelled = false;
    setLoading(true);
    setError('');
    API.get(`/products?${search}`)
      .then((res) => {
        if (cancelled) return;
        setProducts(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalItems(res.data.totalElements ?? (res.data.content || []).length);
      })
      .catch(() => !cancelled && setError('We could not load products. Check that the backend is running and try again.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [parsed.query, categoryId, sort, page, minPrice, maxPrice]);

  const activeCategory = categories.find((c) => String(c.id) === categoryId);
  const popular = trending.filter((t) => !products.some((p) => p.id === t.id));
  const filtered = !!(q || categoryId || minPrice || maxPrice);
  const title = q ? `Results for “${q}”` : activeCategory ? activeCategory.name : 'All products';

  const applyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    update({ min: priceDraft.min, max: priceDraft.max });
  };

  return (
    <div className="container-page py-8 sm:py-10">
      {!filtered && page === 0 && (
        <section className="flex flex-wrap items-center gap-12 pb-20 pt-6 sm:pt-12 lg:gap-16">
          <div className="min-w-0 flex-[1_1_420px]">
            <p className="eyebrow">Spring collection</p>
            <h1 className="mt-6 text-5xl font-medium leading-[1.02] tracking-[-0.045em] text-fg sm:text-7xl">
              Fewer things.
              <br />
              Better made.
            </h1>
            <p className="mt-7 max-w-md text-[17px] leading-relaxed text-muted">
              Furniture, tech and kitchen essentials, chosen to last for years and look quiet in any room.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a href="#products" className="btn h-12 bg-accent px-7 text-[15px] text-white hover:opacity-90 dark:text-bg">Shop the collection</a>
              <a href="#approach" className="btn h-12 px-5 text-[15px] text-fg hover:text-muted">Our approach →</a>
            </div>
          </div>
          <div className="grid min-w-0 flex-[1_1_520px] grid-cols-2 gap-4">
            <ProductImage src="/images/products/upholstered-dining-chair.jpg" alt="Upholstered dining chair" className="row-span-2 h-[420px] w-full rounded sm:h-[560px]" />
            <ProductImage src="/images/products/arc-floor-lamp.jpg" alt="Arc floor lamp" className="h-[202px] w-full rounded sm:h-[272px]" />
            <ProductImage src="/images/products/white-ceramic-mug.jpg" alt="White ceramic mug" className="h-[202px] w-full rounded sm:h-[272px]" />
          </div>
        </section>
      )}

      <div id="products" className="scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-7">
          <div>
            <h2 className="text-3xl font-medium tracking-[-0.03em] text-fg">{filtered ? title : 'New in'}</h2>
            <p className="mt-2 text-sm text-muted">
              {loading ? 'Loading…' : `${totalItems} ${totalItems === 1 ? 'product' : 'products'}`}
              {parsed.query && parsed.query.toLowerCase() !== q.trim().toLowerCase() && <> · searching for “{parsed.query}”</>}
              {parsed.maxPrice != null && !maxPriceParam && <> · under {parsed.maxPrice}</>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setFiltersOpen((o) => !o)} className="btn btn-secondary btn-sm" aria-expanded={filtersOpen}>
              <SlidersHorizontal className="h-3.5 w-3.5" /> Price
            </button>
            <select value={sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? null : e.target.value })} className="input h-8 w-auto rounded-full py-0 pr-8 text-xs" aria-label="Sort products">
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="my-8 flex gap-1 overflow-x-auto" role="tablist" aria-label="Category">
          <button type="button" role="tab" aria-selected={!categoryId} onClick={() => update({ category: null })} className={`tab ${!categoryId ? 'tab-active' : ''}`}>All</button>
          {categories.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={String(c.id) === categoryId} onClick={() => update({ category: String(c.id) })} className={`tab ${String(c.id) === categoryId ? 'tab-active' : ''}`}>
              {c.name}
            </button>
          ))}
        </div>

        {filtersOpen && (
          <form onSubmit={applyPrice} className="card mb-6 flex flex-wrap items-end gap-3 p-4">
            <div>
              <label className="label" htmlFor="min-price">Min price ($)</label>
              <input id="min-price" type="number" min="0" value={priceDraft.min} onChange={(e) => setPriceDraft((d) => ({ ...d, min: e.target.value }))} className="input w-32" placeholder="0" />
            </div>
            <div>
              <label className="label" htmlFor="max-price">Max price ($)</label>
              <input id="max-price" type="number" min="0" value={priceDraft.max} onChange={(e) => setPriceDraft((d) => ({ ...d, max: e.target.value }))} className="input w-32" placeholder="Any" />
            </div>
            <button type="submit" className="btn btn-primary">Apply</button>
            {(minPrice || maxPriceParam) && (
              <button type="button" onClick={() => update({ min: null, max: null })} className="btn btn-ghost">Clear</button>
            )}
          </form>
        )}

        {filtered && (
          <div className="mb-6 flex flex-wrap gap-2">
            {q && <FilterChip label={`“${q}”`} onRemove={() => update({ q: null })} />}
            {activeCategory && <FilterChip label={activeCategory.name} onRemove={() => update({ category: null })} />}
            {minPrice && <FilterChip label={`From $${minPrice}`} onRemove={() => update({ min: null })} />}
            {maxPriceParam && <FilterChip label={`Up to $${maxPriceParam}`} onRemove={() => update({ max: null })} />}
          </div>
        )}

        {error ? (
          <div className="alert alert-error">{error}</div>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>
                <div className="skeleton aspect-[4/5] rounded" />
                <div className="skeleton mt-3 h-4 w-2/3" />
                <div className="skeleton mt-2 h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="No products match"
            description="Try a different search or remove some filters."
            action={<button type="button" onClick={() => setParams(new URLSearchParams())} className="btn btn-secondary">Clear all filters</button>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                wishlisted={wishlist.ids.includes(p.id)}
                onToggleWishlist={wishlist.enabled ? wishlist.toggle : undefined}
                onAddToCart={cart.canBuy ? (id) => cart.add(id) : undefined}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && !loading && (
          <nav className="mt-12 flex items-center justify-center gap-1" aria-label="Pagination">
            <button type="button" className="icon-btn" disabled={page === 0} onClick={() => update({ page: page - 1 > 0 ? String(page - 1) : null })} aria-label="Previous page">
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => update({ page: i > 0 ? String(i) : null })}
                className={`h-9 min-w-9 rounded-md px-3 text-sm tabular-nums transition cursor-pointer ${i === page ? 'bg-primary text-primary-fg' : 'text-muted hover:bg-subtle hover:text-fg'}`}
                aria-current={i === page ? 'page' : undefined}
              >
                {i + 1}
              </button>
            ))}
            <button type="button" className="icon-btn" disabled={page >= totalPages - 1} onClick={() => update({ page: String(page + 1) })} aria-label="Next page">
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        )}
      </div>

      {!filtered && page === 0 && (
        <section id="approach" className="mt-28 flex scroll-mt-24 flex-wrap items-center gap-12 rounded bg-subtle p-6 sm:p-12 lg:gap-16 lg:p-16">
          <ProductImage src="/images/products/velvet-three-seat-sofa.jpg" alt="Velvet three-seat sofa" className="h-[300px] min-w-0 flex-[1_1_480px] rounded sm:h-[460px]" />
          <div className="min-w-0 flex-[1_1_340px]">
            <p className="eyebrow">Our approach</p>
            <h2 className="mt-5 text-4xl font-medium leading-[1.1] tracking-[-0.035em] text-fg">Made to be used every day, for a long time.</h2>
            <p className="mt-6 text-[17px] leading-relaxed text-muted">
              We keep the range small on purpose. Every order ships free, with 30 days to change your mind.
            </p>
            <div className="mt-10 grid grid-cols-1 gap-6 border-t border-line-strong pt-7 sm:grid-cols-3">
              {[
                ['Free delivery', 'On every order, in 3–5 days'],
                ['30-day returns', 'Free, no questions asked'],
                ['Secure checkout', 'Payments handled by Stripe'],
              ].map(([t, d]) => (
                <div key={t}>
                  <p className="text-[15px] font-medium text-fg">{t}</p>
                  <p className="mt-1.5 text-[13px] leading-normal text-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {!filtered && popular.length >= 2 && (
        <section className="mt-28">
          <h2 className="mb-8 text-3xl font-medium tracking-[-0.03em] text-fg">Popular right now</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {popular.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

const FilterChip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface py-1 pl-3 pr-1.5 text-sm text-fg">
    {label}
    <button type="button" onClick={onRemove} className="rounded-full p-0.5 text-muted hover:bg-subtle hover:text-fg cursor-pointer" aria-label={`Remove filter ${label}`}>
      <X className="h-3.5 w-3.5" />
    </button>
  </span>
);

/* ------------------------------------------------------------------ */
/* Product details                                                     */
/* ------------------------------------------------------------------ */

export const ProductDetails: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const wishlist = useWishlist();
  const cart = useAddToCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [codes, setCodes] = useState<{ barcode?: string; qrcode?: string }>({});
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewMessage, setReviewMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setNotFound(false);
    setQuantity(1);
    setReviewMessage(null);
    window.scrollTo(0, 0);

    API.get(`/products/${id}`)
      .then((res) => {
        if (cancelled) return;
        const p: Product = res.data;
        setProduct(p);
        if (p.sku) {
          Promise.all([API.get(`/util/barcode?text=${encodeURIComponent(p.sku)}`), API.get(`/util/qrcode?text=${encodeURIComponent(p.sku)}`)])
            .then(([b, qr]) => !cancelled && setCodes({ barcode: b.data.image, qrcode: qr.data.image }))
            .catch(() => setCodes({}));
        }
        if (p.categoryId) {
          API.get(`/products?categoryId=${p.categoryId}&size=5`)
            .then((r) => !cancelled && setRelated((r.data.content || []).filter((x: Product) => x.id !== p.id).slice(0, 4)))
            .catch(() => setRelated([]));
        }
      })
      .catch(() => !cancelled && setNotFound(true));

    API.get(`/reviews/product/${id}`).then((res) => !cancelled && setReviews(res.data)).catch(() => setReviews([]));
    API.get(`/reviews/product/${id}/average`).then((res) => !cancelled && setAvgRating(Number(res.data) || 0)).catch(() => setAvgRating(0));

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (notFound) {
    return (
      <div className="container-page py-16">
        <EmptyState icon={<Package className="h-5 w-5" />} title="Product not found" description="It may have been removed from the catalog." action={<Link to="/" className="btn btn-secondary">Back to shop</Link>} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-page grid gap-12 py-10 md:grid-cols-2">
        <div className="skeleton aspect-[4/5] rounded" />
        <div className="space-y-4">
          <div className="skeleton h-5 w-1/4" />
          <div className="skeleton h-9 w-3/4" />
          <div className="skeleton h-7 w-1/3" />
          <div className="skeleton h-24" />
        </div>
      </div>
    );
  }

  const outOfStock = product.stockLevel != null && product.stockLevel <= 0;
  const lowStock = product.stockLevel != null && product.stockLevel > 0 && product.stockLevel <= 10;
  const wishlisted = wishlist.ids.includes(product.id);

  const addToCart = async () => {
    setAdding(true);
    try {
      await cart.add(product.id, quantity);
      if (user) {
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
      }
    } finally {
      setAdding(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.customerId) return;
    try {
      await API.post(`/reviews?productId=${product.id}&customerId=${user.customerId}&rating=${rating}&reviewText=${encodeURIComponent(reviewText)}`);
      setReviewText('');
      setRating(5);
      setReviewMessage({ type: 'success', text: 'Thanks! Your review will appear once it has been approved.' });
    } catch (err) {
      setReviewMessage({ type: 'error', text: errorMessage(err, 'Could not submit your review.') });
    }
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-fg">Shop</Link>
        {product.categoryName && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to={`/?category=${product.categoryId}`} className="hover:text-fg">{product.categoryName}</Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate text-fg">{product.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <ProductImage src={product.imageUrl} alt={product.name} className="aspect-square w-full" />
        </div>

        <div className="flex flex-col">
          {product.brandName && <p className="text-sm font-medium text-muted">{product.brandName}</p>}
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-fg">{product.name}</h1>

          <a href="#reviews" className="mt-3 flex items-center gap-2 text-sm text-muted hover:text-fg">
            <Stars value={avgRating} />
            {reviews.length > 0 ? `${avgRating.toFixed(1)} · ${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}
          </a>

          <p className="mt-6 text-3xl font-semibold tracking-tight text-fg tabular-nums">{formatPrice(Number(product.price))}</p>

          <p className="mt-2 text-sm">
            {outOfStock ? (
              <span className="text-danger">Out of stock</span>
            ) : lowStock ? (
              <span className="text-warning">Only {product.stockLevel} left in stock</span>
            ) : (
              <span className="text-success">In stock</span>
            )}
          </p>

          {product.description && <p className="mt-6 leading-relaxed text-muted">{product.description}</p>}

          {cart.canBuy && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <QuantityStepper value={quantity} onChange={setQuantity} max={product.stockLevel && product.stockLevel > 0 ? Math.min(99, product.stockLevel) : 99} />
              <button type="button" onClick={addToCart} disabled={outOfStock || adding} className="btn btn-primary h-11 flex-1 px-6">
                {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                {added ? 'Added to cart' : 'Add to cart'}
              </button>
              {wishlist.enabled && (
                <button type="button" onClick={() => wishlist.toggle(product.id)} className="btn btn-secondary h-11 w-11 px-0" aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={wishlisted}>
                  <Heart className={`h-4 w-4 ${wishlisted ? 'fill-fg text-fg' : ''}`} />
                </button>
              )}
            </div>
          )}
          {added && (
            <p className="mt-3 text-sm text-muted">
              <Link to="/cart" className="font-medium text-fg underline underline-offset-4">View cart</Link> or keep shopping.
            </p>
          )}

          <ul className="mt-8 space-y-3 border-t border-line pt-6 text-sm text-muted">
            <li className="flex items-center gap-3"><Truck className="h-4 w-4 shrink-0" /> Free delivery, usually in 3–5 business days</li>
            <li className="flex items-center gap-3"><RotateCcw className="h-4 w-4 shrink-0" /> Free returns within 30 days of delivery</li>
          </ul>

          <details className="group mt-6 border-t border-line pt-4 text-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-fg">
              Product details
              <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
            </summary>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-muted">
              <dt>SKU</dt>
              <dd className="font-mono text-fg">{product.sku}</dd>
              {product.categoryName && (<><dt>Category</dt><dd className="text-fg">{product.categoryName}</dd></>)}
              {product.brandName && (<><dt>Brand</dt><dd className="text-fg">{product.brandName}</dd></>)}
            </dl>
            {(codes.barcode || codes.qrcode) && (
              <div className="mt-4 flex items-center gap-4">
                {codes.barcode && <img src={codes.barcode} alt={`Barcode for ${product.sku}`} className="h-16 rounded bg-white p-2" />}
                {codes.qrcode && <img src={codes.qrcode} alt={`QR code for ${product.sku}`} className="h-20 w-20 rounded bg-white p-1" />}
              </div>
            )}
          </details>
        </div>
      </div>

      <section id="reviews" className="mt-20 scroll-mt-24 border-t border-line pt-12">
        <div className="grid gap-12 lg:grid-cols-[320px_1fr]">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-fg">Customer reviews</h2>
            <div className="mt-4 flex items-center gap-3">
              {reviews.length > 0 && <span className="text-4xl font-semibold tracking-tight tabular-nums">{avgRating.toFixed(1)}</span>}
              <div>
                <Stars value={avgRating} />
                <p className="mt-1 text-sm text-muted">{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</p>
              </div>
            </div>

            {user?.customerId ? (
              <form onSubmit={submitReview} className="mt-8 space-y-4">
                <div>
                  <span className="label">Your rating</span>
                  <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="cursor-pointer p-0.5">
                        <StarIcon filled={n <= rating} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="review-text">Your review</label>
                  <textarea id="review-text" rows={4} value={reviewText} onChange={(e) => setReviewText(e.target.value)} className="input" placeholder="What did you like or dislike?" required />
                </div>
                {reviewMessage && <div className={`alert ${reviewMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>{reviewMessage.text}</div>}
                <button type="submit" className="btn btn-secondary w-full">Submit review</button>
              </form>
            ) : !user ? (
              <p className="mt-8 text-sm text-muted">
                <Link to="/login" className="font-medium text-fg underline underline-offset-4">Sign in</Link> to write a review.
              </p>
            ) : null}
          </div>

          <div>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted">No reviews yet. Be the first to share what you think.</p>
            ) : (
              <ul className="divide-y divide-line">
                {reviews.map((r) => (
                  <li key={r.id} className="py-6 first:pt-0">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-subtle text-xs font-semibold uppercase">
                          {(r.customer?.firstName || 'C').charAt(0)}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-fg">
                            {r.customer ? `${r.customer.firstName ?? ''} ${(r.customer.lastName ?? '').charAt(0)}.`.trim() : 'Customer'}
                          </p>
                          <Stars value={r.rating} size="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <time className="text-xs text-muted">{formatDate(r.createdAt)}</time>
                    </div>
                    {r.reviewText && <p className="mt-3 text-sm leading-relaxed text-muted">{r.reviewText}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-xl font-semibold tracking-tight text-fg">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

const StarIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg viewBox="0 0 24 24" className={`h-6 w-6 ${filled ? 'fill-fg text-fg' : 'fill-none text-line-strong'}`} stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
    <path strokeLinejoin="round" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Cart                                                                */
/* ------------------------------------------------------------------ */

const SummaryRow: React.FC<{ label: string; value: React.ReactNode; strong?: boolean; tone?: 'success' }> = ({ label, value, strong, tone }) => (
  <div className={`flex items-center justify-between ${strong ? 'text-base font-semibold text-fg' : 'text-sm text-muted'}`}>
    <span>{label}</span>
    <span className={`tabular-nums ${tone === 'success' ? 'text-success' : strong ? '' : 'text-fg'}`}>{value}</span>
  </div>
);

export const CartPage: React.FC = () => {
  const { cartItems, savedItems, totalAmount, updateQuantity, removeItem, toggleSaveForLater } = useCart();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();
  const itemCount = cartItems.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="container-page py-8 sm:py-10">
      <PageHeader title="Your cart" description={itemCount ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : undefined} />

      {cartItems.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="Your cart is empty"
          description="Your total will appear here once you add something."
          action={<Link to="/" className="btn btn-primary">Start shopping</Link>}
        />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="card divide-y divide-line">
            {cartItems.map((item) => (
              <li key={item.id} className="flex gap-4 p-4 sm:gap-6 sm:p-5">
                <Link to={`/product/${item.productId}`} className="shrink-0">
                  <ProductImage src={item.imageUrl} alt={item.productName} className="h-24 w-24 rounded-lg sm:h-28 sm:w-28" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <Link to={`/product/${item.productId}`} className="font-medium text-fg hover:underline hover:underline-offset-4">{item.productName}</Link>
                    <p className="font-semibold tabular-nums">{formatPrice(Number(item.price) * item.quantity)}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted tabular-nums">{formatPrice(Number(item.price))} each</p>
                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
                    <QuantityStepper value={item.quantity} onChange={(n) => updateQuantity(item.productId, n)} />
                    <button type="button" onClick={() => toggleSaveForLater(item.productId)} className="text-sm text-muted hover:text-fg cursor-pointer">Save for later</button>
                    <button type="button" onClick={() => removeItem(item.productId)} className="text-sm text-muted hover:text-danger cursor-pointer">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="card space-y-3 p-6 lg:sticky lg:top-24">
            <h2 className="mb-2 text-base font-semibold text-fg">Order summary</h2>
            <SummaryRow label="Subtotal" value={formatPrice(totalAmount)} />
            <SummaryRow label="Delivery" value="Free" tone="success" />
            <div className="border-t border-line pt-3">
              <SummaryRow label="Total" value={formatPrice(totalAmount)} strong />
            </div>
            <button type="button" onClick={() => navigate('/checkout')} className="btn btn-primary mt-2 h-11 w-full">Checkout</button>
            <Link to="/" className="block pt-1 text-center text-sm text-muted hover:text-fg">Continue shopping</Link>
          </aside>
        </div>
      )}

      {savedItems.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Saved for later</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedItems.map((item) => (
              <li key={item.id} className="card flex gap-4 p-4">
                <ProductImage src={item.imageUrl} alt={item.productName} className="h-20 w-20 shrink-0 rounded-lg" />
                <div className="flex min-w-0 flex-col">
                  <p className="truncate font-medium">{item.productName}</p>
                  <p className="text-sm text-muted tabular-nums">{formatPrice(Number(item.price))}</p>
                  <div className="mt-auto flex gap-4 pt-2">
                    <button type="button" onClick={() => toggleSaveForLater(item.productId)} className="text-sm font-medium text-fg hover:underline cursor-pointer">Move to cart</button>
                    <button type="button" onClick={() => removeItem(item.productId)} className="text-sm text-muted hover:text-danger cursor-pointer">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

const TEST_CARDS = [
  { token: 'pm_card_visa', label: 'Visa ending 4242', note: 'Payment succeeds' },
  { token: 'pm_card_chargeDeclined', label: 'Visa ending 0002', note: 'Card is declined' },
];

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const { cartItems, totalAmount, clearCart } = useCart();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();

  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [stripeToken, setStripeToken] = useState(TEST_CARDS[0].token);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const discount = !coupon ? 0 : coupon.discountType === 'PERCENTAGE' ? (totalAmount * Number(coupon.discountValue)) / 100 : Math.min(totalAmount, Number(coupon.discountValue));
  const total = Math.max(0, totalAmount - discount);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponError('');
    try {
      const res = await API.get(`/coupons/validate?code=${encodeURIComponent(couponCode.trim())}`);
      setCoupon(res.data);
    } catch (err) {
      setCoupon(null);
      setCouponError(errorMessage(err, 'That code is not valid.'));
    }
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.customerId) return;
    setSubmitting(true);
    setError('');
    try {
      const checkout = await API.post('/orders/checkout', { customerId: user.customerId, couponCode: coupon?.code });
      const paid = await API.post(`/orders/${checkout.data.id}/pay?stripeToken=${stripeToken}`);
      setOrder(paid.data);
      clearCart();
    } catch (err) {
      setError(errorMessage(err, 'Checkout failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
          <Check className="h-6 w-6" />
        </div>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Thank you for your order</h1>
        <p className="mt-2 text-muted">
          Order #{order.id} is confirmed. We’ll let you know when it ships.
        </p>
        <div className="card mt-8 space-y-3 p-6 text-left">
          <SummaryRow label="Order" value={`#${order.id}`} />
          <SummaryRow label="Status" value={<StatusBadge status={order.status} />} />
          <SummaryRow label="Total paid" value={formatPrice(Number(order.totalAmount))} />
        </div>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/orders" className="btn btn-primary">View orders</Link>
          <Link to="/" className="btn btn-secondary">Continue shopping</Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container-page py-10">
        <EmptyState icon={<ShoppingBag className="h-5 w-5" />} title="Nothing to check out" description="Add a few items to your cart first." action={<Link to="/" className="btn btn-primary">Browse products</Link>} />
      </div>
    );
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <button type="button" onClick={() => navigate('/cart')} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg cursor-pointer">
        <ArrowLeft className="h-4 w-4" /> Back to cart
      </button>
      <PageHeader title="Checkout" />

      <form onSubmit={placeOrder} className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-base font-semibold">Payment</h2>
            <p className="mt-1 text-sm text-muted">This store runs in Stripe test mode. Pick a test card; no real charge is made.</p>
            <div className="mt-5 space-y-3">
              {TEST_CARDS.map((card) => (
                <label key={card.token} className={`flex cursor-pointer items-center gap-4 rounded-lg border p-4 transition ${stripeToken === card.token ? 'border-fg' : 'border-line hover:border-line-strong'}`}>
                  <input type="radio" name="card" value={card.token} checked={stripeToken === card.token} onChange={() => setStripeToken(card.token)} className="accent-[var(--fg)]" />
                  <div>
                    <p className="text-sm font-medium">{card.label}</p>
                    <p className="text-xs text-muted">{card.note}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>

          <section className="card p-6">
            <h2 className="text-base font-semibold">Discount code</h2>
            <div className="mt-4 flex gap-2">
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} className="input uppercase placeholder:normal-case" placeholder="e.g. WELCOME10" aria-label="Discount code" />
              <button type="button" onClick={applyCoupon} className="btn btn-secondary">Apply</button>
            </div>
            {couponError && <p className="mt-2 text-sm text-danger">{couponError}</p>}
            {coupon && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-success">
                <Check className="h-4 w-4" /> {coupon.code} applied: {coupon.discountType === 'PERCENTAGE' ? `${coupon.discountValue}% off` : `${formatPrice(Number(coupon.discountValue))} off`}
                <button type="button" onClick={() => { setCoupon(null); setCouponCode(''); }} className="ml-1 text-muted underline hover:text-fg cursor-pointer">Remove</button>
              </p>
            )}
          </section>
        </div>

        <aside className="card p-6 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold">Order summary</h2>
          <ul className="mt-4 max-h-72 space-y-4 overflow-auto">
            {cartItems.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <ProductImage src={item.imageUrl} alt={item.productName} className="h-14 w-14 rounded-md" />
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-fg">{item.quantity}</span>
                </div>
                <p className="min-w-0 flex-1 truncate text-sm">{item.productName}</p>
                <p className="text-sm tabular-nums">{formatPrice(Number(item.price) * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 space-y-3 border-t border-line pt-4">
            <SummaryRow label="Subtotal" value={formatPrice(totalAmount)} />
            {coupon && <SummaryRow label={`Discount (${coupon.code})`} value={`−${formatPrice(discount)}`} tone="success" />}
            <SummaryRow label="Delivery" value="Free" tone="success" />
            <div className="border-t border-line pt-3">
              <SummaryRow label="Total" value={formatPrice(total)} strong />
            </div>
          </div>
          {error && <div className="alert alert-error mt-4">{error}</div>}
          <button type="submit" disabled={submitting} className="btn btn-primary mt-6 h-11 w-full">
            {submitting ? 'Placing order…' : `Pay ${formatPrice(total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export const CustomerProfile: React.FC = () => {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const customerId = user?.customerId;

  const fetchOrders = useCallback(async () => {
    if (!customerId) return;
    try {
      const res = await API.get(`/orders/customer/${customerId}`);
      setOrders(res.data.content || []);
    } catch {
      setMessage({ type: 'error', text: 'Could not load your orders.' });
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const act = async (orderId: number, action: 'cancel' | 'return') => {
    const question = action === 'cancel' ? `Cancel order #${orderId}?` : `Return order #${orderId}? You’ll be refunded to your original payment method.`;
    if (!window.confirm(question)) return;
    try {
      await API.post(`/orders/${orderId}/${action}`);
      setMessage({ type: 'success', text: action === 'cancel' ? `Order #${orderId} was cancelled.` : `Return started for order #${orderId}. Your refund is on its way.` });
      fetchOrders();
    } catch (err) {
      setMessage({ type: 'error', text: errorMessage(err, `Could not ${action} this order.`) });
    }
  };

  return (
    <div className="container-page max-w-4xl py-8 sm:py-10">
      <PageHeader title="Orders" description="Track, cancel or return your purchases." />
      {message && <div className={`alert mb-6 ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

      {loading ? (
        <LoadingBlock rows={3} />
      ) : orders.length === 0 ? (
        <EmptyState icon={<Package className="h-5 w-5" />} title="No orders yet" description="When you place an order it will show up here." action={<Link to="/" className="btn btn-primary">Start shopping</Link>} />
      ) : (
        <ul className="space-y-6">
          {orders.map((order) => {
            const step = ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number]);
            const inProgress = step >= 0 && order.status !== 'DELIVERED';
            const canCancel = ['PENDING', 'CONFIRMED', 'PACKED'].includes(order.status);
            const canReturn = ['DELIVERED', 'COMPLETED'].includes(order.status);
            return (
              <li key={order.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line bg-subtle/50 px-5 py-4 text-sm">
                  <div>
                    <p className="text-muted">Order</p>
                    <p className="font-medium">#{order.id}</p>
                  </div>
                  <div>
                    <p className="text-muted">Placed</p>
                    <p className="font-medium">{formatDate(order.createdAt) || '—'}</p>
                  </div>
                  <div>
                    <p className="text-muted">Total</p>
                    <p className="font-medium tabular-nums">{formatPrice(Number(order.totalAmount))}</p>
                  </div>
                  <div className="ml-auto">
                    <StatusBadge status={order.status} />
                  </div>
                </div>

                {inProgress && (
                  <div className="px-5 pt-5">
                    <ol className="grid grid-cols-5 gap-2">
                      {ORDER_STEPS.map((s, i) => (
                        <li key={s}>
                          <div className={`h-1.5 rounded-full ${i <= step ? 'bg-fg' : 'bg-line'}`} />
                          <p className={`mt-2 text-xs ${i <= step ? 'text-fg' : 'text-muted'}`}>{s.charAt(0) + s.slice(1).toLowerCase()}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <ul className="divide-y divide-line px-5">
                  {order.items.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between gap-4 py-4 text-sm">
                      <Link to={`/product/${item.productId}`} className="font-medium hover:underline hover:underline-offset-4">{item.productName}</Link>
                      <span className="shrink-0 text-muted tabular-nums">{item.quantity} × {formatPrice(Number(item.price))}</span>
                    </li>
                  ))}
                </ul>

                {(order.trackingNumber || canCancel || canReturn) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
                    <p className="flex items-center gap-2 text-sm text-muted">
                      {order.trackingNumber && (<><Truck className="h-4 w-4" /> Tracking <span className="font-mono text-fg">{order.trackingNumber}</span></>)}
                    </p>
                    <div className="flex gap-2">
                      {canCancel && <button type="button" onClick={() => act(order.id, 'cancel')} className="btn btn-secondary btn-sm">Cancel order</button>}
                      {canReturn && <button type="button" onClick={() => act(order.id, 'return')} className="btn btn-secondary btn-sm">Return items</button>}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Wishlist                                                            */
/* ------------------------------------------------------------------ */

interface WishlistEntry {
  id: number;
  product: { id: number; name: string; price: number; imageUrl?: string; brand?: { name: string }; category?: { name: string } };
}

export const WishlistPage: React.FC = () => {
  const { user } = useAuth();
  const cart = useAddToCart();
  const [entries, setEntries] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const customerId = user?.customerId;

  useEffect(() => {
    if (!customerId) return;
    API.get(`/wishlist/${customerId}`)
      .then((res) => setEntries(res.data))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [customerId]);

  const remove = async (productId: number) => {
    await API.delete(`/wishlist/${customerId}/remove?productId=${productId}`);
    setEntries((prev) => prev.filter((e) => e.product.id !== productId));
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <PageHeader title="Wishlist" description={entries.length ? `${entries.length} saved ${entries.length === 1 ? 'item' : 'items'}` : undefined} />
      {loading ? (
        <LoadingBlock rows={2} />
      ) : entries.length === 0 ? (
        <EmptyState icon={<Heart className="h-5 w-5" />} title="Nothing saved yet" description="Tap the heart on any product to keep it here for later." action={<Link to="/" className="btn btn-primary">Browse products</Link>} />
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {entries.map(({ product }) => (
            <ProductCard
              key={product.id}
              product={{ id: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, brandName: product.brand?.name }}
              wishlisted
              onToggleWishlist={remove}
              onAddToCart={(id) => cart.add(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

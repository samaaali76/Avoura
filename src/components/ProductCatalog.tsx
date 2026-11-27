import { ArrowRight, Heart, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';

const money = (n: number) => new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(n);
export function ProductCard({ product, add, wishlist, toggleWishlist }: { product: Product; add: (id: string) => void; wishlist: string[]; toggleWishlist: (id: string) => void }) {
  const saved = wishlist.includes(product._id);
  return <article className="product-card"><div className="product-image"><Link to={`/product/${product._id}`} aria-label={`View ${product.title}`}><img src={product.imageCover || '/product-fallback.svg'} alt={product.title} loading="lazy" onError={e => { e.currentTarget.src = '/product-fallback.svg'; }} /></Link><button className={`wish-button ${saved ? 'selected' : ''}`} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={saved} onClick={() => toggleWishlist(product._id)}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button>{product.priceAfterDiscount && <span className="product-sale">-{Math.round((1 - product.priceAfterDiscount / product.price) * 100)}%</span>}<button className="quick-add" disabled={product.quantity === 0} onClick={() => add(product._id)}>{product.quantity === 0 ? 'Unavailable' : 'Add to cart'} <Plus size={15} /></button></div><div className="product-meta"><Link to={product.category?._id ? `/category/${product.category._id}` : '/categories'}>{product.category?.name || 'AVORA EDIT'}</Link><span>★ {product.ratingsAverage?.toFixed(1) || '—'}</span></div><Link className="product-name" to={`/product/${product._id}`}>{product.title}</Link><div className="price">{money(product.priceAfterDiscount || product.price)} {product.priceAfterDiscount && <del>{money(product.price)}</del>}</div></article>;
}
export function ProductGrid({ items, add, wish, toggleWish, className }: { items: Product[]; add: (id: string) => void; wish: string[]; toggleWish: (id: string) => void; className?: string }) {
  return <div className={className || 'product-grid'}>{items.map(product => <ProductCard key={product._id} product={product} add={add} wishlist={wish} toggleWishlist={toggleWish} />)}</div>;
}
export function SectionHead({ eyebrow, title, link }: { eyebrow: string; title: string; link?: string }) { return <div className="section-head"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{link && <Link className="text-link" to={link}>View all <ArrowRight size={16} /></Link>}</div>; }

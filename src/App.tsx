import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, Check, ChevronDown, Grid2X2, Heart, Menu, Minus, Plus, Search, ShoppingBag, SlidersHorizontal, Sparkles, UserRound, X } from 'lucide-react';
import { api, ApiError, getUserIdFromToken, getUserRoleFromToken, tokenStore } from './api';
import type { Brand, CartData, Category, Order, Product, User } from './types';
import { StoreProvider, useStore } from './context/StoreContext';
import { ProductGrid, SectionHead } from './components/ProductCatalog';
import Contact from './components/Contact';

const money = (value = 0) => new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(value);
const ratingStars = (rating?: number) => '★'.repeat(Math.max(0, Math.min(5, Math.round(rating || 0)))) + '☆'.repeat(5 - Math.max(0, Math.min(5, Math.round(rating || 0))));
const photo = (id: string, width = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

function App() { return <StoreProvider><Storefront /></StoreProvider>; }

function Storefront() {
  const { user, cart, wishlist, reloadUserData, setUser, setCart, setWishlist, restoringSession, userDataError } = useStore();
  const [toast, setToast] = useState('');
  const [mobile, setMobile] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const notify = (value: string) => { setToast(value); window.setTimeout(() => setToast(''), 3200); };
  const guarded = async (task: () => Promise<unknown>, success: string) => {
    if (!user) { navigate('/login', { state: { from: location.pathname } }); return; }
    try { await task(); await reloadUserData(); notify(success); }
    catch (error) { notify(message(error)); }
  };
  const add = (id: string, count = 1) => guarded(async () => {
    await api.addCart(id);
    if (count > 1) await api.updateCartQuantity(id, count);
  }, 'Added to your cart.');
  const toggleWish = (product: Product) => guarded(async () => {
    if (wishlist.some(item => item._id === product._id)) await api.removeWishlist(product._id);
    else await api.addWishlist(product._id);
  }, wishlist.some(item => item._id === product._id) ? 'Removed from your wishlist.' : 'Saved to your wishlist.');
  const signOut = () => { tokenStore.clear(); setUser(null); setCart(null); setWishlist([]); void reloadUserData(); notify('You are signed out.'); };
  const cartCount = cart?.products?.reduce((sum, line) => sum + line.count, 0) || 0;

  return <>
    <div className="announcement"><span>THE AVORA EDIT</span><i /> Discover More. Live Better. <Link to="/products">Shop the collection <ArrowRight size={12} /></Link></div>
    <header className="site-header">
      <button className="icon-button mobile-toggle" onClick={() => setMobile(open => !open)} aria-label={mobile ? 'Close menu' : 'Open menu'}>{mobile ? <X /> : <Menu />}</button>
      <Link className="wordmark" to="/" aria-label="AVORA home">AVORA<span>®</span><small>DISCOVER MORE. LIVE BETTER.</small></Link>
      <nav className={mobile ? 'primary-nav open' : 'primary-nav'} aria-label="Main navigation">
        <NavLink to="/">Home</NavLink><NavLink to="/products">Shop</NavLink>
        <div className="nav-menu"><NavLink to="/categories">Categories <ChevronDown size={13} /></NavLink><div className="nav-menu-panel"><Link to="/categories#category-directory">All categories</Link></div></div>
        <NavLink to="/brands">Brands</NavLink><NavLink to="/about">Our story</NavLink>
      </nav>
      <div className="header-tools">
        <button className={`icon-button ${searchOpen ? 'is-active' : ''}`} aria-label="Search products" onClick={() => setSearchOpen(open => !open)}>{searchOpen ? <X /> : <Search />}</button>
        <Link className="icon-button badge-wrap" aria-label="Wishlist" to="/wishlist"><Heart />{wishlist.length > 0 && <i>{wishlist.length}</i>}</Link>
        <Link className="icon-button badge-wrap" aria-label="Shopping bag" to="/cart"><ShoppingBag />{cartCount > 0 && <i>{cartCount}</i>}</Link>
        {user ? <Link className="icon-button" aria-label="Your account" to="/account"><UserRound /></Link> : <Link className="account-link" to="/login">Sign in</Link>}
      </div>
    </header>
    {searchOpen && <form className="search-drawer" onSubmit={event => { event.preventDefault(); const value = new FormData(event.currentTarget).get('keyword'); navigate(`/products?keyword=${encodeURIComponent(String(value || ''))}`); setSearchOpen(false); }}><Search size={18} /><input autoFocus name="keyword" placeholder="What are you looking for?" aria-label="Search products" /><button className="button">Search</button></form>}
    {userDataError && <div className="global-api-alert" role="alert"><span>{userDataError}</span><button onClick={() => void reloadUserData()}>Retry account data</button></div>}
    <Routes>
      <Route path="/" element={<Home add={add} wish={wishlist} toggle={toggleWish} />} />
      <Route path="/products" element={<Products add={add} wish={wishlist} toggle={toggleWish} />} />
      <Route path="/shop" element={<Products add={add} wish={wishlist} toggle={toggleWish} />} />
      <Route path="/product/:id" element={<ProductDetail add={add} wish={wishlist} toggle={toggleWish} />} />
      <Route path="/brands" element={<Directory kind="brand" />} /><Route path="/brand/:id" element={<BrandDetail add={add} wish={wishlist} toggle={toggleWish} />} />
      <Route path="/categories" element={<Directory kind="category" />} /><Route path="/category/:id" element={<CategoryDetail add={add} wish={wishlist} toggle={toggleWish} />} />
      <Route path="/cart" element={<Cart cart={cart} reload={reloadUserData} restoring={restoringSession} dataError={userDataError} />} /><Route path="/wishlist" element={<Wishlist items={wishlist} add={add} toggle={toggleWish} restoring={restoringSession} dataError={userDataError} />} />
      <Route path="/login" element={<Auth mode="login" onAuth={async value => { setUser(value); await reloadUserData(); }} />} />
      <Route path="/register" element={<Auth mode="register" onAuth={async value => { setUser(value); await reloadUserData(); }} />} />
      <Route path="/forgot-password" element={<Forgot />} />
      <Route path="/change-password" element={<Protected user={user} restoring={restoringSession}><ChangePassword onDone={signOut} /></Protected>} />
      <Route path="/account" element={<Protected user={user} restoring={restoringSession}><Account user={user!} onSaved={setUser} signOut={signOut} /></Protected>} />
      <Route path="/checkout" element={<Protected user={user} restoring={restoringSession}><Checkout cart={cart} refresh={reloadUserData} notify={notify} /></Protected>} />
      <Route path="/orders" element={<Protected user={user} restoring={restoringSession}><Orders user={user!} /></Protected>} />
      <Route path="/admin/orders" element={<AdminProtected user={user} restoring={restoringSession}><AllOrders /></AdminProtected>} />
      <Route path="/order-confirmation" element={<Confirmation />} />
      <Route path="/contact" element={<Contact />} /><Route path="/about" element={<About />} />
      <Route path="*" element={<main className="empty-state"><span className="eyebrow">404 · LOST IN THE AISLES</span><h1>This page isn’t here.</h1><Link className="button" to="/products">Explore AVORA <ArrowRight size={16} /></Link></main>} />
    </Routes>
    <Footer />
    <div className={toast ? 'toast show' : 'toast'} role="status"><Check size={16} />{toast}</div>
  </>;
}

function message(error: unknown) {
  const text = error instanceof Error ? error.message : '';
  if (!text) return 'Something went wrong. Please try again.';
  if (text.trim().toLowerCase() === 'fail') {
    const status = error instanceof ApiError ? error.status : undefined;
    if (status === 401) return 'Your sign-in session was rejected by the store. Sign out, sign in again, then retry.';
    if (status === 403) return 'The store does not allow this account to update its profile.';
    if (status && status >= 500) return `The store API could not save this change (HTTP ${status}). Please try again later.`;
    if (status && status >= 400) {
      const details = error instanceof ApiError ? error.details : undefined;
      return `The store API rejected this request (HTTP ${status}).${details ? ` ${details}.` : ' Check the submitted fields and try again.'} The change was not confirmed.`;
    }
    const details = error instanceof ApiError ? error.details : undefined;
    return `The store API returned a generic failure.${details ? ` ${details}.` : ''} The change was not confirmed.`;
  }
  return text;
}
function Protected({ user, restoring, children }: { user: User | null; restoring: boolean; children: ReactNode }) {
  const location = useLocation();
  if (restoring) return <main className="page-wrap"><p className="loading-line">Checking your secure session…</p></main>;
  return user ? <>{children}</> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
function AdminProtected({ user, restoring, children }: { user: User | null; restoring: boolean; children: ReactNode }) {
  const location = useLocation();
  if (restoring) return <main className="page-wrap"><p className="loading-line">Checking your secure session…</p></main>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!['admin', 'superadmin'].includes((user.role || '').toLowerCase())) return <main className="empty-state"><span className="eyebrow">ADMIN ACCESS REQUIRED</span><h1>This order list is for store administrators.</h1><Link className="button" to="/account">Return to your account <ArrowRight size={16} /></Link></main>;
  return <>{children}</>;
}
function Load<T>({ load, children }: { load: () => Promise<T>; children: (value: T) => ReactNode }) {
  const [value, setValue] = useState<T | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(true); const [retry, setRetry] = useState(0);
  useEffect(() => { let alive = true; setBusy(true); setError(''); load().then(result => { if (alive) setValue(result); }).catch(reason => { if (alive) setError(message(reason)); }).finally(() => { if (alive) setBusy(false); }); return () => { alive = false; }; }, [retry]);
  if (busy) return <section className="api-state"><span className="loader-mark" /><span>Finding your next favorite…</span></section>;
  if (error) return <section className="api-error" role="alert"><span className="eyebrow">THE CONNECTION PAUSED</span><h2>We couldn’t load this collection.</h2><p>{error}</p><button className="button button-outline" onClick={() => setRetry(value => value + 1)}>Try again <ArrowRight size={15} /></button></section>;
  return <>{children(value as T)}</>;
}
function EmptyProducts({ title = 'Nothing to show just yet.', body = 'Try another search or clear the filters.' }: { title?: string; body?: string }) {
  return <div className="empty-card"><span className="empty-mark"><Sparkles size={19} /></span><h2>{title}</h2><p>{body}</p><Link className="text-link" to="/products">Browse all products <ArrowRight size={15} /></Link></div>;
}

function Home({ add, wish, toggle }: { add: (id: string, count?: number) => void; wish: Product[]; toggle: (product: Product) => void }) {
  return <main className="home-page">
    <section className="home-hero"><div className="hero-copy"><span className="eyebrow"><i /> A BETTER WAY TO FIND YOUR EVERYDAY</span><h1>Discover more.<br /><em>Live better.</em></h1><p>Thoughtful finds across style, home, tech, and the little things that make a day your own.</p><div className="hero-actions"><Link to="/products" className="button">Shop the collection <ArrowRight size={16} /></Link></div></div><div className="hero-image"><img src={photo('photo-1490481651871-ab68de25d43d')} alt="A considered edit of everyday style" /><div className="hero-image-note"><span>THE AVORA EDIT</span><b>Find your next favorite.</b></div><div className="hero-image-index">01 <i /> 04</div></div></section>
    <section className="benefit-rail"><div><span>01</span><b>A considered edit</b><small>Find more of what fits.</small></div><div><span>02</span><b>Everyday essentials</b><small>Useful things, chosen well.</small></div><div><span>03</span><b>Easy to explore</b><small>Shop by mood or category.</small></div><div><span>04</span><b>Made for your life</b><small>Discover something new.</small></div></section>
    <section className="content-section category-section"><SectionHead eyebrow="EXPLORE YOUR WAY" title="A little bit of everything." link="/categories" /><Load load={() => api.categories('limit=6')}>{categories => <div className="category-grid">{categories.map((category, index) => <CategoryTile key={category._id} item={category} index={index} />)}</div>}</Load></section>
    <section className="content-section products-section"><SectionHead eyebrow="GOOD FINDS, RIGHT NOW" title="The AVORA edit." link="/products" /><Load load={() => api.products('limit=4&sort=-ratingsAverage')}>{items => items.length ? <ProductGrid items={items} add={add} wish={wish.map(item => item._id)} toggleWish={id => { const product = items.find(item => item._id === id); if (product) toggle(product); }} /> : <EmptyProducts />}</Load></section>
    <section className="content-section"><SectionHead eyebrow="FAVORITES ACROSS THE CATALOG" title="Best sellers." link="/products?sort=-sold" /><Load load={() => api.products('limit=4&sort=-sold')}>{items => items.length ? <ProductGrid items={items} add={add} wish={wish.map(item => item._id)} toggleWish={id => { const product = items.find(item => item._id === id); if (product) toggle(product); }} /> : <EmptyProducts />}</Load></section>
    <section className="content-section new-arrivals-section"><SectionHead eyebrow="FRESH FROM THE MARKETPLACE" title="New arrivals." link="/products?sort=-createdAt" /><Load load={() => api.products('limit=4&sort=-createdAt')}>{items => items.length ? <ProductGrid items={items} add={add} wish={wish.map(item => item._id)} toggleWish={id => { const product = items.find(item => item._id === id); if (product) toggle(product); }} /> : <EmptyProducts />}</Load></section>
    <section className="campaign-band"><div className="campaign-image"><img src={photo('photo-1441986300917-64674bd600d8')} alt="A welcoming modern retail space" /></div><div className="campaign-copy"><span className="eyebrow">A WORLD OF GOOD THINGS</span><h2>From everyday<br />to <em>extraordinary.</em></h2><p>New perspectives, reliable favorites, and products worth making room for.</p><Link className="button button-light" to="/products">Find your next favorite <ArrowRight size={16} /></Link></div></section>
    <section className="content-section split-feature"><div><span className="eyebrow">THE AVORA POINT OF VIEW</span><h2>Better choices<br /><em>feel like you.</em></h2><p>We believe shopping should feel less like scrolling and more like finding. A place to explore useful design, personal style, and the things that make a space feel like home.</p><Link className="text-link" to="/about">A little about AVORA <ArrowRight size={15} /></Link></div><div className="split-image"><img src={photo('photo-1497366754035-f200968a6e72')} alt="A calm, modern creative workspace" /><span>EVERYDAY, ELEVATED · EST. 2026</span></div></section>
    <section className="content-section rating-section"><SectionHead eyebrow="A NOTE FROM THE CATALOG" title="Loved across the collection." /><Load load={() => api.products('limit=3&sort=-ratingsAverage')}>{items => <div className="rating-grid">{items.map(item => <article className="rating-card" key={item._id}><span className="rating-stars" aria-label={`${item.ratingsAverage || 0} out of 5`}>{ratingStars(item.ratingsAverage)}</span><b>{item.ratingsAverage?.toFixed(1) || '—'} average rating</b><p>{item.title}</p><Link to={`/product/${item._id}`}>See product details <ArrowRight size={13} /></Link></article>)}</div>}</Load></section>
    <section className="newsletter-band"><div><span className="eyebrow">THE AVORA NOTE</span><h2>Good things,<br /><em>occasionally.</em></h2></div><div><p>Newsletter sign-up isn’t supported by the connected store API. Reach out and we’ll help you find what you’re looking for.</p><Link to="/contact" className="button button-outline">Get in touch <ArrowRight size={15} /></Link></div><span className="newsletter-star">A</span></section>
  </main>;
}

function CategoryTile({ item, index }: { item: Category; index: number }) {
  return <Link className={`category-card category-card-${index + 1}`} to={`/category/${item._id}`}>{item.image && <img src={item.image} alt="" loading="lazy" />}<span className="category-number">0{index + 1}</span><div><h3>{item.name}</h3><span>Explore category <ArrowRight size={14} /></span></div></Link>;
}
type FilterOption = { value: string; label: string };
function FilterSelect({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: FilterOption[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
  const selected = options[selectedIndex];
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  useEffect(() => { if (open) document.getElementById(`${id}-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' }); }, [activeIndex, id, open]);
  const choose = (option: FilterOption) => { onChange(option.value); setActiveIndex(options.findIndex(item => item.value === option.value)); setOpen(false); triggerRef.current?.focus(); };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); triggerRef.current?.focus(); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) { setActiveIndex(selectedIndex); setOpen(true); }
      else setActiveIndex(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setActiveIndex(event.key === 'Home' ? 0 : options.length - 1); setOpen(true); return; }
    if ((event.key === 'Enter' || event.key === ' ') && open) { event.preventDefault(); if (options[activeIndex]) choose(options[activeIndex]); return; }
    if ((event.key === 'Enter' || event.key === ' ') && !open) { event.preventDefault(); setActiveIndex(selectedIndex); setOpen(true); }
  };
  return <div ref={rootRef} className={`filter-select ${open ? 'is-open' : ''}`} onKeyDown={handleKeyDown}>
    <button ref={triggerRef} type="button" className="filter-select-trigger" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-options`} aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined} onClick={() => { if (open) setOpen(false); else { setActiveIndex(selectedIndex); setOpen(true); } }}>
      <span>{selected?.label || 'Choose an option'}</span><ChevronDown size={17} aria-hidden="true" />
    </button>
    {open && <div className="filter-select-menu" id={`${id}-options`} role="listbox" aria-label={label}>
      {options.map((option, index) => <button key={option.value || 'all'} id={`${id}-option-${index}`} type="button" role="option" aria-selected={option.value === value} tabIndex={-1} className={`filter-select-option${index === activeIndex ? ' active' : ''}${option.value === value ? ' selected' : ''}`} onPointerMove={() => setActiveIndex(index)} onClick={() => choose(option)}><span>{option.label}</span>{option.value === value && <Check size={15} aria-hidden="true" />}</button>)}
    </div>}
  </div>;
}

function Products({ add, wish, toggle }: { add: (id: string, count?: number) => void; wish: Product[]; toggle: (product: Product) => void }) {
  const [params, setParams] = useSearchParams();
  const paramsRef = useRef(new URLSearchParams(params));
  const [keyword, setKeyword] = useState(params.get('keyword') || '');
  const [minPrice, setMinPrice] = useState(params.get('price[gte]') || '');
  const [maxPrice, setMaxPrice] = useState(params.get('price[lte]') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(Number(params.get('page') || 1));
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [filterError, setFilterError] = useState('');
  const [priceError, setPriceError] = useState('');
  useEffect(() => { paramsRef.current = new URLSearchParams(params); }, [params]);
  useEffect(() => {
    setPage(Math.max(1, Number(params.get('page') || 1)));
    setKeyword(params.get('keyword') || '');
    setMinPrice(params.get('price[gte]') || '');
    setMaxPrice(params.get('price[lte]') || '');
  }, [params]);
  useEffect(() => { let alive = true; Promise.all([api.categories('limit=100'), api.brands('limit=100')]).then(([cats, makers]) => { if (alive) { setCategories(cats); setBrands(makers); } }).catch(error => { if (alive) setFilterError(message(error)); }); return () => { alive = false; }; }, []);
  const query = useMemo(() => { const q = new URLSearchParams(); q.set('limit', '12'); q.set('page', String(page)); if (params.get('keyword')) q.set('keyword', params.get('keyword')!); if (params.get('sort')) q.set('sort', params.get('sort')!); if (params.get('brand')) q.set('brand', params.get('brand')!); if (params.get('category')) q.set('category[in]', params.get('category')!); if (params.get('price[gte]')) q.set('price[gte]', params.get('price[gte]')!); if (params.get('price[lte]')) q.set('price[lte]', params.get('price[lte]')!); return q.toString(); }, [params, page]);
  const update = (key: string, value: string) => {
    if (key === 'page') setPage(Number(value) || 1); else setPage(1);
    const next = new URLSearchParams(paramsRef.current);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    paramsRef.current = next;
    setParams(next);
  };
  const applySearch = (event: FormEvent) => { event.preventDefault(); update('keyword', keyword.trim()); };
  const applyPrice = () => {
    setPriceError('');
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) { setPriceError('Minimum price must be less than or equal to maximum price.'); return; }
    setPage(1);
    const next = new URLSearchParams(paramsRef.current);
    minPrice ? next.set('price[gte]', minPrice) : next.delete('price[gte]');
    maxPrice ? next.set('price[lte]', maxPrice) : next.delete('price[lte]');
    next.delete('page'); paramsRef.current = next; setParams(next);
  };
  const clear = () => { setKeyword(''); setMinPrice(''); setMaxPrice(''); setPriceError(''); setPage(1); paramsRef.current = new URLSearchParams(); setParams({}); };
  return <main className="shop-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span> Shop</div><span className="eyebrow">THE AVORA COLLECTION</span><h1>Find what moves <em>you.</em></h1><p>Distinctive finds, dependable favorites, and new things to discover.</p></div>
    <div className="shop-toolbar"><span className="shop-result-label">Explore products from across the collection</span><button className="filter-toggle" onClick={() => setFiltersOpen(open => !open)} aria-expanded={filtersOpen}><SlidersHorizontal size={15} /> Filters</button><form className="catalog-search" onSubmit={applySearch}><Search size={16} /><input placeholder="Search products" value={keyword} onChange={event => setKeyword(event.target.value)} aria-label="Search products" /><button aria-label="Submit search"><ArrowRight size={15} /></button></form><label className="sort-control">Sort <select value={params.get('sort') || ''} onChange={event => update('sort', event.target.value)}><option value="">Featured</option><option value="price">Price: low to high</option><option value="-price">Price: high to low</option><option value="-ratingsAverage">Top rated</option><option value="-sold">Best selling</option></select></label><div className="view-switch" aria-label="Catalog layout"><button onClick={() => setView('grid')} className={view === 'grid' ? 'active' : ''} aria-label="Grid view"><Grid2X2 size={15} /></button><button onClick={() => setView('list')} className={view === 'list' ? 'active' : ''} aria-label="List view"><Menu size={15} /></button></div></div>
    <div className="shop-layout"><aside className={`filter-panel ${filtersOpen ? 'open' : ''}`}><div className="filter-panel-head"><h2>Refine Filters</h2><button onClick={clear}>Clear All</button></div><div className="filter-field"><span>Category</span><FilterSelect id="category-filter" label="Category" value={params.get('category') || ''} options={[{ value: '', label: 'All categories' }, ...categories.map(item => ({ value: item._id, label: item.name }))]} onChange={value => update('category', value)} /></div><div className="filter-field"><span>Brand</span><FilterSelect id="brand-filter" label="Brand" value={params.get('brand') || ''} options={[{ value: '', label: 'All brands' }, ...brands.map(item => ({ value: item._id, label: item.name }))]} onChange={value => update('brand', value)} /></div><div className="price-filter"><span>Price range <small>(EGP)</small></span><div><input aria-label="Minimum price" inputMode="numeric" placeholder="Min" value={minPrice} aria-invalid={Boolean(priceError)} onChange={event => { setMinPrice(event.target.value.replace(/\D/g, '')); setPriceError(''); }} /><span>—</span><input aria-label="Maximum price" inputMode="numeric" placeholder="Max" value={maxPrice} aria-invalid={Boolean(priceError)} onChange={event => { setMaxPrice(event.target.value.replace(/\D/g, '')); setPriceError(''); }} /></div><button className="filter-apply" onClick={applyPrice}>Apply Filters</button>{priceError && <p className="form-error" role="alert">{priceError}</p>}</div>{filterError && <p className="form-error" role="alert">Filters unavailable: {filterError}</p>}</aside>
      <section className="shop-results"><Load key={query} load={() => api.productsPage(query)}>{result => <><div className="result-heading"><span><b>{result.results ?? result.items.length}</b> products</span><span>Page {result.metadata?.currentPage ?? page}{result.metadata?.numberOfPages ? ` of ${result.metadata.numberOfPages}` : ''}</span></div>{result.items.length ? <ProductGrid className={view === 'list' ? 'product-grid list-view' : undefined} items={result.items} add={add} wish={wish.map(item => item._id)} toggleWish={id => { const product = result.items.find(item => item._id === id); if (product) toggle(product); }} /> : <EmptyProducts />}{(page > 1 || (result.metadata?.numberOfPages && page < result.metadata.numberOfPages)) && <div className="pagination"><button className="button button-outline" disabled={page <= 1} onClick={() => { const next = page - 1; setPage(next); update('page', String(next)); }}>Previous</button><span>{page}</span><button className="button button-outline" disabled={!result.metadata?.numberOfPages || page >= result.metadata.numberOfPages} onClick={() => { const next = page + 1; setPage(next); update('page', String(next)); }}>Next</button></div>}</>}</Load></section></div>
  </main>;
}

function ProductDetail({ add, wish, toggle }: { add: (id: string, count?: number) => void; wish: Product[]; toggle: (product: Product) => void }) {
  const { id = '' } = useParams();
  return <Load key={id} load={() => api.product(id)}>{product => <ProductDetailContent product={product} add={add} wish={wish} toggle={toggle} />}</Load>;
}
function ProductDetailContent({ product, add, wish, toggle }: { product: Product; add: (id: string, count?: number) => void; wish: Product[]; toggle: (product: Product) => void }) {
  const [activeImage, setActiveImage] = useState(product.imageCover || product.images?.[0] || '');
  const [quantity, setQuantity] = useState(1);
  const imageList = [product.imageCover, ...(product.images || [])].filter((image, index, all): image is string => Boolean(image) && all.indexOf(image) === index);
  const discounted = Boolean(product.priceAfterDiscount && product.priceAfterDiscount < product.price);
  return <main className="product-detail-page"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to="/products">Shop</Link><span>/</span>{product.title}</div><div className="detail-layout"><div className="detail-gallery"><div className="detail-main-image"><img src={activeImage || '/product-fallback.svg'} alt={product.title} onError={event => { event.currentTarget.src = '/product-fallback.svg'; }} /></div>{imageList.length > 1 && <div className="gallery-thumbs">{imageList.map(image => <button key={image} className={image === activeImage ? 'active' : ''} onClick={() => setActiveImage(image)} aria-label="Show product image"><img src={image} alt="" onError={event => { event.currentTarget.src = '/product-fallback.svg'; }} /></button>)}</div>}</div><div className="detail-copy"><span className="eyebrow">{product.category?.name || 'THE AVORA COLLECTION'}</span><h1>{product.title}</h1><div className="detail-rating"><span aria-label={`${product.ratingsAverage || 0} out of 5`}>{ratingStars(product.ratingsAverage)}</span><b>{product.ratingsAverage?.toFixed(1) || '—'}</b><small>({product.ratingsQuantity ?? 0} ratings)</small></div><div className="detail-price">{money(discounted ? product.priceAfterDiscount : product.price)} {discounted && <><del>{money(product.price)}</del><span className="sale-tag">SAVE {Math.round((1 - product.priceAfterDiscount! / product.price) * 100)}%</span></>}</div><p className="detail-description">{product.description || 'No product description is available from the store API.'}</p><div className={`stock-state ${product.quantity === 0 ? 'out' : ''}`}><i />{product.quantity === 0 ? 'Currently unavailable' : product.quantity ? `${product.quantity} available` : 'Availability confirmed at checkout'}</div><div className="detail-meta"><Link to={product.brand?._id ? `/brand/${product.brand._id}` : '/brands'}><small>BRAND</small><b>{product.brand?.name || 'Explore brands'}</b></Link><Link to={product.category?._id ? `/category/${product.category._id}` : '/categories'}><small>CATEGORY</small><b>{product.category?.name || 'All categories'}</b></Link></div><div className="detail-buy"><div className="quantity-control"><button onClick={() => setQuantity(value => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus size={14} /></button><span>{quantity}</span><button onClick={() => setQuantity(value => Math.min(product.quantity || 99, value + 1))} aria-label="Increase quantity"><Plus size={14} /></button></div><button className="button" disabled={product.quantity === 0} onClick={() => add(product._id, quantity)}>Add to cart <ShoppingBag size={16} /></button><button className={`save-detail ${wish.some(item => item._id === product._id) ? 'active' : ''}`} onClick={() => toggle(product)} aria-label="Toggle wishlist"><Heart fill={wish.some(item => item._id === product._id) ? 'currentColor' : 'none'} /></button></div><div className="detail-assurance"><span><Check size={14} /> Secure checkout</span><span><Check size={14} /> Online or cash payment</span></div></div></div><section className="content-section related-section"><SectionHead eyebrow="MORE TO EXPLORE" title="You may also like." link={product.category?._id ? `/category/${product.category._id}` : '/products'} /><Load key={`related-${product.category?._id}`} load={() => api.products(`limit=4&category[in]=${encodeURIComponent(product.category?._id || '')}`)}>{items => items.length ? <ProductGrid items={items.filter(item => item._id !== product._id).slice(0, 4)} add={add} wish={wish.map(item => item._id)} toggleWish={id => { const related = items.find(item => item._id === id); if (related) toggle(related); }} /> : <EmptyProducts title="No related products listed." />}</Load></section></main>;
}

function Directory({ kind }: { kind: 'brand' | 'category' }) {
  const location = useLocation();
  const title = kind === 'brand' ? 'Brands worth knowing.' : 'Shop by category.';
  const load = kind === 'brand' ? api.brands : api.categories;
  const limit = kind === 'category' ? 'limit=40' : 'limit=100';
  return <Load key={kind} load={() => load(limit)}>{items => <DirectoryResults kind={kind} title={title} items={items} hash={location.hash} locationKey={location.key} />}</Load>;
}
function DirectoryResults({ kind, title, items, hash, locationKey }: { kind: 'brand' | 'category'; title: string; items: Array<Brand | Category>; hash: string; locationKey: string }) {
  useEffect(() => {
    if (kind === 'category' && hash === '#category-directory') document.getElementById('category-directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash, kind, locationKey]);
  return <main className="directory-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span>{kind === 'brand' ? 'Brands' : 'Categories'}</div><span className="eyebrow">THE AVORA DIRECTORY</span><h1>{title}</h1><p>Meet the names and collections behind the AVORA edit.</p></div><div id={kind === 'category' ? 'category-directory' : undefined}>{items.length ? <div className="directory-grid">{items.map((item, index) => <Link className="directory-card" key={item._id} to={`/${kind}/${item._id}`}>{item.image ? <img src={item.image} alt="" loading="lazy" /> : <span className="directory-index">0{(index % 9) + 1}</span>}<div><h2>{item.name}</h2><span>Explore {kind} <ArrowRight size={14} /></span></div></Link>)}</div> : <div className="empty-card"><span className="empty-mark"><Sparkles size={19} /></span><h2>No {kind === 'category' ? 'categories' : 'brands'} were returned.</h2><p>The store API returned an empty directory. Please try again later.</p><Link className="text-link" to="/">Return home <ArrowRight size={15} /></Link></div>}</div></main>;
}
function BrandDetail({ add, wish, toggle }: { add: (id: string, count?: number) => void; wish: Product[]; toggle: (product: Product) => void }) {
  const { id = '' } = useParams();
  return <Load key={id} load={() => api.brand(id)}>{brand => <main className="directory-detail"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to="/brands">Brands</Link><span>/</span>{brand.name}</div><div className="brand-banner"><span className="eyebrow">THE AVORA BRAND INDEX</span><h1>{brand.name}</h1><p>Explore {brand.name} in the AVORA collection.</p></div><section className="content-section"><Load key={`brand-${id}`} load={() => api.products(`limit=24&brand=${encodeURIComponent(id)}`)}>{items => items.length ? <ProductGrid items={items} add={add} wish={wish.map(item => item._id)} toggleWish={key => { const item = items.find(product => product._id === key); if (item) toggle(item); }} /> : <EmptyProducts title={`No ${brand.name} products right now.`} body="This brand is in the directory, but the API returned no matching products." />}</Load></section></main>}</Load>;
}
function CategoryDetail({ add, wish, toggle }: { add: (id: string, count?: number) => void; wish: Product[]; toggle: (product: Product) => void }) {
  const { id = '' } = useParams();
  return <Load key={id} load={() => api.category(id)}>{category => <main className="directory-detail"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to="/categories">Categories</Link><span>/</span>{category.name}</div><div className="brand-banner"><span className="eyebrow">SHOP THE CATEGORY</span><h1>{category.name}</h1><p>Good things, gathered in one place.</p></div><Load key={`subcats-${id}`} load={() => api.subcategories(id)}>{subcategories => { const relevant = subcategories.filter(item => (typeof item.category === 'string' ? item.category : (item.category as { _id?: string } | undefined)?._id) === id); return relevant.length > 0 && <div className="subcategory-row">{relevant.map(item => <span key={item._id}>{item.name}</span>)}</div>; }}</Load><section className="content-section"><Load key={`category-${id}`} load={() => api.products(`limit=24&category[in]=${encodeURIComponent(id)}`)}>{items => items.length ? <ProductGrid items={items} add={add} wish={wish.map(item => item._id)} toggleWish={key => { const item = items.find(product => product._id === key); if (item) toggle(item); }} /> : <EmptyProducts title={`No ${category.name} products right now.`} body="The category is available, but the API returned no matching products." />}</Load></section></main>}</Load>;
}

function Cart({ cart, reload, restoring, dataError }: { cart: CartData | null; reload: () => Promise<void>; restoring: boolean; dataError: string }) {
  const [error, setError] = useState(''); const [pending, setPending] = useState('');
  const mutate = async (key: string, operation: () => Promise<unknown>) => { setPending(key); setError(''); try { await operation(); await reload(); } catch (reason) { setError(message(reason)); } finally { setPending(''); } };
  if (restoring) return <main className="page-wrap"><p className="loading-line">Restoring your cart…</p></main>;
  return <main className="account-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span>Cart</div><span className="eyebrow">YOUR AVORA BAG</span><h1>Make it <em>yours.</em></h1></div>{(error || dataError) && <div className="inline-error" role="alert">{error || dataError}</div>}{dataError ? <div className="empty-card"><h2>Your cart could not be loaded.</h2><button className="button button-outline" onClick={() => void reload()}>Retry <ArrowRight size={15} /></button></div> : !cart?.products?.length ? <div className="empty-card"><span className="eyebrow">YOUR BAG IS TAKING A PAUSE</span><h2>Room for something good.</h2><p>Explore the collection and add a favorite to your cart.</p><Link to="/products" className="button">Explore AVORA <ArrowRight size={15} /></Link></div> : <div className="cart-layout"><div className="cart-lines">{cart.products.map(line => <article className="cart-line" key={line.product._id}><Link className="cart-thumb" to={`/product/${line.product._id}`}><img src={line.product.imageCover} alt={line.product.title} /></Link><div className="cart-desc"><span className="eyebrow">{line.product.category?.name}</span><Link to={`/product/${line.product._id}`}>{line.product.title}</Link><span>{money(line.price)}</span><div className="quantity-control"><button disabled={line.count <= 1 || pending === line.product._id} onClick={() => void mutate(line.product._id, () => api.updateCartQuantity(line.product._id, line.count - 1))} aria-label="Decrease quantity"><Minus size={13} /></button><span>{line.count}</span><button disabled={pending === line.product._id} onClick={() => void mutate(line.product._id, () => api.updateCartQuantity(line.product._id, line.count + 1))} aria-label="Increase quantity"><Plus size={13} /></button></div></div><div className="cart-line-total"><b>{money(line.price * line.count)}</b><button onClick={() => void mutate(line.product._id, () => api.removeCart(line.product._id))} disabled={pending === line.product._id}>{pending === line.product._id ? 'Updating…' : 'Remove'}</button></div></article>)}</div><aside className="summary-card"><span className="eyebrow">A CLEAR VIEW</span><h2>Order summary</h2><div><span>Subtotal</span><b>{money(cart.totalCartPrice)}</b></div><p>Shipping, discounts, and taxes are confirmed by the store at checkout.</p><Link to="/checkout" className="button full-button">Continue to checkout <ArrowRight size={15} /></Link><Link to="/products" className="quiet-link">Keep exploring</Link></aside></div>}</main>;
}
function Wishlist({ items, add, toggle, restoring, dataError }: { items: Product[]; add: (id: string, count?: number) => void; toggle: (product: Product) => void; restoring: boolean; dataError: string }) {
  if (restoring) return <main className="page-wrap"><p className="loading-line">Loading your saved items…</p></main>;
  return <main className="account-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span>Wishlist</div><span className="eyebrow">YOUR PERSONAL EDIT</span><h1>Kept <em>close.</em></h1><p>{items.length} {items.length === 1 ? 'favorite' : 'favorites'} saved to your list.</p></div>{dataError ? <div className="empty-card"><h2>Your saved items could not be loaded.</h2><p>{dataError}</p></div> : items.length ? <ProductGrid items={items} add={add} wish={items.map(item => item._id)} toggleWish={id => { const product = items.find(item => item._id === id); if (product) toggle(product); }} /> : <div className="empty-card"><span className="empty-mark"><Heart size={19} /></span><h2>Keep the good ones close.</h2><p>Save favorites while you explore, and come back when the time feels right.</p><Link to="/products" className="button">Explore the collection</Link></div>}</main>;
}

function Auth({ mode, onAuth }: { mode: 'login' | 'register'; onAuth: (user: User) => Promise<void> }) {
  const navigate = useNavigate(); const location = useLocation(); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); const form = new FormData(event.currentTarget); const email = String(form.get('email')).trim(); const password = String(form.get('password'));
    if (mode === 'register' && password !== String(form.get('rePassword'))) { setError('Your passwords do not match.'); return; }
    setBusy(true);
    try {
      const result = mode === 'login' ? await api.signin({ email, password }) : await api.signup({ name: String(form.get('name')).trim(), email, password, rePassword: String(form.get('rePassword')), phone: String(form.get('phone') || '') });
      const token = result.token || result.data?.token || result.data?.data?.token;
      if (!token) throw new ApiError('The API response did not include an authentication token.');
      const user = result.user || result.data?.user || result.data?.data?.user || (result.data?.email ? result.data : null);
      const currentUser: User = {
        ...(user || {}),
        _id: user?._id || user?.id || result.userId || result.data?.userId || getUserIdFromToken(token),
        role: user?.role || result.role || result.data?.role || getUserRoleFromToken(token),
        name: user?.name || String(form.get('name') || email.split('@')[0]),
        email: user?.email || email,
      };
      tokenStore.set(token); await onAuth(currentUser);
      const destination = (location.state as { from?: string } | null)?.from || '/account'; navigate(destination, { replace: true });
    } catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }
  return <AuthFrame eyebrow={mode === 'login' ? 'WELCOME BACK' : 'JOIN THE AVORA EDIT'} title={mode === 'login' ? 'Come on in.' : 'Make room for more.'} body={mode === 'login' ? 'Sign in to keep your cart, orders, and saved finds close.' : 'Create your account to save favorites and follow your orders.'}>
    <form className="form-stack" onSubmit={submit}>{mode === 'register' && <><Field label="Full name"><input name="name" required minLength={2} autoComplete="name" /></Field><Field label="Phone number"><input name="phone" type="tel" autoComplete="tel" /></Field></>}<Field label="Email address"><input name="email" type="email" required autoComplete="email" /></Field><Field label="Password"><input name="password" type="password" required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>{mode === 'register' && <Field label="Confirm password"><input name="rePassword" type="password" required minLength={6} autoComplete="new-password" /></Field>}{error && <div className="inline-error" role="alert">{error}</div>}<button className="button full-button" disabled={busy}>{busy ? 'Connecting securely…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={15} /></button></form>
    <div className="auth-switch">{mode === 'login' ? <><Link to="/forgot-password">Forgot password?</Link><span>New to AVORA? <Link to="/register">Create an account</Link></span></> : <span>Already have an account? <Link to="/login">Sign in</Link></span>}</div>
  </AuthFrame>;
}
function AuthFrame({ eyebrow, title, body, children }: { eyebrow: string; title: string; body: string; children: ReactNode }) { return <main className="auth-page"><aside className="auth-side"><span className="eyebrow">AVORA · DISCOVER MORE</span><h2>Better finds<br /><em>start here.</em></h2><img src={photo('photo-1483985988355-763728e1935b', 900)} alt="A modern shopping edit" /></aside><section className="auth-card"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{body}</p>{children}</section></main>; }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="form-field"><span>{label}</span>{children}</label>; }

function Forgot() {
  const [error, setError] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);
  async function run(event: FormEvent<HTMLFormElement>, action: (data: FormData) => Promise<any>) { event.preventDefault(); setBusy(true); setError(''); setOk(''); try { const result = await action(new FormData(event.currentTarget)); setOk(result.message || 'The API accepted this step. Follow its instructions to continue.'); } catch (reason) { setError(message(reason)); } finally { setBusy(false); } }
  return <AuthFrame eyebrow="ACCOUNT RECOVERY" title="A fresh start." body="Use the email on your AVORA account, verify the reset code, then choose a new password.">
    <form className="form-stack recovery-step" onSubmit={event => void run(event, data => api.forgotPassword(String(data.get('email'))))}><span>01 · Request a code</span><Field label="Email address"><input name="email" type="email" required /></Field><button className="button button-outline" disabled={busy}>Send reset code <ArrowRight size={14} /></button></form>
    <form className="form-stack recovery-step" onSubmit={event => void run(event, data => api.verifyResetCode(String(data.get('resetCode'))))}><span>02 · Verify your code</span><Field label="Reset code"><input name="resetCode" required /></Field><button className="button button-outline" disabled={busy}>Verify code <ArrowRight size={14} /></button></form>
    <form className="form-stack recovery-step" onSubmit={event => void run(event, data => api.resetPassword(String(data.get('email')), String(data.get('newPassword'))))}><span>03 · Set a new password</span><Field label="Email address"><input name="email" type="email" required /></Field><Field label="New password"><input name="newPassword" type="password" minLength={6} required /></Field><button className="button" disabled={busy}>Update password <ArrowRight size={14} /></button></form>
    {error && <div className="inline-error" role="alert">{error}</div>}{ok && <p className="success-note" role="status">{ok}</p>}<p className="auth-switch"><Link to="/login">Return to sign in</Link></p>
  </AuthFrame>;
}
function ChangePassword({ onDone }: { onDone: () => void }) {
  const [status, setStatus] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const clearFeedback = () => { if (error) setError(''); if (status) setStatus(''); };
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setStatus(''); setError(''); const formElement = event.currentTarget; const form = new FormData(formElement); const password = String(form.get('password')); if (password !== String(form.get('rePassword'))) { setError('Your new passwords do not match.'); return; } setBusy(true); try { const result = await api.changePassword({ currentPassword: String(form.get('currentPassword')), password, rePassword: String(form.get('rePassword')) }); if (result.token) tokenStore.set(result.token); formElement.reset(); setStatus(result.message || 'Your password was updated by the API.'); } catch (reason) { formElement.reset(); setError(message(reason)); } finally { setBusy(false); } }
  return <AuthFrame eyebrow="ACCOUNT SECURITY" title="Change password." body="Choose a strong password you haven’t used here before."><form className="form-stack" onSubmit={submit}><Field label="Current password"><input name="currentPassword" type="password" autoComplete="current-password" minLength={6} required onChange={clearFeedback} /></Field><Field label="New password"><input name="password" type="password" autoComplete="new-password" minLength={6} required onChange={clearFeedback} /></Field><Field label="Confirm new password"><input name="rePassword" type="password" autoComplete="new-password" minLength={6} required onChange={clearFeedback} /></Field>{error && <div className="inline-error" role="alert">{error}</div>}{status && <p className="success-note" role="status">{status}</p>}<button className="button full-button" disabled={busy}>{busy ? 'Updating…' : 'Update password'} <ArrowRight size={15} /></button></form><div className="password-actions"><Link className="text-link" to="/forgot-password">Forgot your current password?</Link><button className="quiet-link" onClick={onDone}>Sign out</button></div></AuthFrame>;
}
function Account({ user, onSaved, signOut }: { user: User; onSaved: (user: User) => void; signOut: () => void }) {
  const [status, setStatus] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const submitted = { name: String(form.get('name')).trim(), email: String(form.get('email')).trim() };
    const emailChanged = submitted.email.toLowerCase() !== user.email.trim().toLowerCase();
    const body = { name: submitted.name, ...(emailChanged ? { email: submitted.email } : {}) };
    if (submitted.name === (user.name || '').trim() && !emailChanged) { setError(''); setStatus('Your profile is already up to date.'); return; }
    setBusy(true); setStatus(''); setError('');
    try {
      const result = await api.updateProfile(body);
      const updated = result.user || result.data?.user || result.data?.data?.user || (result.data?.email ? result.data : null);
      onSaved({ ...user, ...(updated || {}), ...submitted, _id: updated?._id || updated?.id || user._id });
      setStatus(result.message || 'Your profile was updated by the store API.');
    } catch (reason) { setError(message(reason)); }
    finally { setBusy(false); }
  }
  return <main className="account-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span>My account</div><span className="eyebrow">YOUR AVORA ACCOUNT</span><h1>Welcome, <em>{user.name || 'back'}.</em></h1><p>Manage your details and keep an eye on what’s on its way.</p></div><div className="account-layout"><section className="account-card"><span className="eyebrow">PROFILE DETAILS</span><h2>Your information</h2><form className="form-stack" onSubmit={event => void submit(event)}><Field label="Full name"><input name="name" defaultValue={user.name} required /></Field><Field label="Email address"><input name="email" defaultValue={user.email} type="email" required /></Field>{error && <div className="inline-error" role="alert">{error}</div>}{status && <p className="success-note" role="status">{status}</p>}<button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save changes'} <ArrowRight size={14} /></button></form><Link className="text-link" to="/change-password">Change password <ArrowRight size={14} /></Link><button className="quiet-link sign-out-link" onClick={signOut}>Sign out</button></section><section className="account-links"><Link to="/orders"><span><small>01</small><b>Order history</b><em>See purchases and current status.</em></span><ArrowRight /></Link>{['admin', 'superadmin'].includes((user.role || '').toLowerCase()) && <Link to="/admin/orders"><span><small>04</small><b>All store orders</b><em>Administrator order overview.</em></span><ArrowRight /></Link>}<Link to="/wishlist"><span><small>02</small><b>Saved finds</b><em>Return to the products you love.</em></span><ArrowRight /></Link><Link to="/cart"><span><small>03</small><b>Your cart</b><em>Pick up where you left off.</em></span><ArrowRight /></Link></section></div></main>;
}

function Checkout({ cart, refresh, notify }: { cart: CartData | null; refresh: () => Promise<void>; notify: (value: string) => void }) {
  const [payment, setPayment] = useState<'cash' | 'online'>('cash'); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!cart?._id) { setError('Your API cart is empty or does not contain a cart ID.'); return; }
    const form = new FormData(event.currentTarget); const address = { details: String(form.get('details')).trim(), phone: String(form.get('phone')).trim(), city: String(form.get('city')).trim() };
    setBusy(true); setError('');
    try {
      if (payment === 'cash') { const result = await api.cashOrder(cart._id, address); sessionStorage.setItem('avora-order-confirmation', JSON.stringify(result)); await refresh(); navigate('/order-confirmation'); }
      else { const result = await api.onlineOrder(cart._id, window.location.origin, { details: address.details, phone: address.phone, city: address.city }); const checkoutUrl = result.session?.url || result.url || result.data?.session?.url; if (!checkoutUrl) throw new ApiError('The checkout API did not return a payment session URL. No payment was confirmed.'); window.location.assign(checkoutUrl); }
    } catch (reason) { const errorMessage = message(reason); setError(errorMessage); notify(errorMessage); }
    finally { setBusy(false); }
  }
  return <main className="account-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to="/cart">Cart</Link><span>/</span>Checkout</div><span className="eyebrow">SECURE CHECKOUT</span><h1>Almost <em>yours.</em></h1><p>Delivery details and payment are confirmed with the store API.</p></div>{!cart?.products?.length ? <EmptyProducts title="Your cart is empty." body="Add something to your cart before checking out." /> : <div className="checkout-layout"><form className="checkout-form" onSubmit={event => void submit(event)}><section className="checkout-section"><span className="step-number">01</span><div><h2>Delivery address</h2><p>Where should we send your order?</p></div><div className="checkout-fields"><Field label="Address details"><input name="details" required autoComplete="street-address" /></Field><Field label="City"><input name="city" required autoComplete="address-level2" /></Field><Field label="Phone number"><input name="phone" type="tel" required autoComplete="tel" /></Field></div></section><section className="checkout-section"><span className="step-number">02</span><div><h2>Payment method</h2><p>Choose one of the options supported by the store.</p></div><div className="payment-methods"><label className={payment === 'cash' ? 'payment-choice selected' : 'payment-choice'}><input type="radio" name="payment" checked={payment === 'cash'} onChange={() => setPayment('cash')} /><span><b>Cash on delivery</b><small>Pay when your order arrives</small></span><i>COD</i></label><label className={payment === 'online' ? 'payment-choice selected' : 'payment-choice'}><input type="radio" name="payment" checked={payment === 'online'} onChange={() => setPayment('online')} /><span><b>Online payment</b><small>Continue to the store’s secure Stripe session</small></span><i>STRIPE</i></label></div></section>{error && <div className="inline-error" role="alert">{error}</div>}<button className="button full-button" disabled={busy}>{busy ? 'Connecting to checkout…' : payment === 'cash' ? 'Place cash order' : 'Continue to payment'} <ArrowRight size={15} /></button><small className="checkout-security"><Check size={13} /> Payment status is confirmed by the API response.</small></form><aside className="summary-card checkout-summary"><span className="eyebrow">YOUR AVORA BAG</span><h2>Order summary</h2>{cart.products.map(line => <div className="summary-line" key={line.product._id}><span>{line.product.title} <small>× {line.count}</small></span><b>{money(line.price * line.count)}</b></div>)}<div className="summary-total"><b>Subtotal</b><b>{money(cart.totalCartPrice)}</b></div><p>Final shipping and taxes are set by the store.</p></aside></div>}</main>;
}
function Orders({ user }: { user: User }) {
  return <Load key={user._id || user.email} load={async () => { if (!user._id) throw new ApiError('The sign-in response has no user ID, which the documented order-history endpoint requires.'); return api.orders(user._id); }}>{orders => <main className="account-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/">Home</Link><span>/</span>Orders</div><span className="eyebrow">YOUR ORDER HISTORY</span><h1>Good things <em>on their way.</em></h1><p>Order updates returned by the AVORA store API.</p></div>{orders.length ? <div className="orders-list">{orders.map((order: Order) => <OrderCard key={order._id} order={order} />)}</div> : <EmptyProducts title="No orders to show." body="Your completed orders will appear here." />}</main>}</Load>;
}
function AllOrders() {
  return <Load load={() => api.allOrders()}>{orders => <main className="account-page"><div className="shop-heading"><div className="breadcrumbs"><Link to="/account">Account</Link><span>/</span>All orders</div><span className="eyebrow">STORE ADMINISTRATION</span><h1>Every order <em>in one place.</em></h1><p>Order records returned by the Route store API.</p></div>{orders.length ? <div className="orders-list">{orders.map(order => <OrderCard key={order._id} order={order} />)}</div> : <EmptyProducts title="No orders returned." body="The store API returned an empty order list." />}</main>}</Load>;
}
function OrderCard({ order }: { order: Order }) {
  const status = order.isDelivered ? 'Delivered' : order.isPaid ? 'Paid · processing' : 'Processing';
  return <details className="order-card"><summary><span className="order-status"><i />{status}</span><span className="order-number"><small>ORDER</small><b>{order._id}</b></span><span><small>PLACED</small><b>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</b></span><span><small>TOTAL</small><b>{money(order.totalOrderPrice)}</b></span><ArrowDown size={15} /></summary><div className="order-card-body">{order.shippingAddress && <p>{order.shippingAddress.details}, {order.shippingAddress.city}</p>}{order.paymentMethodType && <p>Payment · {order.paymentMethodType}</p>}{order.cartItems?.map(item => <div key={item.product._id}><span>{item.product.title} × {item.count}</span><b>{money(item.price * item.count)}</b></div>)}</div></details>;
}
function Confirmation() {
  const [data] = useState(() => { try { const value = JSON.parse(sessionStorage.getItem('avora-order-confirmation') || 'null'); sessionStorage.removeItem('avora-order-confirmation'); return value; } catch { return null; } });
  if (!data) return <main className="confirmation-page"><span className="eyebrow">NO RECENT ORDER</span><h1>No order confirmation yet.</h1><p>The store API has not returned an order confirmation in this session.</p><Link to="/cart" className="button">Return to your cart <ArrowRight size={15} /></Link></main>;
  const order = data.data?.order || data.data || data.order || data;
  const orderId = order._id || order.id;
  const total = order.totalOrderPrice ?? order.totalPrice;
  const shipping = order.shippingAddress;
  const items = Array.isArray(order.cartItems) ? order.cartItems : [];
  return <main className="confirmation-page"><div className="confirmation-stamp"><Check size={22} /></div><span className="eyebrow">ORDER REQUEST RECEIVED</span><h1>Thank you for choosing AVORA.</h1><p>Your cash order was accepted by the store API.</p><section className="confirmation-summary" aria-label="Order summary">
    <div className="confirmation-summary-head"><span>ORDER SUMMARY</span>{orderId && <small>Reference · {orderId}</small>}</div>
    {items.length > 0 && <div className="confirmation-items">{items.map((item: any, index: number) => <div key={item._id || item.product?._id || index}><span>{item.product?.title || 'Product'} <small>× {item.count || 1}</small></span>{typeof item.price === 'number' && <b>{money(item.price * (item.count || 1))}</b>}</div>)}</div>}
    {typeof total === 'number' && <div className="confirmation-total"><span>Total</span><b>{money(total)}</b></div>}
    <div className="confirmation-details"><span>Payment</span><b>{order.paymentMethodType === 'cash' ? 'Cash on delivery' : order.paymentMethodType || 'Cash on delivery'}</b></div>
    {shipping && <div className="confirmation-details"><span>Delivery to</span><b>{[shipping.details, shipping.city].filter(Boolean).join(', ') || 'Address provided'}</b></div>}
  </section><Link to="/orders" className="button">View order history <ArrowRight size={15} /></Link></main>;
}
function About() { return <main className="about-page"><section className="about-hero"><span className="eyebrow">A MORE CONSIDERED WAY TO SHOP</span><h1>Find more of<br /><em>what feels right.</em></h1><p>AVORA brings together style, home, tech, and everyday finds in one place built for discovery.</p><img src={photo('photo-1497366811353-6870744d04b2')} alt="A bright, modern space" /></section><section className="about-values"><div><span className="eyebrow">THE AVORA IDEA</span><h2>Discover More.<br /><em>Live Better.</em></h2></div><div><p>Good shopping starts with curiosity. AVORA is a multi-category destination for dependable essentials, distinctive details, and new finds worth keeping.</p><p>We want every visit to make it easier to explore, compare, and choose confidently—wherever your everyday takes you.</p><Link className="text-link" to="/products">Explore the collection <ArrowRight size={15} /></Link></div></section></main>; }
function Footer() { return <footer className="site-footer"><div className="footer-top"><div className="footer-brand"><Link className="wordmark" to="/">AVORA<span>®</span><small>DISCOVER MORE. LIVE BETTER.</small></Link><p>A modern edit for everyday living.<br />Find more of what feels like you.</p></div><div className="footer-column"><span>EXPLORE</span><Link to="/products">Shop all</Link><Link to="/categories">Categories</Link><Link to="/brands">Brands</Link><Link to="/wishlist">Wishlist</Link></div><div className="footer-column"><span>YOUR ACCOUNT</span><Link to="/account">Account</Link><Link to="/orders">Orders</Link><Link to="/cart">Cart</Link><Link to="/change-password">Change password</Link></div><div className="footer-column"><span>AVORA</span><Link to="/about">Our story</Link><Link to="/contact">Contact</Link><Link to="/forgot-password">Account help</Link></div></div><div className="footer-bottom"><span>© 2026 AVORA. DISCOVER MORE. LIVE BETTER.</span><span>THOUGHTFULLY FOUND, EVERY DAY.</span></div></footer>; }

export default App;

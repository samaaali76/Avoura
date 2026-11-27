import type { Brand, CartData, Category, Order, Product, User } from './types';

const base = (import.meta.env.VITE_API_BASE_URL || 'https://ecommerce.routemisr.com/api/v1').replace(/\/$/, '');
const tokenKey = 'avora-api-token';
const previousTokenKey = 'papero-api-token';
export const tokenStore = {
  get: () => localStorage.getItem(tokenKey) || localStorage.getItem(previousTokenKey),
  set: (token: string) => { localStorage.setItem(tokenKey, token); localStorage.removeItem(previousTokenKey); },
  clear: () => { localStorage.removeItem(tokenKey); localStorage.removeItem(previousTokenKey); },
};
export class ApiError extends Error {
  constructor(message: string, public status?: number, public details?: string) { super(message); this.name = 'ApiError'; }
}
function safeValidationDetails(details: unknown) {
  const entries = Array.isArray(details) ? details : [details];
  const messages = entries.flatMap((entry: any) => {
    if (!entry || typeof entry !== 'object') return [];
    const field = entry.param || entry.path || entry.field;
    const message = entry.msg || entry.message;
    return typeof message === 'string' ? [`${typeof field === 'string' ? `${field}: ` : ''}${message}`] : [];
  });
  return messages.length ? messages.join('; ').slice(0, 400) : undefined;
}
export function getUserIdFromToken(token = tokenStore.get()) {
  if (!token) return undefined;
  try {
    const encoded = token.split('.')[1];
    if (!encoded) return undefined;
    const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded.length / 4) * 4, '='));
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return claims.id || claims._id || claims.userId;
  } catch { return undefined; }
}
export function getUserRoleFromToken(token = tokenStore.get()) {
  if (!token) return undefined;
  try {
    const encoded = token.split('.')[1];
    if (!encoded) return undefined;
    const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded.length / 4) * 4, '='));
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return typeof claims.role === 'string' ? claims.role : undefined;
  } catch { return undefined; }
}

async function request<T>(path: string, options: RequestInit = {}, authenticated = false, root = base): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (authenticated) {
    const token = tokenStore.get();
    if (!token) throw new ApiError('Please sign in to continue.');
    headers.set('token', token);
  }
  let response: Response;
  try { response = await fetch(`${root}${path}`, { ...options, headers }); }
  catch { throw new ApiError('The store API could not be reached. Check your connection and try again.'); }
  let payload: any;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok || payload?.status === 'error' || payload?.status === 'fail') {
    const details = payload?.errors ?? payload?.validationErrors ?? payload?.details;
    throw new ApiError(payload?.message || `The store API returned ${response.status}.`, response.status, safeValidationDetails(details));
  }
  return payload as T;
}
const get = <T,>(path: string, auth = false) => request<T>(path, {}, auth);
const post = <T,>(path: string, body: unknown, auth = false) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }, auth);
const put = <T,>(path: string, body: unknown, auth = false) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }, auth);
const del = <T,>(path: string, auth = false) => request<T>(path, { method: 'DELETE' }, auth);
const enc = (s: string) => encodeURIComponent(s);
type Envelope<T> = { data: T; results?: number; metadata?: { currentPage?: number; numberOfPages?: number; limit?: number } };
const list = <T,>(v: Envelope<T[]> | T[]) => Array.isArray(v) ? v : v.data;
const one = <T,>(v: Envelope<T> | T) => (v as Envelope<T>).data ?? v as T;

export const api = {
  products: async (params = '') => list(await get<Envelope<Product[]> | Product[]>(`/products${params ? `?${params}` : ''}`)),
  productsPage: async (params = '') => {
    const result = await get<Envelope<Product[]> | Product[]>(`/products${params ? `?${params}` : ''}`);
    return { items: list(result), metadata: Array.isArray(result) ? undefined : result.metadata, results: Array.isArray(result) ? result.length : result.results };
  },
  product: async (id: string) => one(await get<Envelope<Product> | Product>(`/products/${enc(id)}`)),
  brands: async (params = '') => list(await get<Envelope<Brand[]> | Brand[]>(`/brands${params ? `?${params}` : ''}`)),
  brand: async (id: string) => one(await get<Envelope<Brand> | Brand>(`/brands/${enc(id)}`)),
  categories: async (params = '') => list(await get<Envelope<Category[]> | Category[]>(`/categories${params ? `?${params}` : ''}`)),
  category: async (id: string) => one(await get<Envelope<Category> | Category>(`/categories/${enc(id)}`)),
  subcategories: async (categoryId?: string) => list(await get<Envelope<Category[]> | Category[]>(categoryId ? `/categories/${enc(categoryId)}/subcategories` : '/subcategories')),
  subcategory: async (id: string) => one(await get<Envelope<Category> | Category>(`/subcategories/${enc(id)}`)),
  signup: (body: { name: string; email: string; password: string; rePassword: string; phone?: string }) => post<any>('/auth/signup', body),
  signin: (body: { email: string; password: string }) => post<any>('/auth/signin', body),
  forgotPassword: (email: string) => post<any>('/auth/forgotPasswords', { email }),
  verifyResetCode: (resetCode: string) => post<any>('/auth/verifyResetCode', { resetCode }),
  resetPassword: (email: string, newPassword: string) => put<any>('/auth/resetPassword', { email, newPassword }),
  verifyToken: () => get<any>('/auth/verifyToken', true),
  changePassword: (body: { currentPassword: string; password: string; rePassword: string }) => put<any>('/users/changeMyPassword', body, true),
  updateProfile: (body: { name: string; email?: string; phone?: string }) => put<any>('/users/updateMe/', body, true),
  wishlist: async () => {
    const value = await get<Envelope<Array<Product | { productId: Product }>> | Array<Product | { productId: Product }>>('/wishlist', true);
    return list(value).map(item => 'productId' in item ? item.productId : item);
  },
  addWishlist: (productId: string) => post<any>('/wishlist', { productId }, true),
  removeWishlist: (productId: string) => del<any>(`/wishlist/${enc(productId)}`, true),
  cart: () => get<Envelope<CartData> | CartData>('/cart', true).then(one),
  addCart: (productId: string) => post<Envelope<CartData> | CartData>('/cart', { productId }, true).then(one),
  removeCart: (productId: string) => del<Envelope<CartData> | CartData>(`/cart/${enc(productId)}`, true).then(one),
  updateCartQuantity: (productId: string, count: number) => put<Envelope<CartData> | CartData>(`/cart/${enc(productId)}`, { count }, true).then(one),
  clearCart: () => del<any>('/cart', true),
  cashOrder: (cartId: string, shippingAddress: Record<string, string>) => post<any>(`/orders/${enc(cartId)}`, { shippingAddress }, true),
  onlineOrder: (cartId: string, url: string, shippingAddress: { details: string; phone: string; city: string }) => request<any>(`/orders/checkout-session/${enc(cartId)}?url=${enc(url)}`, { method: 'POST', body: JSON.stringify({ shippingAddress }) }, true),
  orders: async (userId: string) => list(await get<Envelope<Order[]> | Order[]>(`/orders/user/${enc(userId)}`, true)),
  allOrders: async () => {
    const result = await get<Envelope<Order[]> | Order[] | null>('/orders/', true);
    if (!result) throw new ApiError('The orders endpoint returned no order data.');
    return list(result);
  },
  addresses: () => get<any>('/addresses', true),
  addAddress: (body: Record<string, string>) => post<any>('/addresses', body, true),
  removeAddress: (id: string) => del<any>(`/addresses/${enc(id)}`, true),
  address: (id: string) => get<any>(`/addresses/${enc(id)}`, true),
};
export const apiBaseUrl = base;
export type { User };

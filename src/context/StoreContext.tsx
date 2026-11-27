import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, getUserIdFromToken, getUserRoleFromToken, tokenStore } from '../api';
import type { CartData, Product, User } from '../types';

type StoreValue = {
  user: User | null; setUser: (user: User | null) => void;
  cart: CartData | null; setCart: (cart: CartData | null) => void;
  wishlist: Product[]; setWishlist: (items: Product[]) => void;
  reloadUserData: () => Promise<void>;
  restoringSession: boolean; userDataError: string;
};
const Context = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartData | null>(null);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [restoringSession, setRestoringSession] = useState(Boolean(tokenStore.get()));
  const [userDataError, setUserDataError] = useState('');
  const reloadUserData = async () => {
    if (!tokenStore.get()) { setCart(null); setWishlist([]); setUserDataError(''); return; }
    const [cartResult, wishResult] = await Promise.allSettled([api.cart(), api.wishlist()]);
    if (cartResult.status === 'fulfilled') setCart(cartResult.value);
    if (wishResult.status === 'fulfilled') setWishlist(wishResult.value);
    const failures = [cartResult, wishResult].filter((result): result is PromiseRejectedResult => result.status === 'rejected');
    setUserDataError(failures.map(result => result.reason instanceof Error ? result.reason.message : 'Some account data could not be loaded.').join(' '));
  };
  useEffect(() => {
    if (!tokenStore.get()) return;
    api.verifyToken().then(result => {
      const value = result?.user || result?.data?.user || result?.data?.data?.user || (result?.data?.email ? result.data : result?.email ? result : null);
      if (value?.email) setUser({ ...value, _id: value._id || value.id || result?.userId || result?.data?.userId || getUserIdFromToken(), role: value.role || getUserRoleFromToken() });
      return reloadUserData();
    }).catch(error => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        tokenStore.clear(); setUser(null); setCart(null); setWishlist([]);
      } else {
        setUserDataError(error instanceof Error ? error.message : 'Your session could not be checked. Please retry.');
      }
    }).finally(() => setRestoringSession(false));
    // The API is checked once when the persisted token is restored.
  }, []);
  return <Context.Provider value={{ user, setUser, cart, setCart, wishlist, setWishlist, reloadUserData, restoringSession, userDataError }}>{children}</Context.Provider>;
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error('useStore must be used within StoreProvider');
  return value;
}

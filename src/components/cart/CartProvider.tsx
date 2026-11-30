"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

/**
 * Client-side cart backed by `localStorage`. Implemented as an external store
 * read via `useSyncExternalStore` so it is hydration-safe: the server snapshot
 * is always empty, and the persisted cart is loaded on the client without a
 * render-time `localStorage` read (which would otherwise mismatch).
 */

export type CartItem = {
  productId: string;
  name: string;
  unitPrice: string; // decimal string, e.g. "18.50"
  qty: number;
};

export type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: string; // decimal string
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "cavazo_cart";
const EMPTY: CartItem[] = [];

let cart: CartItem[] | undefined;
const listeners = new Set<() => void>();

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(
        (entry): entry is CartItem =>
          !!entry &&
          typeof entry === "object" &&
          typeof (entry as Record<string, unknown>).productId === "string" &&
          typeof (entry as Record<string, unknown>).name === "string" &&
          typeof (entry as Record<string, unknown>).unitPrice === "string" &&
          Number.isFinite((entry as Record<string, unknown>).qty)
      )
      .map((entry) => ({
        productId: entry.productId,
        name: entry.name,
        unitPrice: entry.unitPrice,
        qty: Math.max(1, Math.floor(entry.qty)),
      }));
  } catch {
    return [];
  }
}

function getCart(): CartItem[] {
  if (cart === undefined) {
    cart = readStoredCart();
  }
  return cart;
}

function writeCart(next: CartItem[]): void {
  cart = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures (e.g. private browsing, quota).
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): CartItem[] {
  return getCart();
}

function getServerSnapshot(): CartItem[] {
  return EMPTY;
}

function sumCents(items: CartItem[]): number {
  return items.reduce((acc, item) => {
    const cents = Math.round(Number(item.unitPrice) * 100);
    return acc + (Number.isFinite(cents) ? cents : 0) * item.qty;
  }, 0);
}

/**
 * Renders the cart subtree. The provider subscribes to the store once and
 * exposes a memoized value; consumers read it via `useCart()`.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const addItem = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    const amount = Math.max(1, Math.floor(qty));
    const current = getCart();
    const existing = current.find((i) => i.productId === item.productId);
    const next = existing
      ? current.map((i) =>
          i.productId === item.productId ? { ...i, qty: i.qty + amount } : i
        )
      : [...current, { ...item, qty: amount }];
    writeCart(next);
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    const amount = Math.floor(qty);
    const current = getCart();
    const next =
      amount <= 0
        ? current.filter((i) => i.productId !== productId)
        : current.map((i) =>
            i.productId === productId ? { ...i, qty: amount } : i
          );
    writeCart(next);
  }, []);

  const removeItem = useCallback((productId: string) => {
    writeCart(getCart().filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => {
    writeCart([]);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((acc, i) => acc + i.qty, 0);
    const subtotal = (sumCents(items) / 100).toFixed(2);
    return { items, itemCount, subtotal, addItem, setQty, removeItem, clear };
  }, [items, addItem, setQty, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}

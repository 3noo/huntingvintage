"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Product } from "@/types";

export interface CartItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  size: string;
  era: string;
  price_all: number;
  compare_at_price_all?: number | null;
  is_bundle?: boolean;
  bundle_badge?: string | null;
  image: string;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  totalAll: number;
  totalSavingsAll: number;
  isOpen: boolean;
  hydrated: boolean;
  addItem: (product: Product, openOnAdd?: boolean) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  hasItem: (productId: string) => boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const STORAGE_KEY = "hunting_vintage_bag_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate bag from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const sanitized: CartItem[] = parsed.filter(
            (entry): entry is CartItem =>
              Boolean(
                entry &&
                  typeof entry.id === "string" &&
                  typeof entry.slug === "string" &&
                  typeof entry.title === "string" &&
                  typeof entry.price_all === "number"
              )
          );
          setItems(sanitized);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist bag to localStorage after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  }, [items, hydrated]);

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [isOpen]);

  const addItem = useCallback((product: Product, openOnAdd = true) => {
    if (product.status !== "available") return;
    setItems((prev) => {
      // Every piece is strictly 1 of 1 — never duplicate
      if (prev.some((item) => item.id === product.id)) {
        return prev;
      }
      return [
        ...prev,
        {
          id: product.id,
          slug: product.slug,
          title: product.title,
          category: product.category,
          size: product.size,
          era: product.era,
          price_all: product.price_all,
          compare_at_price_all: product.compare_at_price_all ?? null,
          is_bundle: Boolean(product.is_bundle),
          bundle_badge: product.bundle_badge ?? null,
          image: product.images[0] ?? "/images/Hero.jpeg",
        },
      ];
    });
    if (openOnAdd) {
      setIsOpen(true);
    }
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const hasItem = useCallback(
    (productId: string) => items.some((item) => item.id === productId),
    [items]
  );

  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  const totalAll = useMemo(
    () => items.reduce((sum, item) => sum + item.price_all, 0),
    [items]
  );

  const totalSavingsAll = useMemo(
    () =>
      items.reduce((sum, item) => {
        if (
          typeof item.compare_at_price_all === "number" &&
          item.compare_at_price_all > item.price_all
        ) {
          return sum + (item.compare_at_price_all - item.price_all);
        }
        return sum;
      }, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.length,
      totalAll,
      totalSavingsAll,
      isOpen,
      hydrated,
      addItem,
      removeItem,
      clearCart,
      hasItem,
      openDrawer,
      closeDrawer,
    }),
    [
      items,
      totalAll,
      totalSavingsAll,
      isOpen,
      hydrated,
      addItem,
      removeItem,
      clearCart,
      hasItem,
      openDrawer,
      closeDrawer,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}

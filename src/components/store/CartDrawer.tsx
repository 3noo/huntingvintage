"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import type { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import {
  FREE_SHIPPING_THRESHOLD_ALL,
  formatPriceAll,
  getDiscountPercent,
  isOnSale,
} from "@/lib/format";

type OutfitSlot = "upper" | "lower" | "outerwear" | "accessories";

function getOutfitSlot(category: string): OutfitSlot {
  switch (category) {
    case "Bottoms":
      return "lower";
    case "Jackets":
      return "outerwear";
    case "Accessories":
      return "accessories";
    case "Tops":
    case "Shirts":
    case "Jerseys":
    default:
      return "upper";
  }
}

function getPairingLabel(
  slot: OutfitSlot,
  isComplementary: boolean,
  unlocksFreeDelivery: boolean
): string {
  const base = !isComplementary
    ? "More from the archive"
    : slot === "lower"
    ? "Pair with bottoms"
    : slot === "upper"
    ? "Pair with a top"
    : slot === "outerwear"
    ? "Add outerwear"
    : "Add accessory";
  return unlocksFreeDelivery ? `${base} · Free Delivery` : base;
}

interface RecommendedPiece {
  product: Product;
  reason: string;
}

export function CartDrawer() {
  const {
    items,
    totalAll,
    totalSavingsAll,
    isOpen,
    closeDrawer,
    addItem,
    removeItem,
  } = useCart();

  const [catalog, setCatalog] = useState<Product[]>([]);
  const [loadedCatalog, setLoadedCatalog] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeDrawer]);

  // Load available pieces once for the "Complete the Fit" 1-of-1 upsell
  useEffect(() => {
    if (!isOpen || loadedCatalog) return;
    let active = true;
    fetch("/api/products?status=available")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.products)) {
          setCatalog(data.products as Product[]);
          setLoadedCatalog(true);
        }
      })
      .catch(() => {
        // Non-blocking upsell fetch
      });
    return () => {
      active = false;
    };
  }, [isOpen, loadedCatalog]);

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_ALL - totalAll
  );
  const freeShippingProgress = Math.min(
    100,
    Math.round((totalAll / FREE_SHIPPING_THRESHOLD_ALL) * 100)
  );
  const freeShippingUnlocked =
    items.length > 0 && remainingForFreeShipping === 0;

  // Pick up to 2 complementary 1-of-1 pieces by outfit slot + Free Delivery threshold
  const upsellPieces = useMemo<RecommendedPiece[]>(() => {
    if (catalog.length === 0 || items.length === 0) return [];
    const inBagIds = new Set(items.map((item) => item.id));
    const candidates = catalog.filter(
      (p) => p.status === "available" && !inBagIds.has(p.id)
    );
    if (candidates.length === 0) return [];

    const bagSlots = new Set<OutfitSlot>(
      items.map((item) => getOutfitSlot(item.category))
    );
    const hasUpper = bagSlots.has("upper");
    const hasLower = bagSlots.has("lower");
    const hasOuterwear = bagSlots.has("outerwear");
    const hasAccessories = bagSlots.has("accessories");

    let slotOrder: OutfitSlot[];
    if (hasUpper && !hasLower) {
      slotOrder = ["lower", "outerwear", "accessories", "upper"];
    } else if (hasLower && !hasUpper) {
      slotOrder = ["upper", "outerwear", "accessories", "lower"];
    } else if (hasOuterwear && (!hasLower || !hasUpper)) {
      slotOrder = ["lower", "upper", "accessories", "outerwear"];
    } else if (hasAccessories && !hasUpper && !hasLower && !hasOuterwear) {
      slotOrder = ["upper", "lower", "outerwear", "accessories"];
    } else {
      slotOrder = ["outerwear", "accessories", "lower", "upper"];
    }

    const missingSlots = slotOrder.filter((slot) => !bagSlots.has(slot));

    const getPriority = (slot: OutfitSlot): number => {
      const missingIdx = missingSlots.indexOf(slot);
      if (missingIdx !== -1) return missingIdx;
      return 100 + slotOrder.indexOf(slot);
    };

    const sorted = [...candidates].sort((a, b) => {
      const slotA = getOutfitSlot(a.category);
      const slotB = getOutfitSlot(b.category);
      const prioDiff = getPriority(slotA) - getPriority(slotB);
      if (prioDiff !== 0) return prioDiff;

      if (remainingForFreeShipping > 0) {
        const aUnlocks = a.price_all >= remainingForFreeShipping;
        const bUnlocks = b.price_all >= remainingForFreeShipping;
        if (aUnlocks !== bUnlocks) return aUnlocks ? -1 : 1;

        if (aUnlocks && bUnlocks) {
          const gapA = a.price_all - remainingForFreeShipping;
          const gapB = b.price_all - remainingForFreeShipping;
          if (gapA !== gapB) return gapA - gapB;
        } else {
          // Neither unlocks alone — prefer the higher-value piece that gets closer
          if (b.price_all !== a.price_all) return b.price_all - a.price_all;
        }
      }

      const saleDiff = Number(isOnSale(b)) - Number(isOnSale(a));
      if (saleDiff !== 0) return saleDiff;

      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

    return sorted.slice(0, 2).map((product) => {
      const slot = getOutfitSlot(product.category);
      const isComplementary = !bagSlots.has(slot);
      const unlocksFreeDelivery =
        remainingForFreeShipping > 0 &&
        product.price_all >= remainingForFreeShipping;
      return {
        product,
        reason: getPairingLabel(slot, isComplementary, unlocksFreeDelivery),
      };
    });
  }, [catalog, items, remainingForFreeShipping]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#141311]/45 backdrop-blur-[2px] transition-opacity duration-200"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Slide-Over Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline bg-canvas text-ink shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline px-6 py-5">
          <div>
            <h2 className="font-serif text-[1.5rem] font-medium leading-none text-ink">
              Your Bag
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {items.length === 0
                ? "No pieces selected yet"
                : `${items.length} one-of-one ${items.length === 1 ? "piece" : "pieces"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-card text-ink transition-colors duration-150 hover:border-[#141311]/40"
            aria-label="Close bag"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        {items.length > 0 && (
          <div className="border-b border-hairline bg-card px-6 py-3.5">
            <div className="flex items-center gap-2 text-sm">
              {freeShippingUnlocked ? (
                <>
                  <Check
                    className="h-4 w-4 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-forest">
                    Free Delivery across Albania unlocked
                  </span>
                </>
              ) : (
                <>
                  <Truck
                    className="h-4 w-4 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                  <span className="text-ink-muted">
                    Add{" "}
                    <strong className="font-semibold tabular-nums text-ink">
                      {formatPriceAll(remainingForFreeShipping)}
                    </strong>{" "}
                    more for Free Delivery across Albania
                  </span>
                </>
              )}
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full bg-forest transition-[width] duration-300 ease-out"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items List + Complete the Fit Upsell */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink-muted">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-4 font-serif text-xl text-ink">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-ink-muted">
                Every Hunting Vintage garment is a single 1-of-1 find. Once it
                is reserved, there is no restock.
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
              >
                <span>Browse the Archive</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div>
              <ul className="divide-y divide-hairline">
                {items.map((item) => {
                  const discountPct = getDiscountPercent(
                    item.price_all,
                    item.compare_at_price_all
                  );
                  return (
                    <li key={item.id} className="flex gap-4 py-5 first:pt-0">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="h-24 w-20 shrink-0 overflow-hidden bg-surface"
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={closeDrawer}
                              className="font-serif text-base font-medium leading-snug text-ink hover:text-forest"
                            >
                              {item.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="shrink-0 p-1 text-ink-muted transition-colors duration-150 hover:text-status-sold"
                              aria-label={`Remove ${item.title}`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                          <p className="mt-1 text-sm text-ink-muted">
                            Size {item.size} · {item.era} · Qty 1 (1 of 1)
                          </p>
                          {item.is_bundle && (
                            <span className="mt-1.5 inline-block bg-forest px-2 py-0.5 text-xs font-medium text-card">
                              {item.bundle_badge || "1 + 1 Free"}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-base font-semibold tabular-nums text-ink">
                            {formatPriceAll(item.price_all)}
                          </span>
                          {discountPct !== null &&
                            item.compare_at_price_all && (
                              <span className="text-sm tabular-nums text-ink-muted line-through">
                                {formatPriceAll(item.compare_at_price_all)}
                              </span>
                            )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Complete the Fit 1-of-1 Upsell */}
              {upsellPieces.length > 0 && (
                <div className="mt-8 border-t border-hairline pt-6">
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-serif text-lg font-medium text-ink">
                      Complete the fit
                    </h3>
                    <span className="text-sm text-ink-muted">
                      1-of-1 archive picks
                    </span>
                  </div>
                  <ul className="mt-4 space-y-3">
                    {upsellPieces.map(({ product: piece, reason }) => {
                      const pieceDiscount = getDiscountPercent(
                        piece.price_all,
                        piece.compare_at_price_all
                      );
                      return (
                        <li
                          key={piece.id}
                          className="flex items-center gap-3 border border-hairline bg-card p-2.5"
                        >
                          <Link
                            href={`/product/${piece.slug}`}
                            onClick={closeDrawer}
                            className="h-16 w-14 shrink-0 overflow-hidden bg-surface"
                          >
                            <img
                              src={piece.images[0] ?? "/images/Hero.jpeg"}
                              alt={piece.title}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-forest">
                              {reason}
                            </p>
                            <Link
                              href={`/product/${piece.slug}`}
                              onClick={closeDrawer}
                              className="mt-0.5 block truncate font-serif text-sm font-medium text-ink hover:text-forest"
                            >
                              {piece.title}
                            </Link>
                            <p className="text-xs text-ink-muted">
                              Size {piece.size}
                              {piece.is_bundle
                                ? ` · ${piece.bundle_badge || "1 + 1 Free"}`
                                : ""}
                            </p>
                            <div className="mt-1 flex items-baseline gap-1.5">
                              <span className="text-sm font-semibold tabular-nums text-ink">
                                {formatPriceAll(piece.price_all)}
                              </span>
                              {pieceDiscount !== null &&
                                piece.compare_at_price_all && (
                                  <span className="text-xs tabular-nums text-ink-muted line-through">
                                    {formatPriceAll(piece.compare_at_price_all)}
                                  </span>
                                )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => addItem(piece, false)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ink px-3 py-1.5 text-sm font-medium text-ink transition-[background-color,color] duration-150 hover:bg-ink hover:text-card"
                            aria-label={`Add ${piece.title} to bag`}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Summary */}
        {items.length > 0 && (
          <div className="border-t border-hairline bg-card px-6 py-5">
            {totalSavingsAll > 0 && (
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span className="text-forest">Total savings</span>
                <span className="font-semibold tabular-nums text-forest">
                  -{formatPriceAll(totalSavingsAll)}
                </span>
              </div>
            )}
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-ink-muted">
                Subtotal (Cash on Delivery)
              </span>
              <span className="text-base font-semibold tabular-nums text-ink">
                {formatPriceAll(totalAll)}
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              No online card required. We confirm your order via WhatsApp before
              dispatch.
            </p>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

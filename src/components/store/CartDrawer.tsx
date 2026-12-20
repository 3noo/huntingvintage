"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import type { Product } from "@/types";
import { useCart } from "@/context/CartContext";
import {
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
  isComplementary: boolean
): string {
  if (!isComplementary) return "More from the archive";
  if (slot === "lower") return "Pair with bottoms";
  if (slot === "upper") return "Pair with a top";
  if (slot === "outerwear") return "Add outerwear";
  return "Add accessory";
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
  const [openCycle, setOpenCycle] = useState(0);
  const prevOpenRef = useRef(false);

  // Increment openCycle on each false -> true transition so items glide in fresh on open
  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setOpenCycle((c) => c + 1);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeDrawer]);

  // Load available pieces once for the "Complete the fit" suggestions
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

  // Pick up to 2 complementary pieces by outfit slot (discounted first, then newest)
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

      const saleDiff = Number(isOnSale(b)) - Number(isOnSale(a));
      if (saleDiff !== 0) return saleDiff;

      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

    return sorted.slice(0, 2).map((product) => {
      const slot = getOutfitSlot(product.category);
      const isComplementary = !bagSlots.has(slot);
      return {
        product,
        reason: getPairingLabel(slot, isComplementary),
      };
    });
  }, [catalog, items]);

  // Base delay for "Complete the fit" cards right after bag line items finish gliding in
  const upsellBaseDelayMs = Math.min(items.length, 4) * 45 + 110;

  return (
    <div
      className={[
        "fixed inset-0 z-50 flex justify-end transition-[visibility] duration-[450ms]",
        isOpen
          ? "visible pointer-events-auto"
          : "invisible pointer-events-none",
      ].join(" ")}
      role="dialog"
      aria-modal={isOpen}
      aria-hidden={!isOpen}
      aria-label="Shopping bag"
    >
      {/* Smooth Editorial Backdrop */}
      <div
        className={[
          "fixed inset-0 bg-[#141311]/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
          isOpen ? "opacity-100" : "opacity-0",
        ].join(" ")}
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Silky Slide-Over Quiet-Luxury Panel */}
      <aside
        className={[
          "relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-hairline bg-canvas text-ink shadow-2xl",
          "transform-gpu transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          isOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Architectural Header */}
        <div className="flex items-start justify-between border-b border-hairline px-6 py-5 sm:px-7 sm:py-6">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
              Shopping Bag
            </p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <h2 className="font-serif text-[1.6rem] font-normal leading-none tracking-[-0.02em] text-ink">
                Your Bag
              </h2>
              <span className="text-sm tabular-nums text-ink-muted">
                ({items.length})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex h-9 w-9 items-center justify-center border border-hairline bg-card text-ink transition-[border-color,background-color,transform] duration-200 ease-out hover:border-ink hover:bg-surface active:scale-95"
            aria-label="Close bag"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Items + Complete the Fit */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-7">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center border border-hairline bg-card text-ink-muted">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-5 font-serif text-xl font-normal text-ink">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-ink-muted">
                Browse the archive to add curated vintage pieces to your bag.
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="group mt-7 inline-flex items-center gap-2.5 bg-forest px-7 py-3.5 text-sm font-medium tracking-[0.03em] text-card transition-colors duration-200 hover:bg-forest-hover"
              >
                <span>Browse the Archive</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : (
            <div>
              <ul className="divide-y divide-hairline">
                {items.map((item, idx) => {
                  const discountPct = getDiscountPercent(
                    item.price_all,
                    item.compare_at_price_all
                  );
                  return (
                    <li
                      key={`${openCycle}-${item.id}`}
                      style={{ animationDelay: `${70 + idx * 45}ms` }}
                      className={[
                        "group flex gap-4 py-5 first:pt-0",
                        isOpen ? "animate-drawer-item" : "",
                      ].join(" ")}
                    >
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="h-28 w-[88px] shrink-0 overflow-hidden bg-surface"
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={closeDrawer}
                              className="font-serif text-[15px] font-medium leading-snug text-ink transition-colors duration-150 hover:text-forest"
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
                          <p className="mt-1 text-xs text-ink-muted">
                            Size {item.size} · {item.era}
                          </p>
                          {item.is_bundle && (
                            <span className="mt-1.5 inline-block bg-forest px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-card">
                              {item.bundle_badge || "1 + 1 Free"}
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-2">
                          <span className="text-sm font-semibold tabular-nums text-ink">
                            {formatPriceAll(item.price_all)}
                          </span>
                          {discountPct !== null &&
                            item.compare_at_price_all && (
                              <span className="text-xs tabular-nums text-ink-muted line-through">
                                {formatPriceAll(item.compare_at_price_all)}
                              </span>
                            )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Complete the Fit — Quiet-Luxury Complementary Pairings */}
              {upsellPieces.length > 0 && (
                <div className="mt-8 border-t border-hairline pt-6">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink">
                      Complete the fit
                    </h3>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                      Archive picks
                    </span>
                  </div>
                  <ul className="mt-4 space-y-3">
                    {upsellPieces.map(({ product: piece, reason }, idx) => {
                      const pieceDiscount = getDiscountPercent(
                        piece.price_all,
                        piece.compare_at_price_all
                      );
                      return (
                        <li
                          key={`${openCycle}-${piece.id}`}
                          style={{
                            animationDelay: `${upsellBaseDelayMs + idx * 70}ms`,
                          }}
                          className={[
                            "group flex items-center gap-3.5 border border-hairline bg-card p-3 transition-[border-color] duration-200 hover:border-[#141311]/35",
                            isOpen ? "animate-drawer-card" : "",
                          ].join(" ")}
                        >
                          <Link
                            href={`/product/${piece.slug}`}
                            onClick={closeDrawer}
                            className="h-[72px] w-[58px] shrink-0 overflow-hidden bg-surface"
                          >
                            <img
                              src={piece.images[0] ?? "/images/Hero.jpeg"}
                              alt={piece.title}
                              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[10px] font-medium uppercase tracking-[0.12em] text-forest">
                              {reason}
                            </p>
                            <Link
                              href={`/product/${piece.slug}`}
                              onClick={closeDrawer}
                              className="mt-0.5 block truncate font-serif text-sm font-medium text-ink transition-colors duration-150 hover:text-forest"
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
                            className="inline-flex shrink-0 items-center gap-1 border border-ink px-3 py-1.5 text-xs font-medium tracking-[0.04em] text-ink transition-[background-color,color,transform] duration-200 ease-out hover:bg-ink hover:text-card active:scale-[0.97]"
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

        {/* Architectural Summary Footer */}
        {items.length > 0 && (
          <div className="border-t border-hairline bg-card px-6 py-5 sm:px-7 sm:py-6">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
              Summary
            </p>
            {totalSavingsAll > 0 && (
              <div className="mt-3 flex items-baseline justify-between text-sm">
                <span className="text-forest">Total savings</span>
                <span className="font-semibold tabular-nums text-forest">
                  -{formatPriceAll(totalSavingsAll)}
                </span>
              </div>
            )}
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-sm text-ink-muted">
                Subtotal (Cash on Delivery)
              </span>
              <span className="text-lg font-semibold tabular-nums text-ink">
                {formatPriceAll(totalAll)}
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              Delivery: 200 Lekë Tiranë · 300 Lekë other cities (added at
              checkout)
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              No online card required. We confirm your order via WhatsApp before
              dispatch.
            </p>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="group mt-5 flex w-full items-center justify-center gap-2.5 bg-forest px-6 py-4 text-sm font-medium tracking-[0.04em] text-card transition-[background-color,transform] duration-200 ease-out hover:bg-forest-hover active:scale-[0.99]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

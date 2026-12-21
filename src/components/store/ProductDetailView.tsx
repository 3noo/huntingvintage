"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  Package,
  ShoppingBag,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import type { Product } from "@/types";
import { formatPriceAll, getDiscountPercent } from "@/lib/format";
import { useCart } from "@/context/CartContext";

interface ProductDetailViewProps {
  product: Product;
}

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const router = useRouter();
  const { addItem, hasItem, openDrawer } = useCart();

  const images =
    product.images.length > 0 ? product.images : ["/images/Hero.jpeg"];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const isAvailable = product.status === "available";
  const isReserved = product.status === "reserved";
  const isSold = product.status === "sold";
  const inBag = hasItem(product.id);

  const discountPct = getDiscountPercent(
    product.price_all,
    product.compare_at_price_all
  );
  const savingsAll =
    discountPct !== null && product.compare_at_price_all
      ? product.compare_at_price_all - product.price_all
      : 0;
  const bundleLabel = product.is_bundle
    ? product.bundle_badge || "1 + 1 Free"
    : null;
  const bundleItems =
    product.is_bundle &&
    Array.isArray(product.bundle_items) &&
    product.bundle_items.length > 0
      ? product.bundle_items
      : null;

  const activeImage = images[activeIndex] ?? images[0];
  const hasMultiple = images.length > 1;
  const formattedCounter = `${String(activeIndex + 1).padStart(2, "0")} / ${String(
    images.length
  ).padStart(2, "0")}`;

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchLastRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);

  const goPrev = useCallback(() => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  const goNext = useCallback(() => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultiple || e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    touchLastRef.current = { x: touch.clientX, y: touch.clientY };
    swipedRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchLastRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const start = touchStartRef.current;
    const endTouch = e.changedTouches[0];
    const end = endTouch
      ? { x: endTouch.clientX, y: endTouch.clientY }
      : touchLastRef.current;
    touchStartRef.current = null;
    touchLastRef.current = null;
    if (!end) return;

    const dx = end.x - start.x;
    const dy = end.y - start.y;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swipedRef.current = true;
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
      window.setTimeout(() => {
        swipedRef.current = false;
      }, 300);
    }
  };

  // Escape key & body scroll lock for Lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen]);

  // ArrowLeft / ArrowRight keyboard navigation (page & lightbox)
  useEffect(() => {
    if (!hasMultiple) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasMultiple, goPrev, goNext]);

  const handleOrderNow = () => {
    if (!isAvailable) return;
    if (!inBag) {
      addItem(product, false);
    }
    router.push("/checkout");
  };

  const handleAddToBag = () => {
    if (!isAvailable) return;
    if (inBag) {
      openDrawer();
    } else {
      addItem(product, true);
    }
  };

  const specs = [
    { label: "Size", value: product.size },
    { label: "Era", value: product.era },
    { label: "Brand", value: product.brand || "Vintage" },
    { label: "Condition", value: product.condition },
    {
      label: "Measurements",
      value: product.measurements || "Measured flat upon request",
    },
    {
      label: "Availability",
      value: product.is_bundle ? "Single 2-piece drop" : "Single piece",
    },
  ];

  return (
    <div>
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-2.5 flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-ink-muted lg:mb-7 lg:text-xs"
      >
        <Link href="/shop" className="transition-colors hover:text-ink">
          Shop
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/shop?category=${encodeURIComponent(product.category)}`}
          className="transition-colors hover:text-ink"
        >
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-14">
        {/* Left: Studio Photo Gallery */}
        <div className="lg:col-span-7">
          <div
            className="relative aspect-[4/4.2] max-h-[54svh] w-full cursor-zoom-in touch-pan-y select-none overflow-hidden rounded-none bg-surface sm:max-h-[58svh] lg:aspect-[4/5] lg:max-h-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onClick={() => {
              if (swipedRef.current) return;
              setLightboxOpen(true);
            }}
          >
            <img
              key={activeImage}
              src={activeImage}
              alt={`${product.title} studio photo ${activeIndex + 1}`}
              draggable={false}
              className={[
                "animate-gallery-fade h-full w-full object-cover",
                !isAvailable ? "opacity-80" : "",
              ].join(" ")}
            />

            {/* On-Image Prev / Next Navigation Arrows */}
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-none border border-[#141311]/15 bg-[#FAF8F4]/85 text-ink backdrop-blur-sm transition-[background-color,border-color,transform] duration-200 ease-out hover:border-[#141311]/40 hover:bg-card active:scale-95 sm:left-3.5 sm:h-10 sm:w-10"
                  aria-label="Previous photo"
                >
                  <ChevronLeft
                    className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-none border border-[#141311]/15 bg-[#FAF8F4]/85 text-ink backdrop-blur-sm transition-[background-color,border-color,transform] duration-200 ease-out hover:border-[#141311]/40 hover:bg-card active:scale-95 sm:right-3.5 sm:h-10 sm:w-10"
                  aria-label="Next photo"
                >
                  <ChevronRight
                    className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                    aria-hidden="true"
                  />
                </button>
              </>
            )}

            {/* Editorial Photo Counter when gallery has 2+ images */}
            {hasMultiple && (
              <span
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-4 left-4 z-10 bg-[#FAF8F4]/90 px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] tabular-nums text-ink backdrop-blur-sm"
              >
                {formattedCounter}
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-none border border-hairline bg-[#FAF8F4]/90 px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink backdrop-blur-sm transition-colors duration-150 hover:border-ink hover:bg-card"
              aria-label="Zoom product photograph"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inspect</span>
            </button>

            {/* Razor-Thin Segmented Hairline Indicator */}
            {hasMultiple && (
              <div
                className="absolute inset-x-0 bottom-0 z-10 flex gap-[2px]"
                role="tablist"
                aria-label="Product photographs"
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((_, idx) => {
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={`indicator-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-label={`View photograph ${idx + 1} of ${images.length}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex(idx);
                      }}
                      className="group flex-1 pt-2 pb-0 focus-visible:outline-none"
                    >
                      <span
                        className={[
                          "block h-[2px] w-full transition-[background-color,opacity] duration-200 ease-out",
                          isSelected
                            ? "bg-ink"
                            : "bg-[#141311]/25 group-hover:bg-[#141311]/55",
                        ].join(" ")}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3.5 hidden grid-cols-4 gap-3 sm:grid-cols-5 lg:grid">
              {images.map((src, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={[
                      "aspect-[4/5] overflow-hidden rounded-none bg-surface transition-[opacity,border-color] duration-200",
                      isSelected
                        ? "border border-ink opacity-100"
                        : "border border-transparent opacity-60 hover:opacity-100",
                    ].join(" ")}
                    aria-label={`View photograph ${idx + 1}`}
                    aria-current={isSelected ? "true" : undefined}
                  >
                    <img
                      src={src}
                      alt={`${product.title} view ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Sticky Architectural Purchase & Spec Panel */}
        <div className="lg:col-span-5">
          <div className="flex flex-col lg:sticky lg:top-24">
            <div className="order-1">
              {/* Semantic Status & Offer Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {isReserved && (
                  <span className="inline-block bg-status-reserved-bg px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-status-reserved">
                    Reserved · Rezervuar
                  </span>
                )}
                {isSold && (
                  <span className="inline-block bg-status-sold-bg px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-status-sold">
                    Sold · E Shitur
                  </span>
                )}
                {isAvailable && bundleLabel && (
                  <span className="inline-block bg-forest px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-card">
                    {bundleLabel}
                  </span>
                )}
                {isAvailable && discountPct !== null && (
                  <span className="inline-block bg-[#8B2E24] px-2.5 py-1 text-[11px] font-medium tabular-nums tracking-[0.06em] text-card">
                    -{discountPct}%
                  </span>
                )}
                {isAvailable && !bundleLabel && discountPct === null && (
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-forest">
                    Single piece available
                  </p>
                )}
              </div>

              <h1 className="mt-1.5 font-serif text-[1.55rem] font-normal leading-[1.12] tracking-[-0.025em] text-ink sm:text-[1.8rem] lg:mt-3 lg:text-[2.5rem] lg:leading-[1.08]">
                {product.title}
              </h1>

              {/* Pricing Row */}
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 lg:mt-4 lg:gap-x-3 lg:gap-y-1">
                <p
                  className={[
                    "text-[1.35rem] font-semibold tabular-nums lg:text-[1.6rem]",
                    isSold ? "text-ink-muted line-through" : "text-ink",
                  ].join(" ")}
                >
                  {formatPriceAll(product.price_all)}
                </p>

                {discountPct !== null &&
                  product.compare_at_price_all &&
                  !isSold && (
                    <>
                      <span className="text-sm tabular-nums text-ink-muted line-through lg:text-base">
                        {formatPriceAll(product.compare_at_price_all)}
                      </span>
                      <span className="text-xs font-medium tabular-nums text-forest lg:text-sm">
                        Save {formatPriceAll(savingsAll)}
                      </span>
                    </>
                  )}
              </div>

              {/* Mobile Above-the-Fold Archival Meta (Size · Era · Condition) */}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] uppercase tracking-[0.12em] text-ink-muted lg:hidden">
                <span>Size {product.size}</span>
                <span aria-hidden="true">·</span>
                <span>{product.era}</span>
                {product.condition && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{product.condition}</span>
                  </>
                )}
              </div>

              {/* Subtle availability line for bundle / discounted items (desktop) */}
              {isAvailable && (bundleLabel || discountPct !== null) && (
                <p className="mt-2 hidden text-xs uppercase tracking-[0.12em] text-ink-muted lg:block">
                  Single piece available
                </p>
              )}
            </div>

            <div className="order-3 lg:order-2">
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-ink-muted">
                {product.description}
              </p>

              {/* Structured 2-Piece Bundle Breakdown */}
              {bundleItems && (
                <div className="mt-6 rounded-none border border-hairline bg-card p-5">
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
                    <Package
                      className="h-4 w-4 text-forest"
                      aria-hidden="true"
                    />
                    <span>Included in This 2-Piece Drop</span>
                  </div>
                  <ul className="mt-4 divide-y divide-hairline">
                    {bundleItems.map((piece, idx) => (
                      <li
                        key={`${piece.title}-${idx}`}
                        className="py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-medium text-ink">
                            Piece {idx + 1}: {piece.title}
                          </p>
                          <span className="shrink-0 text-xs uppercase tracking-[0.1em] text-ink-muted">
                            Size {piece.size}
                          </span>
                        </div>
                        {piece.note && (
                          <p className="mt-1.5 inline-block bg-[#E4EDE7] px-2.5 py-0.5 text-xs font-medium text-forest">
                            {piece.note}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Primary & Secondary Architectural Purchase Actions */}
            <div className="order-2 mt-4 space-y-2.5 lg:order-3 lg:mt-8 lg:space-y-3">
              {isAvailable ? (
                <>
                  <button
                    type="button"
                    onClick={handleOrderNow}
                    className="group flex w-full items-center justify-center gap-2.5 rounded-none bg-forest px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-card transition-[background-color,transform] duration-200 ease-out hover:bg-forest-hover active:scale-[0.99] lg:py-4"
                  >
                    <span>Order Now (Cash on Delivery)</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="flex w-full items-center justify-center gap-2 rounded-none border border-ink bg-transparent px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-ink transition-[background-color,color,transform] duration-200 ease-out hover:bg-ink hover:text-card active:scale-[0.99] lg:py-3.5"
                  >
                    {inBag ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>In your bag · View bag</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        <span>Add to Bag</span>
                      </>
                    )}
                  </button>
                </>
              ) : (
                <div className="rounded-none border border-hairline bg-card p-5">
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-none bg-surface px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-ink-muted"
                  >
                    {isReserved
                      ? "Currently Reserved (Rezervuar)"
                      : "Sold Out (E Shitur)"}
                  </button>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {isReserved
                      ? "Another shopper has placed a pending Cash on Delivery order for this piece. If their order is cancelled, it returns to the shop."
                      : "This vintage piece has been sold. Explore the shop for similar finds."}
                  </p>
                </div>
              )}
            </div>

            {/* Compact 3-Item Trust Strip */}
            <div className="order-4 mt-6 grid grid-cols-1 gap-4 border-t border-hairline pt-6 sm:grid-cols-3">
              <div className="flex items-start gap-2.5 sm:flex-col sm:gap-1.5">
                <Truck
                  className="mt-0.5 h-4 w-4 shrink-0 text-forest sm:mt-0"
                  aria-hidden="true"
                />
                <div className="leading-snug">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-ink">
                    Cash on Delivery
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Pagesë në dorëzim
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 sm:flex-col sm:gap-1.5">
                <MessageCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-forest sm:mt-0"
                  aria-hidden="true"
                />
                <div className="leading-snug">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-ink">
                    WhatsApp Confirm
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Before dispatch
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 sm:flex-col sm:gap-1.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-forest sm:mt-0"
                  aria-hidden="true"
                />
                <div className="leading-snug">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-ink">
                    24–48h Delivery
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Across Albania
                  </p>
                </div>
              </div>
            </div>

            {/* Archival Specifications Table */}
            <dl className="order-5 mt-8 divide-y divide-hairline border-y border-hairline">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="grid grid-cols-3 gap-4 py-3.5 text-sm"
                >
                  <dt className="text-xs uppercase tracking-[0.1em] text-ink-muted">
                    {spec.label}
                  </dt>
                  <dd className="col-span-2 font-medium text-ink">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Smooth Lightbox Modal (Always Mounted for Fade/Scale Entrance & Exit) */}
      <div
        className={[
          "fixed inset-0 z-50 flex touch-pan-y select-none items-center justify-center p-4 transition-[visibility] duration-300",
          lightboxOpen
            ? "visible pointer-events-auto"
            : "invisible pointer-events-none",
        ].join(" ")}
        role="dialog"
        aria-modal={lightboxOpen}
        aria-hidden={!lightboxOpen}
        aria-label="Full size photograph"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={() => {
          if (swipedRef.current) return;
          setLightboxOpen(false);
        }}
      >
        <div
          className={[
            "fixed inset-0 bg-[#141311]/85 backdrop-blur-sm transition-opacity duration-300 ease-out",
            lightboxOpen ? "opacity-100" : "opacity-0",
          ].join(" ")}
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(false);
          }}
          className={[
            "absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-none border border-[#FAF8F4]/30 bg-card text-ink transition-[opacity,background-color] duration-200 hover:bg-surface sm:right-5 sm:top-5",
            lightboxOpen ? "opacity-100" : "opacity-0",
          ].join(" ")}
          aria-label="Close photograph zoom"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              className={[
                "absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-none border border-[#141311]/15 bg-[#FAF8F4]/90 text-ink backdrop-blur-sm transition-[opacity,background-color,transform] duration-200 ease-out hover:bg-card active:scale-95 sm:left-6 sm:h-11 sm:w-11",
                lightboxOpen ? "opacity-100" : "opacity-0",
              ].join(" ")}
              aria-label="Previous photo in lightbox"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              className={[
                "absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-none border border-[#141311]/15 bg-[#FAF8F4]/90 text-ink backdrop-blur-sm transition-[opacity,background-color,transform] duration-200 ease-out hover:bg-card active:scale-95 sm:right-6 sm:h-11 sm:w-11",
                lightboxOpen ? "opacity-100" : "opacity-0",
              ].join(" ")}
              aria-label="Next photo in lightbox"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <span
              onClick={(e) => e.stopPropagation()}
              className={[
                "absolute bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-none border border-[#141311]/15 bg-[#FAF8F4]/90 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] tabular-nums text-ink backdrop-blur-sm transition-opacity duration-200",
                lightboxOpen ? "opacity-100" : "opacity-0",
              ].join(" ")}
            >
              {formattedCounter}
            </span>
          </>
        )}

        <img
          src={activeImage}
          alt={`${product.title} studio photo ${activeIndex + 1}`}
          draggable={false}
          className={[
            "relative z-10 max-h-[82vh] max-w-[88vw] object-contain transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-[82vw]",
            lightboxOpen ? "scale-100 opacity-100" : "scale-[0.96] opacity-0",
          ].join(" ")}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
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
    { label: "Brand", value: product.brand || "Vintage Archive" },
    { label: "Condition", value: product.condition },
    {
      label: "Measurements",
      value: product.measurements || "Measured flat upon request",
    },
    {
      label: "Availability",
      value: product.is_bundle
        ? "Only 1 duo drop (1 of 1)"
        : "Only 1 piece (1 of 1)",
    },
  ];

  return (
    <div>
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-8 flex items-center gap-2 text-sm text-ink-muted"
      >
        <Link href="/shop" className="hover:text-ink">
          Shop
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/shop?category=${encodeURIComponent(product.category)}`}
          className="hover:text-ink"
        >
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left: Studio Photo Gallery */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
            <img
              src={activeImage}
              alt={`${product.title} studio photo ${activeIndex + 1}`}
              className={[
                "h-full w-full object-cover",
                !isAvailable ? "opacity-80" : "",
              ].join(" ")}
            />

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F4]/90 px-3.5 py-2 text-sm font-medium text-ink backdrop-blur-sm transition-colors duration-150 hover:bg-card"
              aria-label="Zoom product photograph"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
              <span>Inspect photo</span>
            </button>
          </div>

          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
              {images.map((src, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={[
                      "aspect-[4/5] overflow-hidden bg-surface transition-opacity duration-150",
                      isSelected
                        ? "ring-2 ring-forest ring-offset-2 ring-offset-canvas"
                        : "opacity-70 hover:opacity-100",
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

        {/* Right: Sticky Purchase & Spec Panel */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            {/* Semantic Status & Offer Badges */}
            <div className="flex flex-wrap items-center gap-2">
              {isReserved && (
                <span className="inline-block bg-status-reserved-bg px-3 py-1.5 text-sm font-medium text-status-reserved">
                  Reserved · Rezervuar
                </span>
              )}
              {isSold && (
                <span className="inline-block bg-status-sold-bg px-3 py-1.5 text-sm font-medium text-status-sold">
                  Sold · E Shitur
                </span>
              )}
              {isAvailable && bundleLabel && (
                <span className="inline-block bg-forest px-3 py-1 text-sm font-medium text-card">
                  {bundleLabel}
                </span>
              )}
              {isAvailable && discountPct !== null && (
                <span className="inline-block bg-[#8B2E24] px-3 py-1 text-sm font-medium tabular-nums text-card">
                  -{discountPct}%
                </span>
              )}
              {isAvailable && !bundleLabel && discountPct === null && (
                <p className="text-sm font-medium text-forest">
                  Only 1 piece available · 1 of 1
                </p>
              )}
            </div>

            <h1 className="mt-3 font-serif text-[2rem] font-normal leading-[1.08] tracking-[-0.025em] text-ink md:text-[2.5rem]">
              {product.title}
            </h1>

            {/* Pricing Row */}
            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p
                className={[
                  "text-[1.6rem] font-semibold tabular-nums",
                  isSold ? "text-ink-muted line-through" : "text-ink",
                ].join(" ")}
              >
                {formatPriceAll(product.price_all)}
              </p>

              {discountPct !== null &&
                product.compare_at_price_all &&
                !isSold && (
                  <>
                    <span className="text-base tabular-nums text-ink-muted line-through">
                      {formatPriceAll(product.compare_at_price_all)}
                    </span>
                    <span className="text-sm font-medium tabular-nums text-forest">
                      Save {formatPriceAll(savingsAll)}
                    </span>
                  </>
                )}
            </div>

            {/* Scarcity indicator */}
            {isAvailable && (
              <p className="mt-2.5 text-sm font-medium text-ink-muted">
                Only 1 in the world — once reserved, it&apos;s gone
              </p>
            )}

            <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-ink-muted">
              {product.description}
            </p>

            {/* Structured 2-Piece Bundle Breakdown */}
            {bundleItems && (
              <div className="mt-6 border border-hairline bg-card p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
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
                        <span className="shrink-0 text-sm font-medium text-ink-muted">
                          Size {piece.size}
                        </span>
                      </div>
                      {piece.note && (
                        <p className="mt-1.5 inline-block bg-[#E4EDE7] px-2.5 py-0.5 text-sm font-medium text-forest">
                          {piece.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Primary & Secondary Purchase Actions */}
            <div className="mt-8 space-y-3">
              {isAvailable ? (
                <>
                  <button
                    type="button"
                    onClick={handleOrderNow}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-4 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
                  >
                    <span>Order Now (Cash on Delivery)</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-ink bg-transparent px-6 py-3.5 text-base font-medium text-ink transition-[background-color,color] duration-150 hover:bg-ink hover:text-card"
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
                <div className="border border-hairline bg-card p-5">
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-full bg-surface px-6 py-3.5 text-base font-medium text-ink-muted"
                  >
                    {isReserved
                      ? "Currently Reserved (Rezervuar)"
                      : "Sold Out (E Shitur)"}
                  </button>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {isReserved
                      ? "Another shopper has placed a pending Cash on Delivery order for this 1-of-1 piece. If their order is cancelled, it returns to the archive."
                      : "This one-of-one archival piece has been sold. Explore the catalog for similar finds."}
                  </p>
                </div>
              )}
            </div>

            {/* Compact 3-Item Trust Strip */}
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-hairline pt-6 sm:grid-cols-3">
              <div className="flex items-start gap-2.5 sm:flex-col sm:gap-1.5">
                <Truck
                  className="mt-0.5 h-4 w-4 shrink-0 text-forest sm:mt-0"
                  aria-hidden="true"
                />
                <div className="leading-snug">
                  <p className="text-sm font-medium text-ink">
                    Cash on Delivery
                  </p>
                  <p className="mt-0.5 text-sm text-ink-muted">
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
                  <p className="text-sm font-medium text-ink">
                    WhatsApp Confirmation
                  </p>
                  <p className="mt-0.5 text-sm text-ink-muted">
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
                  <p className="text-sm font-medium text-ink">
                    24–48h Delivery
                  </p>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    Across Albania
                  </p>
                </div>
              </div>
            </div>

            {/* Archival Specifications Table */}
            <dl className="mt-8 divide-y divide-hairline border-y border-hairline">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="grid grid-cols-3 gap-4 py-3.5 text-sm"
                >
                  <dt className="text-ink-muted">{spec.label}</dt>
                  <dd className="col-span-2 font-medium text-ink">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141311]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Full size photograph"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-card text-ink transition-colors duration-150 hover:bg-surface"
            aria-label="Close photograph zoom"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <img
            src={activeImage}
            alt={product.title}
            className="max-h-[90vh] max-w-[92vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

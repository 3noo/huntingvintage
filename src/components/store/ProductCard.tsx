"use client";

import React from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import type { Product } from "@/types";
import { formatPriceAll, getDiscountPercent } from "@/lib/format";
import { useCart } from "@/context/CartContext";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem, hasItem, openDrawer } = useCart();
  const inBag = hasItem(product.id);
  const isAvailable = product.status === "available";
  const isReserved = product.status === "reserved";
  const isSold = product.status === "sold";
  const discountPct = getDiscountPercent(
    product.price_all,
    product.compare_at_price_all
  );
  const bundleLabel = product.is_bundle
    ? product.bundle_badge || "1 + 1 Free"
    : null;

  const primaryImage = product.images[0] ?? "/images/Hero.jpeg";
  const secondaryImage =
    product.images.length > 1 ? product.images[1] : null;

  const handleBagAction = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAvailable) return;
    if (inBag) {
      openDrawer();
    } else {
      addItem(product, true);
    }
  };

  const hasBadges =
    isReserved ||
    isSold ||
    (isAvailable && (Boolean(bundleLabel) || discountPct !== null));

  return (
    <article className="group flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[3/4] w-full overflow-hidden rounded-none bg-surface"
      >
        <img
          src={primaryImage}
          alt={product.title}
          loading="lazy"
          className={[
            "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]",
            !isAvailable ? "opacity-75 grayscale-[20%]" : "",
          ].join(" ")}
        />

        {/* Dual-photo hover cross-fade when piece has 2+ studio photos */}
        {secondaryImage && (
          <img
            src={secondaryImage}
            alt={`${product.title} alternate view`}
            loading="lazy"
            className={[
              "pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-[opacity,transform] duration-500 ease-out group-hover:scale-[1.03] group-hover:opacity-100",
              !isAvailable ? "grayscale-[20%]" : "",
            ].join(" ")}
          />
        )}

        {/* Minimal tucked top-left corner badges only when earned */}
        {hasBadges && (
          <div className="absolute left-2 top-2 z-10 flex flex-wrap items-center gap-1">
            {isReserved && (
              <span className="rounded-none bg-status-reserved-bg px-1.5 py-0.5 text-[10px] font-medium uppercase leading-tight tracking-[0.06em] text-status-reserved">
                Reserved
              </span>
            )}
            {isSold && (
              <span className="rounded-none bg-status-sold-bg px-1.5 py-0.5 text-[10px] font-medium uppercase leading-tight tracking-[0.06em] text-status-sold">
                Sold
              </span>
            )}
            {isAvailable && bundleLabel && (
              <span className="rounded-none bg-forest px-1.5 py-0.5 text-[10px] font-medium uppercase leading-tight tracking-[0.06em] text-card">
                {bundleLabel}
              </span>
            )}
            {isAvailable && discountPct !== null && (
              <span className="rounded-none bg-[#8B2E24] px-1.5 py-0.5 text-[10px] font-medium leading-tight tabular-nums tracking-[0.04em] text-card">
                -{discountPct}%
              </span>
            )}
          </div>
        )}
      </Link>

      {/* Zara-minimal editorial caption */}
      <div className="pt-2.5">
        {/* Row 1: Uppercase micro-title + subtle crisp + -> ✓ quick-add */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-1 min-w-0 flex-1 text-[11px] font-medium uppercase tracking-[0.06em] text-ink transition-colors duration-150 group-hover:text-forest sm:text-[12px]"
          >
            {product.title}
          </Link>

          {isAvailable && (
            <button
              type="button"
              onClick={handleBagAction}
              className={[
                "relative inline-flex h-5 w-5 shrink-0 items-center justify-center transition-[color,transform] duration-200 ease-out active:scale-90",
                inBag ? "text-forest" : "text-ink-muted hover:text-ink",
              ].join(" ")}
              aria-label={
                inBag
                  ? `View ${product.title} in bag`
                  : `Add ${product.title} to bag`
              }
              title={inBag ? "In bag" : "Add to bag"}
            >
              <Plus
                className={[
                  "h-3.5 w-3.5 stroke-[1.75] transition-[transform,opacity] duration-200 ease-out",
                  inBag
                    ? "scale-50 rotate-90 opacity-0"
                    : "scale-100 rotate-0 opacity-100",
                ].join(" ")}
                aria-hidden="true"
              />
              <Check
                className={[
                  "absolute h-3.5 w-3.5 stroke-[2] transition-[transform,opacity] duration-200 ease-out",
                  inBag
                    ? "scale-100 opacity-100"
                    : "scale-50 opacity-0",
                ].join(" ")}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/* Row 2: Crisp tabular-nums price + strikethrough original */}
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span
            className={[
              "whitespace-nowrap text-[11px] font-medium tabular-nums sm:text-[12px]",
              isSold ? "text-ink-muted line-through" : "text-ink",
            ].join(" ")}
          >
            {formatPriceAll(product.price_all)}
          </span>
          {discountPct !== null &&
            product.compare_at_price_all &&
            !isSold && (
              <span className="whitespace-nowrap text-[11px] tabular-nums text-ink-muted line-through">
                {formatPriceAll(product.compare_at_price_all)}
              </span>
            )}
        </div>

        {/* Row 3: Ultra-quiet size & era line */}
        <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.08em] text-ink-muted">
          {product.is_bundle
            ? `2-Piece · ${product.size}`
            : `${product.size} · ${product.era}`}
          {!isAvailable && (isReserved ? " · Rezervuar" : " · E Shitur")}
        </p>
      </div>
    </article>
  );
}

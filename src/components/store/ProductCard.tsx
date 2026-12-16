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

  return (
    <article className="group flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[4/5] w-full overflow-hidden bg-surface"
      >
        <img
          src={primaryImage}
          alt={product.title}
          loading="lazy"
          className={[
            "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]",
            !isAvailable ? "opacity-75 grayscale-[20%]" : "",
          ].join(" ")}
        />

        {/* Semantic status & pricing tags — compact on 2-column mobile */}
        <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1 sm:left-3 sm:top-3 sm:gap-1.5">
          {isReserved && (
            <span className="bg-status-reserved-bg px-1.5 py-0.5 text-[10px] font-medium leading-tight text-status-reserved sm:px-2.5 sm:py-1 sm:text-[11px]">
              <span className="sm:hidden">Reserved</span>
              <span className="hidden sm:inline">Reserved · Rezervuar</span>
            </span>
          )}
          {isSold && (
            <span className="bg-status-sold-bg px-1.5 py-0.5 text-[10px] font-medium leading-tight text-status-sold sm:px-2.5 sm:py-1 sm:text-[11px]">
              <span className="sm:hidden">Sold</span>
              <span className="hidden sm:inline">Sold · E Shitur</span>
            </span>
          )}
          {isAvailable && bundleLabel && (
            <span className="bg-forest px-1.5 py-0.5 text-[10px] font-medium leading-tight text-card sm:px-2.5 sm:py-1 sm:text-[11px]">
              {bundleLabel}
            </span>
          )}
          {isAvailable && discountPct !== null && (
            <span className="bg-[#8B2E24] px-1.5 py-0.5 text-[10px] font-medium leading-tight tabular-nums text-card sm:px-2.5 sm:py-1 sm:text-[11px]">
              -{discountPct}%
            </span>
          )}
        </div>
      </Link>

      <div className="mt-2.5 flex flex-1 flex-col justify-between gap-1.5 sm:mt-3.5 sm:gap-2">
        <div>
          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-2 font-serif text-[13px] font-medium leading-snug text-ink transition-colors duration-150 group-hover:text-forest sm:text-[15px]"
          >
            {product.title}
          </Link>
          <p className="mt-0.5 truncate text-[11px] text-ink-muted sm:mt-1 sm:text-sm">
            {product.is_bundle ? (
              <>
                <span className="sm:hidden">2-Piece · {product.size}</span>
                <span className="hidden sm:inline">
                  2-Piece Drop · Size {product.size}
                </span>
              </>
            ) : (
              <>
                <span className="sm:hidden">
                  Size {product.size} · {product.era}
                </span>
                <span className="hidden sm:inline">
                  Size {product.size} · {product.era}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-baseline justify-between gap-1.5 pt-0.5 sm:pt-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:gap-x-2">
            <span
              className={[
                "whitespace-nowrap text-[13px] font-semibold tabular-nums sm:text-base",
                isSold ? "text-ink-muted line-through" : "text-ink",
              ].join(" ")}
            >
              {formatPriceAll(product.price_all)}
            </span>
            {discountPct !== null &&
              product.compare_at_price_all &&
              !isSold && (
                <span className="whitespace-nowrap text-[11px] tabular-nums text-ink-muted line-through sm:text-sm">
                  {formatPriceAll(product.compare_at_price_all)}
                </span>
              )}
          </div>

          {isAvailable ? (
            <button
              type="button"
              onClick={handleBagAction}
              className={[
                "inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[11px] font-medium transition-colors duration-150 sm:gap-1 sm:text-sm",
                inBag ? "text-forest" : "text-ink-muted hover:text-forest",
              ].join(" ")}
              aria-label={
                inBag
                  ? `View ${product.title} in bag`
                  : `Add ${product.title} to bag`
              }
            >
              {inBag ? (
                <>
                  <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  <span>In bag</span>
                </>
              ) : (
                <>
                  <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  <span className="sm:hidden">Bag</span>
                  <span className="hidden sm:inline">Add to bag</span>
                </>
              )}
            </button>
          ) : (
            <span className="shrink-0 whitespace-nowrap text-[11px] text-ink-muted sm:text-sm">
              {isReserved ? "Rezervuar" : "E shitur"}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

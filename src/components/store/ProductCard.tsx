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
            "h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]",
            !isAvailable ? "opacity-75 grayscale-[20%]" : "",
          ].join(" ")}
        />

        {/* Semantic status & pricing tags */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {isReserved && (
            <span className="bg-status-reserved-bg px-2.5 py-1 text-sm font-medium text-status-reserved">
              Reserved · Rezervuar
            </span>
          )}
          {isSold && (
            <span className="bg-status-sold-bg px-2.5 py-1 text-sm font-medium text-status-sold">
              Sold · E Shitur
            </span>
          )}
          {isAvailable && bundleLabel && (
            <span className="bg-forest px-2.5 py-1 text-sm font-medium text-card">
              {bundleLabel}
            </span>
          )}
          {isAvailable && discountPct !== null && (
            <span className="bg-[#8B2E24] px-2.5 py-1 text-sm font-medium tabular-nums text-card">
              -{discountPct}%
            </span>
          )}
        </div>
      </Link>

      <div className="mt-3.5 flex flex-1 flex-col justify-between gap-2">
        <div>
          <Link
            href={`/product/${product.slug}`}
            className="block font-serif text-base font-medium leading-snug text-ink transition-colors duration-150 group-hover:text-forest"
          >
            {product.title}
          </Link>
          <p className="mt-1 text-sm text-ink-muted">
            {product.is_bundle
              ? `2-Piece Drop · Size ${product.size} · 1 of 1`
              : `Size ${product.size} · ${product.era} · 1 of 1`}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span
              className={[
                "text-base font-semibold tabular-nums",
                isSold ? "text-ink-muted line-through" : "text-ink",
              ].join(" ")}
            >
              {formatPriceAll(product.price_all)}
            </span>
            {discountPct !== null &&
              product.compare_at_price_all &&
              !isSold && (
                <span className="text-sm tabular-nums text-ink-muted line-through">
                  {formatPriceAll(product.compare_at_price_all)}
                </span>
              )}
          </div>

          {isAvailable ? (
            <button
              type="button"
              onClick={handleBagAction}
              className={[
                "inline-flex shrink-0 items-center gap-1 text-sm font-medium transition-colors duration-150",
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
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>In bag</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add to bag</span>
                </>
              )}
            </button>
          ) : (
            <span className="shrink-0 text-sm text-ink-muted">
              {isReserved ? "Rezervuar" : "E shitur"}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

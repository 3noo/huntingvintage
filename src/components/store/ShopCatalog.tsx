"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_SIZES,
  type Product,
} from "@/types";
import { getDiscountPercent, isOnSale } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";

type AvailabilityMode = "available" | "all" | "unavailable";
type SortMode = "newest" | "price_asc" | "price_desc" | "discount";

interface ShopCatalogProps {
  initialProducts: Product[];
  initialCategory?: string;
  initialOnSale?: boolean;
  initialBundle?: boolean;
  initialSort?: SortMode;
}

export function ShopCatalog({
  initialProducts,
  initialCategory = "",
  initialOnSale = false,
  initialBundle = false,
  initialSort = "newest",
}: ShopCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [availability, setAvailability] =
    useState<AvailabilityMode>("available");
  const [category, setCategory] = useState<string>(initialCategory);
  const [size, setSize] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [onSaleOnly, setOnSaleOnly] = useState<boolean>(initialOnSale);
  const [bundlesOnly, setBundlesOnly] = useState<boolean>(initialBundle);
  const [sort, setSort] = useState<SortMode>(initialSort);

  // React to external URL navigation (e.g. clicking "On Sale" or "1+1 Drops" in Navbar while already on /shop)
  useEffect(() => {
    const paramCat = searchParams.get("category") ?? "";
    const paramOnSale = searchParams.get("onSale") === "true";
    const paramBundle = searchParams.get("bundle") === "true";
    const paramSort = searchParams.get("sort");
    const validSort: SortMode =
      paramSort === "price_asc" ||
      paramSort === "price_desc" ||
      paramSort === "discount" ||
      paramSort === "newest"
        ? paramSort
        : "newest";

    setCategory(paramCat);
    setOnSaleOnly(paramOnSale);
    setBundlesOnly(paramBundle);
    setSort(validSort);
  }, [searchParams]);

  const syncUrlParams = (next: {
    category?: string;
    onSale?: boolean;
    bundle?: boolean;
    sort?: SortMode;
  }) => {
    const params = new URLSearchParams();
    const nextCategory = next.category ?? category;
    const nextOnSale = next.onSale ?? onSaleOnly;
    const nextBundle = next.bundle ?? bundlesOnly;
    const nextSort = next.sort ?? sort;

    if (nextCategory) params.set("category", nextCategory);
    if (nextOnSale) params.set("onSale", "true");
    if (nextBundle) params.set("bundle", "true");
    if (nextSort !== "newest") params.set("sort", nextSort);

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const counts = useMemo(() => {
    const availableItems = initialProducts.filter(
      (p) => p.status === "available"
    );
    const available = availableItems.length;
    const unavailable = initialProducts.length - available;
    const onSale = availableItems.filter((p) => isOnSale(p)).length;
    const bundles = availableItems.filter((p) => p.is_bundle).length;
    return {
      available,
      all: initialProducts.length,
      unavailable,
      onSale,
      bundles,
    };
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const matches = initialProducts.filter((product) => {
      if (availability === "available" && product.status !== "available") {
        return false;
      }
      if (availability === "unavailable" && product.status === "available") {
        return false;
      }
      if (onSaleOnly && !isOnSale(product)) {
        return false;
      }
      if (bundlesOnly && !product.is_bundle) {
        return false;
      }
      if (category && product.category !== category) {
        return false;
      }
      if (size && product.size.toLowerCase() !== size.toLowerCase()) {
        return false;
      }
      if (q) {
        const haystack = [
          product.title,
          product.brand,
          product.era,
          product.category,
          product.description,
          product.size,
          product.bundle_badge ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...matches];
    if (sort === "price_asc") {
      sorted.sort((a, b) => a.price_all - b.price_all);
    } else if (sort === "price_desc") {
      sorted.sort((a, b) => b.price_all - a.price_all);
    } else if (sort === "discount") {
      sorted.sort((a, b) => {
        const pctA = getDiscountPercent(a.price_all, a.compare_at_price_all) ?? 0;
        const pctB = getDiscountPercent(b.price_all, b.compare_at_price_all) ?? 0;
        if (pctB !== pctA) return pctB - pctA;
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return sorted;
  }, [
    initialProducts,
    availability,
    onSaleOnly,
    bundlesOnly,
    category,
    size,
    search,
    sort,
  ]);

  const hasActiveFilters =
    Boolean(category) ||
    Boolean(size) ||
    Boolean(search.trim()) ||
    onSaleOnly ||
    bundlesOnly ||
    availability !== "available" ||
    sort !== "newest";

  const resetFilters = () => {
    setAvailability("available");
    setCategory("");
    setSize("");
    setSearch("");
    setOnSaleOnly(false);
    setBundlesOnly(false);
    setSort("newest");
    router.replace(pathname, { scroll: false });
  };

  const handleToggleOnSale = () => {
    const next = !onSaleOnly;
    setOnSaleOnly(next);
    syncUrlParams({ onSale: next });
  };

  const handleToggleBundles = () => {
    const next = !bundlesOnly;
    setBundlesOnly(next);
    syncUrlParams({ bundle: next });
  };

  const handleCategoryChange = (value: string) => {
    setCategory(value);
    syncUrlParams({ category: value });
  };

  const handleSortChange = (value: SortMode) => {
    setSort(value);
    syncUrlParams({ sort: value });
  };

  return (
    <div>
      {/* Filter & Sort Bar */}
      <div className="border-y border-hairline py-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          {/* Left Group: Availability Segmented Control + Offer Toggles */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="radiogroup"
              aria-label="Filter by availability"
              className="inline-flex w-full rounded-full bg-surface p-1 sm:w-auto"
            >
              {(
                [
                  {
                    value: "available",
                    label: `Available (${counts.available})`,
                  },
                  {
                    value: "all",
                    label: `All archive (${counts.all})`,
                  },
                  {
                    value: "unavailable",
                    label: `Reserved & sold (${counts.unavailable})`,
                  },
                ] as const
              ).map((option) => {
                const selected = availability === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAvailability(option.value)}
                    className={[
                      "flex-1 rounded-full px-3.5 py-2 text-sm font-medium tabular-nums transition-[background-color,color] duration-150 sm:flex-none",
                      selected
                        ? "bg-card text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink",
                    ].join(" ")}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {/* Interactive Offer & Bundle Switches */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={onSaleOnly}
                onClick={handleToggleOnSale}
                className={[
                  "rounded-full border px-4 py-2 text-sm font-medium tabular-nums transition-[background-color,color,border-color] duration-150",
                  onSaleOnly
                    ? "border-[#8B2E24] bg-[#8B2E24] text-card"
                    : "border-hairline bg-card text-ink hover:border-[#8B2E24]",
                ].join(" ")}
              >
                On Sale · Oferta ({counts.onSale})
              </button>

              <button
                type="button"
                aria-pressed={bundlesOnly}
                onClick={handleToggleBundles}
                className={[
                  "rounded-full border px-4 py-2 text-sm font-medium tabular-nums transition-[background-color,color,border-color] duration-150",
                  bundlesOnly
                    ? "border-forest bg-forest text-card"
                    : "border-hairline bg-card text-ink hover:border-forest",
                ].join(" ")}
              >
                1+1 / Bundles ({counts.bundles})
              </button>
            </div>
          </div>

          {/* Right Group: Search + Dropdown Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
            {/* Search */}
            <div className="relative sm:col-span-2 lg:w-56">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pieces, brands..."
                aria-label="Search vintage pieces"
                className="w-full rounded-full border border-hairline bg-card py-2 pl-10 pr-9 text-sm text-ink placeholder:text-[#5B5750]/75 transition-colors duration-150 focus:border-forest focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Category Select */}
            <label className="block">
              <span className="sr-only">Category</span>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                aria-label="Filter by category"
                className="w-full rounded-full border border-hairline bg-card px-4 py-2 text-sm text-ink transition-colors duration-150 focus:border-forest focus:outline-none"
              >
                <option value="">All categories</option>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label} ({cat.labelSq})
                  </option>
                ))}
              </select>
            </label>

            {/* Size Select */}
            <label className="block">
              <span className="sr-only">Size</span>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value)}
                aria-label="Filter by size"
                className="w-full rounded-full border border-hairline bg-card px-4 py-2 text-sm text-ink transition-colors duration-150 focus:border-forest focus:outline-none"
              >
                <option value="">All sizes</option>
                {PRODUCT_SIZES.map((s) => (
                  <option key={s} value={s}>
                    Size {s}
                  </option>
                ))}
              </select>
            </label>

            {/* Sort Select */}
            <label className="block">
              <span className="sr-only">Sort order</span>
              <select
                value={sort}
                onChange={(e) => handleSortChange(e.target.value as SortMode)}
                aria-label="Sort pieces"
                className="w-full rounded-full border border-hairline bg-card px-4 py-2 text-sm text-ink transition-colors duration-150 focus:border-forest focus:outline-none"
              >
                <option value="newest">Newest arrivals</option>
                <option value="discount">Biggest discount</option>
                <option value="price_asc">Price: Low to high</option>
                <option value="price_desc">Price: High to low</option>
              </select>
            </label>
          </div>
        </div>

        {/* Status Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
          <p className="tabular-nums">
            Showing {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "piece" : "pieces"}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-ink underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-forest"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length > 0 ? (
        <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-12 border border-hairline bg-card px-6 py-16 text-center">
          <p className="font-serif text-2xl text-ink">
            No matching pieces found
          </p>
          <p className="mx-auto mt-2 max-w-[44ch] text-base text-ink-muted">
            Try clearing a filter or switching to the full archive to inspect
            reserved and sold pieces.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 rounded-full bg-forest px-6 py-3 text-sm font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
          >
            Show all available pieces
          </button>
        </div>
      )}
    </div>
  );
}

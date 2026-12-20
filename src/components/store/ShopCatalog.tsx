"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { PRODUCT_CATEGORIES, PRODUCT_SIZES, type Product } from "@/types";
import { getDiscountPercent, isOnSale } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";

type AvailabilityMode = "available" | "all" | "unavailable";
type SortMode = "newest" | "price_asc" | "price_desc" | "discount";

interface ShopCatalogProps {
  initialProducts: Product[];
  initialCategory?: string;
  initialSize?: string;
  initialAvailability?: AvailabilityMode;
  initialOnSale?: boolean;
  initialBundle?: boolean;
  initialSearch?: string;
  initialSort?: SortMode;
}

export function ShopCatalog({
  initialProducts,
  initialCategory = "",
  initialSize = "",
  initialAvailability = "available",
  initialOnSale = false,
  initialBundle = false,
  initialSearch = "",
  initialSort = "newest",
}: ShopCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [availability, setAvailability] =
    useState<AvailabilityMode>(initialAvailability);
  const [category, setCategory] = useState<string>(initialCategory);
  const [size, setSize] = useState<string>(initialSize);
  const [search, setSearch] = useState<string>(initialSearch);
  const [onSaleOnly, setOnSaleOnly] = useState<boolean>(initialOnSale);
  const [bundlesOnly, setBundlesOnly] = useState<boolean>(initialBundle);
  const [sort, setSort] = useState<SortMode>(initialSort);

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(
    Boolean(initialSearch)
  );

  // Sync from external URL navigation (e.g. clicking "On Sale" or "1+1 Drops" in Navbar while on /shop)
  useEffect(() => {
    const paramCat = searchParams.get("category") ?? "";
    const paramSize = searchParams.get("size") ?? "";
    const paramStatus = searchParams.get("status");
    const paramOnSale = searchParams.get("onSale") === "true";
    const paramBundle = searchParams.get("bundle") === "true";
    const paramQ = searchParams.get("q") ?? "";
    const paramSort = searchParams.get("sort");

    const validAvailability: AvailabilityMode =
      paramStatus === "all" || paramStatus === "unavailable"
        ? paramStatus
        : "available";

    const validSort: SortMode =
      paramSort === "price_asc" ||
      paramSort === "price_desc" ||
      paramSort === "discount" ||
      paramSort === "newest"
        ? paramSort
        : "newest";

    setCategory(paramCat);
    setSize(paramSize);
    setAvailability(validAvailability);
    setOnSaleOnly(paramOnSale);
    setBundlesOnly(paramBundle);
    setSearch(paramQ);
    setSort(validSort);
    if (paramQ) setMobileSearchOpen(true);
  }, [searchParams]);

  // Escape key & scroll lock for slide-in Filter Drawer
  useEffect(() => {
    if (!filterDrawerOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFilterDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [filterDrawerOpen]);

  const syncUrlParams = (next: {
    category?: string;
    size?: string;
    availability?: AvailabilityMode;
    onSale?: boolean;
    bundle?: boolean;
    q?: string;
    sort?: SortMode;
  }) => {
    const params = new URLSearchParams();
    const nextCategory = next.category ?? category;
    const nextSize = next.size ?? size;
    const nextAvailability = next.availability ?? availability;
    const nextOnSale = next.onSale ?? onSaleOnly;
    const nextBundle = next.bundle ?? bundlesOnly;
    const nextQ = (next.q ?? search).trim();
    const nextSort = next.sort ?? sort;

    if (nextCategory) params.set("category", nextCategory);
    if (nextSize) params.set("size", nextSize);
    if (nextAvailability !== "available") {
      params.set("status", nextAvailability);
    }
    if (nextOnSale) params.set("onSale", "true");
    if (nextBundle) params.set("bundle", "true");
    if (nextQ) params.set("q", nextQ);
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
    const totalBundles = initialProducts.filter((p) => p.is_bundle).length;
    return {
      available,
      all: initialProducts.length,
      unavailable,
      onSale,
      bundles,
      totalBundles,
    };
  }, [initialProducts]);

  const showBundleFilter = counts.totalBundles > 0;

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
        const pctA =
          getDiscountPercent(a.price_all, a.compare_at_price_all) ?? 0;
        const pctB =
          getDiscountPercent(b.price_all, b.compare_at_price_all) ?? 0;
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

  // Count active non-default drawer filters for the Filters button badge
  const activeDrawerFilterCount =
    (size ? 1 : 0) +
    (availability !== "available" ? 1 : 0) +
    (onSaleOnly ? 1 : 0) +
    (bundlesOnly ? 1 : 0);

  const hasAnyActiveFilter =
    Boolean(category) ||
    Boolean(size) ||
    Boolean(search.trim()) ||
    onSaleOnly ||
    bundlesOnly ||
    availability !== "available" ||
    sort !== "newest";

  const isAllTabActive = !category && !onSaleOnly && !bundlesOnly;

  const handleSelectAllTab = () => {
    setCategory("");
    setOnSaleOnly(false);
    setBundlesOnly(false);
    syncUrlParams({ category: "", onSale: false, bundle: false });
  };

  const handleSelectCategory = (nextCat: string) => {
    const value = category === nextCat ? "" : nextCat;
    setCategory(value);
    syncUrlParams({ category: value });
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

  const handleSelectSize = (nextSize: string) => {
    setSize(nextSize);
    syncUrlParams({ size: nextSize });
  };

  const handleSelectAvailability = (nextAvail: AvailabilityMode) => {
    setAvailability(nextAvail);
    syncUrlParams({ availability: nextAvail });
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    syncUrlParams({ q: value });
  };

  const handleSortChange = (value: SortMode) => {
    setSort(value);
    syncUrlParams({ sort: value });
  };

  const resetAllFilters = () => {
    setAvailability("available");
    setCategory("");
    setSize("");
    setSearch("");
    setOnSaleOnly(false);
    setBundlesOnly(false);
    setSort("newest");
    setMobileSearchOpen(false);
    router.replace(pathname, { scroll: false });
  };

  // Active non-default dismiss chips for Utility Bar
  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (size) {
    activeChips.push({
      key: "size",
      label: `Size: ${size}`,
      onClear: () => handleSelectSize(""),
    });
  }
  if (availability !== "available") {
    activeChips.push({
      key: "availability",
      label: availability === "all" ? "All archive" : "Reserved & sold",
      onClear: () => handleSelectAvailability("available"),
    });
  }
  if (onSaleOnly) {
    activeChips.push({
      key: "onSale",
      label: "On Sale",
      onClear: () => {
        setOnSaleOnly(false);
        syncUrlParams({ onSale: false });
      },
    });
  }
  if (bundlesOnly) {
    activeChips.push({
      key: "bundle",
      label: "1+1 Drops",
      onClear: () => {
        setBundlesOnly(false);
        syncUrlParams({ bundle: false });
      },
    });
  }
  if (search.trim()) {
    activeChips.push({
      key: "search",
      label: `"${search.trim()}"`,
      onClear: () => handleSearchChange(""),
    });
  }

  return (
    <div>
      {/* ROW 1 — Single-Line Underlined Editorial Tabs */}
      <nav
        aria-label="Archive categories and drops"
        className="border-b border-hairline"
      >
        <div className="no-scrollbar -mx-4 flex items-center gap-6 overflow-x-auto px-4 sm:mx-0 sm:gap-7 sm:px-0">
          <button
            type="button"
            onClick={handleSelectAllTab}
            className={[
              "-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3.5 pt-1 text-sm transition-colors duration-150",
              isAllTabActive
                ? "border-ink font-medium text-ink"
                : "border-transparent text-ink-muted hover:text-ink",
            ].join(" ")}
          >
            All
          </button>

          {PRODUCT_CATEGORIES.map((cat) => {
            const active = category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => handleSelectCategory(cat.value)}
                className={[
                  "-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3.5 pt-1 text-sm transition-colors duration-150",
                  active
                    ? "border-ink font-medium text-ink"
                    : "border-transparent text-ink-muted hover:text-ink",
                ].join(" ")}
              >
                {cat.label}
              </button>
            );
          })}

          <span
            className="mb-3 h-3.5 w-px shrink-0 bg-hairline"
            aria-hidden="true"
          />

          <button
            type="button"
            aria-pressed={onSaleOnly}
            onClick={handleToggleOnSale}
            className={[
              "-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3.5 pt-1 text-sm tabular-nums transition-colors duration-150",
              onSaleOnly
                ? "border-[#8B2E24] font-medium text-[#8B2E24]"
                : "border-transparent text-[#8B2E24]/80 hover:text-[#8B2E24]",
            ].join(" ")}
          >
            On Sale{" "}
            <span className="text-xs opacity-75">({counts.onSale})</span>
          </button>

          {showBundleFilter && (
            <button
              type="button"
              aria-pressed={bundlesOnly}
              onClick={handleToggleBundles}
              className={[
                "-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3.5 pt-1 text-sm tabular-nums transition-colors duration-150",
                bundlesOnly
                  ? "border-forest font-medium text-forest"
                  : "border-transparent text-[#223F30]/80 hover:text-forest",
              ].join(" ")}
            >
              1+1 Drops{" "}
              <span className="text-xs opacity-75">({counts.bundles})</span>
            </button>
          )}
        </div>
      </nav>

      {/* ROW 2 — Single-Line Minimal Utility Bar */}
      <div className="border-b border-hairline py-3.5">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Quiet count + desktop active filter dismiss tags */}
          <div className="flex min-w-0 items-center gap-3">
            <p className="shrink-0 whitespace-nowrap text-xs tabular-nums text-ink-muted">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "piece" : "pieces"}
            </p>

            {activeChips.length > 0 && (
              <div className="hidden flex-wrap items-center gap-1.5 md:flex">
                <span className="h-3 w-px bg-hairline" aria-hidden="true" />
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onClear}
                    className="inline-flex items-center gap-1.5 border border-hairline bg-card px-2.5 py-1 text-xs text-ink transition-colors duration-150 hover:border-ink"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-1 text-xs font-medium text-ink-muted underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-ink"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Right: Minimal Search, Filters drawer trigger, architectural Sort */}
          <div className="flex shrink-0 items-center gap-4 sm:gap-5">
            {/* Desktop Minimal Search */}
            <div className="relative hidden sm:block sm:w-44 lg:w-52">
              <Search
                className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search archive..."
                aria-label="Search vintage pieces"
                className="w-full border-b border-hairline bg-transparent py-1 pl-5 pr-5 text-xs text-ink placeholder:text-[#5B5750]/70 transition-colors duration-150 focus:border-ink focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-0 top-1/2 -translate-y-1/2 p-0.5 text-ink-muted hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              className={[
                "inline-flex items-center gap-1.5 py-1 text-xs font-medium transition-colors duration-150 sm:hidden",
                mobileSearchOpen || search
                  ? "text-ink"
                  : "text-ink-muted hover:text-ink",
              ].join(" ")}
              aria-label="Toggle search"
              aria-expanded={mobileSearchOpen}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {/* Filters Drawer Button */}
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(true)}
              className="inline-flex items-center gap-2 py-1 text-xs font-medium text-ink transition-opacity duration-150 hover:opacity-70"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters</span>
              {activeDrawerFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center bg-ink px-1 text-[10px] font-medium tabular-nums text-card">
                  {activeDrawerFilterCount}
                </span>
              )}
            </button>

            <span className="h-3.5 w-px bg-hairline" aria-hidden="true" />

            {/* Minimal Sort Selector */}
            <div className="relative inline-flex items-center">
              <label htmlFor="shop-sort" className="sr-only">
                Sort pieces
              </label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(e) => handleSortChange(e.target.value as SortMode)}
                aria-label="Sort pieces"
                className="cursor-pointer appearance-none bg-transparent py-1 pr-4 text-xs font-medium text-ink focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low–High</option>
                <option value="price_desc">Price: High–Low</option>
                <option value="discount">Biggest Discount</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Mobile Expandable Search Input */}
        {mobileSearchOpen && (
          <div className="relative mt-3 sm:hidden">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search pieces, brands, era..."
              aria-label="Search vintage pieces"
              className="w-full rounded-none border border-hairline bg-card py-2 pl-9 pr-9 text-sm text-ink placeholder:text-[#5B5750]/70 focus:border-ink focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Mobile Active Filter Dismiss Chips (only when active) */}
        {activeChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 md:hidden">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1.5 border border-hairline bg-card px-2.5 py-1 text-xs text-ink"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="ml-1 text-xs font-medium text-ink-muted underline decoration-hairline underline-offset-4"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* 2-Column Mobile Product Grid */}
      {filteredProducts.length > 0 ? (
        <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-10 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product, idx) => (
            <Reveal key={product.id} delayMs={(idx % 4) * 55}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-10 border border-hairline bg-card px-6 py-14 text-center sm:mt-12 sm:py-16">
          <p className="font-serif text-2xl text-ink">
            No matching pieces found
          </p>
          <p className="mx-auto mt-2 max-w-[44ch] text-sm text-ink-muted sm:text-base">
            Try clearing a filter or switching availability to view the full
            archive.
          </p>
          {hasAnyActiveFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-6 bg-forest px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-card transition-colors duration-150 hover:bg-forest-hover"
            >
              Reset all filters
            </button>
          )}
        </div>
      )}

      {/* SILKY SLIDE-IN FILTER DRAWER (Always Mounted) */}
      <div
        className={[
          "fixed inset-0 z-50 flex justify-end transition-[visibility] duration-[450ms]",
          filterDrawerOpen
            ? "visible pointer-events-auto"
            : "invisible pointer-events-none",
        ].join(" ")}
        role="dialog"
        aria-modal={filterDrawerOpen}
        aria-hidden={!filterDrawerOpen}
        aria-label="Filter archive"
      >
        {/* Backdrop */}
        <div
          className={[
            "fixed inset-0 bg-[#141311]/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
            filterDrawerOpen ? "opacity-100" : "opacity-0",
          ].join(" ")}
          onClick={() => setFilterDrawerOpen(false)}
          aria-hidden="true"
        />

        {/* Slide-Over Panel */}
        <aside
          className={[
            "relative z-10 flex h-full w-full max-w-[400px] flex-col border-l border-hairline bg-canvas text-ink shadow-2xl",
            "transform-gpu transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
            filterDrawerOpen ? "translate-x-0" : "translate-x-full",
          ].join(" ")}
        >
          {/* Drawer Header */}
          <div className="flex items-start justify-between border-b border-hairline px-6 py-5 sm:px-7 sm:py-6">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                Refine Archive
              </p>
              <h2 className="mt-1 font-serif text-[1.5rem] font-normal leading-none tracking-[-0.02em] text-ink">
                Filters
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center border border-hairline bg-card text-ink transition-[border-color,background-color] duration-150 hover:border-ink hover:bg-surface"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6 sm:px-7">
            {/* Size Grid */}
            <section>
              <div className="flex items-baseline justify-between">
                <h3 className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  Size
                </h3>
                {size && (
                  <button
                    type="button"
                    onClick={() => handleSelectSize("")}
                    className="text-xs text-ink-muted underline underline-offset-4 hover:text-ink"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="mt-3.5 grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectSize("")}
                  className={[
                    "border py-2.5 text-xs font-medium transition-[background-color,color,border-color] duration-150",
                    size === ""
                      ? "border-ink bg-ink text-card"
                      : "border-hairline bg-card text-ink hover:border-ink",
                  ].join(" ")}
                >
                  All
                </button>
                {PRODUCT_SIZES.map((s) => {
                  const selected = size === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSelectSize(selected ? "" : s)}
                      className={[
                        "border py-2.5 text-xs font-medium transition-[background-color,color,border-color] duration-150",
                        selected
                          ? "border-ink bg-ink text-card"
                          : "border-hairline bg-card text-ink hover:border-ink",
                      ].join(" ")}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Availability Radio List */}
            <section className="border-t border-hairline pt-7">
              <h3 className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                Availability
              </h3>
              <div
                role="radiogroup"
                aria-label="Filter by availability"
                className="mt-3.5 space-y-2"
              >
                {(
                  [
                    {
                      value: "available",
                      label: "Available only",
                      count: counts.available,
                    },
                    {
                      value: "all",
                      label: "All archive",
                      count: counts.all,
                    },
                    {
                      value: "unavailable",
                      label: "Reserved & sold",
                      count: counts.unavailable,
                    },
                  ] as const
                ).map((opt) => {
                  const selected = availability === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectAvailability(opt.value)}
                      className={[
                        "flex w-full items-center justify-between border px-4 py-3 text-sm transition-[border-color,background-color] duration-150",
                        selected
                          ? "border-ink bg-card font-medium text-ink"
                          : "border-hairline bg-transparent text-ink-muted hover:border-[#141311]/40 hover:text-ink",
                      ].join(" ")}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={[
                            "flex h-4 w-4 items-center justify-center border",
                            selected
                              ? "border-ink bg-ink text-card"
                              : "border-hairline bg-card",
                          ].join(" ")}
                        >
                          {selected && (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      <span className="text-xs tabular-nums text-ink-muted">
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Special Drops Toggles */}
            <section className="border-t border-hairline pt-7">
              <h3 className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                Special Drops
              </h3>
              <div className="mt-3.5 space-y-2">
                <button
                  type="button"
                  aria-pressed={onSaleOnly}
                  onClick={handleToggleOnSale}
                  className={[
                    "flex w-full items-center justify-between border px-4 py-3 text-sm transition-[border-color,background-color] duration-150",
                    onSaleOnly
                      ? "border-[#8B2E24] bg-card font-medium text-[#8B2E24]"
                      : "border-hairline bg-transparent text-ink hover:border-[#8B2E24]/50",
                  ].join(" ")}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={[
                        "flex h-4 w-4 items-center justify-center border",
                        onSaleOnly
                          ? "border-[#8B2E24] bg-[#8B2E24] text-card"
                          : "border-hairline bg-card",
                      ].join(" ")}
                    >
                      {onSaleOnly && (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      )}
                    </span>
                    <span>On Sale · Oferta</span>
                  </span>
                  <span className="text-xs tabular-nums text-ink-muted">
                    {counts.onSale}
                  </span>
                </button>

                {showBundleFilter && (
                  <button
                    type="button"
                    aria-pressed={bundlesOnly}
                    onClick={handleToggleBundles}
                    className={[
                      "flex w-full items-center justify-between border px-4 py-3 text-sm transition-[border-color,background-color] duration-150",
                      bundlesOnly
                        ? "border-forest bg-card font-medium text-forest"
                        : "border-hairline bg-transparent text-ink hover:border-[#223F30]/50",
                    ].join(" ")}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={[
                          "flex h-4 w-4 items-center justify-center border",
                          bundlesOnly
                            ? "border-forest bg-forest text-card"
                            : "border-hairline bg-card",
                        ].join(" ")}
                      >
                        {bundlesOnly && (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                      <span>1+1 / Bundles</span>
                    </span>
                    <span className="text-xs tabular-nums text-ink-muted">
                      {counts.bundles}
                    </span>
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Sticky Drawer Footer */}
          <div className="flex items-center gap-3 border-t border-hairline bg-card px-6 py-5 sm:px-7">
            <button
              type="button"
              onClick={resetAllFilters}
              className="border border-hairline px-5 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-ink transition-colors duration-150 hover:border-ink"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(false)}
              className="flex-1 bg-forest py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-card transition-colors duration-150 hover:bg-forest-hover"
            >
              Show {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "piece" : "pieces"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

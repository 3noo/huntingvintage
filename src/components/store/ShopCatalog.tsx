"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { PRODUCT_CATEGORIES, PRODUCT_SIZES, type Product } from "@/types";
import { getDiscountPercent, isOnSale } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";

type AvailabilityMode = "available" | "all" | "unavailable";
type SortMode = "newest" | "price_asc" | "price_desc" | "discount";
type DesktopCols = 2 | 3 | 4;
type MobileCols = 1 | 2;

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

interface RailEntry {
  key: string;
  num: string;
  label: string;
  shortLabel: string;
  count: number;
  active: boolean;
  accent?: "sale" | "bundle";
  onClick: () => void;
}

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low–High" },
  { value: "price_desc", label: "Price: High–Low" },
  { value: "discount", label: "Biggest Discount" },
];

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
  const { isOpen: cartOpen } = useCart();

  const [availability, setAvailability] =
    useState<AvailabilityMode>(initialAvailability);
  const [category, setCategory] = useState<string>(initialCategory);
  const [size, setSize] = useState<string>(initialSize);
  const [search, setSearch] = useState<string>(initialSearch);
  const [onSaleOnly, setOnSaleOnly] = useState<boolean>(initialOnSale);
  const [bundlesOnly, setBundlesOnly] = useState<boolean>(initialBundle);
  const [sort, setSort] = useState<SortMode>(initialSort);

  const [desktopCols, setDesktopCols] = useState<DesktopCols>(3);
  const [mobileCols, setMobileCols] = useState<MobileCols>(2);

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(
    Boolean(initialSearch)
  );
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);

  // Sync from external URL navigation (e.g. clicking "On Sale" in Navbar while on /shop)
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

  // Escape key & body scroll lock while Filter Drawer or Category Sheet is open
  useEffect(() => {
    if (!filterDrawerOpen && !categorySheetOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFilterDrawerOpen(false);
        setCategorySheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [filterDrawerOpen, categorySheetOpen]);

  // Auto-focus mobile search input when opened from the floating bottom bar
  useEffect(() => {
    if (mobileSearchOpen) {
      const timer = setTimeout(() => {
        mobileSearchInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [mobileSearchOpen]);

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
    const scopedItems = initialProducts.filter((p) => {
      if (availability === "available") return p.status === "available";
      if (availability === "unavailable") return p.status !== "available";
      return true;
    });

    const byCategory: Record<string, number> = {};
    for (const cat of PRODUCT_CATEGORIES) {
      byCategory[cat.value] = scopedItems.filter(
        (p) => p.category === cat.value
      ).length;
    }

    const available = availableItems.length;
    const unavailable = initialProducts.length - available;
    const onSale = availableItems.filter((p) => isOnSale(p)).length;
    const scopedOnSale = scopedItems.filter((p) => isOnSale(p)).length;
    const totalOnSale = initialProducts.filter((p) => isOnSale(p)).length;
    const bundles = availableItems.filter((p) => p.is_bundle).length;
    const scopedBundles = scopedItems.filter((p) => p.is_bundle).length;
    const totalBundles = initialProducts.filter((p) => p.is_bundle).length;
    return {
      available,
      all: initialProducts.length,
      unavailable,
      scopedTotal: scopedItems.length,
      byCategory,
      onSale,
      scopedOnSale,
      totalOnSale,
      bundles,
      scopedBundles,
      totalBundles,
    };
  }, [initialProducts, availability]);

  const showOnSaleFilter = counts.totalOnSale > 0;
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

  const activeDrawerFilterCount =
    (size ? 1 : 0) +
    (availability !== "available" ? 1 : 0) +
    (onSaleOnly ? 1 : 0) +
    (bundlesOnly ? 1 : 0) +
    (sort !== "newest" ? 1 : 0);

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

  // Build numbered Zara vertical category index dynamically
  const railEntries: RailEntry[] = [];
  let seq = 1;
  const padNum = (n: number) => String(n).padStart(2, "0");

  railEntries.push({
    key: "all",
    num: padNum(seq++),
    label: "View All",
    shortLabel: "All",
    count: counts.scopedTotal,
    active: isAllTabActive,
    onClick: handleSelectAllTab,
  });

  for (const cat of PRODUCT_CATEGORIES) {
    railEntries.push({
      key: cat.value,
      num: padNum(seq++),
      label: cat.label,
      shortLabel: cat.label,
      count: counts.byCategory[cat.value] ?? 0,
      active: category === cat.value,
      onClick: () => handleSelectCategory(cat.value),
    });
  }

  if (showOnSaleFilter) {
    railEntries.push({
      key: "on-sale",
      num: padNum(seq++),
      label: "On Sale",
      shortLabel: "On Sale",
      count: counts.scopedOnSale,
      active: onSaleOnly,
      accent: "sale",
      onClick: handleToggleOnSale,
    });
  }

  if (showBundleFilter) {
    railEntries.push({
      key: "bundles",
      num: padNum(seq++),
      label: "1+1 Drops",
      shortLabel: "1+1 Drops",
      count: counts.scopedBundles,
      active: bundlesOnly,
      accent: "bundle",
      onClick: handleToggleBundles,
    });
  }

  // Active rail entry for the floating mobile thumb bar & minimal mobile status line
  const activeRailEntry =
    railEntries.find((e) => e.active && e.key !== "all") ?? railEntries[0];
  const mobileHeadingLabel = category
    ? category
    : bundlesOnly
    ? "1+1 Drops"
    : onSaleOnly
    ? "On Sale"
    : "All Pieces";

  // Active non-default dismiss chips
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
      label: availability === "all" ? "All pieces" : "Reserved & sold",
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

  const gridColsClass = [
    mobileCols === 1 ? "grid-cols-1" : "grid-cols-2",
    desktopCols === 2
      ? "lg:grid-cols-2"
      : desktopCols === 4
      ? "lg:grid-cols-4"
      : "lg:grid-cols-3",
  ].join(" ");

  const hideFloatingBar = categorySheetOpen || filterDrawerOpen || cartOpen;

  const handleMobileSearchToggle = () => {
    setMobileSearchOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined" && window.scrollY > 120) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return next;
    });
  };

  return (
    <div>
      {/* MOBILE (< lg): Ultra-Clean Quiet Status Line + Expandable Search Only */}
      <div className="lg:hidden">
        <div className="flex items-center justify-between gap-2 pb-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] tabular-nums text-ink-muted">
            <span className="text-ink">{mobileHeadingLabel}</span>
            <span className="mx-2 opacity-50">·</span>
            <span>{filteredProducts.length}</span>
          </p>

          {hasAnyActiveFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted underline decoration-hairline underline-offset-4 hover:text-ink"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Clean Expandable Search Bar (only when toggled from bottom thumb bar) */}
        {mobileSearchOpen && (
          <div className="relative mb-3 border-b border-[#141311]/45 pb-1.5">
            <Search
              className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              ref={mobileSearchInputRef}
              type="search"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="SEARCH..."
              aria-label="Search vintage pieces"
              className="w-full rounded-none bg-transparent py-1 pl-6 pr-8 text-[11px] uppercase tracking-[0.14em] text-ink placeholder:text-[#5B5750]/70 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (search) {
                  handleSearchChange("");
                } else {
                  setMobileSearchOpen(false);
                }
              }}
              className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
              aria-label={search ? "Clear search" : "Close search"}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Active Filter Dismiss Chips (only when non-default filters are active) */}
        {activeChips.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1.5 border border-hairline bg-card px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-ink"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* DESKTOP 2-COLUMN SPLIT (Left Sticky Zara Rail + Right Wide Gallery — Untouched) */}
      <div className="flex items-start lg:gap-10 xl:gap-12">
        {/* Left Sticky Rail (lg+) */}
        <aside
          aria-label="Archive navigation and display controls"
          className="sticky top-24 hidden h-[calc(100vh-7.5rem)] w-[200px] shrink-0 flex-col justify-between pb-6 lg:flex xl:w-[220px]"
        >
          <div>
            {/* Top block: Numbered Vertical Category Index */}
            <nav aria-label="Archive categories">
              <ul className="space-y-0.5">
                {railEntries.map((entry) => (
                  <li key={entry.key}>
                    <button
                      type="button"
                      onClick={entry.onClick}
                      className={[
                        "group flex w-full items-center gap-2 text-left text-[11px] uppercase leading-7 tracking-[0.14em] tabular-nums transition-colors duration-150",
                        entry.active
                          ? entry.accent === "sale"
                            ? "font-semibold text-[#8B2E24]"
                            : entry.accent === "bundle"
                            ? "font-semibold text-forest"
                            : "font-semibold text-ink"
                          : "text-ink-muted hover:text-ink",
                      ].join(" ")}
                    >
                      <span className="opacity-65">|{entry.num}|</span>
                      <span>{entry.label}</span>
                      {entry.accent === "sale" && entry.active && (
                        <span
                          className="ml-auto h-1.5 w-1.5 rounded-full bg-[#8B2E24]"
                          aria-hidden="true"
                        />
                      )}
                      {entry.accent === "bundle" && entry.active && (
                        <span
                          className="ml-auto h-1.5 w-1.5 rounded-full bg-forest"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Mid block: Minimal FILTERS trigger */}
            <div className="mt-6 border-t border-hairline pt-5">
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(true)}
                className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-opacity duration-150 hover:opacity-65"
              >
                <SlidersHorizontal
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                />
                <span>Filters</span>
                {activeDrawerFilterCount > 0 && (
                  <span className="tabular-nums text-ink-muted">
                    ({activeDrawerFilterCount})
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Bottom block: Pinned VIEW 2 3 4 Grid-Density Switcher */}
          <div className="border-t border-hairline pt-4">
            <p className="mb-2 text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              View
            </p>
            <div
              className="flex items-center gap-4"
              role="group"
              aria-label="Grid column density"
            >
              {([2, 3, 4] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => setDesktopCols(cols)}
                  aria-pressed={desktopCols === cols}
                  className={[
                    "text-[11px] tabular-nums tracking-[0.15em] transition-colors duration-150",
                    desktopCols === cols
                      ? "font-bold text-ink underline underline-offset-4"
                      : "text-ink-muted hover:text-ink",
                  ].join(" ")}
                >
                  {cols}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Main Gallery Column */}
        <div className="min-w-0 flex-1">
          {/* Desktop Minimal Top Utility Strip */}
          <div className="mb-6 hidden items-center justify-between gap-4 border-b border-hairline pb-3 lg:flex">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <span className="whitespace-nowrap text-[11px] uppercase tracking-[0.14em] tabular-nums text-ink-muted">
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "piece" : "pieces"}
              </span>

              {activeChips.length > 0 && (
                <>
                  <span className="h-3 w-px bg-hairline" aria-hidden="true" />
                  {activeChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onClear}
                      className="inline-flex items-center gap-1.5 border border-hairline bg-card px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-ink transition-colors duration-150 hover:border-ink"
                    >
                      <span>{chip.label}</span>
                      <X
                        className="h-3 w-3 text-ink-muted"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="ml-1 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-ink"
                  >
                    Clear all
                  </button>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-6">
              {/* Thin Bottom-Border Zara Search */}
              <div className="relative w-48 xl:w-56">
                <Search
                  className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="SEARCH"
                  aria-label="Search vintage pieces"
                  className="w-full rounded-none border-b border-[#141311]/40 bg-transparent py-1 pl-5 pr-5 text-[11px] uppercase tracking-[0.14em] text-ink placeholder:text-[#5B5750]/70 transition-colors duration-150 focus:border-ink focus:outline-none"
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

              {/* Minimal Uppercase Sort Select */}
              <div className="relative inline-flex items-center">
                <label htmlFor="shop-sort-desktop" className="sr-only">
                  Sort pieces
                </label>
                <select
                  id="shop-sort-desktop"
                  value={sort}
                  onChange={(e) => handleSortChange(e.target.value as SortMode)}
                  aria-label="Sort pieces"
                  className="cursor-pointer appearance-none bg-transparent py-1 pr-4 text-[11px] font-medium uppercase tracking-[0.14em] text-ink focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-ink-muted"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {/* Spacious Editorial Gallery Grid */}
          {filteredProducts.length > 0 ? (
            <div
              className={[
                "grid gap-x-3 gap-y-8 pb-2 sm:gap-x-4 sm:gap-y-10 lg:pb-0",
                gridColsClass,
              ].join(" ")}
            >
              {filteredProducts.map((product, idx) => (
                <Reveal key={product.id} delayMs={(idx % desktopCols) * 45}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mb-2 border border-hairline bg-card px-6 py-16 text-center lg:mb-0">
              <p className="font-serif text-2xl text-ink">
                No matching pieces found
              </p>
              <p className="mx-auto mt-2 max-w-[44ch] text-sm text-ink-muted">
                Try clearing a filter or switching availability to view all
                pieces.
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
        </div>
      </div>

      {/* MOBILE STICKY ZARA APP THUMB BAR (< lg — pins while browsing, parks cleanly above dark Footer) */}
      <div
        style={{ bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
        className={[
          "sticky z-30 mx-auto mt-8 transition-[opacity,transform] duration-250 ease-out lg:hidden",
          hideFloatingBar
            ? "pointer-events-none translate-y-2 opacity-0"
            : "pointer-events-auto translate-y-0 opacity-100",
        ].join(" ")}
        aria-hidden={hideFloatingBar}
      >
        <div
          role="toolbar"
          aria-label="Shop archive controls"
          className="mx-auto flex h-[52px] max-w-[396px] items-center divide-x divide-[#FAF8F4]/15 rounded-none border border-[#FAF8F4]/15 bg-[#141311]/95 text-card shadow-[0_12px_32px_rgba(20,19,17,0.22)] backdrop-blur-md"
        >
          {/* Segment 1: Active Category -> Vertical Category Bottom Sheet */}
          <button
            type="button"
            onClick={() => setCategorySheetOpen(true)}
            aria-expanded={categorySheetOpen}
            className="flex h-full min-w-0 flex-1 items-center justify-between gap-1.5 px-3.5 text-[12px] font-medium uppercase tracking-[0.12em] tabular-nums text-card transition-colors duration-150 active:bg-[#FAF8F4]/10"
          >
            <span className="truncate">
              <span className="mr-1 text-[#FAF8F4]/60">
                |{activeRailEntry.num}|
              </span>
              <span>{activeRailEntry.shortLabel}</span>
            </span>
            <ChevronUp
              className="h-4 w-4 shrink-0 text-[#FAF8F4]/70"
              aria-hidden="true"
            />
          </button>

          {/* Segment 2: FILTERS -> Silky Slide-In Filter Drawer */}
          <button
            type="button"
            onClick={() => setFilterDrawerOpen(true)}
            className="flex h-full shrink-0 items-center gap-1.5 px-3.5 text-[12px] font-medium uppercase tracking-[0.12em] text-card transition-colors duration-150 active:bg-[#FAF8F4]/10"
          >
            <span>Filters</span>
            {activeDrawerFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center bg-card px-1 text-[10px] font-semibold tabular-nums text-ink">
                {activeDrawerFilterCount}
              </span>
            )}
          </button>

          {/* Segment 3: Search Toggle */}
          <button
            type="button"
            onClick={handleMobileSearchToggle}
            aria-label="Toggle search"
            aria-expanded={mobileSearchOpen}
            className={[
              "flex h-full w-12 shrink-0 items-center justify-center transition-colors duration-150 active:bg-[#FAF8F4]/10",
              mobileSearchOpen || search
                ? "text-card"
                : "text-[#FAF8F4]/75 hover:text-card",
            ].join(" ")}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Segment 4: Compact 1 | 2 View Toggle */}
          <div
            className="flex h-full shrink-0 items-center px-2.5"
            role="group"
            aria-label="Mobile grid view"
          >
            <button
              type="button"
              onClick={() => setMobileCols(1)}
              aria-pressed={mobileCols === 1}
              className={[
                "px-1.5 py-1 text-[13px] tabular-nums transition-colors duration-150",
                mobileCols === 1
                  ? "font-bold text-card underline underline-offset-4"
                  : "text-[#FAF8F4]/55 hover:text-card",
              ].join(" ")}
            >
              1
            </button>
            <span className="text-[11px] text-[#FAF8F4]/30" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => setMobileCols(2)}
              aria-pressed={mobileCols === 2}
              className={[
                "px-1.5 py-1 text-[13px] tabular-nums transition-colors duration-150",
                mobileCols === 2
                  ? "font-bold text-card underline underline-offset-4"
                  : "text-[#FAF8F4]/55 hover:text-card",
              ].join(" ")}
            >
              2
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE VERTICAL NUMBERED CATEGORY BOTTOM SHEET (< lg, Always Mounted) */}
      <div
        className={[
          "fixed inset-0 z-50 flex items-end transition-[visibility] duration-[420ms] lg:hidden",
          categorySheetOpen
            ? "visible pointer-events-auto"
            : "invisible pointer-events-none",
        ].join(" ")}
        role="dialog"
        aria-modal={categorySheetOpen}
        aria-hidden={!categorySheetOpen}
        aria-label="Select archive category"
      >
        {/* Backdrop Scrim */}
        <div
          className={[
            "fixed inset-0 bg-[#141311]/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
            categorySheetOpen ? "opacity-100" : "opacity-0",
          ].join(" ")}
          onClick={() => setCategorySheetOpen(false)}
          aria-hidden="true"
        />

        {/* Silky Slide-Up Vertical Category Sheet */}
        <div
          style={{
            paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))",
          }}
          className={[
            "relative z-10 flex max-h-[82dvh] w-full flex-col rounded-none border-t border-hairline bg-canvas text-ink shadow-2xl",
            "transform-gpu transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
            categorySheetOpen ? "translate-y-0" : "translate-y-full",
          ].join(" ")}
        >
          {/* Sheet Header */}
          <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                Shop
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-normal leading-none text-ink">
                Categories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCategorySheetOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center border border-hairline bg-card text-ink"
              aria-label="Close categories"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Vertical Numbered Category Index */}
          <nav
            aria-label="Mobile archive categories"
            className="overflow-y-auto px-5 py-2"
          >
            <ul className="divide-y divide-hairline">
              {railEntries.map((entry) => (
                <li key={entry.key}>
                  <button
                    type="button"
                    onClick={() => {
                      entry.onClick();
                      setCategorySheetOpen(false);
                    }}
                    className={[
                      "flex min-h-[48px] w-full items-center justify-between gap-3 py-3 text-left text-xs uppercase tracking-[0.15em] tabular-nums transition-colors duration-150",
                      entry.active
                        ? entry.accent === "sale"
                          ? "font-semibold text-[#8B2E24]"
                          : entry.accent === "bundle"
                          ? "font-semibold text-forest"
                          : "font-semibold text-ink"
                        : "text-ink-muted active:text-ink",
                    ].join(" ")}
                  >
                    <span className="flex items-center gap-3">
                      <span className="opacity-60">|{entry.num}|</span>
                      <span>{entry.label}</span>
                    </span>
                    <span className="flex items-center gap-2.5 text-[11px] tabular-nums text-ink-muted">
                      <span>{entry.count}</span>
                      {entry.active && (
                        <span
                          className={[
                            "h-1.5 w-1.5 rounded-full",
                            entry.accent === "sale"
                              ? "bg-[#8B2E24]"
                              : entry.accent === "bundle"
                              ? "bg-forest"
                              : "bg-ink",
                          ].join(" ")}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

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
                Shop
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
            {/* Sort Section */}
            <section>
              <h3 className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                Sort By
              </h3>
              <div className="mt-3.5 grid grid-cols-2 gap-2">
                {SORT_OPTIONS.map((opt) => {
                  const selected = sort === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSortChange(opt.value)}
                      className={[
                        "border px-3 py-2.5 text-left text-xs font-medium transition-[background-color,color,border-color] duration-150",
                        selected
                          ? "border-ink bg-ink text-card"
                          : "border-hairline bg-card text-ink hover:border-ink",
                      ].join(" ")}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Size Grid */}
            <section className="border-t border-hairline pt-7">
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
                      label: "All pieces",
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
            {(showOnSaleFilter || showBundleFilter) && (
              <section className="border-t border-hairline pt-7">
                <h3 className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  Special Drops
                </h3>
                <div className="mt-3.5 space-y-2">
                  {showOnSaleFilter && (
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
                  )}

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
            )}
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

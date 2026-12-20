"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ExternalLink,
  Gift,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { formatPriceAll, getDiscountPercent, isOnSale } from "@/lib/format";
import {
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
  type ProductStatus,
} from "@/types";
import { PieceFormDrawer } from "./PieceFormDrawer";
import { ProductStatusBadge } from "./StatusBadge";

type StatusFilter = "all" | ProductStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
];

export function InventoryManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | ProductCategory>(
    "all"
  );
  const [onlyOnSale, setOnlyOnSale] = useState(false);
  const [onlyBundles, setOnlyBundles] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchProducts = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await fetch("/api/products?status=all", {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to load inventory");
      }
      setProducts(data.products ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load inventory"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts(false);
  }, [fetchProducts]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: products.length,
      available: 0,
      reserved: 0,
      sold: 0,
    };
    for (const p of products) {
      counts[p.status] += 1;
    }
    return counts;
  }, [products]);

  const offerCounts = useMemo(() => {
    let onSale = 0;
    let bundles = 0;
    for (const p of products) {
      if (isOnSale(p)) onSale += 1;
      if (p.is_bundle) bundles += 1;
    }
    return { onSale, bundles };
  }, [products]);

  useEffect(() => {
    if (offerCounts.bundles === 0 && onlyBundles) {
      setOnlyBundles(false);
    }
  }, [offerCounts.bundles, onlyBundles]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (categoryFilter !== "all" && p.category !== categoryFilter)
        return false;
      if (onlyOnSale && !isOnSale(p)) return false;
      if (onlyBundles && !p.is_bundle) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.era.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.bundle_badge?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [products, statusFilter, categoryFilter, onlyOnSale, onlyBundles, searchQuery]);

  function openAddDrawer() {
    setEditingProduct(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(product: Product) {
    setEditingProduct(product);
    setDrawerOpen(true);
  }

  function handleSaved(saved: Product, mode: "created" | "updated") {
    setNotice(
      mode === "created"
        ? `Added "${saved.title}" to the archive.`
        : `Updated "${saved.title}".`
    );
    window.setTimeout(() => setNotice(null), 4000);
    fetchProducts(true);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(`/api/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(
          data.error ||
            (res.status === 409
              ? "This piece is linked to an existing order and cannot be deleted."
              : "Failed to delete piece.")
        );
        return;
      }

      const deletedTitle = deleteTarget.title;
      setDeleteTarget(null);
      setNotice(`Removed "${deletedTitle}" from inventory.`);
      window.setTimeout(() => setNotice(null), 4000);
      fetchProducts(true);
    } catch {
      setDeleteError("Network error while deleting piece. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-ink">
            Archive inventory
          </h1>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            {statusCounts.available} available · {statusCounts.reserved}{" "}
            reserved · {statusCounts.sold} sold (every piece is 1 of 1)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchProducts(true)}
            disabled={refreshing || loading}
            aria-label="Refresh inventory"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-sm border border-hairline bg-card text-ink hover:bg-surface transition-colors duration-200 disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 text-ink-muted ${
                refreshing ? "animate-spin" : ""
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={openAddDrawer}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-sm bg-forest text-card hover:bg-forest-hover transition-colors duration-200"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add new piece</span>
          </button>
        </div>
      </div>

      {/* Transient Notice */}
      {notice && (
        <div
          role="status"
          className="bg-[#E4EDE7] border border-[#C4D6CA] text-forest px-4 py-2.5 rounded-sm text-sm font-medium"
        >
          {notice}
        </div>
      )}

      {/* Filter Bar */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-hairline pb-3">
        <div
          role="tablist"
          aria-label="Filter pieces by stock status"
          className="flex flex-wrap items-center gap-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1.5 text-sm font-medium whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 transition-colors duration-200 ${
                  active
                    ? "text-ink border-forest"
                    : "text-ink-muted border-transparent hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[13px] tabular-nums ${
                    active ? "text-forest font-semibold" : "text-ink-muted"
                  }`}
                >
                  {statusCounts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            aria-pressed={onlyOnSale}
            onClick={() => setOnlyOnSale((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium rounded-sm border transition-colors duration-200 ${
              onlyOnSale
                ? "bg-status-sold text-card border-status-sold"
                : "bg-card text-ink border-hairline hover:bg-surface"
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>On Sale</span>
            <span className="tabular-nums opacity-85">{offerCounts.onSale}</span>
          </button>

          {offerCounts.bundles > 0 && (
            <button
              type="button"
              aria-pressed={onlyBundles}
              onClick={() => setOnlyBundles((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium rounded-sm border transition-colors duration-200 ${
                onlyBundles
                  ? "bg-forest text-card border-forest"
                  : "bg-card text-ink border-hairline hover:bg-surface"
              }`}
            >
              <Gift className="w-3.5 h-3.5" aria-hidden="true" />
              <span>1+1 Bundles</span>
              <span className="tabular-nums opacity-85">
                {offerCounts.bundles}
              </span>
            </button>
          )}

          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as "all" | ProductCategory)
            }
            aria-label="Filter by category"
            className="px-3 py-2 text-sm rounded-sm border border-hairline bg-card text-ink focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
          >
            <option value="all">All categories</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-56">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, brand, era..."
              aria-label="Search inventory"
              className="w-full pl-9 pr-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
            />
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="bg-status-sold-bg border border-[#E3BCBC] text-status-sold px-4 py-3 rounded-sm text-sm flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchProducts(true)}
            className="font-medium underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {/* Inventory Table / Mobile Ledger */}
      {loading ? (
        <div className="bg-card border border-hairline rounded-sm p-10 text-center text-sm text-ink-muted">
          Loading archive pieces...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-card border border-hairline rounded-sm p-10 text-center">
          <p className="text-base font-medium text-ink">No matching pieces</p>
          <p className="mt-1 text-sm text-ink-muted">
            Adjust your filters or add a new one-of-one garment to the archive.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-hairline rounded-sm overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-[#EAE5DC]/55 text-[13px] font-medium text-ink-muted">
                  <th className="py-3 px-4">Piece</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredProducts.map((product) => {
                  const discountPct = getDiscountPercent(
                    product.price_all,
                    product.compare_at_price_all
                  );
                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-[#EAE5DC]/40 transition-colors duration-150"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-14 rounded-sm bg-surface border border-hairline overflow-hidden shrink-0">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[13px] text-ink-muted">
                                No img
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/product/${product.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-forest transition-colors duration-200"
                              >
                                <span className="truncate max-w-xs">
                                  {product.title}
                                </span>
                                <ExternalLink
                                  className="w-3.5 h-3.5 text-ink-muted shrink-0"
                                  aria-hidden="true"
                                />
                              </Link>
                              {product.is_bundle && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-[#E4EDE7] text-forest text-[13px] font-medium leading-none">
                                  {product.bundle_badge || "1 + 1 Free"}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[13px] text-ink-muted">
                              {product.brand || "Archive Vintage"} ·{" "}
                              {product.era}
                              {product.featured ? " · Featured" : ""}
                              {product.is_bundle && product.bundle_items?.length
                                ? ` · ${product.bundle_items.length} pcs`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-sm text-ink">
                        {product.category}
                      </td>

                      <td className="py-3.5 px-4 text-sm text-ink tabular-nums">
                        {product.size}
                      </td>

                      <td className="py-3.5 px-4 text-sm text-ink-muted">
                        {product.condition}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-0.5">
                          <div className="flex items-center gap-1.5">
                            {discountPct !== null && (
                              <span className="px-1.5 py-0.5 rounded-sm bg-status-sold-bg text-status-sold text-[13px] font-semibold leading-none tabular-nums">
                                -{discountPct}%
                              </span>
                            )}
                            <span className="text-sm font-semibold text-ink tabular-nums">
                              {formatPriceAll(product.price_all)}
                            </span>
                          </div>
                          {discountPct !== null &&
                            product.compare_at_price_all && (
                              <span className="text-[13px] text-ink-muted line-through tabular-nums">
                                {formatPriceAll(product.compare_at_price_all)}
                              </span>
                            )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ProductStatusBadge status={product.status} />
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(product)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium rounded-sm border border-hairline bg-canvas text-ink hover:bg-surface transition-colors duration-200"
                          >
                            <Pencil
                              className="w-3.5 h-3.5 text-ink-muted"
                              aria-hidden="true"
                            />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(product);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium rounded-sm border border-hairline bg-canvas text-status-sold hover:bg-status-sold-bg hover:border-[#DFB5B5] transition-colors duration-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked List */}
          <ul className="md:hidden divide-y divide-hairline">
            {filteredProducts.map((product) => {
              const discountPct = getDiscountPercent(
                product.price_all,
                product.compare_at_price_all
              );
              return (
                <li key={product.id} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-20 rounded-sm bg-surface border border-hairline overflow-hidden shrink-0">
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/product/${product.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium text-ink hover:text-forest leading-snug"
                        >
                          {product.title}
                        </Link>
                        {product.is_bundle && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-[#E4EDE7] text-forest text-[13px] font-medium leading-none">
                            {product.bundle_badge || "1 + 1 Free"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] text-ink-muted">
                        {product.category} · Size {product.size} · {product.era}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-ink tabular-nums">
                            {formatPriceAll(product.price_all)}
                          </span>
                          {discountPct !== null &&
                            product.compare_at_price_all && (
                              <>
                                <span className="text-[13px] text-ink-muted line-through tabular-nums">
                                  {formatPriceAll(product.compare_at_price_all)}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-sm bg-status-sold-bg text-status-sold text-[13px] font-semibold leading-none tabular-nums">
                                  -{discountPct}%
                                </span>
                              </>
                            )}
                        </div>
                        <ProductStatusBadge status={product.status} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-hairline">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(product)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium rounded-sm border border-hairline bg-canvas text-ink"
                    >
                      <Pencil
                        className="w-3.5 h-3.5 text-ink-muted"
                        aria-hidden="true"
                      />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(product);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium rounded-sm border border-hairline bg-canvas text-status-sold"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Add / Edit Drawer */}
      <PieceFormDrawer
        open={drawerOpen}
        editingProduct={editingProduct}
        onClose={() => setDrawerOpen(false)}
        onSaved={handleSaved}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141311]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteTarget(null);
              setDeleteError(null);
            }
          }}
        >
          <div className="w-full max-w-md bg-card border border-hairline rounded-sm shadow-xl overflow-hidden">
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-sm bg-status-sold-bg text-status-sold shrink-0">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="delete-modal-title"
                    className="font-serif text-2xl font-medium tracking-[-0.02em] text-ink"
                  >
                    Delete piece
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Are you sure you want to permanently delete{" "}
                    <span className="font-medium text-ink">
                      {deleteTarget.title}
                    </span>
                    ? This cannot be undone.
                  </p>
                </div>
              </div>

              {deleteError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-sm bg-status-sold-bg border border-[#E3BCBC] text-status-sold text-sm"
                >
                  {deleteError}
                </div>
              )}
            </div>

            <div className="px-5 sm:px-6 py-3.5 bg-[#EAE5DC]/60 border-t border-hairline flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError(null);
                }}
                className="px-4 py-2 text-sm font-medium rounded-sm border border-hairline bg-card text-ink hover:bg-canvas transition-colors duration-200 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-medium rounded-sm bg-status-sold text-card hover:opacity-90 transition-opacity duration-200 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete piece"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import {
  formatDate,
  formatPriceAll,
  getDiscountPercent,
  isTiranaCity,
} from "@/lib/format";
import type { OrderStatus, OrderWithItems, Product } from "@/types";
import { useAdminContext } from "./AdminShell";
import { OrderStatusBadge } from "./StatusBadge";
import { WhatsAppBox } from "./WhatsAppBox";

type StatusFilter = "all" | OrderStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export function OrdersDashboard() {
  const { setPendingCount } = useAdminContext();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [updatingTargetStatus, setUpdatingTargetStatus] =
    useState<OrderStatus | null>(null);
  const [actionError, setActionError] = useState<{
    orderId: string;
    message: string;
  } | null>(null);
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);
  const [expandedWhatsAppIds, setExpandedWhatsAppIds] = useState<
    Record<string, boolean>
  >({});

  const fetchData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const ordersRes = await fetch("/api/orders?status=all", {
          cache: "no-store",
        });
        if (!ordersRes.ok) {
          const payload = await ordersRes.json().catch(() => ({}));
          throw new Error(payload.error || "Failed to load orders");
        }

        const productsRes = await fetch("/api/products?status=all", {
          cache: "no-store",
        });
        if (!productsRes.ok) {
          const payload = await productsRes.json().catch(() => ({}));
          throw new Error(payload.error || "Failed to load inventory metrics");
        }

        const ordersData = await ordersRes.json();
        const productsData = await productsRes.json();

        const loadedOrders: OrderWithItems[] = ordersData.orders ?? [];
        const loadedProducts: Product[] = productsData.products ?? [];

        setOrders(loadedOrders);
        setProducts(loadedProducts);
        setError(null);
        setPendingCount(
          loadedOrders.filter((o) => o.status === "pending").length
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load dashboard data"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [setPendingCount]
  );

  useEffect(() => {
    fetchData(false);
  }, [fetchData]);

  const metrics = useMemo(() => {
    const pendingOrders = orders.filter((o) => o.status === "pending").length;
    const availablePieces = products.filter(
      (p) => p.status === "available"
    ).length;
    const confirmedAndSoldPieces = products.filter(
      (p) => p.status === "sold"
    ).length;
    const confirmedRevenue = orders
      .filter((o) => o.status === "confirmed" || o.status === "delivered")
      .reduce((sum, o) => sum + (Number(o.total_all) || 0), 0);

    return {
      pendingOrders,
      availablePieces,
      confirmedAndSoldPieces,
      confirmedRevenue,
    };
  }, [orders, products]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: orders.length,
      pending: 0,
      confirmed: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const order of orders) {
      counts[order.status] += 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.order_code.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q) ||
        order.customer_phone.toLowerCase().includes(q) ||
        order.city.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setUpdatingOrderId(orderId);
    setUpdatingTargetStatus(nextStatus);
    setActionError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not update order status");
      }

      await fetchData(true);
    } catch (err) {
      setActionError({
        orderId,
        message:
          err instanceof Error ? err.message : "Failed to update order status",
      });
    } finally {
      setUpdatingOrderId(null);
      setUpdatingTargetStatus(null);
    }
  }

  async function handleCopyPhone(orderId: string, phone: string) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(phone);
      } else {
        const input = document.createElement("input");
        input.value = phone;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopiedPhoneId(orderId);
      window.setTimeout(() => {
        setCopiedPhoneId((prev) => (prev === orderId ? null : prev));
      }, 2000);
    } catch {
      setCopiedPhoneId(null);
    }
  }

  function toggleWhatsApp(orderId: string, currentlyVisible: boolean) {
    setExpandedWhatsAppIds((prev) => ({
      ...prev,
      [orderId]: !currentlyVisible,
    }));
  }

  return (
    <div className="space-y-6">
      {/* Page Title Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-ink">
            Orders and confirmations
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Confirm Cash on Delivery requests on WhatsApp and track piece
            availability.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchData(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-sm border border-hairline bg-card text-ink hover:bg-surface transition-colors duration-200 disabled:opacity-60"
        >
          <RefreshCw
            className={`w-4 h-4 text-ink-muted ${
              refreshing ? "animate-spin" : ""
            }`}
            aria-hidden="true"
          />
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <section
        aria-label="Store summary"
        className="bg-card border border-hairline rounded-sm grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-hairline lg:divide-x"
      >
        <div className="p-4 sm:p-5">
          <p className="text-[13px] font-medium text-ink-muted">
            Pending orders
          </p>
          <p
            className={`mt-1.5 font-serif text-3xl font-medium tabular-nums tracking-[-0.02em] ${
              metrics.pendingOrders > 0 ? "text-status-reserved" : "text-ink"
            }`}
          >
            {loading ? "0" : metrics.pendingOrders}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Awaiting WhatsApp confirmation
          </p>
        </div>

        <div className="p-4 sm:p-5 border-l border-hairline lg:border-l-0">
          <p className="text-[13px] font-medium text-ink-muted">
            Available 1-of-1 pieces
          </p>
          <p className="mt-1.5 font-serif text-3xl font-medium tabular-nums tracking-[-0.02em] text-forest">
            {loading ? "0" : metrics.availablePieces}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Live in the online shop
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-[13px] font-medium text-ink-muted">
            Confirmed and sold pieces
          </p>
          <p className="mt-1.5 font-serif text-3xl font-medium tabular-nums tracking-[-0.02em] text-ink">
            {loading ? "0" : metrics.confirmedAndSoldPieces}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Archived from active stock
          </p>
        </div>

        <div className="p-4 sm:p-5 border-l border-hairline lg:border-l-0">
          <p className="text-[13px] font-medium text-ink-muted">
            Total confirmed revenue
          </p>
          <p className="mt-1.5 font-serif text-3xl font-medium tabular-nums tracking-[-0.02em] text-ink">
            {loading ? "0 Lekë" : formatPriceAll(metrics.confirmedRevenue)}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Confirmed and delivered COD
          </p>
        </div>
      </section>

      {/* Filters and Search */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-hairline pb-3">
        <div
          role="tablist"
          aria-label="Filter orders by status"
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

        <div className="relative w-full md:w-80 shrink-0">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order code, name, or phone..."
            aria-label="Search orders"
            className="w-full pl-9 pr-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
          />
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="bg-status-sold-bg border border-[#E3BCBC] text-status-sold px-4 py-3 rounded-sm text-sm flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchData(true)}
            className="font-medium underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {/* Orders List */}
      {loading ? (
        <div className="bg-card border border-hairline rounded-sm p-10 text-center text-sm text-ink-muted">
          Loading orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-card border border-hairline rounded-sm p-10 text-center">
          <p className="text-base font-medium text-ink">No matching orders</p>
          <p className="mt-1 text-sm text-ink-muted">
            {searchQuery || statusFilter !== "all"
              ? "Try clearing your search or switching to another status tab."
              : "New Cash on Delivery orders from the storefront will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const isUpdating = updatingOrderId === order.id;
            const isPending = order.status === "pending";
            const shippingAll = Number(order.shipping_all) || 0;
            const subtotalAll =
              typeof order.subtotal_all === "number" &&
              Number.isFinite(order.subtotal_all)
                ? order.subtotal_all
                : Math.max(0, (Number(order.total_all) || 0) - shippingAll);
            const shippingZone = isTiranaCity(order.city) ? "Tiranë" : "Rrethe";
            const showWhatsApp =
              expandedWhatsAppIds[order.id] !== undefined
                ? expandedWhatsAppIds[order.id]
                : isPending;

            return (
              <article
                key={order.id}
                className="bg-card border border-hairline rounded-sm overflow-hidden"
              >
                {/* Order Top Header */}
                <div className="px-4 sm:px-6 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-base font-semibold text-ink tabular-nums">
                      {order.order_code}
                    </h2>
                    <OrderStatusBadge status={order.status} />
                    <span className="text-[13px] text-ink-muted tabular-nums">
                      {formatDate(order.created_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-[13px] text-ink-muted">
                      Total (COD)
                    </span>
                    <span className="text-base font-semibold text-ink tabular-nums">
                      {formatPriceAll(order.total_all)}
                    </span>
                    {shippingAll > 0 && (
                      <span className="text-[13px] text-ink-muted tabular-nums">
                        (incl. +{formatPriceAll(shippingAll)} · {shippingZone})
                      </span>
                    )}
                  </div>
                </div>

                {/* Customer Details + Ordered Pieces */}
                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
                  {/* Customer & Delivery Info */}
                  <div className="lg:col-span-5 px-4 sm:px-6 py-4 space-y-3">
                    <div>
                      <p className="text-[13px] text-ink-muted">Customer</p>
                      <p className="mt-0.5 text-base font-medium text-ink">
                        {order.customer_name}
                      </p>
                    </div>

                    {/* Prominent Copyable Phone */}
                    <div>
                      <p className="text-[13px] text-ink-muted">
                        Phone number (WhatsApp)
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:${order.customer_phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1.5 text-base font-semibold text-ink tabular-nums hover:text-forest transition-colors duration-200"
                        >
                          <Phone className="w-4 h-4 text-forest" aria-hidden="true" />
                          <span>{order.customer_phone}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyPhone(order.id, order.customer_phone)
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 text-[13px] font-medium rounded-sm border border-hairline bg-canvas hover:bg-surface text-ink transition-colors duration-200"
                        >
                          {copiedPhoneId === order.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                              <span className="text-forest">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Address */}
                    <div>
                      <p className="text-[13px] text-ink-muted">
                        Delivery address
                      </p>
                      <div className="mt-0.5 flex items-start gap-1.5 text-sm text-ink">
                        <MapPin
                          className="w-4 h-4 text-ink-muted shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="font-medium">{order.city}</span>,{" "}
                          {order.address}
                        </span>
                      </div>
                    </div>

                    {/* Notes */}
                    {order.notes && order.notes.trim() && (
                      <div className="bg-[#EAE5DC]/75 px-3 py-2.5 rounded-sm border-l-2 border-forest">
                        <p className="text-[13px] font-medium text-ink-muted">
                          Customer note
                        </p>
                        <p className="mt-0.5 text-sm text-ink">{order.notes}</p>
                      </div>
                    )}
                  </div>

                  {/* Ordered Items */}
                  <div className="lg:col-span-7 px-4 sm:px-6 py-4 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-[13px] text-ink-muted mb-2.5">
                        Ordered pieces ({order.items.length})
                      </p>
                      <ul className="divide-y divide-hairline">
                        {order.items.map((item) => {
                          const discountPct = getDiscountPercent(
                            item.price_all,
                            item.compare_at_price_all
                          );
                          return (
                            <li
                              key={item.id}
                              className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3.5"
                            >
                              <Link
                                href={`/product/${item.product_slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="w-14 h-16 rounded-sm bg-surface border border-hairline overflow-hidden shrink-0 block"
                              >
                                {item.product_image ? (
                                  <img
                                    src={item.product_image}
                                    alt={item.product_title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[13px] text-ink-muted">
                                    No img
                                  </div>
                                )}
                              </Link>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    href={`/product/${item.product_slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-forest transition-colors duration-200"
                                  >
                                    <span className="truncate">
                                      {item.product_title}
                                    </span>
                                    <ExternalLink
                                      className="w-3.5 h-3.5 shrink-0 text-ink-muted"
                                      aria-hidden="true"
                                    />
                                  </Link>
                                  {(item.is_bundle || item.bundle_badge) && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-[#E4EDE7] text-forest text-[13px] font-medium leading-none">
                                      {item.bundle_badge || "1 + 1 Free"}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[13px] text-ink-muted">
                                  Size {item.product_size} ·{" "}
                                  {item.is_bundle
                                    ? "1 of 1 duo drop"
                                    : "1 of 1 vintage piece"}
                                </p>
                              </div>

                              <div className="text-right shrink-0">
                                <div className="flex items-center justify-end gap-1.5">
                                  {discountPct !== null && (
                                    <span className="px-1.5 py-0.5 rounded-sm bg-status-sold-bg text-status-sold text-[13px] font-semibold leading-none tabular-nums">
                                      -{discountPct}%
                                    </span>
                                  )}
                                  <span className="text-sm font-semibold text-ink tabular-nums">
                                    {formatPriceAll(item.price_all)}
                                  </span>
                                </div>
                                {discountPct !== null &&
                                  item.compare_at_price_all && (
                                    <p className="mt-0.5 text-[13px] text-ink-muted line-through tabular-nums">
                                      {formatPriceAll(item.compare_at_price_all)}
                                    </p>
                                  )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>

                      {/* Subtotal + Shipping + COD Total Breakdown */}
                      <div className="mt-4 pt-3 border-t border-hairline space-y-1.5 text-[13px]">
                        <div className="flex items-center justify-between gap-2 text-ink-muted">
                          <span>Subtotal</span>
                          <span className="tabular-nums text-ink">
                            {formatPriceAll(subtotalAll)}
                          </span>
                        </div>
                        {shippingAll > 0 && (
                          <div className="flex items-center justify-between gap-2 text-ink-muted">
                            <span>Shipping ({shippingZone})</span>
                            <span className="tabular-nums text-ink">
                              +{formatPriceAll(shippingAll)}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-hairline text-sm font-semibold text-ink">
                          <span>Total (COD)</span>
                          <span className="tabular-nums">
                            {formatPriceAll(order.total_all)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Order Status Actions + WhatsApp Toggle */}
                    <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {order.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() =>
                                handleStatusChange(order.id, "confirmed")
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-sm bg-forest text-card hover:bg-forest-hover transition-colors duration-200 disabled:opacity-60"
                            >
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isUpdating && updatingTargetStatus === "confirmed"
                                  ? "Confirming..."
                                  : "Confirm order"}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() =>
                                handleStatusChange(order.id, "cancelled")
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-sm border border-[#DFB5B5] bg-card text-status-sold hover:bg-status-sold-bg transition-colors duration-200 disabled:opacity-60"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isUpdating && updatingTargetStatus === "cancelled"
                                  ? "Cancelling..."
                                  : "Cancel order"}
                              </span>
                            </button>
                          </>
                        )}

                        {order.status === "confirmed" && (
                          <>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() =>
                                handleStatusChange(order.id, "delivered")
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-sm bg-forest text-card hover:bg-forest-hover transition-colors duration-200 disabled:opacity-60"
                            >
                              <Truck className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isUpdating && updatingTargetStatus === "delivered"
                                  ? "Updating..."
                                  : "Mark delivered"}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() =>
                                handleStatusChange(order.id, "cancelled")
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-sm border border-[#DFB5B5] bg-card text-status-sold hover:bg-status-sold-bg transition-colors duration-200 disabled:opacity-60"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isUpdating && updatingTargetStatus === "cancelled"
                                  ? "Cancelling..."
                                  : "Cancel order"}
                              </span>
                            </button>
                          </>
                        )}

                        {order.status === "delivered" && (
                          <span className="text-[13px] text-ink-muted">
                            Delivered and paid in cash. Pieces remain marked sold.
                          </span>
                        )}

                        {order.status === "cancelled" && (
                          <span className="text-[13px] text-ink-muted">
                            Cancelled. Linked pieces were restored to available stock.
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleWhatsApp(order.id, showWhatsApp)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:text-forest-hover transition-colors duration-200"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {showWhatsApp
                            ? "Hide WhatsApp box"
                            : "WhatsApp message"}
                        </span>
                        {showWhatsApp ? (
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {actionError && actionError.orderId === order.id && (
                      <div
                        role="alert"
                        className="text-[13px] text-status-sold bg-status-sold-bg px-3 py-2 rounded-sm"
                      >
                        {actionError.message}
                      </div>
                    )}
                  </div>
                </div>

                {/* WhatsApp Confirmation Box */}
                {showWhatsApp && <WhatsAppBox order={order} />}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

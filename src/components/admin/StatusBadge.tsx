"use client";

import type { OrderStatus, ProductStatus } from "@/types";

const ORDER_STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; dotClass: string; textClass: string; bgClass: string }
> = {
  pending: {
    label: "Pending",
    dotClass: "bg-status-reserved",
    textClass: "text-status-reserved",
    bgClass: "bg-status-reserved-bg",
  },
  confirmed: {
    label: "Confirmed",
    dotClass: "bg-status-available",
    textClass: "text-status-available",
    bgClass: "bg-[#E4EDE7]",
  },
  delivered: {
    label: "Delivered",
    dotClass: "bg-ink",
    textClass: "text-ink",
    bgClass: "bg-surface",
  },
  cancelled: {
    label: "Cancelled",
    dotClass: "bg-status-sold",
    textClass: "text-status-sold",
    bgClass: "bg-status-sold-bg",
  },
};

const PRODUCT_STATUS_CONFIG: Record<
  ProductStatus,
  { label: string; dotClass: string; textClass: string; bgClass: string }
> = {
  available: {
    label: "Available",
    dotClass: "bg-status-available",
    textClass: "text-status-available",
    bgClass: "bg-[#E4EDE7]",
  },
  reserved: {
    label: "Reserved",
    dotClass: "bg-status-reserved",
    textClass: "text-status-reserved",
    bgClass: "bg-status-reserved-bg",
  },
  sold: {
    label: "Sold",
    dotClass: "bg-status-sold",
    textClass: "text-status-sold",
    bgClass: "bg-status-sold-bg",
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const cfg = ORDER_STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[13px] font-medium leading-none ${cfg.bgClass} ${cfg.textClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const cfg = PRODUCT_STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[13px] font-medium leading-none ${cfg.bgClass} ${cfg.textClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

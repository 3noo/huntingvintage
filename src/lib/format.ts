import type { Product } from "@/types";

export const SHIPPING_TIRANA_ALL = 200;
export const SHIPPING_OTHER_CITIES_ALL = 300;

export function isTiranaCity(city?: string | null): boolean {
  if (!city) return false;
  const normalized = city
    .trim()
    .toLowerCase()
    .replace(/ë/g, "e")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
  return normalized === "tirane" || normalized === "tirana";
}

export function calculateShippingAll(city?: string | null): number {
  return isTiranaCity(city) ? SHIPPING_TIRANA_ALL : SHIPPING_OTHER_CITIES_ALL;
}

export function formatPriceAll(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  return `${rounded.toLocaleString("en-US")} Lekë`;
}

export function getDiscountPercent(
  priceAll: number,
  compareAtPriceAll?: number | null
): number | null {
  if (
    compareAtPriceAll === null ||
    compareAtPriceAll === undefined ||
    !Number.isFinite(compareAtPriceAll) ||
    !Number.isFinite(priceAll)
  ) {
    return null;
  }
  if (compareAtPriceAll <= priceAll || priceAll < 0) {
    return null;
  }
  const pct = Math.round(((compareAtPriceAll - priceAll) / compareAtPriceAll) * 100);
  return Math.min(99, Math.max(1, pct));
}

export function isOnSale(
  product: Pick<Product, "price_all" | "compare_at_price_all">
): boolean {
  return getDiscountPercent(product.price_all, product.compare_at_price_all) !== null;
}

export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ë/g, "e")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function generateOrderCode(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `HV-${year}-${random}`;
}

import type { OrderWithItems } from "@/types";
import { formatPriceAll, isTiranaCity } from "./format";

/**
 * Normalizes Albanian and international phone numbers to digits suitable for https://wa.me/<phone>
 * Examples:
 *  "069 123 4567"    -> "355691234567"
 *  "+355 69 123 4567" -> "355691234567"
 *  "00355691234567"  -> "355691234567"
 *  "691234567"       -> "355691234567"
 */
export function normalizeAlbanianPhone(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  const hasPlus = trimmed.startsWith("+");
  let digits = trimmed.replace(/\D/g, "");

  if (!digits) return "";

  if (hasPlus) {
    return digits;
  }

  if (digits.startsWith("00")) {
    return digits.slice(2);
  }

  // Albanian mobile/landline with leading 0 (e.g. 069..., 068..., 067..., 04...)
  if (digits.startsWith("0") && digits.length >= 9 && digits.length <= 10) {
    return `355${digits.slice(1)}`;
  }

  // Albanian 9-digit mobile without leading 0 (e.g. 69XXXXXXX)
  if (digits.startsWith("6") && digits.length === 9) {
    return `355${digits}`;
  }

  // Already prefixed with 355
  if (digits.startsWith("355")) {
    return digits;
  }

  return digits;
}

function resolveOrigin(siteOrigin?: string): string {
  if (siteOrigin && siteOrigin.trim()) {
    return siteOrigin.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, "");
  }
  return "https://huntingvintage.al";
}

/**
 * Builds the Albanian WhatsApp confirmation message for the shop owner to send to the buyer.
 */
export function buildWhatsAppConfirmationMessage(
  order: OrderWithItems,
  siteOrigin?: string
): string {
  const origin = resolveOrigin(siteOrigin);
  const firstName = order.customer_name.trim().split(/\s+/)[0] || order.customer_name.trim();
  const isSingle = order.items.length === 1;

  const greeting = isSingle
    ? `Përshëndetje ${firstName}! A doni ta porosisni këtë veshje nga Hunting Vintage?`
    : `Përshëndetje ${firstName}! A doni t'i porosisni këto veshje nga Hunting Vintage?`;

  const itemLines = order.items.map((item) => {
    const productUrl = `${origin}/product/${item.product_slug}`;
    const bundleTag =
      item.is_bundle || item.bundle_badge
        ? ` [${item.bundle_badge?.trim() || "1 + 1 Free"}]`
        : "";
    return [
      `• ${item.product_title}${bundleTag} (Masa: ${item.product_size}) — ${formatPriceAll(item.price_all)}`,
      `  ${productUrl}`,
    ].join("\n");
  });

  const pricingLines: string[] = [];
  if (order.shipping_all > 0) {
    const zoneLabel = isTiranaCity(order.city) ? "Tiranë" : "Rrethe";
    const subtotalAll =
      typeof order.subtotal_all === "number" && order.subtotal_all > 0
        ? order.subtotal_all
        : Math.max(0, order.total_all - order.shipping_all);
    pricingLines.push(`Nëntotali: ${formatPriceAll(subtotalAll)}`);
    pricingLines.push(
      `Transporti (${zoneLabel}): +${formatPriceAll(order.shipping_all)}`
    );
  }
  pricingLines.push(
    `Totali (Pagesë në dorëzim): ${formatPriceAll(order.total_all)}`
  );

  const lines: string[] = [
    greeting,
    "",
    `Porosia: ${order.order_code}`,
    ...itemLines,
    "",
    ...pricingLines,
    `Adresa e dërgesës: ${order.address}, ${order.city}`,
  ];

  if (order.notes && order.notes.trim()) {
    lines.push(`Shënime: ${order.notes.trim()}`);
  }

  lines.push(
    "",
    `Ju lutem na konfirmoni me "Po" që ta nisim porosinë. Faleminderit që zgjodhët Hunting Vintage!`
  );

  return lines.join("\n");
}

/**
 * Generates a clickable https://wa.me/<phone>?text=<encoded> link with the Albanian confirmation message.
 */
export function buildWhatsAppUrl(order: OrderWithItems, siteOrigin?: string): string {
  const phone = normalizeAlbanianPhone(order.customer_phone);
  const message = buildWhatsAppConfirmationMessage(order, siteOrigin);
  const encoded = encodeURIComponent(message);
  return phone
    ? `https://wa.me/${phone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

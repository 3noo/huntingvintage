"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import type { OrderWithItems } from "@/types";
import { useCart } from "@/context/CartContext";
import {
  SHIPPING_OTHER_CITIES_ALL,
  SHIPPING_TIRANA_ALL,
  calculateShippingAll,
  formatPriceAll,
  getDiscountPercent,
  isTiranaCity,
} from "@/lib/format";

const QUICK_CITIES = [
  "Tiranë",
  "Durrës",
  "Vlorë",
  "Shkodër",
  "Elbasan",
  "Korçë",
  "Fier",
];

const ALBANIAN_CITIES = [
  "Tiranë",
  "Durrës",
  "Vlorë",
  "Shkodër",
  "Elbasan",
  "Korçë",
  "Fier",
  "Berat",
  "Lushnjë",
  "Pogradec",
  "Kavajë",
  "Sarandë",
  "Gjirokastër",
  "Lezhë",
];

interface FieldErrors {
  customer_name?: string[];
  customer_phone?: string[];
  city?: string[];
  address?: string[];
  notes?: string[];
  product_ids?: string[];
}

export function CheckoutClient() {
  const { items, totalAll, totalSavingsAll, hydrated, removeItem, clearCart } =
    useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [city, setCity] = useState("Tiranë");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const trimmedCity = city.trim();
  const hasCity = trimmedCity.length > 0;
  const tiranaSelected = hasCity && isTiranaCity(trimmedCity);
  const shippingAll = hasCity ? calculateShippingAll(trimmedCity) : null;
  const grandTotalAll =
    shippingAll !== null ? totalAll + shippingAll : totalAll;

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<OrderWithItems | null>(
    null
  );
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (items.length === 0) {
      setErrorMessage("Your bag is empty. Please choose at least one piece.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          city: city.trim(),
          address: address.trim(),
          notes: notes.trim() || undefined,
          product_ids: items.map((item) => item.id),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data?.details) {
          setFieldErrors(data.details);
        }
        setErrorMessage(
          data?.error ||
            "We could not submit your order. Please verify your details and try again."
        );
        return;
      }

      if (data?.order) {
        setConfirmedOrder(data.order as OrderWithItems);
        clearCart();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setErrorMessage(
        "Network error while placing your order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Order Confirmation State
  if (confirmedOrder) {
    const orderSavings = confirmedOrder.items.reduce((sum, item) => {
      if (
        typeof item.compare_at_price_all === "number" &&
        item.compare_at_price_all > item.price_all
      ) {
        return sum + (item.compare_at_price_all - item.price_all);
      }
      return sum;
    }, 0);

    return (
      <div className="mx-auto max-w-3xl">
        <div className="border border-hairline bg-card p-6 sm:p-10">
          <div className="flex items-center gap-3 text-forest">
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold">
              Order received · Porosia u regjistrua
            </span>
          </div>

          <h1 className="mt-4 font-serif text-[2rem] font-normal leading-tight text-ink sm:text-[2.65rem]">
            Thank you, {confirmedOrder.customer_name}
          </h1>

          <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-ink-muted">
            Your{" "}
            {confirmedOrder.items.length === 1 ? "piece is" : "pieces are"} now
            reserved for you. Our team will message you on WhatsApp at{" "}
            <span className="font-medium text-ink">
              {confirmedOrder.customer_phone}
            </span>{" "}
            to confirm your order before shipping.
          </p>

          {/* Order Reference Box */}
          <div className="mt-8 flex flex-col justify-between gap-4 border-y border-hairline py-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-ink-muted">Order reference code</p>
              <p className="mt-1 text-[1.35rem] font-semibold tabular-nums text-ink">
                {confirmedOrder.order_code}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode(confirmedOrder.order_code)}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-hairline bg-canvas px-4 py-2 text-sm font-medium text-ink transition-colors duration-150 hover:border-[#141311]/40"
            >
              {copiedCode ? (
                <>
                  <Check className="h-4 w-4 text-forest" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy order code</span>
                </>
              )}
            </button>
          </div>

          {/* Next Steps */}
          <div className="mt-8">
            <h2 className="font-serif text-[1.4rem] font-normal text-ink">
              What happens next
            </h2>
            <ol className="mt-4 space-y-3 text-base text-ink-muted">
              <li>
                <span className="font-medium text-ink">
                  1. Reserved for you:
                </span>{" "}
                Your selected piece is held immediately so nobody else can claim
                it.
              </li>
              <li>
                <span className="font-medium text-ink">
                  2. WhatsApp confirmation:
                </span>{" "}
                We will reach out on{" "}
                <span className="font-medium text-ink">
                  {confirmedOrder.customer_phone}
                </span>{" "}
                to confirm the garment and delivery time.
              </li>
              <li>
                <span className="font-medium text-ink">
                  3. Pay on delivery:
                </span>{" "}
                Pay{" "}
                <span className="font-medium tabular-nums text-ink">
                  {formatPriceAll(confirmedOrder.total_all)}
                </span>{" "}
                in cash when your package arrives (Pagesë në Dorëzim).
              </li>
            </ol>
          </div>

          {/* Ordered Pieces */}
          <div className="mt-8 border-t border-hairline pt-6">
            <h2 className="font-serif text-[1.4rem] font-normal text-ink">
              Reserved pieces
            </h2>
            <ul className="mt-4 divide-y divide-hairline">
              {confirmedOrder.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-4 py-4 first:pt-0"
                >
                  <div className="h-20 w-16 shrink-0 overflow-hidden bg-surface">
                    <img
                      src={item.product_image || "/images/Hero.jpeg"}
                      alt={item.product_title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <Link
                      href={`/product/${item.product_slug}`}
                      className="font-serif text-base font-medium text-ink hover:text-forest"
                    >
                      {item.product_title}
                    </Link>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      Size {item.product_size}
                    </p>
                    {item.is_bundle && (
                      <span className="mt-1 inline-block bg-forest px-2 py-0.5 text-xs font-medium text-card">
                        {item.bundle_badge || "1 + 1 Free"}
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-base font-medium tabular-nums text-ink">
                      {formatPriceAll(item.price_all)}
                    </p>
                    {item.compare_at_price_all &&
                      item.compare_at_price_all > item.price_all && (
                        <p className="text-sm tabular-nums text-ink-muted line-through">
                          {formatPriceAll(item.compare_at_price_all)}
                        </p>
                      )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm">
              <div className="flex items-baseline justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="tabular-nums text-ink">
                  {formatPriceAll(confirmedOrder.subtotal_all)}
                </span>
              </div>
              {confirmedOrder.shipping_all > 0 && (
                <div className="flex items-baseline justify-between text-ink-muted">
                  <span>
                    Delivery (
                    {isTiranaCity(confirmedOrder.city) ? "Tiranë" : "Rrethe"})
                  </span>
                  <span className="tabular-nums text-ink">
                    +{formatPriceAll(confirmedOrder.shipping_all)}
                  </span>
                </div>
              )}
              {orderSavings > 0 && (
                <div className="flex items-baseline justify-between text-forest">
                  <span className="font-medium">Total savings</span>
                  <span className="font-semibold tabular-nums">
                    -{formatPriceAll(orderSavings)}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between border-t border-hairline pt-4">
              <span className="text-base font-medium text-ink">
                Total Cash on Delivery
              </span>
              <span className="text-[1.25rem] font-semibold tabular-nums text-ink">
                {formatPriceAll(confirmedOrder.total_all)}
              </span>
            </div>
          </div>

          {/* Delivery Details */}
          <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-hairline pt-6 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Recipient</dt>
              <dd className="mt-1 font-medium text-ink">
                {confirmedOrder.customer_name}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">WhatsApp / Phone</dt>
              <dd className="mt-1 font-medium text-ink">
                {confirmedOrder.customer_phone}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Delivery Address</dt>
              <dd className="mt-1 font-medium text-ink">
                {confirmedOrder.address}, {confirmedOrder.city}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Payment Method</dt>
              <dd className="mt-1 font-medium text-ink">
                Cash on Delivery (Pagesë në Dorëzim)
              </dd>
            </div>
            {confirmedOrder.notes && (
              <div className="sm:col-span-2">
                <dt className="text-ink-muted">Notes</dt>
                <dd className="mt-1 font-medium text-ink">
                  {confirmedOrder.notes}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-10">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
            >
              <span>Return to the Archive</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Loading local bag state
  if (!hydrated) {
    return (
      <div className="py-20 text-center text-base text-ink-muted">
        Loading your bag...
      </div>
    );
  }

  // Empty Bag State
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl border border-hairline bg-card px-6 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink-muted">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-serif text-[2rem] font-normal text-ink">
          Your bag is empty
        </h1>
        <p className="mx-auto mt-3 max-w-[40ch] text-base leading-relaxed text-ink-muted">
          Select a piece from the archive before completing your Cash on
          Delivery order.
        </p>
        <div className="mt-8">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
          >
            <span>Explore the Archive</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/shop"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Continue browsing</span>
      </Link>

      <div className="mt-6 max-w-2xl">
        <h1 className="font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-normal leading-[1.06] tracking-[-0.025em] text-ink">
          Cash on Delivery Checkout
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          No account or card needed. Leave your delivery details and WhatsApp
          number below, and we will confirm your order before shipping.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Delivery Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 lg:col-span-7"
          noValidate
        >
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 border border-[#9B2C2C]/30 bg-status-sold-bg p-4 text-sm text-status-sold"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">{errorMessage}</p>
                <p className="mt-1 text-[#9B2C2C]/85">
                  If one of your selected pieces was just claimed by another
                  shopper, remove it from your order summary on the right.
                </p>
              </div>
            </div>
          )}

          <div className="border border-hairline bg-card p-6 sm:p-8">
            <h2 className="font-serif text-[1.5rem] font-normal text-ink">
              Delivery &amp; WhatsApp contact
            </h2>

            <div className="mt-6 space-y-5">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="customer_name"
                  className="block text-sm font-medium text-ink"
                >
                  Full Name (Emri dhe Mbiemri) *
                </label>
                <input
                  id="customer_name"
                  name="customer_name"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ardit Hoxha"
                  className="mt-2 w-full border border-hairline bg-canvas px-4 py-3 text-base text-ink placeholder:text-[#5B5750]/65 transition-colors duration-150 focus:border-forest focus:outline-none"
                />
                {fieldErrors.customer_name && (
                  <p className="mt-1.5 text-sm text-status-sold">
                    {fieldErrors.customer_name[0]}
                  </p>
                )}
              </div>

              {/* Phone / WhatsApp */}
              <div>
                <label
                  htmlFor="customer_phone"
                  className="block text-sm font-medium text-ink"
                >
                  Phone Number / WhatsApp (Numri i Telefonit) *
                </label>
                <input
                  id="customer_phone"
                  name="customer_phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+355 69 XXX XXXX"
                  className="mt-2 w-full border border-hairline bg-canvas px-4 py-3 text-base tabular-nums text-ink placeholder:text-[#5B5750]/65 transition-colors duration-150 focus:border-forest focus:outline-none"
                />
                <p className="mt-2 flex items-start gap-2 text-sm text-ink-muted">
                  <MessageCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                    aria-hidden="true"
                  />
                  <span>
                    We confirm every order via WhatsApp before dispatch (Do
                    t&apos;ju konfirmojmë porosinë në WhatsApp para dërgesës).
                  </span>
                </p>
                {fieldErrors.customer_phone && (
                  <p className="mt-1.5 text-sm text-status-sold">
                    {fieldErrors.customer_phone[0]}
                  </p>
                )}
              </div>

              {/* City */}
              <div>
                <label
                  htmlFor="city"
                  className="block text-sm font-medium text-ink"
                >
                  City (Qyteti) *
                </label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  list="albanian-cities"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Tiranë"
                  className="mt-2 w-full border border-hairline bg-canvas px-4 py-3 text-base text-ink placeholder:text-[#5B5750]/65 transition-colors duration-150 focus:border-forest focus:outline-none"
                />
                <datalist id="albanian-cities">
                  {ALBANIAN_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                {/* Quick-tap Albanian city chips */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {QUICK_CITIES.map((quickCity) => {
                    const isQuickTirana = isTiranaCity(quickCity);
                    const isSelected = isQuickTirana
                      ? tiranaSelected
                      : trimmedCity.toLowerCase() === quickCity.toLowerCase();
                    return (
                      <button
                        key={quickCity}
                        type="button"
                        onClick={() => setCity(quickCity)}
                        className={[
                          "border px-2.5 py-1 text-xs font-medium transition-[background-color,color,border-color] duration-150",
                          isSelected
                            ? "border-ink bg-ink text-card"
                            : "border-hairline bg-canvas text-ink-muted hover:border-ink hover:text-ink",
                        ].join(" ")}
                      >
                        {isQuickTirana
                          ? `${quickCity} (+${SHIPPING_TIRANA_ALL} L)`
                          : quickCity}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-ink-muted">
                  Delivery fee: {formatPriceAll(SHIPPING_TIRANA_ALL)} in Tiranë
                  · {formatPriceAll(SHIPPING_OTHER_CITIES_ALL)} in other
                  Albanian cities (rrethe).
                </p>
                {fieldErrors.city && (
                  <p className="mt-1.5 text-sm text-status-sold">
                    {fieldErrors.city[0]}
                  </p>
                )}
              </div>

              {/* Delivery Address */}
              <div>
                <label
                  htmlFor="address"
                  className="block text-sm font-medium text-ink"
                >
                  Delivery Address (Adresa e Dorëzimit) *
                </label>
                <input
                  id="address"
                  name="address"
                  type="text"
                  required
                  autoComplete="street-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Rruga Myslym Shyri, Pallati 14, Kati 3"
                  className="mt-2 w-full border border-hairline bg-canvas px-4 py-3 text-base text-ink placeholder:text-[#5B5750]/65 transition-colors duration-150 focus:border-forest focus:outline-none"
                />
                {fieldErrors.address && (
                  <p className="mt-1.5 text-sm text-status-sold">
                    {fieldErrors.address[0]}
                  </p>
                )}
              </div>

              {/* Notes */}
              <div>
                <label
                  htmlFor="notes"
                  className="block text-sm font-medium text-ink"
                >
                  Delivery Notes (Shënime shtesë, optional)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred delivery hours, nearby landmark, or questions..."
                  className="mt-2 w-full border border-hairline bg-canvas px-4 py-3 text-base text-ink placeholder:text-[#5B5750]/65 transition-colors duration-150 focus:border-forest focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method Box */}
          <div className="border border-hairline bg-surface p-6">
            <div className="flex items-start gap-3">
              <Truck
                className="mt-0.5 h-5 w-5 shrink-0 text-forest"
                aria-hidden="true"
              />
              <div>
                <p className="text-base font-semibold text-ink">
                  Cash on Delivery (Pagesë në Dorëzim)
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  Pay the courier in Albanian Lekë when your package arrives.
                  Submitting reserves your piece immediately.
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-forest px-7 py-4 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Reserving your order...</span>
              </>
            ) : (
              <>
                <span>
                  Place Order · {formatPriceAll(grandTotalAll)} Cash on Delivery
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="border border-hairline bg-card p-6 sm:p-8 lg:sticky lg:top-24">
            <h2 className="font-serif text-[1.5rem] font-normal text-ink">
              Order summary
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {items.length} {items.length === 1 ? "piece" : "pieces"}
            </p>

            <ul className="mt-6 divide-y divide-hairline">
              {items.map((item) => {
                const discountPct = getDiscountPercent(
                  item.price_all,
                  item.compare_at_price_all
                );
                return (
                  <li key={item.id} className="flex gap-4 py-4 first:pt-0">
                    <Link
                      href={`/product/${item.slug}`}
                      className="h-20 w-16 shrink-0 overflow-hidden bg-surface"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/product/${item.slug}`}
                            className="font-serif text-base font-medium leading-snug text-ink hover:text-forest"
                          >
                            {item.title}
                          </Link>
                          {item.is_bundle && (
                            <span className="mt-1 inline-block bg-forest px-2 py-0.5 text-xs font-medium text-card">
                              {item.bundle_badge || "1 + 1 Free"}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="shrink-0 p-1 text-ink-muted transition-colors duration-150 hover:text-status-sold"
                          aria-label={`Remove ${item.title}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <span className="text-sm text-ink-muted">
                          Size {item.size}
                        </span>
                        <div className="flex items-baseline gap-1.5">
                          {discountPct !== null &&
                            item.compare_at_price_all && (
                              <span className="text-sm tabular-nums text-ink-muted line-through">
                                {formatPriceAll(item.compare_at_price_all)}
                              </span>
                            )}
                          <span className="text-base font-semibold tabular-nums text-ink">
                            {formatPriceAll(item.price_all)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 space-y-2.5 border-t border-hairline pt-5 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="tabular-nums text-ink">
                  {formatPriceAll(totalAll)}
                </span>
              </div>
              {totalSavingsAll > 0 && (
                <div className="flex justify-between text-forest">
                  <span>Total savings</span>
                  <span className="font-semibold tabular-nums">
                    -{formatPriceAll(totalSavingsAll)}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4 text-ink-muted">
                <span>Delivery</span>
                <span className="text-right font-medium tabular-nums text-ink">
                  {hasCity && shippingAll !== null
                    ? `${formatPriceAll(shippingAll)} · ${tiranaSelected ? "Tiranë" : "Rrethe"}`
                    : `${formatPriceAll(SHIPPING_TIRANA_ALL)} (Tiranë) · ${formatPriceAll(SHIPPING_OTHER_CITIES_ALL)} (Rrethe)`}
                </span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Payment method</span>
                <span className="text-ink">Cash on Delivery</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Confirmation</span>
                <span className="text-ink">Via WhatsApp</span>
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between border-t border-hairline pt-5">
              <span className="text-base font-medium text-ink">
                Cash on Delivery Total
              </span>
              <span className="text-[1.35rem] font-semibold tabular-nums text-ink">
                {formatPriceAll(grandTotalAll)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

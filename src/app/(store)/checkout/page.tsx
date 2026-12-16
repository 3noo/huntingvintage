import React from "react";
import type { Metadata } from "next";
import { CheckoutClient } from "@/components/store/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Complete your Hunting Vintage Cash on Delivery order in Albania. Confirmed directly via WhatsApp.",
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-12 sm:px-8 md:py-16">
      <CheckoutClient />
    </div>
  );
}

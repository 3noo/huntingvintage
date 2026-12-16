import React, { Suspense } from "react";
import type { Metadata } from "next";
import { listProducts } from "@/lib/db";
import { ShopCatalog } from "@/components/store/ShopCatalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Archive",
  description:
    "Browse curated vintage jackets, retro football jerseys, tees, archive offers, and 1+1 drops available in Albania.",
};

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    size?: string;
    status?: string;
    onSale?: string;
    bundle?: string;
    q?: string;
    sort?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const products = await listProducts({ status: "all", sort: "newest" });

  const initialSort =
    params.sort === "price_asc" ||
    params.sort === "price_desc" ||
    params.sort === "discount"
      ? params.sort
      : "newest";

  const initialAvailability =
    params.status === "all" || params.status === "unavailable"
      ? params.status
      : "available";

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8 sm:py-12 md:py-14">
      <div className="mb-7 max-w-2xl sm:mb-9">
        <h1 className="font-serif text-[clamp(2rem,4.5vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.03em] text-ink">
          The Vintage Archive
        </h1>
        <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-ink-muted sm:mt-3 sm:text-base">
          Hand-picked vintage pieces photographed in our studio. Order Cash on
          Delivery and confirm on WhatsApp.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-base text-ink-muted">
            Loading archive...
          </div>
        }
      >
        <ShopCatalog
          initialProducts={products}
          initialCategory={params.category ?? ""}
          initialSize={params.size ?? ""}
          initialAvailability={initialAvailability}
          initialOnSale={params.onSale === "true"}
          initialBundle={params.bundle === "true"}
          initialSearch={params.q ?? ""}
          initialSort={initialSort}
        />
      </Suspense>
    </div>
  );
}

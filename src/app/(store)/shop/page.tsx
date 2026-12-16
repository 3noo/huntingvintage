import React, { Suspense } from "react";
import type { Metadata } from "next";
import { listProducts } from "@/lib/db";
import { ShopCatalog } from "@/components/store/ShopCatalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Archive",
  description:
    "Browse curated one-of-one vintage jackets, retro football jerseys, tees, archive offers, and 1+1 drops available in Albania.",
};

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    onSale?: string;
    bundle?: string;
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

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-12 sm:px-8 md:py-16">
      <div className="mb-10 max-w-2xl">
        <h1 className="font-serif text-[clamp(2.25rem,4.5vw,3.75rem)] font-normal leading-[1.04] tracking-[-0.03em] text-ink">
          The Vintage Archive
        </h1>
        <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-ink-muted">
          Every garment is a single one-of-one piece photographed in our studio.
          Order Cash on Delivery and confirm on WhatsApp.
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
          initialOnSale={params.onSale === "true"}
          initialBundle={params.bundle === "true"}
          initialSort={initialSort}
        />
      </Suspense>
    </div>
  );
}

import React, { Suspense } from "react";
import type { Metadata } from "next";
import { listProducts } from "@/lib/db";
import { ShopCatalog } from "@/components/store/ShopCatalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse curated vintage jackets, retro football jerseys, tees, and special offers available in Albania.",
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
    <div className="mx-auto max-w-[1680px] px-4 pb-16 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pt-9">
      <h1 className="sr-only">Shop Hunting Vintage</h1>

      <Suspense
        fallback={
          <div className="py-12 text-xs uppercase tracking-[0.14em] text-ink-muted">
            Loading shop...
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

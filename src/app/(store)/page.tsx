import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { listProducts } from "@/lib/db";
import { isOnSale } from "@/lib/format";
import { HomeHero } from "@/components/store/HomeHero";
import { ProductCard } from "@/components/store/ProductCard";
import { HowItWorks } from "@/components/store/HowItWorks";
import { EditorialLookbook } from "@/components/store/EditorialLookbook";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const allAvailable = await listProducts({ status: "available", sort: "newest" });

  // Active Archive Offers & 1+1 Duo Drops
  const offerPieces = allAvailable
    .filter((p) => p.is_bundle || isOnSale(p))
    .sort((a, b) => Number(b.is_bundle) - Number(a.is_bundle))
    .slice(0, 4);

  const offerIds = new Set(offerPieces.map((p) => p.id));
  const nonOfferFeatured = allAvailable.filter(
    (p) => !offerIds.has(p.id) && p.featured
  );
  const nonOfferFallback = allAvailable.filter((p) => !offerIds.has(p.id));
  const showcasePieces = (
    nonOfferFeatured.length >= 4
      ? nonOfferFeatured
      : nonOfferFallback.length >= 4
      ? nonOfferFallback
      : allAvailable
  ).slice(0, 4);

  return (
    <div>
      <HomeHero />

      {/* Archive Offers & 1+1 Drops Strip */}
      {offerPieces.length > 0 && (
        <section className="border-b border-hairline bg-card">
          <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 md:py-24">
            <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-serif text-[1.85rem] font-normal leading-tight text-ink md:text-[2.35rem]">
                  Archive Offers &amp; 1+1 Drops
                </h2>
                <p className="mt-2 max-w-[52ch] text-base text-ink-muted">
                  Limited markdowns and two-piece 1+1 duo sets from the studio.
                  Once claimed, they do not restock.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <Link
                  href="/shop?bundle=true"
                  className="text-base font-medium text-forest underline decoration-[#223F30]/45 underline-offset-4 transition-colors duration-150 hover:decoration-forest"
                >
                  1+1 Drops
                </Link>
                <Link
                  href="/shop?onSale=true"
                  className="inline-flex items-center gap-1.5 text-base font-medium text-ink underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-forest hover:decoration-forest"
                >
                  <span>Shop all offers</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {offerPieces.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Selected Archive Pieces Strip */}
      <section className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 md:py-28">
        <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-serif text-[1.85rem] font-normal leading-tight text-ink md:text-[2.35rem]">
              Selected archive pieces
            </h2>
            <p className="mt-2 max-w-[52ch] text-base text-ink-muted">
              Available right now. Each piece is one of one and ships anywhere
              in Albania.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-base font-medium text-ink underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-forest hover:decoration-forest"
          >
            <span>Browse all {allAvailable.length} available pieces</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {showcasePieces.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {showcasePieces.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-12 border border-hairline bg-card px-8 py-14 text-center">
            <p className="font-serif text-xl text-ink">
              Fresh vintage drops arriving soon
            </p>
            <p className="mt-2 text-base text-ink-muted">
              Check the full archive or follow @huntingvintagealb for the next
              release.
            </p>
          </div>
        )}
      </section>

      <HowItWorks />
      <EditorialLookbook />
    </div>
  );
}

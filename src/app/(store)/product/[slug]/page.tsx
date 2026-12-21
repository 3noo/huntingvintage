import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getProductByIdOrSlug, listProducts } from "@/lib/db";
import { formatPriceAll } from "@/lib/format";
import { ProductDetailView } from "@/components/store/ProductDetailView";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductByIdOrSlug(slug);
  if (!product) {
    return { title: "Piece Not Found" };
  }
  return {
    title: product.title,
    description: `${product.title} (${product.size}, ${product.era}) for ${formatPriceAll(product.price_all)}. Curated vintage find at Hunting Vintage Albania.`,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductByIdOrSlug(slug);

  if (!product) {
    notFound();
  }

  const available = await listProducts({ status: "available", sort: "newest" });
  const related = available
    .filter((item) => item.id !== product.id)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-[1360px] px-4 pt-3 pb-8 sm:px-8 sm:pt-5 sm:pb-10 lg:py-14">
      <ProductDetailView product={product} />

      {related.length > 0 && (
        <section className="mt-16 border-t border-hairline pt-12 sm:mt-24 sm:pt-16">
          <Reveal>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
              <h2 className="font-serif text-[1.65rem] font-normal leading-tight text-ink sm:text-[1.85rem] md:text-[2.25rem]">
                You May Also Like
              </h2>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-forest sm:text-base"
              >
                <span>View full catalog</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-10 sm:gap-6 lg:grid-cols-4">
            {related.map((item, idx) => (
              <Reveal key={item.id} delayMs={idx * 60}>
                <ProductCard product={item} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

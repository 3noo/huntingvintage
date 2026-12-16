import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getProductByIdOrSlug, listProducts } from "@/lib/db";
import { formatPriceAll } from "@/lib/format";
import { ProductDetailView } from "@/components/store/ProductDetailView";
import { ProductCard } from "@/components/store/ProductCard";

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
    description: `${product.title} (${product.size}, ${product.era}) for ${formatPriceAll(product.price_all)}. 1-of-1 vintage find at Hunting Vintage Albania.`,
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
    <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8 md:py-14">
      <ProductDetailView product={product} />

      {related.length > 0 && (
        <section className="mt-24 border-t border-hairline pt-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-serif text-[1.85rem] font-normal leading-tight text-ink md:text-[2.25rem]">
              More from the archive
            </h2>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-base font-medium text-ink underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-forest"
            >
              <span>View full catalog</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

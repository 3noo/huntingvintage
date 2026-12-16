import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function EditorialLookbook() {
  return (
    <section className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 md:py-28">
      {/* Asymmetric Lookbook Story */}
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <h2 className="font-serif text-[1.85rem] font-normal leading-tight text-ink md:text-[2.35rem]">
            Curated by hand, worn for decades
          </h2>
          <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-ink-muted">
            At Hunting Vintage, every garment is sourced individually for fabric
            weight, authentic graphic history, and silhouette. From 1990s
            European football jerseys to broken-in leather outerwear and
            workwear, we inspect and measure every item before it enters the
            catalog.
          </p>
          <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-ink-muted">
            Choosing pre-loved clothing keeps real craftsmanship in circulation
            across Albania while giving your wardrobe pieces nobody else can
            duplicate.
          </p>
          <div className="mt-8">
            <Link
              href="/about"
              className="inline-flex items-center gap-2 rounded-full border border-ink px-6 py-3 text-base font-medium text-ink transition-[background-color,color] duration-150 ease-out hover:bg-ink hover:text-card"
            >
              <span>Read our story</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:col-span-7">
          <div className="aspect-[4/5] overflow-hidden bg-surface">
            <img
              src="/images/highlight-3.jpeg"
              alt="Styled vintage bowling shirt and off-white denim flatlay"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="mt-8 aspect-[4/5] overflow-hidden bg-surface sm:mt-12">
            <img
              src="/images/Hero6.jpeg"
              alt="Styled graphic vintage tee and olive utility cargo shorts flatlay"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Instagram Community Band */}
      <div className="mt-20 grid grid-cols-1 items-center gap-10 border-t border-hairline pt-16 lg:grid-cols-12">
        <div className="aspect-[4/3] overflow-hidden bg-surface lg:col-span-6">
          <img
            src="/images/highlight-2.jpeg"
            alt="Vintage Rolling Stones graphic tee styled with straight denim"
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="lg:col-span-6 lg:pl-6">
          <h2 className="font-serif text-[1.85rem] font-normal leading-tight text-ink md:text-[2.35rem]">
            Follow drops on Instagram
          </h2>
          <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-ink-muted">
            New archival batches land every week on{" "}
            <span className="font-medium text-ink">@huntingvintagealb</span>.
            See styled lookbooks, early previews, and styling notes directly
            from our studio in Albania.
          </p>
          <div className="mt-8">
            <a
              href="https://www.instagram.com/huntingvintagealb/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
            >
              <span>Follow @huntingvintagealb</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

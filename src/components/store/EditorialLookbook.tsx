import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/store/Reveal";

export function EditorialLookbook() {
  return (
    <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-20 md:py-28">
      {/* Asymmetric Lookbook Story */}
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-5">
          <h2 className="font-serif text-[1.75rem] font-normal leading-tight text-ink sm:text-[1.85rem] md:text-[2.35rem]">
            Curated by hand, worn for decades
          </h2>
          <p className="mt-4 max-w-[48ch] text-sm leading-relaxed text-ink-muted sm:mt-5 sm:text-base">
            At Hunting Vintage, every garment is sourced individually for fabric
            weight, authentic graphic history, and silhouette. From 1990s
            European football jerseys to broken-in leather outerwear and
            workwear, we inspect and measure every item before it enters the
            catalog.
          </p>
          <p className="mt-3.5 max-w-[48ch] text-sm leading-relaxed text-ink-muted sm:mt-4 sm:text-base">
            Choosing pre-loved clothing keeps real craftsmanship in circulation
            across Albania while giving your wardrobe pieces nobody else can
            duplicate.
          </p>
          <div className="mt-7 sm:mt-8">
            <Link
              href="/about"
              className="inline-flex items-center gap-2 rounded-full border border-ink px-6 py-3 text-sm font-medium text-ink transition-[background-color,color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:bg-ink hover:text-card sm:text-base"
            >
              <span>Read our story</span>
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:col-span-7">
          <Reveal delayMs={60}>
            <div className="aspect-[4/5] overflow-hidden bg-surface">
              <img
                src="/images/lookbook-1.jpeg"
                alt="Stack of three vintage brown and black leather jackets on studio concrete"
                loading="lazy"
                className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
              />
            </div>
          </Reveal>
          <Reveal delayMs={130} className="mt-6 sm:mt-12">
            <div className="aspect-[4/5] overflow-hidden bg-surface">
              <img
                src="/images/lookbook-3.jpeg"
                alt="Rust corduroy sherpa-collar Levi's trucker jacket styled with black denim and boots"
                loading="lazy"
                className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
              />
            </div>
          </Reveal>
        </div>
      </div>

      {/* Instagram Community Band */}
      <div className="mt-16 grid grid-cols-1 items-center gap-8 border-t border-hairline pt-14 sm:mt-20 sm:gap-10 sm:pt-16 lg:grid-cols-12">
        <Reveal className="lg:col-span-6">
          <div className="aspect-[4/5] max-h-[620px] w-full overflow-hidden bg-surface">
            <img
              src="/images/lookbook-2.jpeg"
              alt="Black striped leather jacket, tan Levi's corduroy pants, camo bag, and Hunting Vintage studio flatlay"
              loading="lazy"
              className="h-full w-full object-cover object-[center_35%] transition-transform duration-500 ease-out hover:scale-[1.03]"
            />
          </div>
        </Reveal>

        <Reveal delayMs={80} className="lg:col-span-6 lg:pl-6">
          <h2 className="font-serif text-[1.75rem] font-normal leading-tight text-ink sm:text-[1.85rem] md:text-[2.35rem]">
            Follow drops on Instagram
          </h2>
          <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-ink-muted sm:text-base">
            New archival batches land every week on{" "}
            <span className="font-medium text-ink">@huntingvintagealb</span>.
            See styled lookbooks, early previews, and styling notes directly
            from our studio in Albania.
          </p>
          <div className="mt-7 sm:mt-8">
            <a
              href="https://www.instagram.com/huntingvintagealb/"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 text-sm font-medium text-card transition-[background-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:bg-forest-hover sm:text-base"
            >
              <span>Follow @huntingvintagealb</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

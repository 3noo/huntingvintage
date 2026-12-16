import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function HomeHero() {
  return (
    <section className="relative flex min-h-[82dvh] max-h-[920px] w-full items-end overflow-hidden bg-ink md:min-h-[88dvh]">
      {/* Full-bleed studio flatlay photography */}
      <img
        src="/images/Hero.jpeg"
        alt="Curated vintage black leather bomber jacket and brown corduroy trousers flatlay"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Directional horizon clearing for effortless legibility without muddying the garments */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-32"
        style={{
          background:
            "linear-gradient(to bottom, rgba(20, 19, 17, 0.65) 0%, rgba(20, 19, 17, 0) 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
        style={{
          background:
            "linear-gradient(to top, rgba(20, 19, 17, 0.9) 0%, rgba(20, 19, 17, 0.58) 46%, rgba(20, 19, 17, 0) 100%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pb-14 pt-44 sm:px-8 md:pb-20">
        <div className="max-w-4xl animate-editorial-in">
          <h1 className="font-serif text-[clamp(2.85rem,6.8vw,6rem)] font-normal leading-[0.96] tracking-[-0.03em] text-card">
            Discover Unique Vintage Treasures
          </h1>
          <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-[#FAF8F4]/90 animate-editorial-in-delay">
            Curated one-of-one vintage pieces in Albania. Hand-picked archival
            garments ordered Cash on Delivery and confirmed on WhatsApp.
          </p>
          <div className="mt-8 animate-editorial-in-delay">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2.5 rounded-full bg-card px-7 py-3.5 text-base font-medium text-ink transition-[background-color,transform] duration-200 ease-out hover:bg-surface active:scale-[0.99]"
            >
              <span>Explore the Archive</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

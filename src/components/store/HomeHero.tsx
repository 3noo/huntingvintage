import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function HomeHero() {
  return (
    <section className="relative flex min-h-[78dvh] max-h-[900px] w-full items-end overflow-hidden bg-ink sm:min-h-[84dvh] md:min-h-[88dvh]">
      {/* Full-bleed campaign flatlay photography with subtle settle entrance */}
      <img
        src="/images/hero-flatlay.jpeg"
        alt="Curated vintage brown leather jacket, Levi's flare denim, black boots, and archival accessories flatlay"
        className="animate-hero-settle absolute inset-0 h-full w-full object-cover object-[center_42%]"
      />

      {/* Restrained directional gradients: top for navbar legibility, lower horizon for title */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-36 sm:h-40"
        style={{
          background:
            "linear-gradient(to bottom, rgba(20, 19, 17, 0.72) 0%, rgba(20, 19, 17, 0.34) 55%, rgba(20, 19, 17, 0) 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] sm:h-[48%]"
        style={{
          background:
            "linear-gradient(to top, rgba(20, 19, 17, 0.82) 0%, rgba(20, 19, 17, 0.36) 52%, rgba(20, 19, 17, 0) 100%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pb-10 pt-28 sm:px-8 sm:pb-14 sm:pt-32 md:pb-18">
        <div className="max-w-3xl">
          <h1 className="animate-editorial-in font-serif text-[clamp(2.35rem,6vw,5.25rem)] font-normal leading-[0.98] tracking-[-0.03em] text-card">
            Discover Unique Vintage Treasures
          </h1>
          <p className="animate-editorial-in-delay mt-3.5 max-w-[40ch] text-sm leading-relaxed text-[#FAF8F4]/90 sm:mt-4 sm:text-base">
            Curated vintage pieces in Albania, ordered Cash on Delivery.
          </p>
          <div className="animate-editorial-in-cta mt-7 sm:mt-8">
            <Link
              href="/shop"
              className="group relative inline-flex items-center gap-3.5 overflow-hidden rounded-none border border-[#FAF8F4]/80 bg-[#141311]/20 px-9 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-[#FAF8F4] backdrop-blur-[3px] transition-[border-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#FAF8F4] hover:text-[#141311] sm:text-xs"
            >
              {/* Quiet-luxury warm-white fill curtain sweep on hover */}
              <span
                className="pointer-events-none absolute inset-0 -translate-x-full bg-[#FAF8F4] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0"
                aria-hidden="true"
              />
              {/* Subtle diagonal light sheen passing across the glass */}
              <span
                className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#FAF8F4]/35 to-transparent opacity-0 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[420%] group-hover:opacity-100"
                aria-hidden="true"
              />
              {/* Signature 4-point Hunting Vintage spark */}
              <svg
                viewBox="0 0 16 16"
                fill="currentColor"
                className="relative z-10 h-3.5 w-3.5 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-45 group-hover:scale-110"
                aria-hidden="true"
              >
                <path d="M8 0.5C8.55 5.15 10.85 7.45 15.5 8C10.85 8.55 8.55 10.85 8 15.5C7.45 10.85 5.15 8.55 0.5 8C5.15 7.45 7.45 5.15 8 0.5Z" />
              </svg>
              <span className="relative z-10">Shop All</span>
              <ArrowRight
                className="relative z-10 h-3.5 w-3.5 stroke-[1.5] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

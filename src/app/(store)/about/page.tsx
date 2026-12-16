import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description:
    "The story behind Hunting Vintage in Albania: authentic one-of-one garments, sustainable sourcing, and Cash on Delivery policies.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 md:py-20">
      {/* Intro */}
      <section className="max-w-3xl">
        <h1 className="font-serif text-[clamp(2.4rem,5vw,4.25rem)] font-normal leading-[1.02] tracking-[-0.03em] text-ink">
          About Hunting Vintage
        </h1>
        <p className="mt-6 max-w-[60ch] text-base leading-relaxed text-ink-muted">
          At Hunting Vintage, we are dedicated to reviving the lasting character
          of vintage fashion across Albania. Our mission is to curate a focused
          archive of authentic, one-of-one garments that carry real history,
          heavyweight fabrics, and individuality you cannot find on fast-fashion
          racks.
        </p>
      </section>

      {/* Editorial Studio Image */}
      <section className="mt-12 overflow-hidden bg-surface">
        <img
          src="/images/Hero6.jpeg"
          alt="Curated vintage flatlay styled on studio concrete"
          className="max-h-[640px] w-full object-cover"
        />
      </section>

      {/* Authenticity & Vision */}
      <section className="mt-20 grid grid-cols-1 items-center gap-12 border-t border-hairline pt-16 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          <h2 className="font-serif text-[1.85rem] font-normal leading-tight text-ink md:text-[2.35rem]">
            Hand-sourced and individually inspected
          </h2>
          <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-ink-muted">
            Our team works to source, launder, steam, and inspect every single
            garment before photographing it on our concrete studio floor. We
            list exact flat measurements and honest condition notes so you know
            exactly how each piece fits before ordering.
          </p>
          <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-ink-muted">
            By keeping pre-loved garments in circulation, we celebrate Albanian
            street style while making sustainable wardrobe choices effortless.
          </p>
        </div>

        <div className="aspect-[4/5] overflow-hidden bg-surface lg:col-span-6">
          <img
            src="/images/highlight-22.jpeg"
            alt="Vintage Wu-Tang Clan archival jersey flatlay"
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Pricing, Delivery & Policies */}
      <section className="mt-20 border-t border-hairline pt-16">
        <h2 className="font-serif text-[1.85rem] font-normal leading-tight text-ink md:text-[2.35rem]">
          Ordering, pricing, and delivery
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="border-t border-hairline pt-6">
            <h3 className="text-base font-semibold text-ink">
              Strict 1-of-1 availability
            </h3>
            <p className="mt-2.5 text-base leading-relaxed text-ink-muted">
              Every listing represents one physical garment. When you place a
              checkout request, the piece is reserved immediately while we
              confirm your order on WhatsApp.
            </p>
          </div>

          <div className="border-t border-hairline pt-6">
            <h3 className="text-base font-semibold text-ink">
              Cash on Delivery (Pagesë në Dorëzim)
            </h3>
            <p className="mt-2.5 text-base leading-relaxed text-ink-muted">
              All prices are listed in Albanian Lekë (ALL). You pay in cash when
              the courier hands over your package. No account or credit card is
              required.
            </p>
          </div>

          <div className="border-t border-hairline pt-6">
            <h3 className="text-base font-semibold text-ink">
              Fast WhatsApp support
            </h3>
            <p className="mt-2.5 text-base leading-relaxed text-ink-muted">
              Need an extra measurement or styling question before ordering?
              Reach us on Instagram{" "}
              <a
                href="https://www.instagram.com/huntingvintagealb/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline decoration-hairline underline-offset-4 hover:text-forest"
              >
                @huntingvintagealb
              </a>{" "}
              or email{" "}
              <a
                href="mailto:huntingvintageal1@gmail.com"
                className="font-medium text-ink underline decoration-hairline underline-offset-4 hover:text-forest"
              >
                huntingvintageal1@gmail.com
              </a>
              .
            </p>
          </div>
        </div>

        <div className="mt-14">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
          >
            <span>Shop the Archive</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}

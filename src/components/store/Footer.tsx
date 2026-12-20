import React from "react";
import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-hairline bg-ink text-canvas">
      <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8 sm:py-14 md:py-20">
        <div className="grid grid-cols-1 gap-6 sm:gap-10 md:grid-cols-12 md:gap-8">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center focus-visible:rounded-sm"
              aria-label="Hunting Vintage Home"
            >
              <img
                src="/images/logo-light.png"
                alt="Hunting Vintage"
                className="h-9 w-auto object-contain sm:h-11 md:h-12"
              />
              <span className="sr-only">Hunting Vintage</span>
            </Link>
            <p className="mt-3 max-w-[42ch] text-[13px] leading-relaxed text-[#F4F1EC]/75 md:mt-4 md:text-base">
              Curated vintage clothing in Tirana, Albania. Hand-sourced,
              inspected, and delivered Cash on Delivery after WhatsApp
              confirmation.
            </p>
          </div>

          {/* Archive & Connect — 2 side-by-side columns on mobile, spread on md+ */}
          <div className="grid grid-cols-2 gap-6 md:col-span-7 md:grid-cols-7 md:gap-8">
            {/* Shop Links */}
            <div className="md:col-span-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#F4F1EC]/55 md:text-sm md:normal-case md:tracking-normal">
                Shop
              </p>
              <ul className="mt-2.5 space-y-2 text-[13px] md:mt-4 md:space-y-2.5 md:text-base">
                <li>
                  <Link
                    href="/shop"
                    className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                  >
                    Shop all pieces
                  </Link>
                </li>
                <li>
                  <Link
                    href="/shop?category=Jerseys"
                    className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                  >
                    Retro jerseys
                  </Link>
                </li>
                <li>
                  <Link
                    href="/shop?category=Jackets"
                    className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                  >
                    Jackets &amp; outerwear
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                  >
                    Story &amp; policies
                  </Link>
                </li>
              </ul>
            </div>

            {/* Connect & Contact */}
            <div className="md:col-span-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#F4F1EC]/55 md:text-sm md:normal-case md:tracking-normal">
                Connect
              </p>
              <ul className="mt-2.5 space-y-2 text-[13px] md:mt-4 md:space-y-2.5 md:text-base">
                <li>
                  <a
                    href="https://www.instagram.com/huntingvintagealb/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                  >
                    <span className="md:hidden">Instagram</span>
                    <span className="hidden md:inline">
                      Instagram @huntingvintagealb
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.tiktok.com/@huntingvintagealb"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                  >
                    <span className="md:hidden">TikTok</span>
                    <span className="hidden md:inline">
                      TikTok @huntingvintagealb
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:huntingvintageal1@gmail.com"
                    className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                  >
                    <span className="md:hidden">Email</span>
                    <span className="hidden md:inline">
                      huntingvintageal1@gmail.com
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4F1EC]/15 pt-4 text-[11px] text-[#F4F1EC]/65 md:mt-14 md:gap-4 md:pt-8 md:text-sm">
          <p>© {year} Hunting Vintage Albania.</p>
          <span>Pagesë në Dorëzim · Cash on Delivery</span>
        </div>
      </div>
    </footer>
  );
}

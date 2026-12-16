import React from "react";
import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-hairline bg-ink text-canvas">
      <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 md:py-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-8">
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
                className="h-12 w-auto object-contain"
              />
              <span className="sr-only">Hunting Vintage</span>
            </Link>
            <p className="mt-4 max-w-[42ch] text-base leading-relaxed text-[#F4F1EC]/75">
              Curated one-of-one vintage clothing in Tirana, Albania. Every piece
              is hand-sourced, inspected, and delivered Cash on Delivery after
              WhatsApp confirmation.
            </p>
          </div>

          {/* Archive Links */}
          <div className="md:col-span-3">
            <p className="text-sm font-medium text-[#F4F1EC]/55">Archive</p>
            <ul className="mt-4 space-y-2.5 text-base">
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
                  Jackets & outerwear
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                >
                  Story & policies
                </Link>
              </li>
            </ul>
          </div>

          {/* Connect & Contact */}
          <div className="md:col-span-4">
            <p className="text-sm font-medium text-[#F4F1EC]/55">Connect</p>
            <ul className="mt-4 space-y-2.5 text-base">
              <li>
                <a
                  href="https://www.instagram.com/huntingvintagealb/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                >
                  Instagram @huntingvintagealb
                </a>
              </li>
              <li>
                <a
                  href="https://www.tiktok.com/@huntingvintagealb"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                >
                  TikTok @huntingvintagealb
                </a>
              </li>
              <li>
                <a
                  href="mailto:huntingvintageal1@gmail.com"
                  className="text-[#F4F1EC]/85 transition-colors duration-150 hover:text-canvas"
                >
                  huntingvintageal1@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-[#F4F1EC]/15 pt-8 text-sm text-[#F4F1EC]/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Hunting Vintage Albania. All pieces are 1 of 1.</p>
          <div className="flex items-center gap-6">
            <span>Pagesë në Dorëzim · Cash on Delivery</span>
            <Link
              href="/admin"
              className="text-[#F4F1EC]/55 transition-colors duration-150 hover:text-canvas"
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

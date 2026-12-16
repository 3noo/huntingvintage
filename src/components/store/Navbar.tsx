"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";

const DROP_BAR_KEY = "hunting_vintage_drop_bar_dismissed_v1";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/shop?onSale=true", label: "On Sale" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();
  const { count, openDrawer } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showDropBar, setShowDropBar] = useState(true);

  const isHeroPage = pathname === "/";

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DROP_BAR_KEY) === "1") {
        setShowDropBar(false);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleDismissDropBar = () => {
    setShowDropBar(false);
    try {
      window.sessionStorage.setItem(DROP_BAR_KEY, "1");
    } catch {
      // Ignore storage access errors
    }
  };

  const overHero = isHeroPage && !scrolled && !mobileOpen;

  return (
    <div
      className={[
        isHeroPage ? "fixed inset-x-0 top-0" : "sticky top-0",
        "z-40",
      ].join(" ")}
    >
      {/* Sleek Single-Line Editorial Drop Bar */}
      {showDropBar && (
        <div className="border-b border-[#FAF8F4]/10 bg-ink text-canvas">
          <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-8 sm:py-2 sm:text-sm">
            <div className="flex min-w-0 items-center gap-x-2.5 overflow-hidden text-[#F4F1EC]/90 sm:gap-x-4">
              <span className="truncate">
                <span className="sm:hidden">Vintage · COD Albania</span>
                <span className="hidden sm:inline">
                  Curated vintage · Cash on delivery across Albania
                </span>
              </span>
              <span className="text-[#F4F1EC]/35" aria-hidden="true">
                |
              </span>
              <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
                <Link
                  href="/shop?onSale=true"
                  className="whitespace-nowrap font-medium text-card underline decoration-[#FAF8F4]/45 underline-offset-4 transition-colors duration-150 hover:decoration-card"
                >
                  <span className="sm:hidden">Offers</span>
                  <span className="hidden sm:inline">Archive Offers</span>
                </Link>
                <Link
                  href="/shop?bundle=true"
                  className="whitespace-nowrap font-medium text-card underline decoration-[#FAF8F4]/45 underline-offset-4 transition-colors duration-150 hover:decoration-card"
                >
                  <span className="sm:hidden">1+1</span>
                  <span className="hidden sm:inline">1+1 Drops</span>
                </Link>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissDropBar}
              className="shrink-0 p-1 text-[#F4F1EC]/65 transition-colors duration-150 hover:text-card"
              aria-label="Dismiss announcement bar"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Main Single-Line Navigation */}
      <header
        className={[
          "transition-[background-color,border-color,color] duration-200 ease-out",
          overHero
            ? "border-b border-transparent bg-transparent text-card"
            : "border-b border-hairline bg-[#F4F1EC]/95 text-ink backdrop-blur-md",
        ].join(" ")}
      >
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-4 sm:h-16 sm:px-8 md:h-[74px]">
          {/* Brand Wordmark */}
          <Link
            href="/"
            className="group inline-flex items-center focus-visible:rounded-sm"
            aria-label="Hunting Vintage Home"
          >
            <img
              src={overHero ? "/images/logo-light.png" : "/images/logo-dark.png"}
              alt="Hunting Vintage"
              className="h-8 w-auto object-contain transition-transform duration-200 ease-out group-hover:scale-[1.03] sm:h-10 md:h-11"
            />
            <span className="sr-only">Hunting Vintage</span>
          </Link>

          {/* Desktop Single-Line Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-8 md:flex"
          >
            {NAV_LINKS.map((link) => {
              const isPlainPath = !link.href.includes("?");
              const active =
                isPlainPath &&
                (pathname === link.href ||
                  pathname.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={[
                    "text-sm font-medium transition-opacity duration-150 ease-out",
                    overHero
                      ? active
                        ? "text-card underline decoration-[#FAF8F4]/70 underline-offset-4"
                        : "text-[#FAF8F4]/85 hover:text-card"
                      : active
                      ? "text-ink underline decoration-forest underline-offset-4"
                      : "text-ink-muted hover:text-ink",
                  ].join(" ")}
                >
                  {link.label}
                </Link>
              );
            })}

            <button
              type="button"
              onClick={openDrawer}
              className={[
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-[background-color,color,border-color] duration-150 ease-out",
                overHero
                  ? "border border-[#FAF8F4]/40 bg-[#FAF8F4]/10 text-card backdrop-blur-sm hover:bg-[#FAF8F4]/20"
                  : "border border-hairline bg-card text-ink hover:border-[#141311]/40",
              ].join(" ")}
              aria-label={`Open shopping bag with ${count} ${count === 1 ? "piece" : "pieces"}`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Bag</span>
              <span className="tabular-nums font-semibold">({count})</span>
            </button>
          </nav>

          {/* Mobile Actions */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={openDrawer}
              className={[
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 sm:text-sm",
                overHero
                  ? "border border-[#FAF8F4]/40 bg-[#FAF8F4]/10 text-card backdrop-blur-sm"
                  : "border border-hairline bg-card text-ink",
              ].join(" ")}
              aria-label={`Open shopping bag with ${count} pieces`}
            >
              <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="tabular-nums">{count}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileOpen && (
          <div className="border-t border-hairline bg-canvas px-5 py-5 text-ink md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-4">
              <Link
                href="/"
                className="py-1 text-base font-medium text-ink hover:text-forest"
              >
                Home
              </Link>
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="py-1 text-base font-medium text-ink hover:text-forest"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/shop?bundle=true"
                className="py-1 text-base font-medium text-ink hover:text-forest"
              >
                1+1 Drops
              </Link>
              <Link
                href="/checkout"
                className="py-1 text-base font-medium text-ink hover:text-forest"
              >
                Checkout
              </Link>
            </nav>
          </div>
        )}
      </header>
    </div>
  );
}

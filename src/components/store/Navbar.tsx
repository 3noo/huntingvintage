"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/shop?onSale=true", label: "On Sale" },
  { href: "/about", label: "About" },
];

const MOBILE_MENU_LINKS = [
  { num: "01", href: "/shop", label: "Shop All" },
  { num: "02", href: "/shop?onSale=true", label: "On Sale" },
  { num: "03", href: "/about", label: "Our Story" },
  { num: "04", href: "/checkout", label: "Checkout / Bag" },
];

export function Navbar() {
  const pathname = usePathname();
  const { count, openDrawer } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuCycle, setMenuCycle] = useState(0);
  const [bagPulseKey, setBagPulseKey] = useState(0);

  const prevCountRef = useRef<number | null>(null);
  const prevMobileOpenRef = useRef(false);

  const isHeroPage = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Tactile pop micro-animation when bag count increments
  useEffect(() => {
    if (prevCountRef.current !== null && count > prevCountRef.current) {
      setBagPulseKey((k) => k + 1);
    }
    prevCountRef.current = count;
  }, [count]);

  // Replay staggered links when mobile menu opens
  useEffect(() => {
    if (mobileOpen && !prevMobileOpenRef.current) {
      setMenuCycle((c) => c + 1);
    }
    prevMobileOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  // Body scroll lock & Escape close for mobile menu drawer
  useEffect(() => {
    if (!mobileOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const overHero = isHeroPage && !scrolled && !mobileOpen;

  return (
    <>
      <header
        className={[
          isHeroPage ? "fixed inset-x-0 top-0" : "sticky top-0",
          "z-40 transition-[background-color,border-color,color] duration-200 ease-out",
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

          {/* Desktop Single-Line Navigation with Left-to-Right Animated Underline */}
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
                    "relative py-1 text-sm font-medium transition-colors duration-200 ease-out",
                    "after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)]",
                    overHero
                      ? active
                        ? "text-card after:scale-x-100 after:bg-[#FAF8F4]"
                        : "text-[#FAF8F4]/85 hover:text-card after:scale-x-0 after:bg-[#FAF8F4] hover:after:scale-x-100"
                      : active
                      ? "text-ink after:scale-x-100 after:bg-ink"
                      : "text-ink-muted hover:text-ink after:scale-x-0 after:bg-ink hover:after:scale-x-100",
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
              <span
                key={bagPulseKey}
                className={[
                  "tabular-nums font-semibold",
                  bagPulseKey > 0 ? "animate-bag-pop" : "",
                ].join(" ")}
              >
                ({count})
              </span>
            </button>
          </nav>

          {/* Mobile Actions: Bag + Animated 2-Line Architectural Hamburger */}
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
              <ShoppingBag
                className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                aria-hidden="true"
              />
              <span
                key={`m-${bagPulseKey}`}
                className={[
                  "tabular-nums",
                  bagPulseKey > 0 ? "animate-bag-pop" : "",
                ].join(" ")}
              >
                {count}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 flex-col items-center justify-center gap-[5px] transition-opacity duration-150 hover:opacity-75"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              <span
                className={[
                  "block h-[1.5px] w-5 bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  mobileOpen ? "translate-y-[3.25px] rotate-45" : "",
                ].join(" ")}
                aria-hidden="true"
              />
              <span
                className={[
                  "block h-[1.5px] w-5 bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  mobileOpen ? "-translate-y-[3.25px] -rotate-45" : "",
                ].join(" ")}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Height Zara-Style Slide-In Mobile Editorial Menu Drawer (Always Mounted) */}
      <div
        className={[
          "fixed inset-0 z-50 flex justify-end transition-[visibility] duration-[450ms] md:hidden",
          mobileOpen
            ? "visible pointer-events-auto"
            : "invisible pointer-events-none",
        ].join(" ")}
        role="dialog"
        aria-modal={mobileOpen}
        aria-hidden={!mobileOpen}
        aria-label="Mobile menu"
      >
        {/* Fading Backdrop Scrim */}
        <div
          className={[
            "fixed inset-0 bg-[#141311]/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
            mobileOpen ? "opacity-100" : "opacity-0",
          ].join(" ")}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />

        {/* Slide-Over Parchment Panel */}
        <aside
          className={[
            "relative z-10 flex h-full w-[88vw] max-w-[380px] flex-col border-l border-hairline bg-canvas text-ink shadow-2xl",
            "transform-gpu transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
            mobileOpen ? "translate-x-0" : "translate-x-full",
          ].join(" ")}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-hairline px-6 py-5">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center"
              aria-label="Hunting Vintage Home"
            >
              <img
                src="/images/logo-dark.png"
                alt="Hunting Vintage"
                className="h-8 w-auto object-contain"
              />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center border border-hairline bg-card text-ink transition-colors duration-150 hover:border-ink"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Staggered Large Newsreader Editorial Links */}
          <nav
            aria-label="Mobile editorial navigation"
            className="flex flex-1 flex-col justify-center px-6 py-8"
          >
            <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.18em] text-ink-muted">
              Menu
            </p>
            <ul className="divide-y divide-hairline border-y border-hairline">
              {MOBILE_MENU_LINKS.map((item, idx) => (
                <li
                  key={`${menuCycle}-${item.num}`}
                  style={{ animationDelay: `${80 + idx * 45}ms` }}
                  className={mobileOpen ? "animate-drawer-item" : ""}
                >
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="group flex items-baseline justify-between gap-4 py-5 text-ink transition-colors duration-150 hover:text-forest"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="text-[11px] font-medium uppercase tracking-[0.14em] tabular-nums text-ink-muted">
                        {item.num}
                      </span>
                      <span className="font-serif text-[1.6rem] font-normal leading-none tracking-[-0.02em]">
                        {item.label}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-ink"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Grounded Editorial Bottom Strip */}
          <div className="border-t border-hairline bg-card px-6 py-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
              <a
                href="https://www.instagram.com/huntingvintagealb/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink transition-colors duration-150 hover:text-forest"
              >
                Instagram @huntingvintagealb
              </a>
              <span className="opacity-45" aria-hidden="true">
                ·
              </span>
              <a
                href="https://www.tiktok.com/@huntingvintagealb"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors duration-150 hover:text-ink"
              >
                TikTok
              </a>
            </div>
            <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-ink-muted">
              Tirana, Albania · Cash on Delivery
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

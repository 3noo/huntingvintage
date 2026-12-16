"use client";

import { useEffect, useState, useCallback, createContext, useContext } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LogOut,
  Package,
  ShoppingBag,
  Info,
} from "lucide-react";
import type { AdminSession } from "@/types";

interface AdminSessionContextValue {
  session: AdminSession | null;
  pendingCount: number | null;
  setPendingCount: (count: number) => void;
}

const AdminSessionContext = createContext<AdminSessionContextValue>({
  session: null,
  pendingCount: null,
  setPendingCount: () => {},
});

export function useAdminContext() {
  return useContext(AdminSessionContext);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session", { cache: "no-store" });
      if (!res.ok) {
        router.replace("/admin/login");
        return;
      }
      const data: AdminSession = await res.json();
      if (!data.authenticated) {
        router.replace("/admin/login");
        return;
      }
      setSession(data);
    } catch {
      router.replace("/admin/login");
    } finally {
      setChecking(false);
    }
  }, [router]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    if (!session?.authenticated || pendingCount !== null) return;
    fetch("/api/orders?status=pending", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.orders)) {
          setPendingCount(data.orders.length);
        }
      })
      .catch(() => {});
  }, [session?.authenticated, pendingCount]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
    }
  }

  if (checking || !session?.authenticated) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-6">
        <div className="flex items-center gap-3 text-ink-muted text-sm">
          <span
            className="w-4 h-4 rounded-full border-2 border-hairline border-t-forest animate-spin"
            aria-hidden="true"
          />
          <span>Checking archive session...</span>
        </div>
      </div>
    );
  }

  const isOrdersActive = pathname === "/admin" || pathname.startsWith("/admin/orders");
  const isInventoryActive = pathname.startsWith("/admin/inventory");

  return (
    <AdminSessionContext.Provider
      value={{ session, pendingCount, setPendingCount }}
    >
      <div className="min-h-screen bg-canvas text-ink flex flex-col">
        {session.demoMode && (
          <div className="bg-surface border-b border-hairline px-4 sm:px-6 py-2">
            <div className="max-w-7xl mx-auto flex items-center gap-2 text-[13px] text-ink-muted">
              <Info className="w-4 h-4 shrink-0 text-forest" aria-hidden="true" />
              <p>
                Local Demo Mode: connect Supabase in{" "}
                <span className="font-medium text-ink">.env.local</span> for
                production.
              </p>
            </div>
          </div>
        )}

        <header className="sticky top-0 z-30 bg-[#F4F1EC]/95 backdrop-blur-sm border-b border-hairline">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6 min-w-0">
              <Link
                href="/admin"
                className="flex items-center gap-3 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest rounded-sm"
              >
                <img
                  src="/images/logo-dark.png"
                  alt="Hunting Vintage"
                  className="h-9 sm:h-10 w-auto object-contain"
                />
                <span className="text-[13px] font-medium text-ink-muted border-l border-hairline pl-3">
                  Admin
                </span>
              </Link>

              <nav
                aria-label="Admin sections"
                className="hidden md:flex items-center gap-1 h-16"
              >
                <Link
                  href="/admin"
                  className={`relative h-16 px-3.5 inline-flex items-center gap-2 text-sm font-medium transition-colors duration-200 ${
                    isOrdersActive
                      ? "text-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Orders</span>
                  {pendingCount !== null && pendingCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[13px] leading-none font-medium tabular-nums rounded-sm bg-status-reserved-bg text-status-reserved">
                      {pendingCount}
                    </span>
                  )}
                  {isOrdersActive && (
                    <span
                      className="absolute inset-x-3 bottom-0 h-0.5 bg-forest"
                      aria-hidden="true"
                    />
                  )}
                </Link>

                <Link
                  href="/admin/inventory"
                  className={`relative h-16 px-3.5 inline-flex items-center gap-2 text-sm font-medium transition-colors duration-200 ${
                    isInventoryActive
                      ? "text-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Package className="w-4 h-4" aria-hidden="true" />
                  <span>Inventory</span>
                  {isInventoryActive && (
                    <span
                      className="absolute inset-x-3 bottom-0 h-0.5 bg-forest"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <div className="hidden sm:flex items-center gap-3 text-[13px] text-ink-muted">
                <Link
                  href="/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-ink transition-colors duration-200"
                >
                  <span>Storefront</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/shop"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-ink transition-colors duration-200"
                >
                  <span>Shop</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {session.email && (
                <span className="hidden lg:inline text-[13px] text-ink-muted border-l border-hairline pl-4">
                  {session.email}
                </span>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-ink border border-hairline bg-card hover:bg-surface rounded-sm transition-colors duration-200 disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>
          </div>

          {/* Mobile secondary nav strip */}
          <div className="md:hidden border-t border-hairline px-4 flex items-center justify-between gap-2 bg-canvas">
            <nav aria-label="Mobile admin sections" className="flex items-center gap-1">
              <Link
                href="/admin"
                className={`relative py-2.5 px-3 inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-200 ${
                  isOrdersActive ? "text-ink" : "text-ink-muted"
                }`}
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>Orders</span>
                {pendingCount !== null && pendingCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[13px] leading-none font-medium tabular-nums rounded-sm bg-status-reserved-bg text-status-reserved">
                    {pendingCount}
                  </span>
                )}
                {isOrdersActive && (
                  <span
                    className="absolute inset-x-2 bottom-0 h-0.5 bg-forest"
                    aria-hidden="true"
                  />
                )}
              </Link>
              <Link
                href="/admin/inventory"
                className={`relative py-2.5 px-3 inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-200 ${
                  isInventoryActive ? "text-ink" : "text-ink-muted"
                }`}
              >
                <Package className="w-4 h-4" aria-hidden="true" />
                <span>Inventory</span>
                {isInventoryActive && (
                  <span
                    className="absolute inset-x-2 bottom-0 h-0.5 bg-forest"
                    aria-hidden="true"
                  />
                )}
              </Link>
            </nav>

            <div className="flex items-center gap-3 text-[13px] text-ink-muted">
              <Link
                href="/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-ink"
              >
                <span>Site</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/shop"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-ink"
              >
                <span>Shop</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </AdminSessionContext.Provider>
  );
}

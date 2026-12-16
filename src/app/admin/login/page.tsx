"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Info, KeyRound, Loader2 } from "lucide-react";
import type { AdminSession } from "@/types";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AdminSession | null) => {
        if (!active) return;
        if (data?.authenticated) {
          router.replace("/admin");
          return;
        }
        setDemoMode(Boolean(data?.demoMode));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  function fillDemoCredentials() {
    setEmail("admin@huntingvintage.al");
    setPassword("vintage2026");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }

      router.replace("/admin");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {demoMode && (
        <div className="bg-surface border-b border-hairline px-4 sm:px-6 py-2">
          <div className="max-w-5xl mx-auto flex items-center justify-center gap-2 text-[13px] text-ink-muted">
            <Info className="w-4 h-4 shrink-0 text-forest" aria-hidden="true" />
            <p>
              Local Demo Mode: connect Supabase in{" "}
              <span className="font-medium text-ink">.env.local</span> for
              production.
            </p>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors duration-200"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to storefront</span>
            </Link>
          </div>

          <div className="bg-card border border-hairline rounded-sm p-6 sm:p-8">
            <div className="mb-6">
              <img
                src="/images/logo-dark.png"
                alt="Hunting Vintage"
                className="h-11 w-auto object-contain mb-4"
              />
              <h1 className="font-serif text-3xl font-medium tracking-[-0.025em] text-ink leading-tight">
                Archive admin
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Sign in to manage orders and 1-of-1 stock
              </p>
            </div>

            {checkingSession ? (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-ink-muted">
                <Loader2 className="w-4 h-4 animate-spin text-forest" aria-hidden="true" />
                <span>Checking session...</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-sm bg-status-sold-bg border border-[#E3BCBC] text-status-sold text-sm"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-ink mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@huntingvintage.al"
                    className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-hairline bg-canvas text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-ink mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-hairline bg-canvas text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-sm bg-forest text-card hover:bg-forest-hover transition-colors duration-200 disabled:opacity-60"
                >
                  {submitting && (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{submitting ? "Signing in..." : "Sign in"}</span>
                </button>
              </form>
            )}

            {demoMode && !checkingSession && (
              <div className="mt-6 pt-5 border-t border-hairline">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-[13px] text-ink-muted space-y-1">
                    <p className="font-medium text-ink flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                      <span>Demo credentials</span>
                    </p>
                    <p className="tabular-nums">
                      Email: <span className="text-ink">admin@huntingvintage.al</span>
                    </p>
                    <p className="tabular-nums">
                      Password: <span className="text-ink">vintage2026</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={fillDemoCredentials}
                    className="shrink-0 px-3 py-1.5 text-[13px] font-medium rounded-sm border border-hairline bg-canvas text-ink hover:bg-surface transition-colors duration-200"
                  >
                    Quick fill
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

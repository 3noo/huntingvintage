import crypto from "crypto";
import { cookies } from "next/headers";
import type { AdminSession } from "@/types";
import {
  createSupabaseServerClient,
  isSupabaseAuthConfigured,
} from "./supabase/server";

const SESSION_COOKIE_NAME = "hv_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function isDemoMode(): boolean {
  return !isSupabaseAuthConfigured();
}

function getDemoCredentials() {
  return {
    email: (process.env.ADMIN_EMAIL || "admin@huntingvintage.al").trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "vintage2026",
  };
}

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "hunting-vintage-local-dev-session-secret-change-in-prod"
  );
}

interface SignedPayload {
  email: string;
  exp: number;
}

function signSessionToken(payload: SignedPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

function verifySessionToken(token: string): SignedPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SignedPayload;
    if (!parsed.email || typeof parsed.exp !== "number") return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession> {
  if (!isDemoMode()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        return { authenticated: false, email: null, demoMode: false };
      }
      const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const userEmail = data.user.email?.toLowerCase() ?? null;
      if (allowedEmail && userEmail !== allowedEmail) {
        return { authenticated: false, email: null, demoMode: false };
      }
      return { authenticated: true, email: userEmail, demoMode: false };
    } catch {
      return { authenticated: false, email: null, demoMode: false };
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return { authenticated: false, email: null, demoMode: true };
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return { authenticated: false, email: null, demoMode: true };
  }

  return { authenticated: true, email: payload.email, demoMode: true };
}

export async function requireAdmin(): Promise<AdminSession | null> {
  const session = await getAdminSession();
  return session.authenticated ? session : null;
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string; session?: AdminSession }> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isDemoMode()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error || !data.user) {
        return { ok: false, error: "Invalid email or password." };
      }

      const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      if (allowedEmail && data.user.email?.toLowerCase() !== allowedEmail) {
        await supabase.auth.signOut();
        return { ok: false, error: "This account does not have admin access." };
      }

      return {
        ok: true,
        session: {
          authenticated: true,
          email: data.user.email ?? normalizedEmail,
          demoMode: false,
        },
      };
    } catch {
      return { ok: false, error: "Authentication service error." };
    }
  }

  const creds = getDemoCredentials();
  if (normalizedEmail !== creds.email || password !== creds.password) {
    return { ok: false, error: "Invalid email or password." };
  }

  const token = signSessionToken({
    email: creds.email,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return {
    ok: true,
    session: {
      authenticated: true,
      email: creds.email,
      demoMode: true,
    },
  };
}

export async function logoutAdmin(): Promise<void> {
  if (!isDemoMode()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

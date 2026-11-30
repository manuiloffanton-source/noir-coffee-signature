import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import {
  createSupabasePublicClient,
  createSupabaseServiceClient,
  hasSupabaseConfig,
} from "@/lib/db/supabaseAdapter";

export const SESSION_COOKIE_NAME = "noir_admin_session";
const SESSION_TTL_SEC = 60 * 60 * 8; // 8 часов

let cachedSecret: string | null = null;

function getSessionSecret(): string {
  if (cachedSecret) return cachedSecret;
  const fromEnv = process.env.AUTH_SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 32) {
    cachedSecret = fromEnv;
    return cachedSecret;
  }
  const keyFile = path.join(process.cwd(), ".noir-session.key");
  if (fs.existsSync(keyFile)) {
    const existing = fs.readFileSync(keyFile, "utf8").trim();
    if (existing.length >= 32) {
      cachedSecret = existing;
      return cachedSecret;
    }
  }
  const generated = crypto.randomBytes(32).toString("hex");
  try {
    fs.writeFileSync(keyFile, `${generated}\n`, { mode: 0o600 });
  } catch {
    // На read-only ФС держим ключ только в памяти процесса
  }
  cachedSecret = generated;
  return cachedSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexDigest] = parts;
  const expected = Buffer.from(hexDigest, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export interface AdminSessionPayload {
  userId: string;
  email: string;
  role: "owner" | "admin";
  exp: number;
}

export function signSessionToken(payload: Omit<AdminSessionPayload, "exp">): string {
  const full: AdminSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const body = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string): AdminSessionPayload | null {
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (
      !parsed.userId ||
      !parsed.email ||
      (parsed.role !== "owner" && parsed.role !== "admin") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

// Простой и надёжный Rate Limiter для защиты входа от подбора пароля
const LOGIN_ATTEMPTS = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = LOGIN_ATTEMPTS.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(key: string) {
  const now = Date.now();
  const entry = LOGIN_ATTEMPTS.get(key);
  if (!entry || now > entry.resetAt) {
    LOGIN_ATTEMPTS.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLogins(key: string) {
  LOGIN_ATTEMPTS.delete(key);
}

export async function authenticateAdminCredentials(
  email: string,
  password: string
): Promise<AdminSessionPayload | null> {
  if (hasSupabaseConfig()) {
    const pub = createSupabasePublicClient();
    const { data, error } = await pub.auth.signInWithPassword({ email, password });
    if (error || !data.user) return null;

    // Проверяем роль строго в защищённой таблице admin_users, НЕ в user_metadata
    const srv = createSupabaseServiceClient();
    const { data: adminRow } = await srv
      .from("admin_users")
      .select("user_id, email, role, is_active")
      .eq("user_id", data.user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (!adminRow) return null;
    const role = adminRow.role === "owner" ? "owner" : "admin";
    return {
      userId: String(adminRow.user_id),
      email: String(adminRow.email),
      role,
      exp: 0,
    };
  }

  const user = sqliteRepo.findAdminByEmail(email);
  if (!user || !user.isActive) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;

  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: 0,
  };
}

export async function getCurrentAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  // Перепроверяем, что администратор всё ещё активен в БД
  if (!hasSupabaseConfig()) {
    const user = sqliteRepo.findAdminByEmail(payload.email);
    if (!user || !user.isActive) return null;
  }
  return payload;
}

export function shouldUseSecureCookie(requestHeaders: Headers): boolean {
  if (process.env.NOIR_FORCE_HTTPS_COOKIE === "true") return true;
  const proto = requestHeaders.get("x-forwarded-proto");
  if (proto === "https") return true;
  return false;
}

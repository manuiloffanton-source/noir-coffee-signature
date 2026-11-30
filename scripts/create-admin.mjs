#!/usr/bin/env node
/**
 * Безопасный CLI-скрипт создания или обновления административного аккаунта NOIR Management.
 * Пароль НИКОГДА не хранится в коде — передаётся через аргументы, переменные окружения
 * или вводится интерактивно в терминале.
 *
 * Пример запуска:
 *   npm run create-admin -- --email=owner@noir.coffee --password="ВашНадёжныйПароль123!" --role=owner
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { DatabaseSync } from "node:sqlite";

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (const a of args) {
    if (a.startsWith("--email=")) out.email = a.slice("--email=".length).trim();
    if (a.startsWith("--password=")) out.password = a.slice("--password=".length);
    if (a.startsWith("--role=")) out.role = a.slice("--role=".length).trim();
  }
  out.email = out.email || process.env.NOIR_ADMIN_EMAIL || "";
  out.password = out.password || process.env.NOIR_ADMIN_PASSWORD || "";
  out.role = out.role || "owner";
  return out;
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans);
    })
  );
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

async function main() {
  const parsed = parseArgs();
  const email = (parsed.email || (await ask("Email администратора: "))).trim().toLowerCase();
  const password = parsed.password || (await ask("Пароль (не менее 8 символов): "));
  const role = parsed.role === "admin" ? "admin" : "owner";

  if (!email || !email.includes("@")) {
    console.error("Ошибка: укажите корректный email.");
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error("Ошибка: пароль должен содержать минимум 8 символов.");
    process.exit(1);
  }

  const dataDir = path.join(process.cwd(), "data");
  const dbPath = path.join(dataDir, "noir.sqlite");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('owner', 'admin')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  const hash = hashPassword(password);
  const existing = db
    .prepare("SELECT id FROM admin_users WHERE LOWER(email) = LOWER(?)")
    .get(email);

  if (existing) {
    db.prepare("UPDATE admin_users SET password_hash = ?, role = ?, is_active = 1, updated_at = ? WHERE id = ?")
      .run(hash, role, now, existing.id);
    console.log(`Администратор ${email} (роль: ${role}) успешно обновлён в data/noir.sqlite.`);
  } else {
    const id = `adm-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      "INSERT INTO admin_users (id, email, password_hash, role, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)"
    ).run(id, email, hash, role, now, now);
    console.log(`Администратор ${email} (роль: ${role}) успешно создан в data/noir.sqlite.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

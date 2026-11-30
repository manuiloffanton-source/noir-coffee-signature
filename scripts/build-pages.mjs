#!/usr/bin/env node
/**
 * Собирает статический экспорт NOIR COFFEE — Signature Edition в ./out для GitHub Pages,
 * не затрагивая основной серверный код (SQLite/Supabase + /api/* + /admin).
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const stageDir = path.join(root, ".pages-build");
const outDir = path.join(root, "out");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "/noir-coffee-signature";

fs.rmSync(stageDir, { recursive: true, force: true });
fs.mkdirSync(stageDir, { recursive: true });

// Копируем исходники и конфиги во временную папку сборки
for (const entry of [
  "src",
  "public",
  "package.json",
  "tsconfig.json",
  "postcss.config.mjs",
  "next.config.ts",
]) {
  fs.cpSync(path.join(root, entry), path.join(stageDir, entry), { recursive: true });
}

fs.symlinkSync(path.join(root, "node_modules"), path.join(stageDir, "node_modules"), "dir");

// Удаляем серверные API-маршруты (на статическом хостинге GitHub Pages их нет)
fs.rmSync(path.join(stageDir, "src/app/api"), { recursive: true, force: true });

// Переводим публичные маршруты в режим статической генерации (force-static)
for (const rel of [
  "src/app/page.tsx",
  "src/app/menu/page.tsx",
  "src/app/menu/[slug]/page.tsx",
  "src/app/about/page.tsx",
  "src/app/contacts/page.tsx",
]) {
  const filePath = path.join(stageDir, rel);
  let src = fs.readFileSync(filePath, "utf8");
  src = src.replace(/export const dynamic = "force-dynamic";/g, 'export const dynamic = "force-static";');

  if (rel === "src/app/menu/[slug]/page.tsx") {
    src += `\nexport async function generateStaticParams() {\n  const bundle = await getPublicMenuBundle();\n  return bundle.products.map((p) => ({ slug: p.slug }));\n}\n`;
  }
  fs.writeFileSync(filePath, src, "utf8");
}

// Для /admin запекаем полноценную рабочую CMS (проверка входа выполняется на клиенте через localStorage)
const adminPagePath = path.join(stageDir, "src/app/admin/page.tsx");
let adminSrc = fs.readFileSync(adminPagePath, "utf8");
adminSrc = adminSrc
  .replace(/export const dynamic = "force-dynamic";/g, 'export const dynamic = "force-static";')
  .replace(/import \{ redirect \} from "next\/navigation";\n?/g, "")
  .replace(/import \{ getCurrentAdminSession \} from "@\/lib\/auth\/session";\n?/g, "")
  .replace(
    /const session = await getCurrentAdminSession\(\);\n\s*if \(!session\) \{\n\s*redirect\("\/admin\/login"\);\n\s*\}/g,
    `const session = { userId: "browser-owner", email: "noir@demo.ru", role: "owner" as const, exp: 0 };`
  );
fs.writeFileSync(adminPagePath, adminSrc, "utf8");

// Для /admin/login сохраняем настоящую форму входа <AdminLoginClient /> в статическом виде
const loginPagePath = path.join(stageDir, "src/app/admin/login/page.tsx");
const staticLoginPage = `import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-static";

export default function AdminStaticLoginPage() {
  return <AdminLoginClient dbDriver="sqlite" />;
}
`;
fs.writeFileSync(loginPagePath, staticLoginPage, "utf8");

try {
  execSync("npx next build", {
    cwd: stageDir,
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
      NEXT_PUBLIC_STATIC_EXPORT: "true",
      NEXT_PUBLIC_BASE_PATH: basePath,
    },
  });

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.renameSync(path.join(stageDir, "out"), outDir);
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
  console.log(`\n✓ Статический экспорт для GitHub Pages готов в ${outDir} (basePath=${basePath})`);
} finally {
  fs.rmSync(stageDir, { recursive: true, force: true });
}

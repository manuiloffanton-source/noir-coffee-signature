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

// Для /admin запекаем полноценную рабочую CMS с предзагруженными данными (сохранение в localStorage)
const adminPagePath = path.join(stageDir, "src/app/admin/page.tsx");
let adminSrc = fs.readFileSync(adminPagePath, "utf8");
adminSrc = adminSrc
  .replace(/export const dynamic = "force-dynamic";/g, 'export const dynamic = "force-static";')
  .replace(/import \{ redirect \} from "next\/navigation";\n?/g, "")
  .replace(/import \{ getCurrentAdminSession \} from "@\/lib\/auth\/session";\n?/g, "")
  .replace(
    /const session = await getCurrentAdminSession\(\);\n\s*if \(!session\) \{\n\s*redirect\("\/admin\/login"\);\n\s*\}/g,
    `const session = { userId: "browser-owner", email: "owner@noir.coffee", role: "owner" as const, exp: 0 };`
  );
fs.writeFileSync(adminPagePath, adminSrc, "utf8");

// Для /admin/login делаем прямой вход в рабочую браузерную CMS (/admin)
const staticLoginPage = `import Link from "next/link";
import { Lock, ArrowRight, ArrowLeft } from "lucide-react";

export const dynamic = "force-static";

export default function AdminStaticLoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-[#F5F2EC] text-[#141414]">
      <div className="max-w-md w-full bg-white border border-[#E4DFD5] p-7 sm:p-9 shadow-[0_24px_60px_-32px_rgba(20,20,20,0.16)]">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#7A6F63] mb-3">
          <Lock className="w-3.5 h-3.5" />
          <span>NOIR Management · Browser CMS</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#141414] leading-tight">
          Открыть админ-панель
        </h1>
        <p className="mt-3 text-sm text-[#5D554B] leading-relaxed">
          На GitHub Pages включена интерактивная CMS на базе браузерного хранилища: вы можете
          редактировать позиции меню, цены, категории, акции, тексты и загружать фото прямо здесь.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/admin"
            className="h-11 px-5 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] inline-flex items-center justify-between hover:bg-[#2B2723]"
          >
            <span>Перейти в панель управления</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/"
            className="h-11 px-5 border border-[#DDD6C9] bg-[#FAF8F4] text-[#141414] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:border-[#141414]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            На главную
          </Link>
        </div>
      </div>
    </div>
  );
}
`;
fs.writeFileSync(path.join(stageDir, "src/app/admin/login/page.tsx"), staticLoginPage, "utf8");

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

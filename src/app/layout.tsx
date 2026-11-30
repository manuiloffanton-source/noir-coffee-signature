import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionProvider";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
});

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-manrope",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F4F0E7",
};

export const metadata: Metadata = {
  title: {
    default: "noir. — Specialty Coffee · Signature Edition",
    template: "%s · noir.",
  },
  description:
    "NOIR COFFEE — искусство быть в моменте. Кофе с характером, авторская карта напитков и пространство тишины.",
  openGraph: {
    title: "noir. — Specialty Coffee",
    description: "Кофе с характером. Пространство, где можно замедлиться.",
    locale: "ru_RU",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${cormorant.variable} ${manrope.variable}`}
    >
      <body className="bg-ivory text-noir antialiased selection:bg-espresso selection:text-ivory">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}

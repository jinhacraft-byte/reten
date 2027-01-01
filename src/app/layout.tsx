import type { Metadata, Viewport } from "next";
import { Gowun_Dodum, Jost } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

const jost = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost" });
const gowun = Gowun_Dodum({ subsets: ["latin"], weight: "400", variable: "--font-gowun" });

export const metadata: Metadata = {
  title: { default: `${site.name} ${site.nameKo} · 딸깍 텐미닛 플래너`, template: `%s · ${site.name}` },
  description: site.description,
  openGraph: { title: `${site.name} ${site.nameKo}`, description: site.slogan, locale: "ko_KR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#F2F0EB" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${jost.variable} ${gowun.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}

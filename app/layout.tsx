import type { Metadata, Viewport } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { SessionProviderWrapper } from "@/components/SessionProviderWrapper";
import { BrandProvider } from "@/components/BrandProvider";

export const metadata: Metadata = {
  title: "EduOS — Tutor Edition",
  description: "AI-powered operating system for tutoring schools.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>
        <SessionProviderWrapper>
          <BrandProvider />
          <I18nProvider>
            <Nav />
            <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
            <Footer />
          </I18nProvider>
        </SessionProviderWrapper>
      </body>
    </html>
  );
}

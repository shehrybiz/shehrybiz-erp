import type { Metadata, Viewport } from "next";
import { Cairo, Inter } from "next/font/google";
import { LanguageProvider } from "@/contexts/language-context";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShehryBiz",
  description: "Master your business and team in one simple app",
  applicationName: "ShehryBiz",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/brand/app-icon.jpg",
    apple: "/brand/app-icon.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A1624",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${inter.variable} ${cairo.variable} h-full antialiased font-en`}
    >
      <body className="min-h-full flex flex-col bg-[var(--erp-canvas)] text-slate-900">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}

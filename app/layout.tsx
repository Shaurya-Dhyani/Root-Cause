import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, Noto_Sans_Devanagari, Noto_Sans_Kannada } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoKn = Noto_Sans_Kannada({
  subsets: ["kannada"],
  variable: "--font-kn",
  display: "optional",
  preload: false,
});

const notoHi = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-hi",
  display: "optional",
  preload: false,
});

export const metadata: Metadata = {
  title: "Root Cause — Mandi Price & Sell/Wait Guide",
  description:
    "Mobile-first mandi price forecasts and simple Sell Now or Wait advice for Indian farmers.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Root Cause",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f3d27",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} ${notoKn.variable} ${notoHi.variable}`}
    >
      <body className="min-h-screen bg-cream text-soil antialiased selection:bg-leaf-soft selection:text-forest">
        <div
          aria-hidden="true"
          className="paper-grain pointer-events-none fixed inset-0 z-0 opacity-[0.032]"
        />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}

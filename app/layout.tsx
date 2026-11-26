import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Root Cause — Mandi Price & Sell/Wait Guide",
  description:
    "Mobile-first mandi price forecasts and simple Sell Now or Wait advice for Indian farmers.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Root Cause",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14532d",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#e9efe4] text-slate-950 antialiased">
        {children}
      </body>
    </html>
  );
}

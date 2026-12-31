import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Loomi Live",
  description: "Loomi Live Streaming. Live for everyone, go live, get paid.",
  metadataBase: new URL("https://loomi-live-qaba.vercel.app"),
  openGraph: {
    title: "Loomi Live",
    description: "Live for everyone, go live, get paid.",
    url: "https://loomi-live-qaba.vercel.app",
    siteName: "Loomi Live",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Loomi Live",
    description: "Live for everyone, go live, get paid.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A0A0E",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0A0A0E] text-white antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}

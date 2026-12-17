// DEV BRANCH - LOOMI LIVE CLEAN FOR EVERYBODY
// Paste into: app/layout.tsx
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Loomi Live",
  description: "Watch live, post, chat and create. For everybody.",
  applicationName: "Loomi Live",
  keywords: ["Loomi Live", "live streaming", "chat", "music", "gaming", "comedy"],
  openGraph: {
    title: "Loomi Live",
    description: "Watch live, post, chat and create. For everybody.",
    siteName: "Loomi Live",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Loomi Live",
    description: "Watch live, post, chat and create. For everybody.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0A0A0E",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#0A0A0E] text-white antialiased">
        {children}
      </body>
    </html>
  );
}

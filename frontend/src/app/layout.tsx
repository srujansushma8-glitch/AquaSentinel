import type { Metadata } from "next";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";
import "@fontsource/geist-mono/600.css";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { SyncProvider } from "@/lib/sync-manager";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  ),
  title: {
    default: "AquaSentinel · Predict. Prioritize. Protect.",
    template: "%s · AquaSentinel",
  },
  description:
    "Software simulated water infrastructure intelligence platform combining WNTR hydraulic modeling, explainable leak detection, equity weighted repair prioritization, and offline synchronization.",
  icons: {
    icon: [
      { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "AquaSentinel · Water Infrastructure Intelligence Platform",
    description:
      "Detect simulated underground pipeline leaks, prioritize repairs around hospitals and schools, and coordinate field crews online or offline.",
    type: "website",
    images: ["/images/hero-bengaluru-cutaway.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      style={
        {
          "--font-sans": "'Poppins', system-ui, -apple-system, sans-serif",
          "--font-serif": "'Playfair Display', Georgia, 'Times New Roman', serif",
          "--font-mono": "'Geist Mono', ui-monospace, SFMono-Regular, monospace",
        } as React.CSSProperties
      }
    >
      <body className="min-h-dvh flex flex-col bg-[#F4F7FA] text-[#06264B]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-[#1E90FF] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-[#00D4FF]"
        >
          Skip to main content
        </a>
        <AuthProvider>
          <SyncProvider>{children}</SyncProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

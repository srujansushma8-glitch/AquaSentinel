import type { Metadata } from "next";
import "./globals.css";
import { SyncProvider } from "@/lib/sync-manager";

export const metadata: Metadata = {
  title: "AquaSentinel — Predict. Prioritize. Protect.",
  description:
    "An intelligent water infrastructure platform that detects leaks, prioritizes repairs based on human impact, and helps keep water supply reliable.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      style={
        {
          "--font-sans":
            "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
          "--font-mono":
            "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
        } as React.CSSProperties
      }
    >
      <body className="min-h-dvh flex flex-col">
        <SyncProvider>{children}</SyncProvider>
      </body>
    </html>
  );
}

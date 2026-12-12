import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SyncProvider } from "@/lib/sync-manager";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AquaSentinel — Water Infrastructure Intelligence Dashboard",
  description:
    "Offline-first water distribution monitoring, leak detection, equity prioritization, and pipeline analytics.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        <SyncProvider>{children}</SyncProvider>
      </body>
    </html>
  );
}

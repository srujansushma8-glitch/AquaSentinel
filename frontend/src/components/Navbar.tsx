"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { DASHBOARD_ROUTE } from "@/lib/config";

const NAV_LINKS = [
  { label: "About", href: "#about" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Features", href: "#features" },
  { label: "Architecture", href: "#architecture" },
  { label: "Our Team", href: "#team" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-abyss/85 backdrop-blur-xl border-b border-sky-400/15 shadow-lg shadow-abyss/60"
          : "bg-gradient-to-b from-abyss/85 via-abyss/40 to-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-18 py-3.5 flex items-center justify-between">
        {/* Brand Mark */}
        <Link href="#hero" className="flex items-center gap-3 group">
          <div className="relative w-9 h-9 rounded-xl bg-marine/90 border border-aqua-400/35 flex items-center justify-center overflow-hidden shadow-md shadow-aqua-500/10">
            <svg
              viewBox="0 0 32 32"
              className="w-5 h-5 text-aqua-400"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M16 4C16 4 8 13.4 8 19.2C8 23.6 11.6 27.2 16 27.2C20.4 27.2 24 23.6 24 19.2C24 13.4 16 4 16 4Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M10.5 19.8C12.2 18.2 14.2 21.2 16.2 19.5C18.1 17.9 19.8 20.4 21.5 19.2"
                stroke="#A5F3FC"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute inset-0 bg-aqua-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="flex flex-col">
            <span className="text-base sm:text-lg font-bold tracking-tight text-white">
              Aqua<span className="text-aqua-400">Sentinel</span>
            </span>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 hidden sm:block">
              Water Intelligence
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-300 hover:text-aqua-300 transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* CTA & Mobile Toggle */}
        <div className="flex items-center gap-3">
          <Link
            href={DASHBOARD_ROUTE}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-aqua-500/95 hover:bg-aqua-400 text-abyss font-semibold text-sm transition shadow-lg shadow-aqua-500/20"
          >
            See It in Action
            <ArrowUpRight className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl border border-sky-400/20 text-slate-200 hover:text-aqua-300"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-abyss/95 backdrop-blur-xl border-b border-sky-400/15 px-6 py-5 space-y-3">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-200 hover:text-aqua-300"
            >
              {item.label}
            </a>
          ))}
          <Link
            href={DASHBOARD_ROUTE}
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center justify-center gap-1.5 w-full mt-2 px-4 py-2.5 rounded-full bg-aqua-500 text-abyss font-semibold text-sm"
          >
            See It in Action
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </motion.header>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, BarChart2, LogIn, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DASHBOARD_ROUTE } from "@/lib/config";

const NAV_LINKS = [
  { label: "Home", href: "/", anchor: "#hero", id: "hero" },
  { label: "About", href: "/about", anchor: "#about", id: "about" },
  { label: "Features", href: "/features", anchor: "#features", id: "features" },
  { label: "Technology", href: "/technology", anchor: "#technology", id: "technology" },
  { label: "Our Team", href: "/team", anchor: "#our-team", id: "our-team" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/login");
  };

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
      if (!isHome) return;
      const offsets = NAV_LINKS.map((item) => {
        const el = document.getElementById(item.id);
        if (!el) return { id: item.id, top: Number.POSITIVE_INFINITY };
        return { id: item.id, top: Math.abs(el.getBoundingClientRect().top - 120) };
      });
      offsets.sort((a, b) => a.top - b.top);
      if (offsets[0]) setActiveSection(offsets[0].id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || !isHome
          ? "bg-[#0B1220]/92 backdrop-blur-xl border-b border-[#1E90FF]/25 shadow-lg shadow-black/40"
          : "bg-gradient-to-b from-[#070E1A]/90 via-[#070E1A]/55 to-transparent"
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 h-[72px] flex items-center justify-between gap-4">
        {/* Left: AquaSentinel Logo + Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="relative w-9 h-9 rounded-full bg-[#0B2A4A]/85 border border-[#1E90FF]/50 flex items-center justify-center shadow-[0_0_16px_rgba(30,144,255,0.32)]">
            <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="dropLogoGrad" x1="8" y1="4" x2="24" y2="27" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#00D4FF" />
                  <stop offset="100%" stopColor="#1E90FF" />
                </linearGradient>
              </defs>
              <path
                d="M16 4C16 4 8.5 13.2 8.5 18.8C8.5 23.1 11.9 26.6 16 26.6C20.1 26.6 23.5 23.1 23.5 18.8C23.5 13.2 16 4 16 4Z"
                fill="url(#dropLogoGrad)"
                fillOpacity="0.22"
                stroke="url(#dropLogoGrad)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 19.8C13.2 18.5 14.8 20.8 16.5 19.3C18 18 19.5 19.8 20.6 18.9"
                stroke="#E0F7FF"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight">
            <span className="text-white">Aqua</span>
            <span className="text-[#1E90FF]">Sentinel</span>
          </span>
        </Link>

        {/* Center Navigation (anchors on /, route links on dedicated subpages) */}
        <nav className="hidden md:flex items-center gap-7 lg:gap-8" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => {
            const isActive = isHome
              ? activeSection === item.id
              : pathname === item.href;
            const targetHref = isHome ? item.anchor : item.href;
            return (
              <Link
                key={item.id}
                href={targetHref}
                className={`relative py-1.5 text-sm font-medium transition-colors ${
                  isActive ? "text-white" : "text-slate-300/90 hover:text-white"
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#1E90FF] to-[#00D4FF] shadow-[0_0_10px_rgba(0,212,255,0.8)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Auth Control + Launch Dashboard CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isAuthenticated && user ? (
            <>
              <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#0B2A4A]/70 text-[#00D4FF] border border-[#1E90FF]/35">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{user.role_label}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-rose-200 hover:bg-[#FF5A5F]/15 border border-rose-400/30 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-sky-200 hover:text-white border border-[#1E90FF]/40 hover:border-[#00D4FF]/60 bg-[#0B1220]/70 transition"
            >
              <LogIn className="w-3.5 h-3.5 text-[#00D4FF]" />
              <span>Sign In</span>
            </Link>
          )}
          <Link
            href={user?.default_route ?? DASHBOARD_ROUTE}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0B2A4A]/80 hover:bg-[#1E90FF]/25 border border-[#1E90FF]/65 hover:border-[#00D4FF] text-white text-sm font-semibold shadow-[0_0_18px_rgba(30,144,255,0.28)] hover:shadow-[0_0_24px_rgba(0,212,255,0.45)] transition-all"
          >
            <BarChart2 className="w-4 h-4 text-[#00D4FF]" />
            <span>Launch Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5 text-sky-200" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl bg-[#0B1220]/75 border border-[#1E90FF]/35 text-white hover:text-[#00D4FF]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0B1220]/98 backdrop-blur-xl border-b border-[#1E90FF]/25 px-6 py-5 space-y-2.5">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.id}
              href={isHome ? item.anchor : item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-200 hover:text-[#00D4FF]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-sky-400/15 grid grid-cols-2 gap-2 text-xs">
            <Link href="/live-map" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg bg-[#0B2A4A]/60 text-slate-200 text-center">
              Live Map
            </Link>
            <Link href="/impact" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg bg-[#0B2A4A]/60 text-slate-200 text-center">
              Equity Impact
            </Link>
            <Link href="/repairs" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg bg-[#0B2A4A]/60 text-slate-200 text-center">
              Repairs
            </Link>
            <Link href="/sensors" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg bg-[#0B2A4A]/60 text-slate-200 text-center">
              Sensors
            </Link>
          </div>
          {isAuthenticated && user ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center justify-center gap-2 w-full mt-2 px-4 py-2 rounded-full border border-rose-400/35 bg-[#FF5A5F]/10 text-rose-200 font-semibold text-sm"
            >
              <LogOut className="w-4 h-4" />
              Logout ({user.role_label})
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-2 w-full mt-2 px-4 py-2 rounded-full border border-[#1E90FF]/50 bg-[#0B1220] text-sky-200 font-semibold text-sm"
            >
              <LogIn className="w-4 h-4 text-[#00D4FF]" />
              Sign In
            </Link>
          )}
          <Link
            href={user?.default_route ?? DASHBOARD_ROUTE}
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center justify-center gap-2 w-full mt-2 px-4 py-2.5 rounded-full bg-[#0B2A4A] border border-[#1E90FF]/65 text-white font-semibold text-sm"
          >
            <BarChart2 className="w-4 h-4 text-[#00D4FF]" />
            Launch Dashboard
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </motion.header>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Drop,
  ShieldCheck,
  SignIn,
  SignOut,
} from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth-context";
import { DASHBOARD_ROUTE } from "@/lib/config";
import { AQUA_EASE } from "@/components/ui/AquaMotion";

const NAV_LINKS = [
  { label: "Home", href: "/", anchor: "#hero", id: "hero" },
  { label: "About", href: "/about", anchor: "#about", id: "about" },
  { label: "Features", href: "/features", anchor: "#features", id: "features" },
  { label: "Technology", href: "/technology", anchor: "#technology", id: "technology" },
  { label: "Contact", href: "/#contact", anchor: "#contact", id: "contact" },
];

const OPS_MOBILE_LINKS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Live Pipeline Map", href: "/live-map" },
  { label: "Leak Detection", href: "/leak-detection" },
  { label: "Equity Impact", href: "/impact" },
  { label: "Repair Management", href: "/repairs" },
  { label: "Sensor Monitoring", href: "/sensors" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { user, isAuthenticated, logout } = useAuth();
  const isHome = pathname === "/";
  const [activeSection, setActiveSection] = useState("hero");
  const [mobileOpen, setMobileOpen] = useState(false);

  const launchHref =
    isAuthenticated && user
      ? user.default_route ?? DASHBOARD_ROUTE
      : `/login?next=${encodeURIComponent(DASHBOARD_ROUTE)}`;

  useEffect(() => {
    if (!isHome) return;
    const observers: IntersectionObserver[] = [];

    for (const item of NAV_LINKS) {
      const el = document.getElementById(item.id);
      if (!el) continue;
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveSection(item.id);
            }
          }
        },
        { rootMargin: "-25% 0px -60% 0px", threshold: 0.05 }
      );
      obs.observe(el);
      observers.push(obs);
    }

    return () => {
      for (const obs of observers) obs.disconnect();
    };
  }, [isHome]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.replace("/login");
  };

  return (
    <>
      <header className="sticky top-0 inset-x-0 z-50 bg-[#061831]/95 backdrop-blur-md border-b border-white/10">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            aria-label="AquaSentinel Home"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0D2B52] border border-[#389BFF]/40 flex items-center justify-center shadow-[0_0_16px_rgba(30,144,255,0.28)]">
              <Drop className="w-5 h-5 text-[#38BDF8]" weight="fill" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">
              Aqua<span className="text-[#389BFF]">Sentinel</span>
            </span>
          </Link>

          {/* Center: Navigation Links matching IMAGE 2 */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {NAV_LINKS.map((item) => {
              const isActive = isHome
                ? activeSection === item.id
                : pathname === item.href;
              const targetHref = isHome ? item.anchor : item.href;
              return (
                <Link
                  key={item.id}
                  href={targetHref}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative py-2 text-sm font-medium transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                    isActive
                      ? "text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#389BFF]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Auth Status + Launch Dashboard Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated && user ? (
              <>
                <Link
                  href="/profile"
                  className="hidden xl:inline-flex items-center gap-1.5 rounded-lg bg-[#0C264A] border border-[#389BFF]/30 px-3 py-1.5 text-xs font-medium text-[#7CC4FF] hover:text-white"
                >
                  <ShieldCheck className="w-4 h-4 text-[#38BDF8]" weight="duotone" />
                  <span>{user.role_label}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#1A2033] hover:bg-[#2A1C2A] border border-[#FF5A5F]/40 px-3 py-2 text-xs font-semibold text-rose-200 transition-colors"
                >
                  <SignOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0C264A] hover:bg-[#133361] border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white transition-colors"
              >
                <SignIn className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Sign in</span>
              </Link>
            )}

            <Link
              href={launchHref}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#1B75FF] hover:bg-[#3388FF] active:scale-[0.98] px-4 py-2 text-sm font-medium text-white shadow-[0_4px_14px_rgba(27,117,255,0.35)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              <span>Launch Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-fullscreen-menu"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="lg:hidden w-10 h-10 rounded-lg bg-[#0D2B52] border border-white/15 flex flex-col items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              <span
                className={`w-5 h-0.5 bg-white rounded-full transition-transform duration-300 ${
                  mobileOpen ? "translate-y-2 rotate-45" : ""
                }`}
              />
              <span
                className={`w-5 h-0.5 bg-[#38BDF8] rounded-full transition-opacity duration-200 ${
                  mobileOpen ? "opacity-0" : "opacity-100"
                }`}
              />
              <span
                className={`w-5 h-0.5 bg-white rounded-full transition-transform duration-300 ${
                  mobileOpen ? "-translate-y-2 -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-fullscreen-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Full navigation menu"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: AQUA_EASE }}
            className="fixed inset-0 z-40 h-dvh bg-[#061831]/98 backdrop-blur-xl pt-20 px-6 pb-8 flex flex-col justify-between overflow-y-auto lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-2.5">
              {NAV_LINKS.map((item) => {
                const isActive = isHome
                  ? activeSection === item.id
                  : pathname === item.href;
                return (
                  <Link
                    key={item.id}
                    href={isHome ? item.anchor : item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-xl px-4 py-3 text-base font-medium border ${
                      isActive
                        ? "bg-[#0D2B52] border-[#389BFF] text-white"
                        : "bg-[#091E3C] border-white/10 text-slate-200"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="pt-4 grid grid-cols-2 gap-2">
                {OPS_MOBILE_LINKS.map((op) => (
                  <Link
                    key={op.href}
                    href={isAuthenticated ? op.href : `/login?next=${encodeURIComponent(op.href)}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-[#0C264A] border border-white/10 px-3 py-2 text-xs font-medium text-slate-200 text-center"
                  >
                    {op.label}
                  </Link>
                ))}
              </div>
            </nav>

            <div className="space-y-3 pt-6">
              {isAuthenticated && user ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2A1622] border border-[#FF5A5F]/45 px-4 py-3 text-sm font-semibold text-rose-200"
                >
                  <SignOut className="w-4 h-4" />
                  <span>Logout ({user.role_label})</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D2B52] border border-white/15 px-4 py-3 text-sm font-semibold text-white"
                >
                  <SignIn className="w-4 h-4 text-[#38BDF8]" />
                  <span>Sign in to Console</span>
                </Link>
              )}
              <Link
                href={launchHref}
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B75FF] px-4 py-3 text-sm font-semibold text-white"
              >
                <span>Launch Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChartBar,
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
  { label: "Our Team", href: "/team", anchor: "#our-team", id: "our-team" },
];

const OPS_MOBILE_LINKS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Live Map", href: "/live-map" },
  { label: "Repair Queue", href: "/repairs" },
  { label: "Equity Impact", href: "/impact" },
  { label: "Sensors & Sync", href: "/sensors" },
  { label: "Field Crew Console", href: "/field" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { user, isAuthenticated, logout } = useAuth();
  const isHome = pathname === "/";
  const [activeSection, setActiveSection] = useState("hero");
  const [mobileOpen, setMobileOpen] = useState(false);

  // Use IntersectionObserver instead of unthrottled scroll listener (skill.md B7)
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
        { rootMargin: "-30% 0px -55% 0px", threshold: 0.05 }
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
      <header className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 pointer-events-none">
        <div className="mx-auto max-w-[1200px] pointer-events-auto rounded-2xl bg-[#0F1A2E]/85 backdrop-blur-xl border border-[#1E90FF]/25 px-4 py-2 flex items-center justify-between gap-4 shadow-[0_12px_32px_rgba(2,6,23,0.55)]">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
            aria-label="AquaSentinel Home"
          >
            <span className="w-8 h-8 rounded-lg bg-[#13213A] border border-[#1E90FF]/40 flex items-center justify-center">
              <Drop className="w-5 h-5 text-[#00D4FF]" weight="fill" />
            </span>
            <span className="title-3 tracking-tight">
              <span className="text-white font-semibold">Aqua</span>
              <span className="text-[#1E90FF] font-semibold">Sentinel</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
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
                  className={`relative py-2 title-4 motion-aqua-hover rounded-lg px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] ${
                    isActive
                      ? "text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full bg-[#00D4FF]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Auth + Dashboard Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated && user ? (
              <>
                <span className="hidden lg:inline-flex items-center gap-1.5 rounded-xl bg-[#13213A] border border-[#1E90FF]/30 px-3 py-2 caption-3 text-[#00D4FF]">
                  <ShieldCheck className="w-4 h-4" weight="duotone" />
                  <span>{user.role_label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#13213A] hover:bg-[#1C3154] active:scale-[0.98] border border-[#FF5A5F]/40 px-3 py-2 button-xsm text-rose-200 motion-aqua-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
                >
                  <SignOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#13213A] hover:bg-[#1C3154] active:scale-[0.98] border border-[#1E90FF]/35 px-3 py-2 button-sm text-slate-200 hover:text-white motion-aqua-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
              >
                <SignIn className="w-4 h-4 text-[#00D4FF]" />
                <span>Sign in</span>
              </Link>
            )}

            <Link
              href={user?.default_route ?? DASHBOARD_ROUTE}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#1E90FF] hover:bg-[#339CFF] active:scale-[0.98] px-3 py-2 button-sm text-white motion-aqua-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
            >
              <ChartBar className="w-4 h-4" weight="bold" />
              <span>Launch dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {/* Animated Line Morph Mobile Menu Toggle (skill.md B7) */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-fullscreen-menu"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="md:hidden w-10 h-10 rounded-xl bg-[#13213A] border border-[#1E90FF]/35 flex flex-col items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
            >
              <span
                className={`w-5 h-0.5 bg-white rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? "translate-y-2 rotate-45" : ""
                }`}
              />
              <span
                className={`w-5 h-0.5 bg-[#00D4FF] rounded-full transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? "opacity-0" : "opacity-100"
                }`}
              />
              <span
                className={`w-5 h-0.5 bg-white rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? "-translate-y-2 -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Full Height Mobile Menu Drawer (skill.md B7) */}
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
            transition={{ duration: 0.35, ease: AQUA_EASE }}
            className="fixed inset-0 z-40 h-dvh bg-[#0B1220]/96 backdrop-blur-2xl pt-24 px-6 pb-8 flex flex-col justify-between overflow-y-auto md:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
              {NAV_LINKS.map((item, idx) => {
                const isActive = isHome
                  ? activeSection === item.id
                  : pathname === item.href;
                const delaySec = Math.min(idx * 0.06, 0.36);
                return (
                  <motion.div
                    key={item.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 24 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: delaySec, ease: AQUA_EASE }}
                  >
                    <Link
                      href={isHome ? item.anchor : item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-xl px-4 py-3 heading-6 border ${
                        isActive
                          ? "bg-[#13213A] border-[#00D4FF]/50 text-[#00D4FF]"
                          : "bg-[#0F1A2E] border-[#1E90FF]/20 text-white"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                );
              })}

              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.36, ease: AQUA_EASE }}
                className="pt-4 grid grid-cols-2 gap-2"
              >
                {OPS_MOBILE_LINKS.map((op) => (
                  <Link
                    key={op.href}
                    href={op.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-[#13213A] border border-[#1E90FF]/25 px-3 py-2 caption-3 text-slate-200 text-center"
                  >
                    {op.label}
                  </Link>
                ))}
              </motion.div>
            </nav>

            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.4, ease: AQUA_EASE }}
              className="space-y-3 pt-6"
            >
              {isAuthenticated && user ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#13213A] border border-[#FF5A5F]/45 px-4 py-3 button-sm text-rose-200"
                >
                  <SignOut className="w-4 h-4" />
                  <span>Logout ({user.role_label})</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#13213A] border border-[#1E90FF]/45 px-4 py-3 button-md text-white"
                >
                  <SignIn className="w-4 h-4 text-[#00D4FF]" />
                  <span>Sign in to console</span>
                </Link>
              )}
              <Link
                href={user?.default_route ?? DASHBOARD_ROUTE}
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E90FF] px-4 py-3 button-md text-white"
              >
                <ChartBar className="w-4 h-4" weight="bold" />
                <span>Launch dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

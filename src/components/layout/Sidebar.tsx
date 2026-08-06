"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MonitorPlay, Film, Tv, Heart, Compass, Menu, X } from "lucide-react";
import { useState, useEffect, memo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useLanguage } from "@/components/providers/LanguageProvider";

const navItems = [
  { label: "Home",      href: "/",          icon: MonitorPlay },
  { label: "Movies",   href: "/movies",     icon: Film        },
  { label: "TV Shows", href: "/tv",         icon: Tv          },
  { label: "Watchlist",href: "/watchlist",  icon: Heart       },
  { label: "Discover", href: "/discover",   icon: Compass     },
];

// Extracted as a stable memo component so it never re-mounts on parent state change
const NavItem = memo(function NavItem({
  item,
  active,
  isExpanded,
  isMobile,
  onClose,
}: {
  item: typeof navItems[0];
  active: boolean;
  isExpanded: boolean;
  isMobile: boolean;
  onClose: () => void;
}) {
  const Icon = item.icon;
  const { t } = useLanguage();
  return (
    <Link href={item.href} onClick={onClose}>
      <div
        className={`relative flex items-center p-3 rounded-xl transition-colors duration-200 group
          ${active ? "bg-primary/10 text-primary" : "text-silver hover:bg-white/5 hover:text-text"}`}
      >
        {active && (
          <motion.div
            layoutId="sidebar-active"
            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full"
            style={{ boxShadow: "0 0 10px rgba(139,92,246,0.8)" }}
          />
        )}

        <div className={`flex items-center justify-center shrink-0 ${isExpanded || isMobile ? "mr-4" : "mx-auto"}`}>
          <Icon className={`w-[22px] h-[22px] transition-transform duration-200 group-hover:scale-110 ${active ? "drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]" : ""}`} />
        </div>

        {(isExpanded || isMobile) && (
          <span className="text-[15px] font-medium whitespace-nowrap">{t(item.label)}</span>
        )}

        {/* Tooltip (collapsed desktop only) */}
        {!isExpanded && !isMobile && (
          <div className="absolute left-16 bg-surface border border-white/10 text-text text-sm font-medium px-3 py-1.5 rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 shadow-xl z-50 whitespace-nowrap pointer-events-none">
            {t(item.label)}
          </div>
        )}
      </div>
    </Link>
  );
});

export default function Sidebar() {
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const toggleExpanded = useCallback(() => setIsExpanded(prev => !prev), []);

  const sidebarWidth = isMobile ? 280 : isExpanded ? 240 : 88;

  return (
    <>
      {/* Mobile FAB */}
      {isMobile && (
        <button
          onClick={() => setMobileOpen(true)}
          className="fixed bottom-6 right-6 z-[60] w-14 h-14 bg-primary rounded-full flex items-center justify-center text-white shadow-[0_10px_30px_rgba(139,92,246,0.5)] hover:scale-105 active:scale-95 transition-transform"
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6" />
        </button>
      )}

      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobile && mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeMobile}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70]"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isMobile ? (mobileOpen ? sidebarWidth : 0) : sidebarWidth }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        className="fixed lg:relative z-[80] h-full bg-[#09090B]/98 backdrop-blur-xl border-r border-white/5 overflow-hidden shrink-0"
        style={{ boxShadow: isMobile && mobileOpen ? "4px 0 40px rgba(0,0,0,0.6)" : "none" }}
      >
        <div className="flex flex-col h-full py-6 w-full">

          {/* Brand */}
          <div className={`flex items-center mb-8 px-4 gap-3 ${isExpanded || isMobile ? "justify-between" : "justify-center"}`}>
            <Link href="/" className="flex items-center gap-3 shrink-0 group" onClick={closeMobile}>
              <div className="w-10 h-10 shrink-0 relative overflow-hidden rounded-xl">
                <Image src="/logo.png" alt="Cinema Diamond" fill sizes="40px" className="object-contain" />
              </div>
              {(isExpanded || isMobile) && (
                <span className="text-lg font-black tracking-tight text-text whitespace-nowrap">Cinema Diamond</span>
              )}
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              {!isMobile && (
                <button
                  onClick={toggleExpanded}
                  className="w-6 h-6 flex items-center justify-center rounded-full bg-surface border border-white/10 hover:bg-white/10 text-silver transition-colors"
                  aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
                >
                  <motion.div animate={{ rotate: isExpanded ? 0 : 180 }} transition={{ duration: 0.25 }}>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                  </motion.div>
                </button>
              )}
              {isMobile && (
                <button onClick={closeMobile} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-silver transition-colors" aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 space-y-1">
            {navItems.map((item) => (
              <NavItem
                key={item.href}
                item={{ ...item, label: item.label === "Home" ? "home" : item.label === "Movies" ? "movies" : item.label === "TV Shows" ? "tvShows" : item.label === "Watchlist" ? "watchlist" : "discover" }}
                active={pathname === item.href}
                isExpanded={isExpanded}
                isMobile={isMobile}
                onClose={closeMobile}
              />
            ))}
          </nav>

          {/* Bottom branding when collapsed */}
          {!isExpanded && !isMobile && (
            <div className="px-3 mt-4">
              <div className="w-full h-px bg-white/5" />
              <p className="text-center text-[9px] font-bold text-white/20 uppercase tracking-widest mt-4">v1.0</p>
            </div>
          )}
        </div>
      </motion.aside>
    </>
  );
}

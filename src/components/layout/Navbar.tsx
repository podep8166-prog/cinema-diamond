"use client";

import { useState, useEffect, useCallback, memo } from "react";
import { Bell } from "lucide-react";
import AuthButton from "@/components/auth/AuthButton";
import LiveSearch from "@/components/ui/LiveSearch";
import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LanguageCode } from "@/lib/translations";

const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "ar", label: "AR" },
  { code: "fr", label: "FR" },
  { code: "es", label: "ES" },
  { code: "tr", label: "TR" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const selectLang = useCallback((code: string) => {
    setLang(code as LanguageCode);
    setLangOpen(false);
  }, [setLang]);

  return (
    <nav
      className={`fixed top-0 right-0 w-full lg:w-[calc(100%-88px)] z-40 transition-all duration-500
        ${scrolled
          ? "bg-background/85 backdrop-blur-2xl border-b border-white/5 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.4)]"
          : "bg-gradient-to-b from-black/70 to-transparent py-5"
        }`}
    >
      <div className="px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">

        {/* Left: Logo (Visible on all devices) */}
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <div className="relative w-8 h-8 lg:w-10 lg:h-10 transition-transform group-hover:scale-105">
            <Image src="/logo.png" alt="Cinema Diamond" fill sizes="(min-width: 1024px) 40px, 32px" className="object-contain drop-shadow-xl" />
          </div>
          <span className="text-white font-black text-lg lg:text-xl tracking-tight hidden sm:block bg-gradient-to-r from-white to-silver bg-clip-text text-transparent">Cinema Diamond</span>
        </Link>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right: Search, Lang, Bell, Auth */}
        <div className="flex items-center gap-3">
          <LiveSearch />

          {/* Language Selector */}
          <div className="relative">
            <button
              onClick={() => setLangOpen(prev => !prev)}
              className="flex items-center justify-center w-9 h-9 rounded-full bg-surface/80 backdrop-blur-md border border-white/10 text-silver hover:text-text hover:bg-white/10 transition-colors text-[11px] font-bold uppercase shadow-sm"
              aria-label="Select language"
            >
              {lang}
            </button>
            {langOpen && (
              <div className="absolute right-0 top-12 w-28 bg-card/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => selectLang(l.code)}
                    className={`w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10
                      ${lang === l.code ? "text-primary bg-primary/5" : "text-silver hover:text-text"}`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <button
            className="relative flex items-center justify-center w-9 h-9 rounded-full bg-surface/80 backdrop-blur-md border border-white/10 text-silver hover:text-text hover:bg-white/10 transition-colors shadow-sm"
            aria-label="Notifications"
          >
            <Bell className="w-[18px] h-[18px]" />
            <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full ring-2 ring-background animate-pulse" />
          </button>

          <div className="w-px h-6 bg-white/10 hidden sm:block" />

          <AuthButton />
        </div>
      </div>
    </nav>
  );
}

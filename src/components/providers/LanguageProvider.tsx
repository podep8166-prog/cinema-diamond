"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { translations, LanguageCode } from "@/lib/translations";

interface LanguageContextType {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "en",
  setLang: () => {},
  t: (key: string) => key,
});

export function LanguageProvider({ children, initialLang }: { children: React.ReactNode, initialLang: LanguageCode }) {
  const [lang, setLangState] = useState<LanguageCode>(initialLang);

  // Sync client state with cookie/localstorage if it changed independently
  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)language=([^;]*)/);
    if (match && Object.keys(translations).includes(match[1])) {
      setLangState(match[1] as LanguageCode);
    }
  }, []);

  const setLang = useCallback((newLang: LanguageCode) => {
    setLangState(newLang);
    document.cookie = `language=${newLang}; path=/; max-age=31536000`;
    localStorage.setItem("language", newLang);
    document.documentElement.lang = newLang;
    document.documentElement.dir = newLang === "ar" ? "rtl" : "ltr";
  }, []);

  const t = useCallback((key: string): string => {
    return translations[lang][key] || translations["en"][key] || key;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);

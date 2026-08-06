"use client";

import { useEffect, useState, useRef, useCallback, memo } from "react";
import { auth, db } from "@/lib/firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import Image from "next/image";
import Link from "next/link";
import { sanitizeFirestoreData } from "@/lib/sanitize";
import { useLanguage } from "@/components/providers/LanguageProvider";

// Create or update user profile in Firestore
async function syncUserProfile(user: User) {
  try {
    const ref = doc(db, "users", user.uid);
    const payload = {
      uid: user.uid,
      displayName: user.displayName || "",
      email: user.email || "",
      photoURL: user.photoURL || "",
      language: "en",
      favorites: [],
      watchlist: [],
      continueWatching: [],
      recentlyWatched: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    const sanitizedPayload = sanitizeFirestoreData(payload);
    if (sanitizedPayload) {
      await setDoc(ref, sanitizedPayload, { merge: true });
    }
  } catch (e) {
    // non-fatal — profile sync failure should not break UX
    console.warn("Profile sync skipped:", e);
  }
}

export default function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  useEffect(() => {
    // Handle redirect result if user returning from signInWithRedirect
    getRedirectResult(auth).then(async (result) => {
      if (result && result.user) {
        await syncUserProfile(result.user);
      }
    }).catch(error => {
      console.error("Redirect auth error:", error);
    });

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        await syncUserProfile(currentUser);
      }
    });
    return () => unsub();
  }, []);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  const handleSignIn = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      const ignoredCodes = ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"];
      if (!ignoredCodes.includes(error?.code)) {
        console.warn(`Sign-in popup failed (${error?.code}), falling back to redirect...`);
        // Fallback to redirect on unauthorized domains (Vercel) or popup blockers
        signInWithRedirect(auth, provider).catch(e => {
            console.error("Redirect fallback failed:", e);
        });
      }
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setMenuOpen(false);
    } catch (e) {
      console.error("Sign-out error:", e);
    }
  }, []);

  if (loading) {
    return <div className="w-9 h-9 rounded-full bg-white/10 animate-pulse shrink-0" />;
  }

  if (!user) {
    return (
      <button
        onClick={handleSignIn}
        className="flex items-center gap-2 px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-all duration-200 hover:scale-105 active:scale-95"
        style={{ boxShadow: "0 0 15px rgba(139,92,246,0.3)" }}
        aria-label="Sign in with Google"
      >
        {/* Google icon */}
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
          <path fill="#fff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="rgba(255,255,255,0.8)" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="rgba(255,255,255,0.6)" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="rgba(255,255,255,0.4)" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        {t("signIn")}
      </button>
    );
  }

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        onClick={() => setMenuOpen(prev => !prev)}
        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
        aria-label="User menu"
        aria-expanded={menuOpen}
      >
        {user.photoURL ? (
          <Image
            src={user.photoURL}
            alt={user.displayName || "User"}
            width={30}
            height={30}
            className="rounded-full border border-primary shrink-0"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-[11px] font-bold shrink-0">
            {(user.displayName || user.email || "U")[0].toUpperCase()}
          </div>
        )}
        <span className="text-silver text-sm font-semibold max-w-[100px] truncate hidden md:block">
          {user.displayName?.split(" ")[0] || "User"}
        </span>
        <svg className="w-4 h-4 text-silver hidden md:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {menuOpen && (
        <div className="absolute right-0 top-full mt-3 w-56 bg-card/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-white/10 flex items-center gap-3">
            {user.photoURL && (
              <Image src={user.photoURL} alt="" width={36} height={36} className="rounded-full border border-primary/50 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-text font-bold text-sm truncate">{user.displayName || "User"}</p>
              <p className="text-silver/70 text-xs truncate font-medium">{user.email}</p>
            </div>
          </div>
          <div className="py-2">
            <Link
              href="/watchlist"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-[13px] font-semibold text-silver hover:bg-white/10 hover:text-text transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/></svg>
              {t("myWatchlist")}
            </Link>
            <Link
              href="/settings"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-[13px] font-semibold text-silver hover:bg-white/10 hover:text-text transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              {t("settings")}
            </Link>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-semibold text-silver hover:bg-danger/10 hover:text-danger transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
              {t("signOut")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

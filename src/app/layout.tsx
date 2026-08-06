import type { Metadata, Viewport } from "next";
import { Outfit, Cairo } from "next/font/google";
import Sidebar from "@/components/layout/Sidebar";
import "./globals.css";
import { cookies } from "next/headers";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { LanguageCode, translations } from "@/lib/translations";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const cairo = Cairo({ subsets: ["arabic"], variable: "--font-cairo" });

export const metadata: Metadata = {
  title: "Cinema Diamond | Premium Movie Streaming",
  description: "Watch the latest trending movies and TV shows up to 2026. A cinematic, 60fps premium experience.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Cinema Diamond",
  }
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const langCookie = cookieStore.get("language");
  const initialLang = (Object.keys(translations).includes(langCookie?.value || "") ? langCookie?.value : "en") as LanguageCode;
  const dir = initialLang === "ar" ? "rtl" : "ltr";
  
  return (
    <html lang={initialLang} dir={dir}>
      <body
        className={`${outfit.variable} ${cairo.variable} font-sans bg-background text-text selection:bg-primary selection:text-white antialiased`}
      >
        <LanguageProvider initialLang={initialLang}>
          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <div className="flex-1 h-full overflow-y-auto overflow-x-hidden relative scroll-smooth no-scrollbar">
              {children}
            </div>
          </div>
        </LanguageProvider>
        
        {/* PWA Service Worker Registration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(registration) {
                      console.log('ServiceWorker registration successful with scope: ', registration.scope);
                    },
                    function(err) {
                      console.log('ServiceWorker registration failed: ', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
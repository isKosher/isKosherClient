import type { Metadata, Viewport } from "next";
import { Frank_Ruhl_Libre, IBM_Plex_Sans_Hebrew } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Link from "next/link";
import Navbar from "../components/navbar";
import { Logo } from "@/components/brand/logo";
import SiteFooter from "../components/site-footer";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "sonner";
import { LookupProvider } from "@/contexts/lookup-context";

const display = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  weight: "variable",
  variable: "--font-display",
  display: "swap",
});

const sans = IBM_Plex_Sans_Hebrew({
  subsets: ["hebrew", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "isKosher",
  description:
    "isKosher הוא מדריך כשרות עדכני לעסקים בישראל. גלו מסעדות ובתי אוכל כשרים ואת פרטי הכשרות שלהם — לפי מיקום, עיר, סוג אוכל וגוף כשרות.",
  keywords: [
    "כשרות",
    "isKosher",
    "מדריך כשרות",
    "מסעדות כשרות",
    "חנויות כשרות",
    "הרבנות",
    "בד״ץ",
    "כשרות בישראל",
    "תעודת כשרות",
  ],
  metadataBase: new URL("https://www.iskosher.co.il"),
  openGraph: {
    title: "isKosher",
    description: "מדריך המסעדות הכשרות של ישראל. חפשו לפי שם, עיר או מיקום, וראו את גוף הכשרות ופרטי התעודה כשהעסק העלה אותה.",
    url: "https://www.iskosher.co.il",
    siteName: "isKosher",
    type: "website",
    locale: "he_IL",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "isKosher - מדריך הכשרות הדיגיטלי",
      },
    ],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  authors: [{ name: "isKosher Team" }],
  applicationName: "isKosher",
};

export const viewport: Viewport = {
  themeColor: "#F8F5EF",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-50 h-[var(--header-h)] w-full bg-paper">
      <div className="container flex h-full items-center">
        <Link href="/" aria-label="isKosher — דף הבית">
          <Logo />
        </Link>
      </div>
    </header>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthProvider>
      <html lang="he" dir="rtl" className={`${display.variable} ${sans.variable}`}>
        <body className="flex min-h-dvh flex-col">
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
          >
            דלג לתוכן הראשי
          </a>
          <LookupProvider>
            <Suspense fallback={<NavbarFallback />}>
              <Navbar />
            </Suspense>
            <main id="main" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <Toaster
              position="top-center"
              dir="rtl"
              toastOptions={{
                style: {
                  background: "hsl(var(--surface))",
                  color: "hsl(var(--ink))",
                  border: "1px solid hsl(var(--line))",
                  borderRadius: "var(--radius)",
                },
              }}
            />
          </LookupProvider>
        </body>
      </html>
    </AuthProvider>
  );
}

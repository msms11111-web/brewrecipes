import type { Metadata } from "next";
import { Alexandria, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import "./qatra.css";
import { Toaster } from "sonner";
import { ThemeProvider } from "./components/ThemeProvider";
import { LanguageProvider } from "./components/LanguageProvider";
import SiteFrame from "./components/SiteFrame";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--font-heading",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  variable: "--font-arabic",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// رابط الإنتاج من Vercel تلقائيًا إن لم يُضبط NEXT_PUBLIC_SITE_URL، حتى تعمل صورة المشاركة
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const description = "وصفات قهوة مختصة بمقادير محسوبة: V60 وكيمكس وكاليتا وأوريغامي وإسبريسو وكولد برو، وبطاقات جاهزة لمكينة xBloom.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "قَطرة | وصفات القهوة المختصة",
  description,
  openGraph: { type: "website", locale: "ar_SA", siteName: "قَطرة", title: "قَطرة | وصفات القهوة المختصة", description, images: [{ url: "/og-image.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${alexandria.variable} ${plexArabic.variable} font-sans antialiased bg-[var(--background)]`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            <SiteFrame>{children}</SiteFrame>
            <Toaster
              position="top-center" 
              richColors 
              closeButton 
              className="font-sans"
            />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

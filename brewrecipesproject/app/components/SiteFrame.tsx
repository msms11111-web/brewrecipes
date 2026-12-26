"use client";

import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';

// The admin panel (/admin/*) has its own full-screen chrome, so the public
// navbar and footer are suppressed there.
export default function SiteFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <div className="q-shell">
      <Navbar />
      {/* محتوى الصفحات عربي فقط؛ زر اللغة يغيّر التنقل والتذييل */}
      <main dir="rtl" lang="ar">{children}</main>
      <Footer />
    </div>
  );
}

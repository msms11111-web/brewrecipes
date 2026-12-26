"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Heart, LogOut, Menu, Moon, Sun, UserRound, X } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from './LanguageProvider';
import { useAppStore, useHydrated } from '@/lib/app-store';
import QatraMark from './QatraMark';

export default function Navbar() {
  const { t, language, setLanguage } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const user = useAppStore((s) => s.user);
  const logout = useAppStore((s) => s.logout);
  const me = hydrated ? user : null;
  const ar = language === 'ar';
  const links = [
    { href: '/store', label: t('recipes') },
    { href: '/xbloom', label: 'xBloom' },
    { href: '/illustrated-recipes', label: ar ? 'البطاقات' : 'Cards' },
    { href: '/academy', label: ar ? 'تعلّم' : 'Learn' },
    { href: '/subscriptions', label: ar ? 'العضوية' : 'Membership' },
    ...(me?.role === 'admin' ? [{ href: '/admin', label: ar ? 'الإدارة' : 'Admin' }] : []),
  ];
  const close = () => { setOpen(false); setProfile(false); };
  const signOut = () => { logout(); close(); toast.success('تم تسجيل الخروج'); router.push('/'); };
  const current = (href: string) => (pathname?.startsWith(href) ? 'page' as const : undefined);

  return (
    <header className="nav">
      <div className="nav-bar">
        <Link href="/" className="nav-logo" aria-label={ar ? 'قَطرة، الرئيسية' : 'Qatra home'} onClick={close}><QatraMark /><span>قَطرة</span></Link>
        <nav className="nav-links" aria-label={ar ? 'التنقل الرئيسي' : 'Main'}>
          {links.map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href)}>{l.label}</Link>)}
        </nav>
        <div className="nav-tools">
          <button type="button" className="ico nav-lang" onClick={() => setLanguage(ar ? 'en' : 'ar')} aria-label={ar ? 'Switch to English' : 'التبديل إلى العربية'}>{ar ? 'EN' : 'ع'}</button>
          <button type="button" className="ico" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} aria-label={ar ? 'تبديل الوضع الليلي' : 'Toggle dark mode'}>{hydrated && resolvedTheme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
          <Link href="/favorites" className="ico" aria-label={t('favorites')} onClick={close}><Heart size={19} /></Link>
          {me ? (
            <div className="nav-me">
              <button type="button" className="ico" aria-expanded={profile} aria-label={me.name} onClick={() => setProfile(!profile)}><UserRound size={19} /></button>
              {profile && <div className="nav-pop"><strong>{me.name}</strong><Link href="/profile" onClick={close}>{ar ? 'حسابي' : t('profile')}</Link><button type="button" onClick={signOut}><LogOut size={16} /> {t('logout')}</button></div>}
            </div>
          ) : <Link href="/login" className="nav-login">{ar ? 'دخول' : t('login')}</Link>}
          <button type="button" className="ico nav-burger" aria-expanded={open} aria-label={ar ? 'القائمة' : 'Menu'} onClick={() => setOpen(!open)}>{open ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </div>
      {open && (
        <nav className="nav-sheet" aria-label={ar ? 'قائمة الجوال' : 'Mobile'}>
          {links.map((l) => <Link key={l.href} href={l.href} onClick={close} aria-current={current(l.href)}>{l.label}</Link>)}
          {!me && <Link href="/login" onClick={close}>{t('login')}</Link>}
          {!me && <Link href="/register" onClick={close}>{t('register')}</Link>}
          <button type="button" onClick={() => { setLanguage(ar ? 'en' : 'ar'); close(); }}>{ar ? 'English' : 'العربية'}</button>
        </nav>
      )}
    </header>
  );
}

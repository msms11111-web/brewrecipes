"use client";

import Link from 'next/link';
import { useLanguage } from './LanguageProvider';
import QatraMark from './QatraMark';

export default function Footer() {
  const { t, language } = useLanguage();
  const ar = language === 'ar';
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand"><QatraMark size={44} /><span>قَطرة</span></div>
          <nav aria-label={ar ? 'روابط الموقع' : 'Site links'}>
            <Link href="/store">{t('recipes')}</Link>
            <Link href="/xbloom">{t('xbloom')}</Link>
            <Link href="/illustrated-recipes">{ar ? 'البطاقات المصوّرة' : 'Recipe cards'}</Link>
            <Link href="/academy">{ar ? 'تعلّم التحضير' : 'Learn'}</Link>
            <Link href="/subscriptions">{ar ? 'العضوية' : 'Membership'}</Link>
            <Link href="/favorites">{t('favorites')}</Link>
          </nav>
        </div>
        <p>© {new Date().getFullYear()} قَطرة</p>
      </div>
    </footer>
  );
}

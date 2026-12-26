"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore, useHydrated } from '@/lib/app-store';

export default function ProfilePage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const favorites = useAppStore((s) => s.favorites);
  const purchases = useAppStore((s) => s.purchases);
  const subscription = useAppStore((s) => s.subscription);
  const subscriptionEndsAt = useAppStore((s) => s.subscriptionEndsAt);
  const logout = useAppStore((s) => s.logout);

  if (!hydrated) return <div className="section page-top"><div className="wrap"><div className="rcard-ghost" /></div></div>;
  if (!user) return <div className="wrap page-top empty"><h1>سجّل الدخول لترى حسابك</h1><Link href="/login" className="btn2">تسجيل الدخول</Link></div>;

  const handleLogout = () => { logout(); toast.success('تم تسجيل الخروج'); router.push('/'); };

  return (
    <section className="section page-top">
      <div className="wrap me">
        <header className="page-head"><h1>أهلًا {user.name}</h1><p dir="ltr">{user.email}</p></header>
        <div className="me-grid">
          <Link href="/subscriptions" className="me-tile"><span>العضوية</span><strong>{subscription === 'none' ? 'بلا عضوية' : subscription === 'monthly' ? 'شهرية' : 'سنوية'}</strong>{subscription !== 'none' && subscriptionEndsAt && <small>حتى {new Date(subscriptionEndsAt).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn')}</small>}</Link>
          <Link href="/favorites" className="me-tile"><span>المفضلة</span><strong>{favorites.length}</strong></Link>
          <Link href="/store" className="me-tile"><span>وصفات في حسابك</span><strong>{purchases.length}</strong></Link>
        </div>
        <div className="after">{user.role === 'admin' && <Link href="/admin" className="btn2">لوحة التحكم</Link>}<button type="button" className="link2" onClick={handleLogout}><LogOut size={17} /> تسجيل الخروج</button></div>
      </div>
    </section>
  );
}

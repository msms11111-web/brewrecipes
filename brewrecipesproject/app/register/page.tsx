"use client";

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { worldStyle } from '@/lib/worlds';
import { useAppStore } from '@/lib/app-store';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const login = useAppStore((s) => s.login);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();

    if (name.trim().length < 2) {
      toast.error('الرجاء إدخال الاسم الكامل');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('الرجاء إدخال بريد إلكتروني صحيح');
      return;
    }
    if (password.length < 6) {
      toast.error('كلمة المرور يجب أن تكون ٦ أحرف على الأقل');
      return;
    }

    login(name.trim(), email);
    toast.success('تم إنشاء الحساب بنجاح، أهلاً بك!');
    router.push('/profile');
  };

  return (
    <section className="auth" style={worldStyle('currant')}>
      <div className="auth-art"><img src="/images/brewers/origami.webp" alt="مقطّرة أوريغامي مرجانية" width={1000} height={1200} /></div>
      <div className="auth-side">
        <h1>افتح حسابك</h1>
        <p>احفظ وصفاتك المفضلة وارجع لها وقت التحضير.</p>
        <form onSubmit={handleRegister} className="auth-form">
          <label><span>الاسم الكامل</span><input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              required
              autoComplete="name"
            /></label>
          <label><span>البريد الإلكتروني</span><input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              required
              autoComplete="email"
            /></label>
          <label><span>كلمة المرور</span><input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder="••••••••"
              required
              autoComplete="new-password"
            /></label>

          <button type="submit" className="btn2">
            إنشاء حساب
          </button>

          <p className="text-center text-sm text-[var(--foreground)]/70">
            لديك حساب بالفعل؟ <Link href="/login" className="text-[var(--accent)] hover:underline">سجل الدخول</Link>
          </p>
        </form>
      </div>
    </section>
  );
}

"use client";

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { worldStyle } from '@/lib/worlds';
import { useAppStore, ADMIN_EMAIL } from '@/lib/app-store';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const login = useAppStore((s) => s.login);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('الرجاء إدخال بريد إلكتروني صحيح');
      return;
    }
    if (password.length < 6) {
      toast.error('كلمة المرور يجب أن تكون ٦ أحرف على الأقل');
      return;
    }

    login('', email);
    toast.success('تم تسجيل الدخول بنجاح');
    router.push(email.trim().toLowerCase() === ADMIN_EMAIL ? '/admin' : '/profile');
  };

  return (
    <section className="auth" style={worldStyle('peach')}>
      <div className="auth-art"><img src="/images/brewers/chemex.webp" alt="إبريق كيمكس فيه قهوة" width={1000} height={1200} /></div>
      <div className="auth-side">
        <h1>أهلًا بعودتك</h1>
        <p>ادخل لتصل إلى مفضلتك ووصفاتك.</p>
        <form onSubmit={handleLogin} className="auth-form">
          <label><span>البريد الإلكتروني</span><input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="you@example.com"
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
              autoComplete="current-password"
            /></label>

          <button type="submit" className="btn2">
            تسجيل الدخول
          </button>

          <p className="text-center text-sm text-[var(--foreground)]/70">
            ليس لديك حساب؟{' '}
            <Link href="/register" className="text-[var(--accent)] hover:underline">أنشئ حساباً جديداً</Link>
          </p>

          <p className="text-center text-xs text-[var(--muted-foreground)] pt-2 border-t border-[var(--border)]">
            وضع تجريبي: أي بريد وكلمة مرور تعمل. للدخول كمدير استخدم {ADMIN_EMAIL}
          </p>
        </form>
      </div>
    </section>
  );
}

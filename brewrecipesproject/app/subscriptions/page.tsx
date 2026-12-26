"use client";

import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore, useHydrated } from '@/lib/app-store';
import { worldStyle, type WorldName } from '@/lib/worlds';
import Tilt from '../components/Tilt';
import QatraMark from '../components/QatraMark';

const plans: { id: 'monthly' | 'yearly'; name: string; price: string; unit: string; note: string; world: WorldName }[] = [
  { id: 'monthly', name: 'الشهرية', price: '29', unit: 'ر.س في الشهر', note: 'توقفها متى شئت', world: 'leaf' },
  { id: 'yearly', name: 'السنوية', price: '278', unit: 'ر.س في السنة', note: 'أوفر بنحو 20% من الشهرية', world: 'berry' },
];

const features = [
  'الوصول إلى الوصفات المتاحة في المكتبة',
  'حاسبة ماء وبن لكل وصفة',
  'عرض خطوات التحضير والمعلومات',
  'إضافة الوصفات إلى المفضلة',
];

export default function SubscriptionsPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const user = useAppStore(s => s.user);
  const subscription = useAppStore(s => s.subscription);
  const subscriptionEndsAt = useAppStore(s => s.subscriptionEndsAt);
  const subscribe = useAppStore(s => s.subscribe);
  const cancelSubscription = useAppStore(s => s.cancelSubscription);
  const active = hydrated && subscription !== 'none';

  const handleSubscribe = (plan: 'monthly' | 'yearly') => {
    if (!user) { toast.error('سجّل الدخول أولًا لتجربة الاشتراك'); router.push('/login'); return; }
    subscribe(plan);
    toast.success('فُعّلت خطة تجريبية محليًا — لم يتم سحب أي مبلغ.');
  };
  const handleCancel = () => { cancelSubscription(); toast.info('تم إلغاء الاشتراك التجريبي'); };

  return (
    <section className="section page-top">
      <div className="wrap">
        <header className="page-head"><h1>عضوية قَطرة</h1><p>بطاقة واحدة تفتح كل الوصفات. الأسعار نموذجية والدفع غير مفعّل بعد، فالتفعيل هنا للتجربة ولا يُخصم منك شيء.</p></header>
        {active && (
          <div className="active-plan"><span><Check size={19} /> عضويتك {subscription === 'monthly' ? 'الشهرية' : 'السنوية'} التجريبية فعّالة{subscriptionEndsAt && ` حتى ${new Date(subscriptionEndsAt).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn')}`}</span><button type="button" className="link2" onClick={handleCancel}>إلغاء</button></div>
        )}
        <div className="plans">
          {plans.map((p) => {
            const on = hydrated && subscription === p.id;
            return (
              <div key={p.id} className="plan">
                <Tilt className="mcard" style={worldStyle(p.world)}><div className="mcard-face"><QatraMark size={46} /><h2>{p.name}</h2><p><strong>{p.price}</strong> {p.unit}</p></div></Tilt>
                <p className="plan-note">{p.note}</p>
                <button type="button" className="btn2" disabled={on} onClick={() => handleSubscribe(p.id)}>{on ? 'عضويتك الحالية' : `فعّل ${p.name} تجريبيًا`}</button>
              </div>
            );
          })}
          <ul className="perks">{features.map((f) => <li key={f}><Check size={19} /> {f}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}

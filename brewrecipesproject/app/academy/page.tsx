import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Coffee, Droplets, Flame, Plus, SlidersHorizontal, Timer } from 'lucide-react';
import { worldStyle, type WorldName } from '@/lib/worlds';

export const metadata: Metadata = {
  title: 'أكاديمية التحضير | قَطرة',
  description: 'دروس عملية عن الطحن ونسبة الماء والبن والحرارة وخطوات التقطير.',
  alternates: { canonical: '/academy' },
};
const topics: { world: WorldName; title: string; icon: typeof Coffee; summary: string; points: string[] }[] = [
  {world:'cocoa', title:'كيف تختار درجة الطحن؟', icon: SlidersHorizontal, summary:'الطحن الناعم يبطئ تدفق الماء عادةً، والخشن يسرّعه؛ لكن شكل الأداة وطريقة الصب مهمان أيضًا.', points:['ابدأ بدرجة الطحن المذكورة في الوصفة.','إذا كان التصريف بطيئًا جدًا جرّب درجة أخشن قليلًا.','غيّر متغيرًا واحدًا كل مرة حتى تعرف سبب الاختلاف.']},
  {world:'night', title:'ما معنى نسبة 1:16؟', icon: Droplets, summary:'هي 16 جرام ماء لكل جرام بن؛ مثال: 15 جرام بن و240 جرام ماء. ليست نسبة مناسبة لكل طريقة.', points:['حدد أداة التحضير والبن أولًا.','قارن النسبة الأصلية في كل وصفة.','استخدم الحاسبة لتغيير الكمية مع الحفاظ على النسبة.']},
  {world:'berry', title:'هل الحرارة ثابتة لكل بن؟', icon: Flame, summary:'الحرارة عامل من عدة عوامل. تختلف باختلاف التحميص، البن، الأداة، والنكهة المطلوبة.', points:['اتبع درجة الحرارة الأساسية للوصفة.','استعمل ماءً مناسبًا وميزانًا واضحًا.','غيّر الحرارة تدريجيًا عند الحاجة.']},
  {world:'honey', title:'كيف تضبط وقت التقطير؟', icon: Timer, summary:'الوقت نتيجة تفاعل الطحن والجرعة والفلتر والصب. ليس رقمًا يُضرب آليًا عند زيادة الكمية.', points:['سجّل زمن التقطير الفعلي.','راقب سرعة التدفق والطعم النهائي.','عدّل الطحن أو أسلوب الصب عند الحاجة.']},
  {world:'leaf', title:'لماذا مرحلة التفتح؟', icon: Coffee, summary:'يساعد الترطيب الأولي على خروج جزء من الغاز المحتبس في البن المحمص، ثم تبدأ بقية الصبات.', points:['ضع كمية ماء أولية كما في الوصفة.','انتظر المدة المحددة قبل استكمال الصب.','لا تفترض أن كل وصفات القهوة تحتاج نفس المدة.']},
  {world:'currant', title:'كيف تقرأ وصفة التحضير؟', icon: BookOpen, summary:'ابحث عن الجرعة، كمية الماء، الحرارة، الطحن، خطوات الصب، والمدة المتوقعة.', points:['جهز الأدوات قبل بدء التوقيت.','استخدم ميزانًا ومؤقتًا إن أمكن.','دوّن النتيجة حتى تصنع وصفة تناسب ذوقك.']},
];
export default function AcademyPage() {
  return (
    <>
      <section className="ahero" style={worldStyle('honey')}>
        <div className="wrap ahero-grid">
          <div><h1>غيّر شيئًا واحدًا،<br />وذُق الفرق.</h1><p>ستة أسئلة تتكرر مع كل من يبدأ التقطير، بإجابات قصيرة تطبّقها في كوبك القادم.</p></div>
          <img src="/images/brewers/kettle.webp" alt="إبريق صب بعنق طويل" width={1000} height={720} fetchPriority="high" />
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <div className="lessons">
            {topics.map(({ icon: Icon, ...t }) => (
              <details key={t.title} className="lesson" style={worldStyle(t.world)}>
                <summary><span className="lesson-ico"><Icon size={26} /></span><h2>{t.title}</h2><p>{t.summary}</p><Plus className="lesson-plus" size={24} aria-hidden="true" /></summary>
                <ul>{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
              </details>
            ))}
          </div>
          <div className="after"><p>معلومات عامة. تعليمات المحمصة أولًا.</p><Link href="/#lab" className="btn2">جرّب حاسبة النسبة <ArrowLeft size={18} /></Link><Link href="/store" className="link2">اختر وصفة وطبّق</Link></div>
        </div>
      </section>
    </>
  );
}

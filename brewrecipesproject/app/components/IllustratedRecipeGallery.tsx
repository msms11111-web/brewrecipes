import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { illustratedRecipes } from '@/lib/illustrated-recipes';
import Tilt from './Tilt';

export default function IllustratedRecipeGallery({ heading = true }: { heading?: boolean }) {
  return (
    <section className="section" id="illustrated" aria-label="البطاقات المصوّرة">
      <div className="wrap">
        {heading && <div className="head"><div><h2>بطاقات تعلّقها جنب المقطّرة</h2><p>ثلاثة محاصيل من CROPS، كل وصفة كاملة في صورة واحدة.</p></div><Link href="/illustrated-recipes" className="link2">كل البطاقات <ArrowLeft size={17} /></Link></div>}
        <div className="posters">
          {illustratedRecipes.map((r) => (
            <Tilt key={r.slug} className="poster">
              <div className="poster-face">
                <img src={r.image} alt={`بطاقة وصفة ${r.title}`} width={1024} height={520} loading="lazy" decoding="async" />
                <div className="poster-cap"><h3><Link className="stretch" href={`/illustrated-recipes/${r.slug}`}>{r.title}</Link></h3><p>{r.tasting}</p></div>
              </div>
            </Tilt>
          ))}
        </div>
        <p className="fine">بطاقات مصمّمة بالذكاء الاصطناعي. راجع بيانات المحمصة قبل اعتماد المقادير.</p>
      </div>
    </section>
  );
}

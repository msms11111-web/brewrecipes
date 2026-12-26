"use client";

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, CirclePlay, Heart, Printer, RotateCcw, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Recipe } from '@/app/types';
import { useAppStore, useHydrated } from '@/lib/app-store';
import { coffeeName, modelFor, ownPhoto, propFor, propImage, readableTime, worldFor, worldStyle } from '@/lib/worlds';
import BrewViewer from './BrewViewer';
import FlavourProps from './FlavourProps';

const roastNames: Record<string, string> = { Light: 'فاتح', Medium: 'متوسط', 'Medium-Dark': 'متوسط داكن', Dark: 'داكن' };

export default function RecipeDetailClient({ recipe }: { recipe: Recipe }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const user = useAppStore((s) => s.user);
  const favorites = useAppStore((s) => s.favorites);
  const purchases = useAppStore((s) => s.purchases);
  const subscription = useAppStore((s) => s.subscription);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const purchase = useAppStore((s) => s.purchase);
  const base = recipe.coffee_grams > 0 ? recipe.coffee_grams : 15;
  const [grams, setGrams] = useState(base);
  const [done, setDone] = useState<number[]>([]);
  const [video, setVideo] = useState(false);

  const saved = hydrated && favorites.includes(recipe.slug);
  const owned = hydrated && (purchases.includes(recipe.slug) || subscription !== 'none');
  const ratio = recipe.water_ml / base;
  const water = Math.round(grams * ratio);
  const lo = Math.max(5, Math.round(base * 0.6)), hi = Math.round(base * 2);
  const time = readableTime(recipe.brew_time);
  const photo = ownPhoto(recipe.image_url);
  const model = modelFor(recipe.coffee_type);
  const total = recipe.steps.length;

  const buy = () => {
    if (!user) { toast.error('سجّل الدخول أولًا'); router.push('/login'); return; }
    purchase(recipe.slug); toast.success('أُضيفت الوصفة لحسابك تجريبيًا، ولم يُحصّل أي مبلغ.');
  };
  const favourite = () => { toggleFavorite(recipe.slug); toast.success(saved ? 'أُزيلت من المفضلة' : 'حُفظت في المفضلة'); };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: recipe.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); toast.success('نُسخ رابط الوصفة'); }
    } catch { /* أغلق المستخدم نافذة المشاركة */ }
  };

  return (
    <div style={worldStyle(worldFor(recipe))}>
      <section className="rhero">
        <div className="wrap rhero-grid">
          <div className="rhero-copy">
            <Link href="/store" className="back"><ArrowRight size={17} /> كل الوصفات</Link>
            <p className="rhero-method" dir="auto">{recipe.coffee_type}</p>
            <h1>{coffeeName(recipe)}</h1>
            <p className="rhero-lead">{recipe.description}</p>
            <div className="calc">
              <label className="lab-row" htmlFor="calc-g"><span>كمية البن</span><output>{grams}<small>غ</small></output></label>
              <input id="calc-g" className="range" type="range" min={lo} max={hi} value={grams} style={{ '--p': (grams - lo) / (hi - lo) } as CSSProperties} onChange={(e) => setGrams(+e.target.value)} />
              <dl className="specs" aria-live="polite">
                <div><dt>ماء</dt><dd>{water}<small>مل</small></dd></div>
                <div><dt>نسبة</dt><dd dir="ltr">1:{ratio.toFixed(1).replace('.0', '')}</dd></div>
                <div><dt>حرارة</dt><dd><bdi dir="ltr">{recipe.temperature}°</bdi></dd></div>
                <div><dt>وقت</dt><dd>{time.value}<small>{time.unit}</small></dd></div>
              </dl>
              {grams !== base && <p className="calc-note"><button type="button" onClick={() => setGrams(base)}><RotateCcw size={15} /> المقدار الأصلي {base}غ</button> خطوات التحضير مكتوبة على المقدار الأصلي.</p>}
            </div>
            <div className="acts">
              <button type="button" onClick={favourite} aria-pressed={saved}><Heart size={18} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'محفوظة' : 'حفظ'}</button>
              <button type="button" onClick={share}><Share2 size={18} /> مشاركة</button>
              <button type="button" onClick={() => window.print()}><Printer size={18} /> طباعة</button>
              {recipe.video_url && <button type="button" onClick={() => setVideo(true)}><CirclePlay size={18} /> الفيديو</button>}
            </div>
          </div>
          <div className="rhero-stage">
            {photo ? <img className="rhero-photo" src={photo} alt={recipe.title} /> : <><BrewViewer model={model} label={`أداة ${recipe.coffee_type}`} brew={{ ml: water, ratio }} /><FlavourProps notes={recipe.tasting_notes} /></>}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap rbody">
          <div>
            <div className="steps-head"><h2>خطوات التحضير</h2><span aria-live="polite">{done.length} من {total}</span></div>
            <div className="bar"><i style={{ width: `${total ? (done.length / total) * 100 : 0}%` }} /></div>
            <ol className="steps">
              {recipe.steps.map((s, n) => {
                const on = done.includes(n);
                return <li key={n}><button type="button" aria-pressed={on} onClick={() => setDone(on ? done.filter((x) => x !== n) : [...done, n])}><span className="step-n">{on ? <Check size={20} /> : n + 1}</span><span>{s}</span></button></li>;
              })}
            </ol>
            {total > 0 && done.length === total && <p className="cheers">بالعافية! دوّن طعم الكوب قبل ما تغيّر أي مقدار.</p>}
          </div>
          <aside className="rside">
            <div className="taste">
              <h2>وش راح تذوق</h2>
              <ul>{recipe.tasting_notes.map((n) => { const p = propFor(n); return <li key={n}>{p ? <img src={propImage(p)} alt="" width={360} height={360} loading="lazy" /> : <i />}{n}</li>; })}</ul>
            </div>
            <dl className="facts">
              <div><dt>بلد المنشأ</dt><dd>{recipe.origin_country}</dd></div>
              <div><dt>المحمصة</dt><dd dir="auto">{recipe.roastery}</dd></div>
              <div><dt>التحميص</dt><dd>{roastNames[recipe.roast_level] ?? recipe.roast_level}</dd></div>
              <div><dt>الطحن</dt><dd>{recipe.grind_size}</dd></div>
            </dl>
            <div className="buy">
              <strong>{recipe.price ? <>{recipe.price} <small>ر.س</small></> : 'مجانية'}</strong>
              {owned ? <p className="owned"><Check size={18} /> موجودة في حسابك</p>
                : recipe.price > 0 && <button type="button" className="btn2" onClick={buy}>أضفها لحسابي</button>}
              {recipe.price > 0 && <p className="fine">الدفع تجريبي حاليًا، ولن يُخصم منك شيء. <Link href="/subscriptions">خطط العضوية</Link></p>}
            </div>
          </aside>
        </div>
      </section>
      {video && recipe.video_url && (
        <div className="modal-bg" onClick={() => setVideo(false)} onKeyDown={(e) => e.key === 'Escape' && setVideo(false)}>
          <div className="modal-box" role="dialog" aria-modal="true" aria-label="فيديو التحضير" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="btn2" autoFocus onClick={() => setVideo(false)}>إغلاق</button>
            <iframe title="فيديو تحضير الوصفة" src={recipe.video_url} allowFullScreen />
          </div>
        </div>
      )}
    </div>
  );
}

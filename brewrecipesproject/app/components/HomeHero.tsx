"use client";

import { useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import BrewViewer from './BrewViewer';
import FlavourProps from './FlavourProps';
import { brewerThumb, coffeeName, modelFor, readableTime, worldFor, worldStyle } from '@/lib/worlds';
import type { Recipe } from '@/app/types';

export default function HomeHero({ recipes }: { recipes: Recipe[] }) {
  const [i, setI] = useState(0);
  const recipe = recipes[i];
  const models = useMemo(() => recipes.map((r) => modelFor(r.coffee_type)), [recipes]);
  const method = recipe?.coffee_type ?? 'V60';
  const time = recipe && readableTime(recipe.brew_time);

  // RTL: السهم الأيسر ينتقل إلى التالي
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = (i + step + recipes.length) % recipes.length;
    setI(n);
    document.getElementById(`brewer-tab-${n}`)?.focus();
  };

  return (
    <section className="hero" style={worldStyle(recipe ? worldFor(recipe) : 'leaf')}>
      <div className="hero-word" aria-hidden="true" dir="ltr" style={{ '--len': Math.max(3, method.length) } as CSSProperties}>{method}</div>
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1>اختر أداتك،<br />والباقي محسوب.</h1>
          {recipe ? (
            <div className="hero-recipe" id="brewer-panel" role="tabpanel" aria-labelledby={`brewer-tab-${i}`}>
              <p className="hero-name"><b dir="auto">{method}</b> {coffeeName(recipe)}</p>
              <p className="hero-notes">{recipe.tasting_notes.join('، ')}</p>
              <dl className="specs">
                <div><dt>بن</dt><dd>{recipe.coffee_grams}<small>غ</small></dd></div>
                <div><dt>ماء</dt><dd>{recipe.water_ml}<small>مل</small></dd></div>
                <div><dt>حرارة</dt><dd><bdi dir="ltr">{recipe.temperature}°</bdi></dd></div>
                <div><dt>وقت</dt><dd>{time!.value}<small>{time!.unit}</small></dd></div>
              </dl>
              <div className="hero-cta">
                <Link href={`/recipe/${encodeURIComponent(recipe.slug)}`} className="btn2">حضّر هذه الوصفة <ArrowLeft size={19} /></Link>
                <Link href="/store" className="link2">كل الوصفات</Link>
              </div>
            </div>
          ) : (
            <div className="hero-cta"><Link href="/xbloom" className="btn2">وصفات xBloom <ArrowLeft size={19} /></Link></div>
          )}
        </div>
        <div className="hero-stage">
          <BrewViewer model={recipe ? models[i] : 'v60'} label={`أداة ${method}`} preload={models} />
          {recipe && <FlavourProps key={recipe.id} notes={recipe.tasting_notes} />}
        </div>
      </div>
      {recipes.length > 1 && (
        <div className="wrap">
          <div className="brewers" role="tablist" aria-label="أدوات التحضير" onKeyDown={onKey}>
            {recipes.map((r, n) => (
              <button key={r.id} id={`brewer-tab-${n}`} type="button" role="tab" aria-selected={n === i} aria-controls="brewer-panel" tabIndex={n === i ? 0 : -1}
                className="brewer" style={worldStyle(worldFor(r))} onClick={() => setI(n)}>
                <span className="brewer-img"><img src={brewerThumb(models[n])} alt="" width={300} height={360} /></span>
                <span dir="auto">{r.coffee_type}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

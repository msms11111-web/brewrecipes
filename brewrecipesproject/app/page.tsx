import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getAllRecipes } from '@/lib/recipes';
import { modelFor, worldStyle } from '@/lib/worlds';
import { xbloomRecipes } from '@/lib/xbloom-recipes';
import type { Recipe } from '@/app/types';
import HomeHero from './components/HomeHero';
import RecipeCard from './components/RecipeCard';
import RatioLab from './components/RatioLab';
import IllustratedRecipeGallery from './components/IllustratedRecipeGallery';

export const metadata: Metadata = { alternates: { canonical: '/' } };
export const dynamic = 'force-dynamic';

/** وصفة واحدة لكل أداة في الواجهة (الأقدم أولًا) حتى تختلف الأشكال والألوان */
function onePerBrewer(recipes: Recipe[]) {
  const seen = new Set<string>();
  return [...recipes].reverse().filter((r) => !seen.has(modelFor(r.coffee_type)) && seen.add(modelFor(r.coffee_type))).slice(0, 6);
}

export default async function Home() {
  const recipes = await getAllRecipes();
  return (
    <>
      <HomeHero recipes={onePerBrewer(recipes)} />
      {recipes.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="head"><div><h2>لون كل وصفة من طعمها</h2><p>برتقالي للحمضيات، بنفسجي للكشمش، ذهبي للعسل.</p></div><Link href="/store" className="link2">المكتبة كاملة <ArrowLeft size={17} /></Link></div>
            <div className="rgrid">{recipes.slice(0, 6).map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
          </div>
        </section>
      )}
      <RatioLab />
      <section className="rack-section" style={worldStyle('peach')}>
        <div className="wrap head"><div><h2>{xbloomRecipes.length} وصفة جاهزة لـ xBloom</h2><p>افتح البطاقة وأرسلها للمكينة مباشرة.</p></div><Link href="/xbloom" className="link2">كل وصفات xBloom <ArrowLeft size={17} /></Link></div>
        <div className="rack" role="list" aria-label="وصفات xBloom" tabIndex={0}>
          {xbloomRecipes.map((r) => (
            <div role="listitem" className="rack-item" key={r.slug}>
              <Link href={`/xbloom#${r.slug}`} aria-label={`وصفة ${r.name}، ${r.tag}، ${r.dose} غرام`}>
                <img src={`/images/xbloom/${r.slug}.webp`} alt="" width={1080} height={r.height} loading="lazy" decoding="async" />
              </Link>
            </div>
          ))}
        </div>
      </section>
      <IllustratedRecipeGallery />
    </>
  );
}

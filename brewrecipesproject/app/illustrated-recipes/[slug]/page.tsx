import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Maximize2 } from 'lucide-react';
import { notFound } from 'next/navigation';
import { illustratedRecipes, getIllustratedRecipe } from '@/lib/illustrated-recipes';
import { propFor, propImage } from '@/lib/worlds';

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return illustratedRecipes.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const recipe = getIllustratedRecipe(slug);
  return { title: recipe ? recipe.title + ' | قَطرة المصوّرة' : 'وصفة غير موجودة | قَطرة' };
}

export default async function IllustratedRecipePage({ params }: Props) {
  const { slug } = await params;
  const recipe = getIllustratedRecipe(slug);
  if (!recipe) notFound();
  const notes = recipe.tasting.split(/،\s*/);

  return (
    <article className="wrap page-top ill">
      <Link href="/illustrated-recipes" className="back"><ArrowRight size={17} /> كل البطاقات</Link>
      <header className="ill-head"><h1>{recipe.title}</h1><a className="btn2" href={recipe.image} target="_blank" rel="noopener noreferrer"><Maximize2 size={17} /> تكبير الصورة</a></header>
      <img className="ill-img" src={recipe.image} alt={`بطاقة التحضير المصوّرة لمحصول ${recipe.title}`} />
      <div className="ill-grid">
        <dl className="specs">
          <div><dt>بن</dt><dd>{recipe.coffeeGrams}<small>غ</small></dd></div>
          <div><dt>ماء</dt><dd>{recipe.waterMl}<small>مل</small></dd></div>
          <div><dt>حرارة</dt><dd><bdi dir="ltr">{recipe.temperature}°</bdi></dd></div>
          <div><dt>وقت</dt><dd dir="ltr">{recipe.duration}</dd></div>
        </dl>
        <div className="taste"><ul>{notes.map((n) => { const p = propFor(n); return <li key={n}>{p ? <img src={propImage(p)} alt="" width={360} height={360} /> : <i />}{n}</li>; })}</ul></div>
      </div>
      <p className="fine">بطاقة مصمّمة بالذكاء الاصطناعي، وليست وصفة معتمدة من {recipe.roastery}. راجع بيانات العبوة قبل اعتماد المقادير.</p>
    </article>
  );
}

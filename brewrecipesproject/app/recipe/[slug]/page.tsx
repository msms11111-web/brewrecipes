import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getRecipeBySlug } from '@/lib/recipes';
import { absoluteUrl } from '@/lib/site';
import { brewerImage, modelFor, ownPhoto } from '@/lib/worlds';
import type { Recipe } from '@/app/types';
import RecipeDetailClient from '../../components/RecipeDetailClient';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

// المعامل يصل مشفَّراً بالنسبة للأحرف العربية، لذا نفك ترميزه قبل البحث
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const recipe = await getRecipeBySlug(decodeSlug((await params).slug));
  if (!recipe) return { title: 'وصفة غير موجودة | قَطرة', robots: { index: false } };
  const title = `${recipe.title} | قَطرة`;
  const url = `/recipe/${encodeURIComponent(recipe.slug)}`;
  const image = ownPhoto(recipe.image_url) ?? '/og-image.jpg';
  return {
    title,
    description: recipe.description,
    alternates: { canonical: url },
    openGraph: { type: 'article', locale: 'ar_SA', siteName: 'قَطرة', url, title, description: recipe.description, images: [image] },
  };
}

/** schema.org/Recipe: المقادير والخطوات نفسها الظاهرة في الصفحة، بصيغة تقرؤها محركات البحث */
function recipeJsonLd(r: Recipe) {
  const time = r.brew_time >= 60 ? `PT${Math.round(r.brew_time / 60)}M` : `PT${r.brew_time}S`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: r.title,
    description: r.description,
    image: [absoluteUrl(ownPhoto(r.image_url) ?? brewerImage(modelFor(r.coffee_type)))],
    url: absoluteUrl(`/recipe/${encodeURIComponent(r.slug)}`),
    inLanguage: 'ar',
    author: { '@type': 'Organization', name: 'قَطرة' },
    recipeCategory: 'مشروبات',
    keywords: ['قهوة مختصة', r.coffee_type, r.origin_country, ...r.tasting_notes].join(', '),
    recipeYield: `${r.water_ml} مل`,
    totalTime: time,
    recipeIngredient: [`${r.coffee_grams} غ بن ${r.origin_country}، طحن ${r.grind_size}`, `${r.water_ml} مل ماء بحرارة ${r.temperature}°م`],
    recipeInstructions: r.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
    ...(r.rating != null && r.reviewsCount ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: r.rating, ratingCount: r.reviewsCount } } : {}),
  };
}

export default async function RecipeDetailPage({ params }: Props) {
  const recipe = await getRecipeBySlug(decodeSlug((await params).slug));
  if (!recipe) notFound();
  return (
    <>
      {/* تهريب "<" يمنع أي نص في الوصفة من إغلاق وسم script */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(recipeJsonLd(recipe)).replace(/</g, '\\u003c') }} />
      <RecipeDetailClient recipe={recipe} />
    </>
  );
}

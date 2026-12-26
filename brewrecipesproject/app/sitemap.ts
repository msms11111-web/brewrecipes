import type { MetadataRoute } from 'next';
import { getAllRecipes } from '@/lib/recipes';
import { illustratedRecipes } from '@/lib/illustrated-recipes';
import { absoluteUrl } from '@/lib/site';

// عند الطلب، حتى تدخل أي وصفة يضيفها المدير دون إعادة نشر
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const recipes = await getAllRecipes();
  return [
    ...['/', '/store', '/xbloom', '/illustrated-recipes', '/academy', '/subscriptions'],
    ...recipes.map((r) => `/recipe/${encodeURIComponent(r.slug)}`),
    ...illustratedRecipes.map((r) => `/illustrated-recipes/${r.slug}`),
  ].map((path) => ({ url: absoluteUrl(path) }));
}

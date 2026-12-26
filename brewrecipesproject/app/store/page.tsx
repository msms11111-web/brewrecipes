import { getAllRecipes } from '@/lib/recipes';
import StoreClient from '../components/StoreClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'مكتبة وصفات القهوة | قَطرة',
  description: 'وصفات قهوة مختصة لأدوات V60 وكيمكس وكاليتا وأوريغامي وإسبريسو وكولد برو، بمقادير وحرارة ووقت لكل وصفة.',
  alternates: { canonical: '/store' },
};

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const [recipes, params] = await Promise.all([getAllRecipes(), searchParams]);
  return <StoreClient recipes={recipes} initialType={params.type ?? ''} />;
}

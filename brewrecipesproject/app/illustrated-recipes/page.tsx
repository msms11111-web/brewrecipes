import type { Metadata } from 'next';
import IllustratedRecipeGallery from '@/app/components/IllustratedRecipeGallery';

export const metadata: Metadata = {
  title: 'بطاقات القهوة المصوّرة | قَطرة',
  description: 'بطاقات وصفات V60 مصوّرة لمحاصيل كوستاريكا فاطمة والبيرو لونيا غراندي وكولومبيا بيانيس.',
  alternates: { canonical: '/illustrated-recipes' },
};

export default function IllustratedRecipesPage() {
  return (
    <div className="page-top">
      <header className="wrap page-head"><h1>البطاقات المصوّرة</h1><p>الوصفة كاملة في صورة واحدة: الإيحاءات والمقادير والخطوات. افتح البطاقة لتكبيرها أو طباعتها.</p></header>
      <IllustratedRecipeGallery heading={false} />
    </div>
  );
}

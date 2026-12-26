"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import RecipeCard from '../components/RecipeCard';
import { useAppStore, useHydrated } from '@/lib/app-store';
import type { Recipe } from '@/app/types';

export default function FavoritesPage() {
  const hydrated = useHydrated();
  const favorites = useAppStore((s) => s.favorites);
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);

  useEffect(() => {
    fetch('/api/recipes')
      .then((res) => res.json())
      .then(setRecipes)
      .catch(() => setRecipes([]));
  }, []);

  const favoriteRecipes = recipes?.filter((r) => favorites.includes(r.slug)) ?? [];
  const loading = !hydrated || recipes === null;

  return (
    <section className="section page-top">
      <div className="wrap">
        <header className="page-head"><h1>المفضلة</h1></header>
        {loading ? <div className="rgrid" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="rcard-ghost" />)}</div>
          : favoriteRecipes.length ? <div className="rgrid">{favoriteRecipes.map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
          : <div className="empty"><h2>ما حفظت أي وصفة بعد</h2><p>اضغط القلب على أي بطاقة وتلقاها هنا.</p><Link href="/store" className="btn2">تصفّح الوصفات</Link></div>}
      </div>
    </section>
  );
}

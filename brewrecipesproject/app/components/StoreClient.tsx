"use client";

import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import RecipeCard from './RecipeCard';
import IllustratedRecipeGallery from './IllustratedRecipeGallery';
import { brewerThumb, modelFor, worldFor, worldStyle } from '@/lib/worlds';
import type { Recipe } from '@/app/types';

const ROASTS = [['Light', 'فاتح'], ['Medium', 'متوسط'], ['Medium-Dark', 'متوسط داكن'], ['Dark', 'داكن']] as const;

export default function StoreClient({ recipes, initialType }: { recipes: Recipe[]; initialType: string }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState(initialType);
  const [roast, setRoast] = useState('');
  const [sort, setSort] = useState('default');
  const methods = useMemo(() => {
    const m = new Map<string, Recipe>();
    recipes.forEach((r) => r.coffee_type && !m.has(r.coffee_type) && m.set(r.coffee_type, r));
    return [...m.entries()];
  }, [recipes]);
  const roasts = ROASTS.filter(([k]) => recipes.some((r) => r.roast_level === k));

  const result = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    const list = recipes.filter((r) =>
      (!type || r.coffee_type === type) && (!roast || r.roast_level === roast) &&
      (!q || [r.title, r.origin_country, r.roastery, r.description, ...r.tasting_notes].some((v) => (v || '').toLocaleLowerCase().includes(q))));
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sort === 'time-asc') list.sort((a, b) => a.brew_time - b.brew_time);
    return list;
  }, [recipes, search, type, roast, sort]);

  const dirty = Boolean(search || type || roast);
  const clear = () => { setSearch(''); setType(''); setRoast(''); };

  return (
    <>
      <section className="section page-top">
        <div className="wrap">
          <div className="store-head">
            <h1>مكتبة الوصفات</h1>
            <div className="search">
              <Search size={20} aria-hidden="true" />
              <input type="search" aria-label="ابحث في الوصفات" placeholder="محصول، محمصة، بلد، أو نكهة" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && <button type="button" aria-label="مسح البحث" onClick={() => setSearch('')}><X size={18} /></button>}
            </div>
          </div>
          <div className="methods" role="group" aria-label="طريقة التحضير">
            {methods.map(([m, r]) => (
              <button key={m} type="button" className="method" aria-pressed={type === m} style={worldStyle(worldFor(r))} onClick={() => setType(type === m ? '' : m)}>
                <img src={brewerThumb(modelFor(m))} alt="" width={300} height={360} />
                <span dir="auto">{m}</span>
              </button>
            ))}
          </div>
          <div className="filters">
            <div className="chips" role="group" aria-label="درجة التحميص">
              {roasts.map(([k, label]) => <button key={k} type="button" className="chip" aria-pressed={roast === k} onClick={() => setRoast(roast === k ? '' : k)}>{label}</button>)}
              {dirty && <button type="button" className="chip chip-clear" onClick={clear}><X size={15} /> مسح التصفية</button>}
            </div>
            <label className="sort"><span aria-live="polite">{result.length} {result.length > 2 && result.length < 11 ? 'وصفات' : 'وصفة'}</span>
              <select aria-label="الترتيب" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="default">الأحدث</option><option value="time-asc">الأسرع تحضيرًا</option><option value="price-asc">الأقل سعرًا</option><option value="price-desc">الأعلى سعرًا</option>
              </select></label>
          </div>
          {result.length ? <div className="rgrid">{result.map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
            : <div className="empty"><h2>لا توجد وصفة بهذه المواصفات</h2><p>جرّب أداة أخرى أو امسح التصفية.</p><button type="button" className="btn2" onClick={clear}>عرض كل الوصفات</button></div>}
        </div>
      </section>
      <IllustratedRecipeGallery />
    </>
  );
}

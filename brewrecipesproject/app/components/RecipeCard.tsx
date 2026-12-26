"use client";

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore, useHydrated } from '@/lib/app-store';
import { brewerImage, coffeeName, modelFor, ownPhoto, readableTime, worldFor, worldStyle } from '@/lib/worlds';
import type { Recipe } from '@/app/types';
import Tilt from './Tilt';
import FlavourProps from './FlavourProps';

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  const hydrated = useHydrated();
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const favorited = hydrated && favorites.includes(recipe.slug);
  const photo = ownPhoto(recipe.image_url);
  const time = readableTime(recipe.brew_time);
  const name = coffeeName(recipe);

  return (
    <Tilt className="rcard" style={worldStyle(worldFor(recipe))}>
      <div className="rcard-face">
        <div className="rcard-floor" />
        <div className={photo ? 'rcard-photo' : 'rcard-obj'}>
          <img src={photo ?? brewerImage(modelFor(recipe.coffee_type))} alt={photo ? recipe.title : `مجسّم أداة ${recipe.coffee_type}`} width={1000} height={1200} loading="lazy" decoding="async" />
        </div>
        {!photo && <FlavourProps notes={recipe.tasting_notes} max={2} />}
        <div className="rcard-text">
          <div className="rcard-top"><span dir="auto">{recipe.coffee_type}</span><span>{recipe.price ? <>{recipe.price} <small>ر.س</small></> : 'مجانية'}</span></div>
          <h3><Link href={`/recipe/${encodeURIComponent(recipe.slug)}`} className="stretch">{name}</Link></h3>
          <p>{recipe.tasting_notes.slice(0, 3).join('، ')}</p>
          <dl>
            <div><dt>بن</dt><dd>{recipe.coffee_grams}<small>غ</small></dd></div>
            <div><dt>ماء</dt><dd>{recipe.water_ml}<small>مل</small></dd></div>
            <div><dt>حرارة</dt><dd><bdi dir="ltr">{recipe.temperature}°</bdi></dd></div>
            <div><dt>وقت</dt><dd>{time.value}<small>{time.unit === 'دقيقة' ? '' : time.unit}</small></dd></div>
          </dl>
        </div>
        <button type="button" className="rcard-heart" aria-label={favorited ? `إزالة ${name} من المفضلة` : `حفظ ${name} في المفضلة`} aria-pressed={favorited}
          onClick={() => { toggleFavorite(recipe.slug); toast.success(favorited ? 'أُزيلت من المفضلة' : 'حُفظت في المفضلة'); }}>
          <Heart size={19} fill={favorited ? 'currentColor' : 'none'} />
        </button>
      </div>
    </Tilt>
  );
}

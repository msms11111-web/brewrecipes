'use client';

import { useState } from 'react';
import { brewerImage, modelFor, ownPhoto } from '@/lib/worlds';

/** صورة الوصفة في لوحة الإدارة: المرفوعة إن وُجدت، وإلا مجسّم الأداة المناسبة */
export default function RecipeImage({ src, alt, className = '', rounded = '' }: { src?: string | null; alt: string; className?: string; rounded?: string }) {
  const [broken, setBroken] = useState(false);
  const photo = broken ? null : ownPhoto(src);
  return <img src={photo ?? brewerImage(modelFor(alt))} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)}
    className={`w-full h-full ${photo ? 'object-cover' : 'object-contain bg-[#12694C]'} ${rounded} ${className}`} />;
}

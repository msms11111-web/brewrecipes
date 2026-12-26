"use client";

import { useEffect, useRef, useState } from 'react';
import type { BrewStage } from '@/lib/three/stage';
import { brewerImage, type BrewerModel } from '@/lib/worlds';

/**
 * أداة التحضير ثلاثية الأبعاد. الصورة المُنتَجة مسبقًا تظهر فورًا، ثم يحلّ المشهد الحي محلها.
 * إن تعذّر WebGL أو تحميل النموذج تبقى الصورة، فلا يظهر فراغ أبدًا.
 */
export default function BrewViewer({
  model, label, brew, preload, className = '',
}: { model: BrewerModel; label: string; brew?: { ml: number; ratio: number }; preload?: BrewerModel[]; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<BrewStage | null>(null);
  const latest = useRef({ model, brew, preload });
  const [live, setLive] = useState(false);

  useEffect(() => { latest.current = { model, brew, preload }; });

  useEffect(() => {
    let dead = false;
    const start = async () => {
      try {
        const { BrewStage, preload: warm } = await import('@/lib/three/stage');
        if (dead || !canvas.current) return;
        const s = new BrewStage(canvas.current, matchMedia('(prefers-reduced-motion: reduce)').matches);
        stage.current = s;
        if (latest.current.brew) s.setBrew(latest.current.brew.ml, latest.current.brew.ratio);
        await s.show(latest.current.model);
        if (dead) return;
        requestAnimationFrame(() => setLive(true));
        if (latest.current.preload) setTimeout(() => !dead && warm(latest.current.preload!), 1200);
      } catch { /* تبقى الصورة الثابتة */ }
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); void start(); } }, { rootMargin: '300px' });
    if (box.current) io.observe(box.current);
    return () => { dead = true; io.disconnect(); stage.current?.dispose(); stage.current = null; };
  }, []);

  useEffect(() => { void stage.current?.show(model).catch(() => setLive(false)); }, [model]);
  const ml = brew?.ml, ratio = brew?.ratio;
  useEffect(() => { if (ml !== undefined && ratio !== undefined) stage.current?.setBrew(ml, ratio); }, [ml, ratio]);

  return (
    <div ref={box} className={`viewer ${live ? 'is-live' : ''} ${className}`}>
      <img className="viewer-poster" src={brewerImage(model)} alt={live ? '' : label} width={1000} height={1200} fetchPriority="high" />
      <canvas ref={canvas} className="viewer-canvas" role="img" aria-label={`${label} — مجسّم يمكن تدويره بالسحب`} />
    </div>
  );
}

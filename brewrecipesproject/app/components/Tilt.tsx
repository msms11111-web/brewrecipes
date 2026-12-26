"use client";

import type { CSSProperties, PointerEvent, ReactNode } from 'react';

/** يميل البطاقة مع المؤشر؛ الطبقات الداخلية تتحرك بعمق مختلف عبر --rx و--ry. لا يعمل مع اللمس. */
export default function Tilt({ children, className = '', style, id }: { children: ReactNode; className?: string; style?: CSSProperties; id?: string }) {
  const move = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.style.setProperty('--rx', String((e.clientX - r.left) / r.width - 0.5));
    el.style.setProperty('--ry', String((e.clientY - r.top) / r.height - 0.5));
  };
  const leave = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--rx', '0'); e.currentTarget.style.setProperty('--ry', '0'); };
  return <article id={id} className={`tilt ${className}`} style={style} onPointerMove={move} onPointerLeave={leave}>{children}</article>;
}

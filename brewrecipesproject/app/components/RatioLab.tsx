"use client";

import { useState } from 'react';
import BrewViewer from './BrewViewer';
import { worldStyle } from '@/lib/worlds';

const RATIOS = [14, 15, 16, 17, 18];
const strength: Record<number, string> = { 14: 'ثقيل', 15: 'ممتلئ', 16: 'متوازن', 17: 'خفيف', 18: 'شفّاف' };

export default function RatioLab() {
  const [grams, setGrams] = useState(18);
  const [ratio, setRatio] = useState(16);
  const water = grams * ratio;
  return (
    <section className="lab" id="lab" style={worldStyle('leaf')} aria-labelledby="lab-title">
      <div className="wrap lab-grid">
        <div className="lab-stage"><BrewViewer model="v60" label="إبريق V60" brew={{ ml: water, ratio }} /></div>
        <div className="lab-panel">
          <h2 id="lab-title">كم تبي تشرب اليوم؟</h2>
          <p>حرّك كمية البن وشاهد الإبريق يمتلئ بالحجم الحقيقي. كل ما زادت النسبة صار الكوب أخف لونًا وطعمًا.</p>
          <label className="lab-row" htmlFor="lab-grams"><span>البن</span><output>{grams}<small>غ</small></output></label>
          <input id="lab-grams" className="range" type="range" min={10} max={30} value={grams} style={{ '--p': (grams - 10) / 20 } as React.CSSProperties} onChange={(e) => setGrams(+e.target.value)} />
          <div className="lab-row"><span id="ratio-label">النسبة</span><output>{strength[ratio]}</output></div>
          <div className="seg" role="group" aria-labelledby="ratio-label">
            {RATIOS.map((r) => <button key={r} type="button" aria-pressed={r === ratio} onClick={() => setRatio(r)} dir="ltr">1:{r}</button>)}
          </div>
          <dl className="lab-out" aria-live="polite">
            <div><dt>ماء التحضير</dt><dd>{water}<small>مل</small></dd></div>
            <div><dt>منه للتفتّح</dt><dd>{grams * 2}<small>مل</small></dd></div>
          </dl>
          <p className="fine">أرقام عامة للتقطير اليدوي. لكل وصفة في المكتبة نسبتها الخاصة وحاسبتها.</p>
        </div>
      </div>
    </section>
  );
}

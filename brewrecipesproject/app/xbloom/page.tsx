import type { Metadata } from 'next'
import { Download, ExternalLink } from 'lucide-react'
import { xbloomRecipes, xbloomShareUrl } from '@/lib/xbloom-recipes'
import Tilt from '../components/Tilt'

export const metadata: Metadata = {
  title: 'وصفات xBloom | قَطرة',
  description: 'وصفات مصوّرة مضبوطة لمكينة xBloom Studio، كل وصفة تفتح مباشرة في تطبيق xBloom.',
  alternates: { canonical: '/xbloom' },
}

export default function XbloomPage() {
  return (
    <section className="xb page-top">
      <div className="wrap">
        <header className="xb-head">
          <h1>وصفات xBloom</h1>
          <p>{xbloomRecipes.length} وصفة مضبوطة على محاصيل حقيقية. اضغط «أرسل للمكينة» وتفتح الوصفة في تطبيق xBloom بكل صبّاتها.</p>
        </header>
        <div className="xb-grid">
          {xbloomRecipes.map((r) => (
            <Tilt key={r.slug} id={r.slug} className="xcard">
              <div className="xcard-face">
                <a href={`/images/xbloom/${r.slug}.png`} target="_blank" rel="noopener" aria-label={`تكبير بطاقة ${r.name}، ${r.tag}`}>
                  <img src={`/images/xbloom/${r.slug}.webp`} alt={`بطاقة وصفة ${r.name}، ${r.tag}، ${r.dose} غرام`} width={1080} height={r.height} loading="lazy" decoding="async" />
                </a>
              </div>
              <div className="xcard-cap">
                <h2>{r.name} <span>{r.tag}</span></h2>
                <p>{r.origin}{r.roaster ? `، ${r.roaster}` : ''}</p>
                <p><b>{r.dose}</b>غ بن، <b>{r.water}</b>مل ماء، <bdi dir="ltr">{r.ratio}</bdi></p>
                <div className="xcard-acts">
                  <a className="btn2" href={xbloomShareUrl(r)} target="_blank" rel="noopener"><ExternalLink size={17} /> أرسل للمكينة</a>
                  <a className="ico" href={`/images/xbloom/${r.slug}.png`} download aria-label={`تنزيل بطاقة ${r.name}`}><Download size={19} /></a>
                </div>
              </div>
            </Tilt>
          ))}
        </div>
      </div>
    </section>
  )
}

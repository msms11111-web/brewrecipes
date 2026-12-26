import { propsFor, propImage } from '@/lib/worlds';

/** مجسّمات النكهات الطافية حول الأداة. زخرفية: النكهات نفسها مكتوبة نصًا بجوارها. */
export default function FlavourProps({ notes, max = 3 }: { notes: string[]; max?: number }) {
  return (
    <div className="props" aria-hidden="true">
      {propsFor(notes, max).map((p, i) => <img key={p} className={`prop prop-${i + 1}`} src={propImage(p)} alt="" width={360} height={360} loading="lazy" decoding="async" />)}
    </div>
  );
}

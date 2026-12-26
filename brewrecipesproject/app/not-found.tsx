import Link from 'next/link';
import { worldStyle } from '@/lib/worlds';

export default function NotFound() {
  return (
    <section className="lost" style={worldStyle('night')}>
      <img src="/images/brewers/cold-brew.webp" alt="" width={1000} height={1200} />
      <div><h1>هذه الصفحة بردت</h1><p>الرابط غير موجود أو تغيّر مكانه.</p><Link href="/store" className="btn2">ارجع للوصفات</Link></div>
    </section>
  );
}

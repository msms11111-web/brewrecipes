import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    // /api/media مسموح: منه تُعرض صور الوصفات المرفوعة
    rules: { userAgent: '*', allow: ['/', '/api/media/'], disallow: ['/admin', '/api/', '/profile', '/favorites', '/login', '/register'] },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}

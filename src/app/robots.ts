import type {MetadataRoute} from 'next';
export const dynamic='force-dynamic';
export default function robots():MetadataRoute.Robots{const origin=process.env.TAROT_PUBLIC_ORIGIN;return {rules:{userAgent:'*',allow:['/','/api/tarot-egypt/media/'],disallow:['/api/','/api/tarot-egypt/media/library','/api/tarot-egypt/media/upload','/ar/tarot-egypt/admin','/en/tarot-egypt/admin','/ar/tarot-egypt/track','/en/tarot-egypt/track','/ar/tarot-egypt/account','/en/tarot-egypt/account']},...(origin?{sitemap:origin+'/sitemap.xml'}:{})}}

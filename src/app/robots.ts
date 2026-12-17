import {publicOrigin} from '@/lib/tarot-egypt/catalog-seo';
import type {MetadataRoute} from 'next';
export const dynamic='force-dynamic';
export default function robots():MetadataRoute.Robots{const origin=publicOrigin();return {rules:{userAgent:'*',allow:['/','/api/tarot-egypt/media/'],disallow:['/admin','/api/','/api/tarot-egypt/media/library','/api/tarot-egypt/media/upload','/ar/tarot-egypt/admin','/ar/admin','/en/tarot-egypt/admin','/en/admin','/ar/tarot-egypt/track','/ar/track','/en/tarot-egypt/track','/en/track','/ar/tarot-egypt/account','/ar/account','/en/tarot-egypt/account','/en/account']},...(origin?{sitemap:origin+'/sitemap.xml'}:{})}}

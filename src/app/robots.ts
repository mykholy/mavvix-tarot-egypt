import type {MetadataRoute} from 'next';
export default function robots():MetadataRoute.Robots{const origin=process.env.TAROT_PUBLIC_ORIGIN;return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/ar/tarot-egypt/admin','/en/tarot-egypt/admin','/ar/tarot-egypt/track','/en/tarot-egypt/track']},...(origin?{sitemap:origin+'/sitemap.xml'}:{})}}

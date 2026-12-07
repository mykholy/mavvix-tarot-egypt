import type {MetadataRoute} from 'next';
import {getPublic,liveEnabled} from '@/lib/tarot-egypt/live-store';
export const dynamic='force-dynamic';export const runtime='nodejs';
export default function sitemap():MetadataRoute.Sitemap{const origin=process.env.TAROT_PUBLIC_ORIGIN;if(!origin||!liveEnabled())return [];const c=getPublic();const routes=['','/shop','/sessions','/about','/guide','/gifts','/journal','/faq','/contact',...c.products.map(p=>'/products/'+p.id),...c.categories.map(p=>'/collections/'+p.id),...(c.articles??[]).map(p=>'/journal/'+p.id)];return routes.flatMap(path=>(['ar','en'] as const).map(locale=>({url:origin+'/'+locale+'/tarot-egypt'+path,alternates:{languages:{ar:origin+'/ar/tarot-egypt'+path,en:origin+'/en/tarot-egypt'+path}}})))}

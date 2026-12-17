import {publicOrigin} from '@/lib/tarot-egypt/catalog-seo';
import {featureFlags} from '@/lib/tarot-egypt/feature-server';
import {publicPathEnabled} from '@/lib/tarot-egypt/feature-policy';
import {lunarSettings} from '@/lib/tarot-egypt/lunar-zodiac';
import type {MetadataRoute} from 'next';
import {getPublic,liveEnabled} from '@/lib/tarot-egypt/live-store';
export const dynamic='force-dynamic';export const runtime='nodejs';
export default function sitemap():MetadataRoute.Sitemap{const origin=publicOrigin();if(!origin||!liveEnabled())return [];const c=getPublic();const routes=['',...(lunarSettings(c.lunarZodiac).enabled?['/arabic-lunar-zodiac']:[]),'/shop','/sessions','/about','/guide','/gifts','/journal','/faq','/contact',...c.products.map(p=>'/products/'+p.id),...c.categories.map(p=>'/collections/'+p.id),...(c.articles??[]).map(p=>'/journal/'+p.id),...(c.campaigns??[]).filter(p=>p.published&&p.indexable).map(p=>'/campaigns/'+p.id)];const flags=featureFlags();return routes.filter(path=>publicPathEnabled(flags,path)).flatMap(path=>(['ar','en'] as const).map(locale=>({url:origin+'/'+locale+path,alternates:{languages:{ar:origin+'/ar'+path,en:origin+'/en'+path,'x-default':origin+'/ar'+path}}})))}

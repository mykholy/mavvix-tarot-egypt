import {lunarSettings} from './lunar-zodiac';
import type {Metadata} from 'next';
import type {LiveConfig,LiveProduct} from './live-model';
import {pageKeys,type PageKey} from './site-presentation';
type Locale='ar'|'en';
type Platform='google'|'meta';
const localized=(ar:string,en:string)=>({ar,en});
const labels:Record<string,{ar:string;en:string}>={'arabic-lunar-zodiac':localized('دائرة الأبراج القمرية العربية','Arabic lunar zodiac'),shop:localized('المتجر','Shop'),sessions:localized('الجلسات','Sessions'),about:localized('عنّا','About'),guide:localized('دليل الاختيار','Selection guide'),gifts:localized('الهدايا','Gifts'),journal:localized('المجلة','Journal'),faq:localized('الأسئلة الشائعة','FAQ'),contact:localized('تواصل معنا','Contact'),privacy:localized('الخصوصية','Privacy'),terms:localized('الشروط','Terms')};
export function publicOrigin(){try{const u=new URL(process.env.TAROT_PUBLIC_ORIGIN??'');return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.origin:null}catch{return null}}
const pathUrl=(origin:string,locale:Locale,path:string[])=>origin+'/'+locale+(path.length?'/'+path.map(encodeURIComponent).join('/'):'');
const mediaUrl=(origin:string,id:string)=>origin+'/api/tarot-egypt/media/'+encodeURIComponent(id);
export function feedEligible(p:LiveProduct){return p.visible&&!p.requestOnly&&!p.illustrativeImage&&p.price!==null&&p.price>0&&!!p.image&&!(p as LiveProduct&{variations?:unknown}).variations;}
export function approvedCatalog(c:LiveConfig){if(!c.catalogFeed?.enabled)return [];return c.catalogFeed.entries.flatMap(entry=>{const product=c.products.find(p=>p.id===entry.productId);const category=product&&c.categories.find(x=>x.id===product.category&&x.visible);return product&&category&&feedEligible(product)?[{entry,product,category}]:[]});}
const xml=(value:unknown)=>String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const g=(key:string,value:unknown)=>'<g:'+key+'>'+xml(value)+'</g:'+key+'>';
const money=(price:number)=>(price/100).toFixed(2);
export function productFeed(c:LiveConfig,origin:string,locale:Locale,platform:Platform){const rows=approvedCatalog(c).map(({entry,product:p,category})=>'<item>'+g('id',p.id)+g('title',p.name[locale])+g('description',p.description[locale])+g('link',pathUrl(origin,locale,['products',p.id]))+g('image_link',mediaUrl(origin,p.image!))+g('availability',platform==='meta'?(p.stock>0?'in stock':'out of stock'):(p.stock>0?'in_stock':'out_of_stock'))+g('price',money(p.price!)+' EGP')+g('condition',entry.condition)+g('brand',entry.brand)+g('product_type',category.name[locale])+(entry.gtin?g('gtin',entry.gtin):'')+(entry.mpn?g('mpn',entry.mpn):'')+(platform==='google'&&c.shippingEnabled&&!c.shippingZones?.enabled?'<g:shipping>'+g('country','EG')+g('price',money(c.shipping)+' EGP')+'</g:shipping>':'')+'</item>').join('');
 return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>'+xml(c.brand[locale])+'</title><link>'+xml(pathUrl(origin,locale,[]))+'</link><description>'+xml(c.intro[locale])+'</description>'+rows+'</channel></rss>';}
export function collectionFeed(c:LiveConfig,origin:string,locale:Locale){const items=approvedCatalog(c);return {locale,collections:c.categories.filter(category=>category.visible&&items.some(x=>x.category.id===category.id)).map(category=>({id:category.id,name:category.name[locale],url:pathUrl(origin,locale,['collections',category.id]),productIds:items.filter(x=>x.category.id===category.id).map(x=>x.product.id)}))};}
export function pageSEO(c:LiveConfig,locale:Locale,path:string[]):Metadata{
 const lunar=path.length===1&&path[0]==='arabic-lunar-zodiac'?lunarSettings(c.lunarZodiac):undefined;if(lunar&&!lunar.enabled)return {title:c.brand[locale],robots:{index:false,follow:false}};
 const p=path[0]==='products'&&path.length===2?c.products.find(x=>x.id===path[1]):undefined;
 const a=path[0]==='journal'&&path.length===2?c.articles?.find(x=>x.id===path[1]):undefined;
 const campaign=path[0]==='campaigns'&&path.length===2?c.campaigns?.find(x=>x.id===path[1]&&x.published):undefined;
 const collection=path[0]==='collections'&&path.length===2?c.categories.find(x=>x.id===path[1]):undefined;
 if(path.length>2||(path.length===2&&!p&&!a&&!collection&&!campaign)||(path.length===1&&!labels[path[0]]))return {title:c.brand[locale],robots:{index:false,follow:false}};
 const customTitle=path.length===1&&pageKeys.includes(path[0] as PageKey)?c.sitePresentation?.headings[path[0] as PageKey]?.[locale]:undefined;
 const title=(lunar?.title[locale]??campaign?.seoTitle[locale]??p?.name[locale]??a?.title[locale]??collection?.name[locale]??customTitle??labels[path[0]]?.[locale]??c.brand[locale])+(path.length?' | '+c.brand[locale]:'');
 const description=(lunar?.intro[locale]??campaign?.seoDescription[locale]??p?.description[locale]??a?.excerpt[locale]??collection?.description?.[locale]??c.intro[locale]).slice(0,160);
 const origin=publicOrigin(),image=campaign?.hero??p?.image??a?.image??collection?.image??c.logo;
 const common:Metadata={title,description,robots:{index:campaign?campaign.indexable:true,follow:true}};
 if(!origin)return common;
 const canonical=pathUrl(origin,locale,path);
 const images=a?[{url:a.image?mediaUrl(origin,a.image):origin+'/assets/tarot-egypt/generated/'+a.art+'.webp',alt:a.title[locale]}]:image?[{url:mediaUrl(origin,image),alt:title}]:undefined;
 return {...common,metadataBase:new URL(origin),alternates:{canonical,languages:{ar:pathUrl(origin,'ar',path),en:pathUrl(origin,'en',path),'x-default':pathUrl(origin,'ar',path)}},openGraph:{title,description,url:canonical,siteName:c.brand[locale],locale:locale==='ar'?'ar_EG':'en_US',type:a?'article':'website',images},twitter:{card:images?'summary_large_image':'summary',title,description,images:images?.map(x=>x.url)}};
}
export function productStructuredData(c:LiveConfig,locale:Locale,id:string){const origin=publicOrigin(),match=approvedCatalog(c).find(x=>x.product.id===id);if(!origin||!match)return null;const {entry,product:p}=match;const url=pathUrl(origin,locale,['products',p.id]);return {'@context':'https://schema.org','@type':'Product',name:p.name[locale],description:p.description[locale],image:[...new Set([p.image!,...(p.details?.gallery??[])])].map(id=>mediaUrl(origin,id)),sku:p.id,brand:{'@type':'Brand',name:entry.brand},...(entry.gtin?{gtin:entry.gtin}:{}),...(entry.mpn?{mpn:entry.mpn}:{}),offers:{'@type':'Offer',url,priceCurrency:'EGP',price:money(p.price!),availability:'https://schema.org/'+(p.stock>0?'InStock':'OutOfStock'),itemCondition:'https://schema.org/'+({new:'NewCondition',used:'UsedCondition',refurbished:'RefurbishedCondition'}[entry.condition])}};}

export function articleStructuredData(c:LiveConfig,locale:Locale,id:string){const origin=publicOrigin(),a=c.articles?.find(x=>x.id===id&&x.visible);if(!origin||!a)return null;const url=pathUrl(origin,locale,['journal',id]);return {'@context':'https://schema.org','@type':'Article',headline:a.title[locale],description:a.excerpt[locale],inLanguage:locale,mainEntityOfPage:url,url,image:a.image?mediaUrl(origin,a.image):origin+'/assets/tarot-egypt/generated/'+a.art+'.webp',publisher:{'@type':'Organization',name:c.brand[locale],...(c.logo?{logo:{'@type':'ImageObject',url:mediaUrl(origin,c.logo)}}:{})}};}

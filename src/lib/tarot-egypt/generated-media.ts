import type {Lang} from './content';
import manifest from '../../../public/assets/tarot-egypt/generated/manifest.json';
const artWidths=[240,400,640,960,1280];
export function responsiveArt(name:string){const item=(manifest as Record<string,{width:number;sha256:string}>)[name];if(!item)return undefined;return [...artWidths.filter(w=>w<item.width).map(w=>'/assets/tarot-egypt/generated/responsive/'+name+'-'+item.sha256.slice(0,12)+'-v1-'+w+'.webp '+w+'w'),asset(name)+' '+item.width+'w'].join(', ');}
export const asset=(name:string)=>'/assets/tarot-egypt/generated/'+name+'.webp';
export const exactGeneratedSkus=['TE-001','TE-003','TE-004','TE-005','TE-010','TE-014','TE-024','TE-035','TE-040'] as const;
const exact=new Set<string>(exactGeneratedSkus);
export function generatedProduct(id:string,category:string){return {src:asset(exact.has(id)?id:'category-'+category),specific:exact.has(id)};}
export const slideIds=['hero-01','hero-02','hero-03','hero-04','hero-05'] as const;
export type SlideId=typeof slideIds[number];
type Localized=Record<Lang,string>;
export const slideCopy:Record<SlideId,{title:Localized;description:Localized;cta:Localized;route:string;space:'left'|'right'}>={
 'hero-01':{title:{ar:'عالم من الجمال والتفاصيل الفريدة',en:'A world of extraordinary details'},description:{ar:'أحجار كريمة وإكسسوارات مستوحاة من التراث المصري.',en:'Gemstones and jewelry inspired by Egyptian heritage.'},cta:{ar:'تسوقي المجموعة',en:'Explore the boutique'},route:'/shop',space:'right'},
 'hero-02':{title:{ar:'لمسة وردية من الأناقة',en:'A touch of rose-tinted elegance'},description:{ar:'اكتشفي الألوان الناعمة والقطع التي تعبّر عن ذوقك.',en:'Explore soft colors and pieces that express your style.'},cta:{ar:'اكتشفي الإكسسوارات',en:'Explore jewelry'},route:'/collections/jewelry',space:'left'},
 'hero-03':{title:{ar:'روائح تحمل حكايات',en:'Fragrance with a story'},description:{ar:'عالم البخور والزيوت العطرية والتفاصيل الدافئة.',en:'Incense, aromatic oils and beautifully warm details.'},cta:{ar:'اكتشفي البخور',en:'Explore incense'},route:'/collections/incense',space:'right'},
 'hero-04':{title:{ar:'لحظات للتأمل واكتشاف الرموز',en:'A moment for reflection'},description:{ar:'تعرّفي على الجلسات والتجارب الرمزية الشخصية.',en:'Discover personal symbolic and reflective experiences.'},cta:{ar:'استكشفي الجلسات',en:'Discover sessions'},route:'/sessions',space:'right'},
 'hero-05':{title:{ar:'هدايا بتفاصيل لا تُنسى',en:'Gifts with memorable details'},description:{ar:'اختيارات للأشخاص والمناسبات المميزة.',en:'Considered choices for special people and occasions.'},cta:{ar:'تصفحي الهدايا',en:'Explore gifts'},route:'/collections/gifts',space:'left'}
};
export const gallery=[['TE-001','الجمشت','Amethyst'],['TE-003','الكوارتز الشفاف','Clear quartz'],['TE-004','السيترين','Citrine'],['TE-005','التورمالين الأسود','Black tourmaline'],['TE-010','اللازورد','Lapis lazuli'],['category-stones','الأحجار والكريستال','Gemstone collection'],['feature-amethyst-bracelet','الأساور','Bracelets'],['feature-rose-collection','الكوارتز الوردي','Rose quartz collection']] as const;

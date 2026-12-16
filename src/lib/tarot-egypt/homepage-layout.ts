import type {LiveConfig} from './live-model';
type Block=LiveConfig['blocks'][number];
/** Owner-invoked draft ordering only. Never change saved visibility, limits, IDs or content. */
export function recommendedHomepageOrder(blocks:Block[]):Block[]{
 const ranks:Record<string,number>={collections:10,featured:20,'gift-occasions':40,gifts:42,services:50,story:60,promise:65,guide:70,tools:72,journal:80,faq:90,contact:95,tracking:96,social:100};
 const categoryRanks:Record<string,number>={'exclusive-offers':21,courses:30,salts:32,sprays:33,'salts-sprays':32,rosaries:34,'prayer-beads':34,kohl:35,'energy-kohl':35,seasonal:36,'seasonal-ramadan':36,men:37,kids:38,children:38};
 const lookup=(table:Record<string,number>,key:string,fallback:number)=>Object.hasOwn(table,key)?table[key]:fallback;
 const rank=(b:Block)=>Object.hasOwn(ranks,b.id)?ranks[b.id]:b.catalog?lookup(categoryRanks,b.catalog.category,39):55;
 return blocks.map((b,i)=>({b,i})).sort((a,b)=>rank(a.b)-rank(b.b)||a.i-b.i).map(x=>x.b);
}

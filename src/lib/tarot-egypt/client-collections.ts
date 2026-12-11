import type {LiveConfig} from './live-model';
export const clientCollections=[
 ['courses','الكورسات','Courses'],['exclusive-offers','العروض الحصرية','Exclusive offers'],['salts-sprays','الأملاح والسبراي','Salts & sprays'],['seasonal-ramadan','المناسبات الموسمية ورمضان','Seasonal & Ramadan'],['prayer-beads','السبح','Prayer beads'],['energy-kohl','الكحل الطاقي','Energy kohl'],['men','القسم الرجالي','Men'],['children','قسم الأطفال','Children']
] as const;
export function addClientCollections(c:LiveConfig):LiveConfig|null{
 const categories=[...c.categories],blocks=[...c.blocks];
 for(const [id,ar,en] of clientCollections){
  if(!categories.some(x=>x.id===id))categories.push({id,name:{ar,en},image:null,visible:true});
  if(!blocks.some(x=>x.catalog?.category===id)){
   const blockId='showcase-'+id;if(blocks.some(x=>x.id===blockId))return null;
   blocks.push({id:blockId,title:{ar,en},description:{ar:'',en:''},visible:true,image:null,catalog:{category:id,limit:8}});
  }
 }
 return categories.length>100||blocks.length>24?null:{...c,categories,blocks};
}

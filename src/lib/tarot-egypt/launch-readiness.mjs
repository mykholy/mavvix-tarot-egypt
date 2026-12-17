/** @param {import('./live-model').LiveConfig} config */
export function catalogReadiness(config){
 const published=config.products.filter(p=>p.visible),categories=new Set(config.categories.filter(c=>c.visible).map(c=>c.id));
 const missingImages=published.filter(p=>!p.image).length,missingPrices=published.filter(p=>!p.requestOnly&&(p.price===null||p.price<=0)&&!p.variations?.items.some(v=>v.visible&&v.price>0)).length,hiddenCategory=published.filter(p=>!categories.has(p.category)).length;
 const unpricedServices=config.services.filter(s=>s.visible&&(s.price===null||s.price<=0)).length;
 const emptyShowcases=config.blocks.filter(b=>b.visible&&b.catalog&&(!categories.has(b.catalog.category)||!published.some(p=>p.category===b.catalog?.category))).length;
 return {missingImages,missingPrices,hiddenCategory,unpricedServices,emptyShowcases};
}

/** @param {import('./live-model').LiveConfig} config */
export function paymentReadiness(config){
 const p=config.payment,whatsapp=!!p?.whatsapp&&/^\d{8,15}$/.test(config.whatsapp),instapay=!!p?.instapay&&/^(?:[a-zA-Z0-9._-]+@instapay|01[0125]\d{8})$/i.test(p.instapayAddress),vodafoneCash=!!p?.vodafoneCash&&/^01[0125]\d{8}$/.test(p.vodafoneCashNumber??'');
 const invalid=Number(!!p?.whatsapp&&!whatsapp)+Number(!!p?.instapay&&!instapay)+Number(!!p?.vodafoneCash&&!vodafoneCash);
 return {whatsapp,instapay,vodafoneCash,invalid,proofEnabled:p?.proofEnabled!==false,ready:invalid===0&&(whatsapp||instapay||vodafoneCash)};
}

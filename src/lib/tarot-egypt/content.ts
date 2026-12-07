
export type Lang = 'ar' | 'en';
export const categories = [
 ['stones','الأحجار والكريستال','Gemstones & crystals'],
 ['bracelets','الأساور والخيوط','Bracelets & cords'],
 ['jewelry','المجوهرات المصرية','Egyptian-inspired jewelry'],
 ['incense','البخور','Incense'],
 ['oils','الزيوت العطرية','Aromatic oils'],
 ['gifts','الهدايا','Gifts'],
 ['decor','الديكور والمجموعات','Decor & collections'],
] as const;
const names = [
 ['stones','كتلة جمشت','Amethyst cluster'],['stones','قلب كوارتز وردي','Rose quartz heart'],['stones','برج كوارتز شفاف','Clear quartz point'],['stones','برج سيترين','Citrine point'],['stones','تورمالين أسود خام','Raw black tourmaline'],['stones','شريحة عقيق','Agate slice'],['stones','لابرادوريت مصقول','Labradorite palm stone'],['stones','حجر كارنيليان','Carnelian stone'],['stones','حجر أفنتورين','Aventurine stone'],['stones','لازورد مصقول','Polished lapis lazuli'],
 ['bracelets','سوار نبض القلوب','Heartbeat bracelet'],['bracelets','سوار خيط أحمر وجمشت','Red cord amethyst bracelet'],['bracelets','سوار عين النمر','Tiger’s eye bracelet'],['bracelets','سوار كوارتز وردي','Rose quartz bracelet'],['bracelets','سوار أفنتورين','Aventurine bracelet'],['bracelets','سوار لازورد','Lapis bracelet'],['bracelets','سوار حجر القمر','Moonstone bracelet'],['bracelets','سوار أحجار متعددة','Mixed gemstone bracelet'],['bracelets','سوار نحاسي','Copper bangle'],['bracelets','سوار أوبسيديان','Obsidian bracelet'],
 ['jewelry','شن حورس','Shen Horus'],['jewelry','خاتم بتصميم مخصص','Custom ring'],['jewelry','قلادة حجر القمر','Moonstone pendant'],['jewelry','قلادة لازورد','Lapis necklace'],['jewelry','دلاية جمشت','Amethyst pendant'],['jewelry','خاتم عقيق','Agate ring'],['jewelry','دلاية مفتاح الحياة','Ankh-inspired pendant'],['jewelry','دلاية لوتس','Lotus-inspired pendant'],
 ['incense','بخور الأرومبا','Aromba incense'],['incense','بخور عود','Oud incense'],['incense','لبان عطري','Frankincense'],['incense','بخور صندل','Sandalwood incense'],['incense','مبخرة معدنية','Metal incense burner'],['incense','مجموعة بخور','Incense assortment'],
 ['oils','زيت عطري بالورد','Rose fragrance oil'],['oils','زيت عطري باللافندر','Lavender fragrance oil'],['oils','زيت عطري بالعود','Oud fragrance oil'],['oils','زيت عطري بالعنبر','Amber fragrance oil'],['oils','مجموعة زيوت وأحجار للزينة','Oil and decorative stone set'],
 ['gifts','علبة هدية كوارتز','Quartz gift box'],['gifts','علبة أساور هدية','Bracelet gift box'],['gifts','علبة بخور هدية','Incense gift box'],['gifts','مجموعة هدايا بطابع مصري','Egyptian-inspired gift set'],['gifts','علبة هدية مخصصة','Custom gift box'],
 ['decor','مجموعة عرض كريستال','Crystal display set'],['decor','قطعة عقيق للديكور','Decorative agate slice'],['decor','سوار 11:11 الأحمر','11:11 red bracelet'],['decor','سوار 11:11 النحاسي','11:11 copper bracelet'],
] as const;
export const publicMentions:Record<string,{date:string;description:Record<Lang,string>}> = {
 'TE-011':{date:'2026-10-01',description:{ar:'ورد اسم السوار في منشور يتحدث عن الجمشت والخيوط الحمراء. تفاصيل التصميم والسعر والتوفر تحتاج تأكيداً.',en:'A public post mentions amethyst and red cords. Design, price and availability require confirmation.'}},
 'TE-021':{date:'2026-09-30',description:{ar:'قطعة مستوحاة من الرموز المصرية ومذكور تصنيعها بتصميم مخصص من النحاس. التفاصيل التجارية تحتاج اعتماداً.',en:'A public post describes a customized copper piece inspired by Egyptian symbols. Commercial details require approval.'}}
};
// The account handles and categories are observed in the client's supplied page screenshot.
export const brandProfile = {
 name:{ar:'ولاء محسن – تاروت إيجيبت',en:'Walaa Mohsen – Tarot Egypt'},
 story:{ar:'تجمع تاروت إيجيبت بين الأحجار الكريمة والإكسسوارات ذات الطابع المصري والبخور والزيوت العطرية، إلى جانب جلسات التاروت والبندول والريونز كتجارب رمزية للتأمل الشخصي.',en:'Tarot Egypt brings together gemstones, Egyptian-inspired accessories, incense and aromatic oils, alongside tarot, pendulum and rune sessions as symbolic personal experiences.'},
 social:[{label:'Facebook',url:'https://www.facebook.com/TarotEgypt'},{label:'Instagram',url:'https://www.instagram.com/tarot.egypt/'},{label:'TikTok',url:'https://www.tiktok.com/@dr.walaa.mohsen.t'},{label:'YouTube',url:'https://www.youtube.com/@tarotegyptwalaamohsen9193'}],
};
export const referenceBySku:Record<string,string>={'TE-001':'amethyst','TE-002':'rose-quartz','TE-003':'clear-quartz','TE-005':'tourmaline','TE-009':'aventurine','TE-010':'lapis','TE-014':'rose-bracelet','TE-016':'lapis-bracelet'};
export const products = names.map(([category,ar,en],i)=>({id:'TE-'+String(i+1).padStart(3,'0'),category,name:{ar,en},price:250+((i*137)%1000),verification:'unconfirmed_sample' as const}));
export const tarotDefaults = {
 brand:{ar:'ولاء محسن | تاروت إيجيبت',en:'Tarot Egypt | Walaa Mohsen'}, mark:'TE', accent:'#C5A36A',
 headline:{ar:'عالم من الجمال والتأمل والتفاصيل الفريدة',en:'Beauty, reflection & meaningful details'},
 intro:{ar:'اكتشفي مختارات من الأحجار والإكسسوارات، وتعرفي على تجارب تاروت إيجيبت الشخصية.',en:'Explore curated gemstones, accessories and personal reflection experiences.'},
 sections:['intro','catalog'], showIntro:true, showCatalog:true, requestStatuses:['new','review','closed'],
 catalog:[
 {id:'00000000-0000-4000-8000-000000000101',title:{ar:'جلسة تاروت',en:'Tarot session'},description:{ar:'تجربة رمزية للتأمل الشخصي.',en:'A symbolic personal reflection experience.'}},
 {id:'00000000-0000-4000-8000-000000000102',title:{ar:'جلسة بندول',en:'Pendulum session'},description:{ar:'تجربة شخصية رمزية.',en:'A personal symbolic experience.'}},
 {id:'00000000-0000-4000-8000-000000000103',title:{ar:'جلسة أحجار الريونز',en:'Runes session'},description:{ar:'استكشاف الرموز في إطار التأمل الشخصي.',en:'Explore symbols in a reflective setting.'}},
 {id:'00000000-0000-4000-8000-000000000104',title:{ar:'خريطة الحروف والأسماء',en:'Name and letter map'},description:{ar:'عرض مقترح يحتاج اعتماد تفاصيله.',en:'Proposed offering pending approval.'}},
 {id:'00000000-0000-4000-8000-000000000105',title:{ar:'الأكواد الرقمية',en:'Digital codes'},description:{ar:'محتوى رمزي للتأمل الشخصي.',en:'Symbolic content for personal reflection.'}},
 {id:'00000000-0000-4000-8000-000000000106',title:{ar:'تجربة موسمية',en:'Seasonal experience'},description:{ar:'عرض مقترح غير متاح للحجز حالياً.',en:'Proposed experience; not currently bookable.'}},
 ],
};

export type FieldIssue={path:(string|number)[];code:string;recordId?:string;};
export function validationIssues(error:{issues:readonly {path:readonly PropertyKey[];code:string}[]}):FieldIssue[]{return error.issues.slice(0,40).map(i=>({path:i.path.filter((p):p is string|number=>typeof p==='string'||typeof p==='number'),code:i.code}));}
export function issueMessage(locale:'ar'|'en',code:string){const ar=locale==='ar';switch(code){case 'too_small':return ar?'هذا الحقل مطلوب أو أقصر من الحد المسموح.':'This field is required or too short.';case 'too_big':return ar?'تجاوزت الحد المسموح لهذا الحقل.':'This field exceeds its limit.';case 'invalid_format':return ar?'صيغة الحقل غير صحيحة.':'Enter a valid format.';case 'invalid_value':return ar?'اختاري قيمة صحيحة.':'Choose a valid value.';default:return ar?'راجعي قيمة هذا الحقل.':'Check the value of this field.';}}

export const articleBodyLimit=12000;
export function articleIssueLabel(locale:'ar'|'en',path:FieldIssue['path']){
 const ar=locale==='ar',field=path.find(p=>typeof p==='string'&&['title','excerpt','body','wysiwygBody','richBody','image','category','id','visible'].includes(p));
 const labels:Record<string,[string,string]>={title:['عنوان المقال','Article title'],excerpt:['مقدمة المقال','Article excerpt'],body:['نص المقال','Article body'],wysiwygBody:['المحتوى المنسق','Formatted article content'],richBody:['المحتوى المنسق','Formatted article content'],image:['صورة الغلاف','Cover image'],category:['موضوع المقال','Article topic'],id:['رابط المقال المختصر','Article slug'],visible:['حالة النشر','Publication status']};
 const lang=path.find(p=>p==='ar'||p==='en'),index=path.findIndex(p=>p==='articles');
 const article=index>=0&&typeof path[index+1]==='number'?(ar?'المقال رقم ':'Article #')+(Number(path[index+1])+1)+' — ':'';
 return (field?article+labels[String(field)][ar?0:1]:path.join(' / ')||(ar?'بيانات المقال':'Article data'))+(lang?' — '+(lang==='ar'?(ar?'العربية':'Arabic'):(ar?'الإنجليزية':'English')):'');
}

// Compare JSON-shaped configuration values without relying on object key order.
export function sameEditorValue(a:unknown,b:unknown):boolean {
 if(Object.is(a,b))return true;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>sameEditorValue(v,b[i]));
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 const x=a as Record<string,unknown>,y=b as Record<string,unknown>;
 return Object.keys(x).length===Object.keys(y).length&&Object.keys(x).every(k=>Object.prototype.hasOwnProperty.call(y,k)&&sameEditorValue(x[k],y[k]));
}
type Row={id:string};
function rows(value:unknown):Row[]|null {
 if(!Array.isArray(value)||value.some(r=>!r||typeof r.id!=='string'))return null;
 const result=value as Row[];
 return new Set(result.map(r=>r.id)).size===result.length?result:null;
}
// Only existing editorial rows can be rebased across concurrent edits within a list.
// Treat membership, ordering, and changes to the same row as conflicts.
function mergeRows(base:unknown,draft:unknown,current:unknown):unknown {
 if(sameEditorValue(base,current)||sameEditorValue(draft,current))return draft;
 const b=rows(base),d=rows(draft),c=rows(current);
 if(!b||!d||!c||!sameEditorValue(b.map(r=>r.id),d.map(r=>r.id))||!sameEditorValue(b.map(r=>r.id),c.map(r=>r.id)))return null;
 const out:Row[]=[];
 for(let i=0;i<b.length;i++){
  if(sameEditorValue(b[i],d[i]))out.push(c[i]);
  else if(sameEditorValue(b[i],c[i])||sameEditorValue(d[i],c[i]))out.push(d[i]);
  else return null;
 }
 return out;
}
// Build a fresh full owner config, replacing only editorial data from the draft.
// Never reapply stale stock, orders, permissions, or any unrelated draft changes.
export function rebaseEditorialConfig<T extends object>(base:T,draft:T,current:T):T|null {
 const b=base as Record<string,unknown>,d=draft as Record<string,unknown>,c=current as Record<string,unknown>;
 const changed=[...new Set([...Object.keys(b),...Object.keys(d)])].filter(k=>!sameEditorValue(b[k],d[k]));
 if(!changed.length||changed.some(k=>k!=='categories'&&k!=='articles'))return null;
 const next={...c};
 for(const key of changed){
  const merged=mergeRows(b[key],d[key],c[key]);
  if(!Array.isArray(merged))return null;
  next[key]=merged;
 }
 return next as T;
}

/* FlexButton core: foundation. */
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const int = (v, d, lo, hi) => Number.isFinite(Number(v)) && v !== null && v !== '' ? clamp(Math.round(Number(v)), lo, hi) : d;
function stableId(items,prefix='item'){
  const ids=new Set(items.map(x=>x.id));let n=1;while(ids.has(prefix+n))n++;return prefix+n;
}
function ensureIds(items,prefix){
  const used=new Set();return items.map((item,i)=>{let id=typeof item.id==='string'&&item.id?item.id:prefix+(i+1);while(used.has(id))id+='-';used.add(id);return {...item,id};});
}
const asList=v=>Array.isArray(v)?v:typeof v==='string'&&v?[v]:[];
const validState=s=>s&&!['unknown','unavailable'].includes(s.state);
const numeric=v=>v!==null&&v!==undefined&&!(typeof v==='string'&&!v.trim())&&typeof v!=='boolean'&&typeof v!=='object'&&Number.isFinite(Number(v))?Number(v):null;
const truthStates=['on','true','open','home','playing','unlocked','detected','active'];
const falseStates=['off','false','closed','not_home','locked','clear','idle','inactive'];
function reorderList(items,from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length||from===to)return false;
  items.splice(to,0,items.splice(from,1)[0]);return true;
}

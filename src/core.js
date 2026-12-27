/* FlexButton – inspired by custom:button-card (RomRider) and RoomPilot (albummi). */
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const int = (v, d, lo, hi) => Number.isFinite(Number(v)) && v !== null && v !== '' ? clamp(Math.round(Number(v)), lo, hi) : d;
const grid = (v = {}) => ({cols:int(v.cols,10,1,20), rows:int(v.rows,10,1,20)});
function rect(v={}, g=grid()) {
  const w=int(v.w,1,1,g.cols), h=int(v.h,1,1,g.rows);
  return {x:int(v.x,1,1,g.cols-w+1),y:int(v.y,1,1,g.rows-h+1),w,h};
}
function cells(p) { const result=[]; for(let y=p.y;y<p.y+p.h;y++) for(let x=p.x;x<p.x+p.w;x++) result.push(`${x}:${y}`); return result; }
function layout(items, g) {
  const occupied=new Map(), positions=new Map(), unplaced=[];
  function reserve(item,p){positions.set(item.id,p);for(const key of cells(p)){const a=occupied.get(key)||[];a.push(item.id);occupied.set(key,a);}}
  for(const item of items) if(item.position?.mode!=='auto') reserve(item,rect(item.position,g));
  for(const item of items) if(item.position?.mode==='auto'){
    const {w,h}=rect(item.position,g); let found=false;
    for(let y=1;y<=g.rows-h+1&&!found;y++) for(let x=1;x<=g.cols-w+1&&!found;x++){
      const p={x,y,w,h};if(cells(p).every(k=>!occupied.has(k))){reserve(item,p);found=true;}
    } if(!found) unplaced.push(item.id);
  }
  return {positions,occupied,unplaced,collisions:[...occupied].filter(([,v])=>v.length>1)};
}
function resizeRect(p,oldG,newG){
  const x=Math.floor((p.x-1)*newG.cols/oldG.cols)+1, y=Math.floor((p.y-1)*newG.rows/oldG.rows)+1;
  const right=Math.round((p.x+p.w-1)*newG.cols/oldG.cols), bottom=Math.round((p.y+p.h-1)*newG.rows/oldG.rows);
  return rect({...p,x,y,w:Math.max(1,right-x+1),h:Math.max(1,bottom-y+1)},newG);
}
function rgb(a){
  if(Array.isArray(a.rgb_color)&&a.rgb_color.length>=3&&a.rgb_color.slice(0,3).every(Number.isFinite))return a.rgb_color.slice(0,3).map(v=>clamp(v,0,255));
  if(Array.isArray(a.hs_color)&&a.hs_color.length>=2&&a.hs_color.slice(0,2).every(Number.isFinite)){
    const h=((a.hs_color[0]%360)+360)%360,s=clamp(a.hs_color[1]/100,0,1);return [5,3,1].map(n=>Math.round(255*(1-s*Math.max(0,Math.min((n+h/60)%6,4-(n+h/60)%6,1)))));
  }
  const k=a.color_temp_kelvin||(a.color_temp>0?1e6/a.color_temp:0);
  if(k>0){const t=clamp(k,1000,40000)/100;return [t<=66?255:329.698727446*(t-60)**(-.1332047592),t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*(t-60)**(-.0755148492),t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307].map(v=>Math.round(clamp(v,0,255)));}
  return null;
}
function lightAppearance(states, cfg={}){
  const valid=states.filter(s=>s&&['on','off'].includes(s.state)); const on=valid.filter(s=>s.state==='on');
  const base=cfg.color||'var(--secondary-text-color)'; const opacity=clamp(Number.isFinite(cfg.opacity)?cfg.opacity:1,0,1);
  const level=valid.length?valid.reduce((sum,s)=>sum+(s.state==='on'?clamp((Number.isFinite(s.attributes?.brightness)?s.attributes.brightness:255)/255,0,1):0),0)/valid.length:null;
  const colors=on.map(s=>rgb(s.attributes||{})).filter(Boolean);const mix=colors.length?[0,1,2].map(i=>Math.round(colors.reduce((v,c)=>v+c[i],0)/colors.length)):null;
  return {color:cfg.follow_color!==false&&mix?`rgb(${mix.join(',')})`:base,opacity:cfg.follow_brightness!==false&&level!==null?opacity*(.15+.85*level):opacity};
}

/* Raster- und Editor-Helfer. */
function stableId(items,prefix='item'){
  const ids=new Set(items.map(x=>x.id));let n=1;while(ids.has(prefix+n))n++;return prefix+n;
}
function ensureIds(items,prefix){
  const used=new Set();return items.map((item,i)=>{let id=typeof item.id==='string'&&item.id?item.id:prefix+(i+1);while(used.has(id))id+='-';used.add(id);return {...item,id};});
}
function resizeItems(items,oldG,newG){
  return items.map(item=>({...item,position:{...resizeRect(rect(item.position,oldG),oldG,newG),...(item.position?.mode==='auto'?{mode:'auto'}:{})}}));
}
function shapeContains(shape,x,y){
  if(shape==='circle')return (x-.5)**2+(y-.5)**2<=.25+1e-8;
  if(shape==='hexagon'||shape==='rounded_hexagon')return x>=Math.abs(y-.5)*.5&&x<=1-Math.abs(y-.5)*.5;
  return true;
}
function cellOutside(shape,p,g){
  return !shapeContains(shape,(p.x-.5)/g.cols,(p.y-.5)/g.rows);
}
function normalizeEditorConfig(c){
  const result=structuredClone(c);result.buttons=ensureIds(result.buttons||[],'button').map(b=>({...b,elements:ensureIds(b.elements||[],'element')}));return result;
}

/* State and entity evaluation. No device actions in pure helpers. */
const asList=v=>Array.isArray(v)?v:typeof v==='string'&&v?[v]:[];
const validState=s=>s&&!['unknown','unavailable'].includes(s.state);
const numeric=v=>v!==null&&v!==undefined&&v!==''&&typeof v!=='boolean'&&Number.isFinite(Number(v))?Number(v):null;
const truthStates=['on','true','open','home','playing','unlocked','detected','active'];
const falseStates=['off','false','closed','not_home','locked','clear','idle','inactive'];
const kindMatch=(id,s,type)=>{
  const d=id.split('.')[0],c=s?.attributes?.device_class;
  switch(type){case 'light':case 'brightness':case 'color':case 'power':return d==='light';
  case 'temperature':return c==='temperature'||(d==='climate'&&s.attributes.current_temperature!==undefined);
  case 'humidity':return c==='humidity'||(d==='climate'&&s.attributes.current_humidity!==undefined);
  case 'co2':return c==='carbon_dioxide';case 'window':return d==='binary_sensor'&&c==='window';
  case 'door':return d==='binary_sensor'&&['door','opening','garage_door'].includes(c);
  case 'lock':case 'switch':case 'cover':return d===type;case 'battery':return c==='battery';
  case 'media':return d==='media_player';case 'presence':return d==='person'||(d==='binary_sensor'&&['presence','occupancy'].includes(c));case 'offline':return true;default:return false;}
};
const AREA_CACHE=new WeakMap();
function areaEntities(h,area){
  if(!area||!h?.entities)return [];
  let entry=AREA_CACHE.get(h.entities);if(!entry||entry.devices!==h.devices){const map=new Map();for(const [id,e] of Object.entries(h.entities)){if(e.hidden||e.hidden_by)continue;const a=e.area_id||h.devices?.[e.device_id]?.area_id;if(a){if(!map.has(a))map.set(a,[]);map.get(a).push(id);}}entry={devices:h.devices,map};AREA_CACHE.set(h.entities,entry);}return entry.map.get(area)||[];
}
function entitiesFor(h,b,e){
  const own=[...asList(e.entities),...asList(e.entity)],mode=e.source||(own.length?'manual':'auto');const exclude=new Set(asList(e.exclude));const area=e.area||b.area;
  const auto=areaEntities(h,area).filter(id=>kindMatch(id,h.states[id],e.type));
  const ids=mode==='manual'?own:[...asList(e.include),...auto];return [...new Set(ids)].filter(id=>!exclude.has(id)&&typeof id==='string'&&id.includes('.'));
}
function stateValue(s,e){
  if(!validState(s))return null;if(e.attribute)return s.attributes?.[e.attribute]??null;
  if(e.type==='temperature'&&s.attributes?.current_temperature!==undefined)return s.attributes.current_temperature;
  if(e.type==='humidity'&&s.attributes?.current_humidity!==undefined)return s.attributes.current_humidity;
  if(['brightness','light'].includes(e.type)&&s.state==='on')return Math.round((numeric(s.attributes?.brightness)??255)*100/255);
  if(['brightness','light'].includes(e.type)&&s.state==='off')return 0;
  if(e.type==='cover'&&s.attributes?.current_position!==undefined)return s.attributes.current_position;
  return s.state;
}
function isActive(s,e){
  if(e.type==='offline')return s?.state==='unavailable';if(e.type==='battery')return s?.state==='unavailable'||(validState(s)&&(s.state==='on'||(numeric(s.state)!==null&&numeric(s.state)<(numeric(e.limit)??10))));
  if(!validState(s))return false;
  return truthStates.includes(s.state)||['heat','cool','paused','opening','closing','cleaning','returning'].includes(s.state);
}
function summaryValue(states,e){
  const values=states.map(s=>stateValue(s,e)).filter(v=>v!==null&&v!==undefined);
  const numbers=values.map(numeric).filter(v=>v!==null);
  const active=states.filter(s=>isActive(s,e)).length;
  if(e.text_mode==='count')return active+'/'+states.length;
  if(e.text_mode==='active_count')return String(active);
  if(e.text_mode==='inactive_count')return String(states.length-active);
  if(e.text_mode==='custom')return e.text||'';
  if(e.text_mode==='name')return states[0]?.attributes?.friendly_name||'—';
  if(['window','door','lock','switch','power','presence','battery','offline'].includes(e.type)&&e.text_mode!=='value')return active+'/'+states.length;
  if(e.text_mode==='average'||(!e.text_mode&&numbers.length&&numbers.length===values.length)){return numbers.length?String(Number((numbers.reduce((a,b)=>a+b,0)/numbers.length).toFixed(int(e.decimals,1,0,6)))):'—';}
  return values.length?String(values[0]):'—';
}
function conditionActive(s,c={}){
  if(!validState(s))return false;let raw=c.attribute?s.attributes?.[c.attribute]:s.state;
  if(c.attribute==='volume_level'&&numeric(raw)!==null)raw=numeric(raw)*100;
  const n=numeric(raw),v=numeric(c.value),a=numeric(c.from),b=numeric(c.to);
  switch(c.trigger||'true'){case 'above':return n!==null&&v!==null&&n>v;case 'below':return n!==null&&v!==null&&n<v;case 'outside':return n!==null&&a!==null&&b!==null&&(n<Math.min(a,b)||n>Math.max(a,b));case 'false':return falseStates.includes(String(raw));case 'equals':return String(raw)===String(c.value);default:return truthStates.includes(String(raw));}
}
function displayVisible(h,c,states){switch(c.visibility){case 'hidden':return false;case 'active':return states.some(s=>isActive(s,c));case 'condition':return conditionActive(h.states[c.condition?.entity],c.condition);default:return true;}}
function alarmText(h,a){const s=h.states[a.entity];const value=a.attribute?s?.attributes?.[a.attribute]:s?.state;return String(a.text||'{name}: {value}').replace(/\{([^{}]+)\}/g,(all,k)=>{if(k==='value')return String(value??'—');if(k==='limit')return String(a.value??'—');if(k==='name')return s?.attributes?.friendly_name||a.entity||'—';const [id,attr]=k.split('|');const target=h.states[id];return String((attr?target?.attributes?.[attr]:target?.state)??'—');});}
function activeAlarms(h,alarms){return (alarms||[]).filter(a=>conditionActive(h.states[a.entity],a)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));}

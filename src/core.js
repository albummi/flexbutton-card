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
// Rounded hexagon uses a sampled quadratic corner, shared by renderer and contour tests.
function hexPoints(rounded=false){
  const vertices=[[.25,0],[.75,0],[1,.5],[.75,1],[.25,1],[0,.5]];
  if(!rounded)return vertices;
  const points=[];const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let i=0;i<vertices.length;i++){const v=vertices[i],p=lerp(v,vertices[(i+5)%6],.15),q=lerp(v,vertices[(i+1)%6],.15);
    for(let j=0;j<=8;j++){const t=j/8;points.push(lerp(lerp(p,v,t),lerp(v,q,t),t));}}
  return points;
}
function shapeContains(shape,x,y,radius=.12){
  if(x<0||x>1||y<0||y>1)return false;
  if(shape==='circle'||shape==='oval')return (x-.5)**2+(y-.5)**2<=.25+1e-8;
  if(['hexagon','rounded_hexagon','honeycomb_cell'].includes(shape)){
    const points=hexPoints(shape==='rounded_hexagon');
    return points.every((p,i)=>{const q=points[(i+1)%points.length];return (q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0])>=-1e-8;});
  }
  if(shape==='rounded_rectangle'||shape==='rounded_square'){
    const r=clamp(radius,0,.5);const cx=clamp(x,r,1-r),cy=clamp(y,r,1-r);
    return (x-cx)**2+(y-cy)**2<=r*r+1e-8;
  }
  return true;
}
function cellOutside(shape,p,g){
  // A cell touching the clipped contour is a warning, not a rejection.
  return [[0,0],[0,1],[1,0],[1,1]].some(([dx,dy])=>!shapeContains(shape,(p.x-1+dx)/g.cols,(p.y-1+dy)/g.rows));
}
function duplicateButton(button,all,templates=[]){
  const copy=structuredClone(resolveButton(button,templates));delete copy.template_id;
  copy.id=stableId(all,'button');copy.position={...copy.position,mode:'auto'};delete copy.honeycomb_position;delete copy.template_backup;
  const map=new Map();copy.elements=(copy.elements||[]).map((e,i)=>{const id=copy.id+'-element'+(i+1);map.set(e.id,id);return {...e,id};});
  copy.alarms=(copy.alarms||[]).map((a,i)=>({...a,id:copy.id+'-alarm'+(i+1),...(a.element_id&&map.has(a.element_id)?{element_id:map.get(a.element_id)}:{})}));
  return copy;
}
function resolveAction(b,e,kind){
  const key=kind+'_action';
  if(e?.[key])return {action:e[key],element:e};
  if(b[key])return {action:b[key],element:undefined};
  if(kind==='tap')return {action:{action:e&&['window','door','openings','lock','switch','cover','battery','offline','power','presence','light','media','nowplaying','vacuum'].includes(e.type)?'dialog':'more-info'},element:e};
  if(kind==='double_tap'&&e?.type==='light')return {action:{action:'toggle'},element:e};
  if(!e&&b.preset==='room'&&kind==='double_tap')return {action:{action:'toggle'},element:undefined};
  return null;
}
function normalizeEditorConfig(c){
  const result=structuredClone(c);result.buttons=ensureIds(result.buttons||[],'button').map(normalizeButton);if(result.templates)result.templates=ensureIds(result.templates,'template').map(normalizeButton);if(Array.isArray(result.alarms))result.alarms=ensureIds(result.alarms,'global-alarm').map(a=>({...a,target:'card'}));return result;
}

/* State and entity evaluation. No device actions in pure helpers. */
const asList=v=>Array.isArray(v)?v:typeof v==='string'&&v?[v]:[];
const validState=s=>s&&!['unknown','unavailable'].includes(s.state);
const numeric=v=>v!==null&&v!==undefined&&!(typeof v==='string'&&!v.trim())&&typeof v!=='boolean'&&typeof v!=='object'&&Number.isFinite(Number(v))?Number(v):null;
const truthStates=['on','true','open','home','playing','unlocked','detected','active'];
const falseStates=['off','false','closed','not_home','locked','clear','idle','inactive'];
const kindMatch=(id,s,type)=>{
  const d=id.split('.')[0],c=s?.attributes?.device_class;
  switch(type){case 'light':case 'brightness':case 'color':case 'color_temperature':case 'hue':case 'saturation':case 'power':return d==='light';
  case 'temperature':return c==='temperature'||(d==='climate'&&s?.attributes?.current_temperature!==undefined);
  case 'humidity':return c==='humidity'||(d==='climate'&&s?.attributes?.current_humidity!==undefined);
  case 'co2':return c==='carbon_dioxide';case 'openings':return d==='binary_sensor'&&['door','window','opening','garage_door'].includes(c);case 'window':return d==='binary_sensor'&&c==='window';
  case 'door':return d==='binary_sensor'&&['door','opening','garage_door'].includes(c);
  case 'lock':case 'switch':case 'cover':case 'vacuum':case 'climate':return d===type;case 'battery':return c==='battery';
  case 'media':case 'nowplaying':return d==='media_player';case 'presence':return d==='person'||(d==='binary_sensor'&&['presence','occupancy'].includes(c));case 'offline':return true;default:return false;}
};
const AREA_CACHE=new WeakMap();
function areaEntities(h,area){
  if(!area||!h?.entities)return [];
  let entry=AREA_CACHE.get(h.entities);if(!entry||entry.devices!==h.devices){const map=new Map();for(const [id,e] of Object.entries(h.entities)){if(!e||e.hidden||e.hidden_by||e.disabled_by)continue;const a=e.area_id||h.devices?.[e.device_id]?.area_id;if(a){if(!map.has(a))map.set(a,[]);map.get(a).push(id);}}entry={devices:h.devices,map};AREA_CACHE.set(h.entities,entry);}return entry.map.get(area)||[];
}
function entitiesFor(h,b,e){
  const own=[...asList(e.entities),...asList(e.entity)],mode=e.source||(own.length?'manual':'auto');const exclude=new Set(asList(e.exclude));const area=e.area||b.area;
  if(mode==='manual')return [...new Set(own)].filter(id=>typeof id==='string'&&id.includes('.')&&!exclude.has(id));
  let auto=areaEntities(h,area).filter(id=>h.states[id]&&kindMatch(id,h.states[id],e.type)&&(['battery','offline'].includes(e.type)||!h.entities?.[id]?.entity_category));
  if(['light','brightness','color','color_temperature','hue','saturation','power'].includes(e.type)){
    auto=auto.sort((a,b)=>(h.states[b]?.attributes?.entity_id?.length||0)-(h.states[a]?.attributes?.entity_id?.length||0));
    // Match RoomPilot's preferred area light group, without also targeting its members.
    // Explicit button light lists remain authoritative for controls and power.
    const configured=b.light_entity?[b.light_entity]:asList(b.light_entities);
    if(e.type==='power'||(['brightness','color','color_temperature','hue','saturation'].includes(e.type)&&!e.area)){
      auto=configured.length?configured:buttonLightIds(h,b,area);
    }
    auto=auto.filter(id=>!exclude.has(id));
    if(e.type==='light'||!configured.length){
      const group=auto.find(id=>Array.isArray(h.states[id]?.attributes?.entity_id));
      if(group)auto=[group];
    }
  }
  const inc=asList(e.include);
  const ids=['power','window','door','openings','lock','switch','cover','battery','offline','presence','vacuum'].includes(e.type)?[...auto,...inc]:[...inc,...auto];
  return [...new Set(ids)].filter(id=>typeof id==='string'&&id.includes('.')&&!exclude.has(id));
}
function buttonLightIds(h,b,area=b.area){
  const configured=b.light_entity?[b.light_entity]:asList(b.light_entities);
  const ids=configured.length?configured:areaEntities(h,area).filter(id=>id.startsWith('light.')&&h.states[id]&&!h.entities?.[id]?.entity_category).sort((a,b)=>(h.states[b]?.attributes?.entity_id?.length||0)-(h.states[a]?.attributes?.entity_id?.length||0));
  return [...new Set(ids)].filter(id=>typeof id==='string'&&id.startsWith('light.'));
}
const SWITCHABLE_DOMAINS=new Set(['light','switch','fan','input_boolean','automation','humidifier','media_player','group']);
function switchable(h,id){return typeof id==='string'&&SWITCHABLE_DOMAINS.has(id.split('.')[0])&&['on','off'].includes(h.states[id]?.state);}
function powerPlan(h,ids){
  const targets=[...new Set(ids)].filter(id=>switchable(h,id));
  return {targets,action:targets.some(id=>h.states[id].state==='on')?'turn_off':'turn_on'};
}
function compatibleLight(s,type){
  if(!validState(s)||!['on','off'].includes(s.state))return false;
  const modes=asList(s.attributes?.supported_color_modes);
  if(type==='brightness')return modes.some(m=>['brightness','color_temp','hs','xy','rgb','rgbw','rgbww','white'].includes(m));
  if(type==='color_temperature')return modes.includes('color_temp');
  return modes.some(m=>['hs','xy','rgb','rgbw','rgbww'].includes(m));
}
function lightTemperatureRange(states){
  const compatible=states.filter(s=>compatibleLight(s,'color_temperature'));
  if(!compatible.length)return null;
  const min=Math.max(...compatible.map(s=>numeric(s.attributes?.min_color_temp_kelvin)??(numeric(s.attributes?.max_mireds)>0?Math.ceil(1e6/s.attributes.max_mireds):2000)));
  const max=Math.min(...compatible.map(s=>numeric(s.attributes?.max_color_temp_kelvin)??(numeric(s.attributes?.min_mireds)>0?Math.floor(1e6/s.attributes.min_mireds):6500)));
  if(min>max)return null;
  const values=compatible.map(s=>numeric(s.attributes?.color_temp_kelvin)??(numeric(s.attributes?.color_temp)>0?1e6/s.attributes.color_temp:null)).filter(v=>v!==null);
  return {min,max,value:Math.round(clamp(values.length?values.reduce((a,b)=>a+b,0)/values.length:(min+max)/2,min,max))};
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
  if(e.type==='offline')return s?.state==='unavailable';if(e.type==='battery')return !!s&&(!validState(s)||s.state==='on'||(numeric(s.state)!==null&&numeric(s.state)<(numeric(e.limit)??10)));
  if(!validState(s))return false;
  if(e.type==='vacuum')return ['cleaning','returning','error'].includes(s.state);if(e.type==='cover')return s.state!=='closed';if(e.type==='lock')return s.state!=='locked';
  return truthStates.includes(s.state)||['heat','cool','paused','opening','closing','cleaning','returning'].includes(s.state);
}
function summaryValue(states,e){
  const values=states.map(s=>stateValue(s,e)).filter(v=>v!==null&&v!==undefined);
  const numbers=values.map(numeric).filter(v=>v!==null);
  const counted=states.filter(s=>e.type==='battery'||e.type==='offline'?!!s:validState(s));const active=counted.filter(s=>isActive(s,e)).length;
  if(e.text_mode==='count')return active+'/'+counted.length;
  if(e.text_mode==='active_count')return String(active);
  if(e.text_mode==='inactive_count')return String(counted.length-active);
  if(e.text_mode==='battery'&&e.type==='vacuum'){const levels=states.filter(validState).map(s=>numeric(s.attributes?.battery_level)).filter(v=>v!==null);return levels.length?String(Math.round(levels.reduce((a,b)=>a+b,0)/levels.length))+'%':'—';}if(e.text_mode==='fan'&&e.type==='vacuum')return states.find(validState)?.attributes?.fan_speed||'—';if(e.text_mode==='custom')return e.text||'';
  if(e.text_mode==='name')return states[0]?.attributes?.friendly_name||'—';
  if(['window','door','openings','lock','switch','power','presence','battery','offline'].includes(e.type)&&e.text_mode!=='value')return active+'/'+counted.length;
  if(e.text_mode==='average'||(!e.text_mode&&numbers.length&&numbers.length===values.length)){return numbers.length?String(Number((numbers.reduce((a,b)=>a+b,0)/numbers.length).toFixed(int(e.decimals,1,0,6)))):'—';}
  return values.length?String(values[0]):'—';
}
function conditionActive(s,c={}){
  if(!validState(s))return false;let raw=c.attribute?s.attributes?.[c.attribute]:s.state;
  if(c.attribute==='volume_level'&&numeric(raw)!==null)raw=numeric(raw)*100;
  if(raw===undefined||raw===null)return false;const n=numeric(raw),v=numeric(c.value),a=numeric(c.from),b=numeric(c.to);
  switch(c.trigger||'true'){case 'above':return n!==null&&v!==null&&n>v;case 'below':return n!==null&&v!==null&&n<v;case 'at_least':return n!==null&&v!==null&&n>=v;case 'at_most':return n!==null&&v!==null&&n<=v;case 'inside':return n!==null&&a!==null&&b!==null&&n>=Math.min(a,b)&&n<=Math.max(a,b);case 'outside':return n!==null&&a!==null&&b!==null&&(n<Math.min(a,b)||n>Math.max(a,b));case 'false':return falseStates.includes(String(raw).toLowerCase());case 'equals':return String(raw)===String(c.value);default:return truthStates.includes(String(raw).toLowerCase());}
}
// An explicit entity always wins. Without one, a rule uses the element's own
// valid values: numeric averages or any matching binary state.
function ownCondition(h,c,states=[],element={}){
  if(!c)return false;if(c.entity)return conditionActive(h.states[c.entity],c);
  if(['above','below','at_least','at_most','inside','outside'].includes(c.trigger)){
    const vals=states.filter(validState).map(s=>numeric(stateValue(s,{...element,attribute:c.attribute||element.attribute}))).filter(v=>v!==null);
    if(!vals.length)return false;
    const value=vals.reduce((a,b)=>a+b,0)/vals.length*(c.attribute==='volume_level'?100:1);
    const copy={...c};delete copy.attribute;return conditionActive({state:String(value)},copy);
  }
  return states.some(s=>conditionActive(s,c));
}
function displayVisible(h,c,states){switch(c.visibility){case 'hidden':return false;case 'active':return states.some(s=>isActive(s,c));case 'condition':return ownCondition(h,c.condition,states,c);default:return true;}}
function alarmText(h,a){
  const s=h.states[a.entity];
  const format=(st)=>{if(!st)return '—';try{if(typeof h.formatEntityState==='function')return h.formatEntityState(st);}catch(_){}return st.state;};
  let value=a.attribute?s?.attributes?.[a.attribute]:format(s);
  if(a.attribute==='volume_level'&&numeric(value)!==null)value=Math.round(numeric(value)*1000)/10;
  else if(a.attribute&&typeof value==='number')value=Math.round(value*10)/10;
  const limit=a.trigger==='outside'?[a.from??'',a.to??''].join('–'):a.value??'—';
  return String(a.text||'{name}: {value}').replace(/\{([^{}]+)\}/g,(all,k)=>{if(k==='value')return String(value??'—');if(k==='limit')return String(limit);if(k==='name')return s?.attributes?.friendly_name||a.entity||'—';const [id,attr]=k.split('|');const target=h.states[id];return String((attr?target?.attributes?.[attr]:format(target))??'—');});
}
function activeAlarms(h,alarms){return (alarms||[]).filter(a=>conditionActive(h.states[a.entity],a)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));}

/* Config schema and reusable templates. Local fields override the shared template.
   Local element/alarms arrays are complete overrides, never implicitly merged. */
function normalizeButton(b){
  const copy={...b};
  if(Array.isArray(b.elements))copy.elements=ensureIds(b.elements,'element');
  else if(!b.template_id)copy.elements=[];
  if(Array.isArray(b.alarms))copy.alarms=ensureIds(b.alarms,'alarm');
  return copy;
}
function resolveButton(b,templates=[]){
  const t=templates.find(x=>x.id===b.template_id);
  if(!t)return b;
  const out={...t,...b,id:b.id};
  // Card placement belongs to each instance, never to the shared template.
  for(const key of ['position','honeycomb_position'])if(b[key]===undefined)delete out[key];
  for(const key of ['main','background','grid'])if(t[key]||b[key])out[key]={...t[key],...b[key]};
  return out;
}
function starter(kind,name){
  const typeMap={room:['power','nowplaying','light','temperature','humidity','co2','openings','presence'],light:['light','brightness','color','power'],heating:['temperature','sensor'],security:['window','door','lock','presence'],energy:['sensor','progress'],media:['media','power'],empty:[]};
  const icons={room:'mdi:sofa',light:'mdi:lightbulb',heating:'mdi:radiator',security:'mdi:shield-home',energy:'mdi:flash',media:'mdi:music',empty:'mdi:home'};
  const elements=kind==='empty'?[]:[{id:'name',type:'name',position:{x:1,y:9,w:10,h:2}}];
  for(const [i,type] of (typeMap[kind]||[]).entries()){
    const e={id:'element'+(i+1),type,position:{x:1+(i%2)*(kind==='room'?4:5),y:1+Math.floor(i/2)*2,w:kind==='room'?4:5,h:2}};
    if(kind==='room'){
      if(['openings','presence','nowplaying'].includes(type))e.visibility='active';
      if(type==='humidity'){e.visibility='condition';e.condition={trigger:'above',value:55};e.rules=[{trigger:'above',value:55,color:'var(--error-color,#e34c4c)',priority:1},{trigger:'above',value:70,color:'var(--error-color,#e34c4c)',animation:'pulse',priority:2}];}
      if(type==='co2'){e.visibility='condition';e.condition={trigger:'at_least',value:1000};e.rules=[{trigger:'at_least',value:1000,color:'var(--warning-color,#e8a124)',priority:1}];}
      if(type!=='power')e.tap_action={action:['openings','presence','nowplaying','light'].includes(type)?'dialog':'more-info'};
      if(type==='light')e.double_tap_action={action:'toggle'};
      else if(type!=='power')e.double_tap_action={action:'none'};
    }
    elements.push(e);
  }
  const slots=standardSlots({cols:10,rows:10},'rounded_rectangle');for(const [i,e] of elements.entries())if(slots[i])e.position={...slots[i]};
  return {name,preset:kind,icon:icons[kind]||icons.empty,grid:{cols:10,rows:10},...(kind==='room'?{tap_action:{action:'dialog'},double_tap_action:{action:'toggle'}}:{}),elements};
}
function validateButtonImport(b){
  if(!b||typeof b!=='object'||Array.isArray(b))throw Error('invalid_import');
  const limits={elements:50,alarms:10};
  for(const [key,max] of Object.entries(limits))if(b[key]!==undefined&&(!Array.isArray(b[key])||b[key].length>max||b[key].some(e=>!e||typeof e!=='object'||Array.isArray(e))))throw Error('invalid_import');
  if(b.grid!==undefined&&(!b.grid||typeof b.grid!=='object'||['cols','rows'].some(k=>b.grid[k]!==undefined&&(!Number.isInteger(b.grid[k])||b.grid[k]<1||b.grid[k]>20))))throw Error('invalid_import');
  if(b.template_id)throw Error('import_unresolved_template');
  const seen=new Set();for(const e of b.elements||[]){if(typeof e.id==='string'){if(seen.has(e.id))throw Error('invalid_import');seen.add(e.id);}}
  return normalizeButton(structuredClone(b));
}
function exportObject(kind,b){return JSON.stringify({schema:1,kind,data:b},null,2);}
function importObject(raw,kind){
  const v=JSON.parse(raw);
  if(v?.schema!==1||v.kind!==kind)throw Error('invalid_import');
  return validateButtonImport(v.data);
}
function outerLayout(items,configured,cols,hideMode='preserve',hidden=new Set()){
  const g={cols:clamp(cols,1,configured.cols),rows:configured.rows},map=new Map(),used=new Set();
  const reserve=(id,p)=>{map.set(id,p);cells(p).forEach(k=>used.add(k));};
  const seek=(w,h)=>{for(let y=1;y<=g.rows+items.length*20;y++)for(let x=1;x<=g.cols-w+1;x++){const p={x,y,w,h};if(cells(p).every(k=>!used.has(k)))return p;}return null;};
  const list=items.filter(b=>hideMode!=='reflow'||!hidden.has(b.id));
  const pending=[];
  for(const b of list){
    const p=rect(b.position,configured);const w=Math.max(1,Math.min(g.cols,Math.round(p.w*g.cols/configured.cols)));
    const x=Math.min(g.cols-w+1,Math.floor((p.x-1)*g.cols/configured.cols)+1);
    const target={x,y:p.y,w,h:p.h};
    if(b.position?.mode==='auto'||hideMode==='reflow'||cells(target).some(k=>used.has(k)))pending.push({b,w,h:p.h});
    else reserve(b.id,target);
  }
  for(const {b,w,h} of pending){const p=seek(w,h);if(p)reserve(b.id,p);}
  return map;
}
function matchingStyle(h,rules,states=[],element={}){
  const selected=(rules||[]).filter(r=>r&&ownCondition(h,r,states,element)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));
  const style={};for(const r of selected)for(const k of ['icon','color','background','text','animation'])if(style[k]===undefined&&r[k]!==undefined&&r[k]!=='')style[k]=r[k];
  return style;
}
function migrateRoomPilot(c){
  if(!c||typeof c!=='object'||Array.isArray(c)||!['custom:roompilot-card','roompilot-card'].includes(c.type))throw Error('invalid_import');
  const map={temp:'temperature',humidity:'humidity',co2:'co2',openings:'window',locks:'lock',switches:'switch',covers:'cover',batteries:'battery',offline:'offline',vacuum:'vacuum',media:'media',nowplaying:'nowplaying',presence:'presence',light:'light',power:'power'};
  const recognized=new Set(['type','name','area','icon','layout_order','layout_rows','power_confirm']);
  const b={name:c.name||'',area:c.area,icon:c.icon||'mdi:home',grid:{cols:10,rows:10},elements:[{id:'name',type:'name',position:{x:1,y:9,w:10,h:2}}],main:{},migration:{unmapped:[],notes:[]}};
  const textModes={title:'name',entity:'other_entity',manual:'custom',count_of:'count',count_on:'active_count',count_off:'inactive_count',value:'value'};
  const displayModes={icon_text:'both',icon_text_plain:'both_plain',icon:'icon',text:'text',text_plain:'text_plain'};
  const keys=['source','entity','entities','include','exclude','text','text_entity','visibility','icon','color','tap_action','double_tap_action','hold_action','submenu'];
  const order=[...new Set([...(Array.isArray(c.layout_order)?c.layout_order:[]),...Object.keys(map)])];let index=0;
  for(const old of order){if(!map[old])continue;const e={id:old,type:map[old],position:{mode:'auto',w:5,h:2}};let present=old==='power'?c.power_hide!==true:false;
    for(const k of keys){const full=old+'_'+k;if(c[full]!==undefined){recognized.add(full);e[k]=structuredClone(c[full]);present=true;}}
    for(const k of ['display','text_mode','hide','sort']){const full=old+'_'+k;if(c[full]!==undefined){recognized.add(full);present=true;if(k==='display')e.display=displayModes[c[full]]||c[full];if(k==='text_mode')e.text_mode=textModes[c[full]]||c[full];if(k==='hide'&&c[full])e.visibility='hidden';if(k==='sort')e.sort=c[full];}}
    if(!present&&Array.isArray(c.layout_order)&&c.layout_order.includes(old))present=true;
    if(!present)continue;
    if(old==='openings')e.type='openings';
    if(old==='power'){e.confirm=!!c.power_confirm||!!(c.power_confirm_mode&&c.power_confirm_mode!=='none');if(c.power_confirm_mode==='code'&&/^\d+$/.test(String(c.power_confirm_code??''))){e.confirm_mode='code';e.confirm_code=String(c.power_confirm_code);recognized.add('power_confirm_code');}else if(['hold','slide','dialog','none'].includes(c.power_confirm_mode)){e.confirm_mode=c.power_confirm_mode;e.confirm=c.power_confirm_mode!=='none';if(c.power_confirm_mode==='hold'){e.confirm_seconds=int(c.power_confirm_seconds,3,1,30);recognized.add('power_confirm_seconds');}}else if(c.power_confirm_mode&& !['none','dialog'].includes(c.power_confirm_mode)){e.confirm=true;b.migration.notes.push('Unsupported or invalid power confirmation mode converted to explicit confirmation dialog; review before use.');}recognized.add('power_confirm_mode');}
    if(old==='light'){b.light_entities=[...asList(e.entities),...asList(e.entity)];for(const [field,t] of [['light_show_brightness','brightness'],['light_show_color','hue'],['light_show_saturation','saturation'],['light_show_color_temperature','color_temperature']]){if(typeof c[field]==='boolean'){e['show_'+t]=c[field];recognized.add(field);}else if(c.light_color_control===true&&t!=='brightness')e['show_'+t]=true;}if(c.light_show_color!==undefined)e.show_color=c.light_show_color;if(c.light_color_control!==undefined)recognized.add('light_color_control');}
    e.position={mode:'auto',w:5,h:2};b.elements.push(e);index++;
  }
  for(const k of ['tap_action','double_tap_action','hold_action']){if(c[k]!==undefined){recognized.add(k);b[k]=structuredClone(c[k]);}}
  // Preserve all unconverted fields explicitly rather than silently dropping them.
  for(const [kind,prefix,count] of [['buttons','btn',5],['alarms','alarm',5]]){
    const records=Array.isArray(c[kind])?c[kind]:[];if(Array.isArray(c[kind]))recognized.add(kind);
    for(let i=1;i<=count;i++){const record={...(records[i-1]||{})};for(const k of Object.keys(c))if(k.startsWith(prefix+i+'_')){record[k.slice((prefix+i+'_').length)]=structuredClone(c[k]);recognized.add(k);}
      if(!Object.keys(record).length)continue;
      if(kind==='buttons'){const e={...record,id:'custom'+i,type:'icon',position:{mode:'auto',w:5,h:2}};if(record.display)e.display=displayModes[record.display]||record.display;if(record.text_mode)e.text_mode=textModes[record.text_mode]||record.text_mode;b.elements.push(e);}
      else{b.alarms=[...(b.alarms||[]),{...record,id:'alarm'+i,target:'button',position:{mode:'fixed',x:1,y:7,w:10,h:2}}];}
    }
    if(records.length>count)b.migration.notes.push(kind+': extra records beyond RoomPilot supported limit preserved in original');
  }
  b.migration.unmapped=Object.keys(c).filter(k=>!recognized.has(k)).sort();
  b.migration.original=structuredClone(c);
  b.migration.notes.push('Review converted positions and verify all unmapped fields before use.');
  return b;
}

function dialogEntries(h,b,e){
  const ids=entitiesFor(h,b,e).filter(id=>h.states[id]);const exclude=new Set(asList(e.exclude));const seen=new Set();
  let entries=ids.map(id=>({id,state:h.states[id],name:h.states[id]?.attributes?.friendly_name||id}));
  if(e.type==='offline'){
    if((e.source||(asList(e.entities).length||e.entity?'manual':'auto'))==='manual')entries=entries.filter(x=>x.state.state==='unavailable');
    else{const included=new Set(asList(e.include));const area=areaEntities(h,e.area||b.area);const groups=new Map();
      for(const id of area){const device=h.entities?.[id]?.device_id;if(!device)continue;if(!groups.has(device))groups.set(device,[]);groups.get(device).push(id);}
      entries=[];for(const [device,list] of groups){const existing=list.filter(id=>h.states[id]);if(list.some(id=>exclude.has(id))||!existing.length||!existing.every(id=>h.states[id].state==='unavailable'))continue;
        existing.forEach(id=>seen.add(id));const id=existing[0];entries.push({id,state:h.states[id],name:h.devices?.[device]?.name_by_user||h.devices?.[device]?.name||h.states[id]?.attributes?.friendly_name||id});}
      for(const id of included)if(!exclude.has(id)&&!seen.has(id)&&h.states[id]?.state==='unavailable')entries.push({id,state:h.states[id],name:h.states[id].attributes?.friendly_name||id});}
  }
  const order=e.sort||(e.type==='battery'?'level':e.type==='offline'?'recent':'manual');
  const level=x=>validState(x.state)?(x.id.startsWith('binary_sensor.')?(x.state.state==='on'?0:100):numeric(x.state.state)??-1):-1;
  const recent=x=>Date.parse(x.state.last_changed)||0;
  if(order==='alpha')entries.sort((a,b)=>a.name.localeCompare(b.name,h.language||'en'));
  if(order==='state')entries.sort((a,b)=>Number(isActive(b.state,e))-Number(isActive(a.state,e)));
  if(order==='recent')entries.sort((a,b)=>recent(b)-recent(a));
  if(order==='level')entries.sort((a,b)=>level(a)-level(b));
  return entries;
}
function alarmPlan(alarms,targetKey,gridSize){
  const surface=new Map(),messages=[],occupied=new Map();
  for(const a of alarms){const target=targetKey(a),show=a.show||'card';if(show.includes('card')&&!surface.has(target))surface.set(target,a);
    if(!show.includes('icon')&&!show.includes('text'))continue;
    const pos=rect(a.position||{x:1,y:1,w:gridSize.cols,h:Math.min(2,gridSize.rows)},gridSize);const features=[];
    for(const f of ['icon','text'])if(show.includes(f)&&cells(pos).every(k=>!occupied.get(k)?.has(f)))features.push(f);
    if(!features.length)continue;
    for(const k of cells(pos)){if(!occupied.has(k))occupied.set(k,new Set());for(const f of features)occupied.get(k).add(f);}
    messages.push({alarm:a,position:pos,features});
  }return {surface,messages};
}

/* Grid changes must not reinterpret card-level alarm coordinates as button-level coordinates. */
function resizeAlarmPositions(alarms,oldG,newG,scope){
  return (alarms||[]).map(a=>(a.target==='card')===(scope==='card')?{...a,position:{...resizeRect(rect(a.position,oldG),oldG,newG),...(a.position?.mode==='auto'?{mode:'auto'}:{})}}:a);
}
function linkTemplate(button,template,templates){
  const original=structuredClone(resolveButton(button,templates));delete original.template_id;delete original.template_backup;
  const linked={id:button.id,template_id:template.id,template_backup:original};
  for(const key of ['name','area','entity','light_entity','light_entities','position','honeycomb_position'])if(button[key]!==undefined)linked[key]=structuredClone(button[key]);
  return linked;
}
function restoreTemplateBackup(button){
  if(!button.template_backup)return null;
  const result=structuredClone(button.template_backup);result.id=button.id;result.position=structuredClone(button.position||result.position);if(button.honeycomb_position!==undefined)result.honeycomb_position=structuredClone(button.honeycomb_position);else delete result.honeycomb_position;delete result.template_id;delete result.template_backup;return result;
}

/* Group members are separate dialog rows, never implicit service targets. */
function dialogTree(h,b,e){
  const excluded=new Set(asList(e.exclude));const seenPaths=new Set();let remaining=500;
  function branch(id,ancestors,path,entry){
    if(remaining<=0||ancestors.has(id)||excluded.has(id)||!h.states[id]||seenPaths.has(path))return null;
    remaining--;seenPaths.add(path);const s=h.states[id];const next=new Set([...ancestors,id]);
    const children=e.type==='offline'?[]:[...new Set(asList(s.attributes?.entity_id))].filter(v=>typeof v==='string'&&v.includes('.')).map(child=>branch(child,next,path+'/'+child)).filter(Boolean);
    return {id,path,name:entry?.name||s.attributes?.friendly_name||id,children};
  }
  return dialogEntries(h,b,e).map(entry=>branch(entry.id,new Set(),entry.id,entry)).filter(Boolean);
}
function dialogTreeKey(tree){const key=nodes=>nodes.map(x=>[x.path,x.name,key(x.children)]);return JSON.stringify(key(tree));}

function mainLightIds(h,b){
  const cfg=b.main||{};const own=cfg.entity?[cfg.entity]:asList(cfg.entities);
  return own.length?[...new Set(own)]:buttonLightIds(h,b);
}
function centerRect(p,g,axis){
  const current=rect(p,g);return rect({...current,...(axis==='x'||axis==='both'?{x:Math.floor((g.cols-current.w)/2)+1}:{}),...(axis==='y'||axis==='both'?{y:Math.floor((g.rows-current.h)/2)+1}:{})},g);
}
function alarmDependencies(a){
  const ids=new Set(asList(a.entity));for(const m of String(a.text||'').matchAll(/\{([a-z0-9_]+\.[a-z0-9_]+)(?:\|[^}]+)?\}/gi))ids.add(m[1]);return [...ids];
}

const VACUUM_COMMANDS=[['start',8192],['pause',4],['stop',8],['return_to_base',16],['locate',512]];
function vacuumSupports(s,flag){return validState(s)&&s.attributes?.supported_features!=null&&!!(Number(s.attributes.supported_features)&flag);}
function vacuumStyle(s){
  const styles={cleaning:['mdi:robot-vacuum','var(--info-color,#2196f3)'],returning:['mdi:home-import-outline','var(--info-color,#2196f3)'],docked:['mdi:robot-vacuum-off','var(--success-color,#4caf50)'],paused:['mdi:pause-circle','var(--warning-color,#ffa600)'],error:['mdi:alert-circle','var(--error-color,#f44336)']};
  return styles[s?.state]||['mdi:robot-vacuum',validState(s)?'var(--secondary-text-color)':'var(--warning-color,#ffa600)'];
}

function confirmationMode(e){
  const mode=e.confirm_mode??(e.confirm?'dialog':'none');
  if(mode==='code'&&!/^\d+$/.test(String(e.confirm_code??'')))return 'dialog';
  return ['none','dialog','code','hold','slide'].includes(mode)?mode:'dialog';
}

function submenuEntries(e){return asList(e?.submenu).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).slice(0,5);}
function submenuState(entry,h){
  const state=h.states[entry.entity];
  const active=validState(state)&&(entry.active_state!==undefined&&entry.active_state!==''?String(state.state)===String(entry.active_state):isActive(state,{}));
  let value=state?.state||'';
  if(state&&typeof h.formatEntityState==='function')try{value=h.formatEntityState(state);}catch(_){}
  return {active,label:entry.label||state?.attributes?.friendly_name||entry.entity||'',icon:entry.icon||state?.attributes?.icon||'mdi:gesture-tap',color:active?(entry.color||'var(--info-color,#2196f3)'):'var(--secondary-text-color)',value};
}

function lightHS(a){
  if(Array.isArray(a?.hs_color)&&a.hs_color.length>=2&&a.hs_color.slice(0,2).every(Number.isFinite))return [((a.hs_color[0]%360)+360)%360,clamp(a.hs_color[1],0,100)];
  const color=rgb(a||{});if(!color)return null;
  const [r,g,b]=color.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  let h=0;if(d)h=max===r?60*((g-b)/d):max===g?60*((b-r)/d+2):60*((r-g)/d+4);
  return [((h%360)+360)%360,max?100*d/max:0];
}
function averageHS(states){
  const values=states.filter(validState).map(s=>lightHS(s.attributes)).filter(Boolean);if(!values.length)return null;
  const x=values.reduce((v,a)=>v+Math.cos(a[0]*Math.PI/180),0),y=values.reduce((v,a)=>v+Math.sin(a[0]*Math.PI/180),0);
  return [Math.round((Math.atan2(y,x)*180/Math.PI+360)%360)%360,Math.round(values.reduce((v,a)=>v+a[1],0)/values.length)];
}
const LIGHT_CONTROL_TYPES=['brightness','color','hue','saturation','color_temperature'];
function lightDialogTypes(e){return LIGHT_CONTROL_TYPES.filter(t=>e?.['show_'+t]!==false);}

/* Allocate a new outer button without changing existing sizes or coordinates. */
function newButtonPlacement(config,kind,name){
  const g=grid(config.grid),list=config.buttons||[],id=stableId(list,'button');
  const item={...starter(kind,name),id,position:{mode:'auto',w:Math.max(1,Math.floor(g.cols/2)),h:Math.min(2,g.rows)}};const shape=config.outer_layout==='honeycomb'?honeycombShape(config.shape,config.honeycomb_shape):config.shape||'rounded_rectangle';const slots=standardSlots(item.grid,shape);for(const [i,e] of item.elements.entries())if(slots[i])e.position={...slots[i]};
  return placeImportedButton(config,item);
}

function newElementPlacement(elements,g,type,shape){
  if(shape){if(elements.length>=50)return null;const p=freeStandardSlot(elements,g,shape);if(!p)return null;return {id:stableId(elements,'element'),type,position:p};}
  if(elements.length>=50)return null;
  const item={id:stableId(elements,'element'),type,position:{mode:'auto',w:Math.min(2,g.cols),h:1}};
  const position=layout([...elements,item],g).positions.get(item.id);
  if(!position)return null;
  return item;
}

/* Flat-top hexagon lattice. Its placement is separate from the rectangular grid,
   so switching layout never rewrites an existing rectangular position. */
function honeycombColumns(c){return int(c.honeycomb_columns,3,1,20);}
function honeycombSlots(items,configuredCols,cols=configuredCols,hideMode='preserve',hidden=new Set()){
  configuredCols=int(configuredCols,3,1,20);cols=int(cols,configuredCols,1,configuredCols);
  const positions=new Map(),used=new Set(),pending=[];
  const reserve=(id,x,y)=>{positions.set(id,{x,y});used.add(x+':'+y);};
  for(const b of items){
    if(hideMode==='reflow'&&hidden.has(b.id))continue;
    const p=b.honeycomb_position;
    if(!p||p.mode==='auto'||hideMode==='reflow'){pending.push(b);continue;}
    const raw=int(p.x,1,1,configuredCols),x=Math.min(cols,Math.floor((raw-1)*cols/configuredCols)+1),y=int(p.y,1,1,20);
    if(used.has(x+':'+y))pending.push(b);else reserve(b.id,x,y);
  }
  for(const b of pending){let found=false;for(let y=1;y<=20&&!found;y++)for(let x=1;x<=cols&&!found;x++)if(!used.has(x+':'+y)){reserve(b.id,x,y);found=true;}}
  return positions;
}
function honeycombGeometry(width,cols,gap,positions){
  cols=int(cols,3,1,20);width=Math.max(1,Number(width)||1);
  // Limit spacing on extremely narrow containers so a tile cannot become negative.
  const separation=Math.min(int(gap,2,0,40),width/Math.max(1,cols*4));
  const w=(width-(cols-1)*Math.sqrt(3)/2*separation)/(1+.75*(cols-1));
  const h=w*Math.sqrt(3)/2,dx=.75*w+Math.sqrt(3)/2*separation,dy=h+separation;
  const boxes=new Map();let height=0;
  for(const [id,p] of positions){const left=(p.x-1)*dx,top=(p.y-1)*dy+((p.x-1)%2)*dy/2;boxes.set(id,{left,top,width:w,height:h});height=Math.max(height,top+h);}
  return {boxes,height,w,h,dx,dy,gap:separation};
}
function honeycombShape(shape,fallback='hexagon'){const forms=['hexagon','rounded_hexagon','honeycomb_cell'];return forms.includes(shape)?shape:forms.includes(fallback)?fallback:'hexagon';}
function honeycombMove(items,cols,id,target){
  const slots=honeycombSlots(items,cols),from=slots.get(id);
  const x=int(target.x,1,1,cols),y=int(target.y,1,1,20);
  if(!from)return null;
  const occupied=[...slots].find(([key,p])=>key!==id&&p.x===x&&p.y===y);
  const changes=new Map([[id,{x,y}]]);
  if(occupied)changes.set(occupied[0],{...from});
  return changes;
}

/* Explicit layout templates create editable geometry, not restrictive runtime modes.
   The original configuration is retained in editor undo history. */
function outerPreset(items,kind,oldGrid){
  const n=items.length;
  if(kind==='honeycomb')return {outer_layout:'honeycomb',layout_preset:kind,buttons:items.map(b=>({...b,honeycomb_position:{mode:'auto'}}))};
  if(kind==='free')return {outer_layout:'rectangular',layout_preset:kind};
  const cols=kind==='horizontal'?Math.max(1,n):kind==='vertical'?1:kind==='two_columns'?2:kind==='three_columns'?3:kind==='rectangular'?grid(oldGrid).cols:4;
  const used=new Set(),buttons=[];
  for(const [i,b] of items.entries()){
    const big=kind==='mosaic'&&i%5===0,w=big?2:1,h=big?2:1;let p=null;
    for(let y=1;y<=20-h+1&&!p;y++)for(let x=1;x<=cols-w+1&&!p;x++){const q={x,y,w,h};if(cells(q).every(k=>!used.has(k)))p=q;}
    if(!p)return null;cells(p).forEach(k=>used.add(k));buttons.push({...b,position:p});
  }
  return {outer_layout:'rectangular',layout_preset:kind,grid:{cols,rows:Math.max(1,...buttons.map(b=>b.position.y+b.position.h-1))},buttons};
}
// Four centered rows of three slots, with four staggered side pairs.
/* Default layout fills continuous horizontal bands, including the center.
   Every band is split into contiguous, contour-safe slots; side slots can
   have a different width where the shape narrows. */
function fullSurfaceSlots(shape){
  const g={cols:10,rows:10};
  const curved=['circle','oval','hexagon','rounded_hexagon','honeycomb_cell'].includes(shape);
  const ellipse=['circle','oval'].includes(shape);
  const bands=curved?[
    [ellipse?2:1,ellipse?1:2,2],[3,2,4],[5,1,4],[6,1,4],[7,2,4],[9,ellipse?1:2,2]
  ]:[[1,2,4],[3,2,4],[5,2,4],[7,2,4],[9,2,4]];
  const slots=[];
  for(const [y,h,count] of bands){
    const safe=[];
    for(let x=1;x<=g.cols;x++){
      if(Array.from({length:h},(_,j)=>!cellOutside(shape,{x,y:y+j},g)).every(Boolean))safe.push(x);
    }
    if(safe.length<count)return [];
    const first=safe[0],last=safe.at(-1),width=last-first+1;
    if(width!==safe.length)return [];
    // Symmetric widths: distribute pairs from the center outwards.
    const widths=Array(count).fill(Math.floor(width/count));let extra=width%count;
    for(let i=0;extra>=2&&i<count/2;i++){widths[count/2-1-i]++;widths[count/2+i]++;extra-=2;}
    if(extra)widths[Math.floor(count/2)]++;
    let x=first;
    for(const w of widths){slots.push({x,y,w,h});x+=w;}
  }
  return slots;
}
function standardSlots(g,shape='rounded_rectangle'){
  const base=fullSurfaceSlots(shape);
  const slots=base.map(p=>resizeRect(p,{cols:10,rows:10},g));
  const used=new Set();let valid=slots.length===20;
  for(const p of slots)for(const k of cells(p)){const [x,y]=k.split(':').map(Number);if(used.has(k)||cellOutside(shape,{x,y},g))valid=false;used.add(k);}
  if(valid)return slots;
  const safe=p=>!cellOutside(shape,p,g)&&[[p.x-1,p.y-1],[p.x+p.w-1,p.y-1],[p.x-1,p.y+p.h-1],[p.x+p.w-1,p.y+p.h-1]].every(([x,y])=>shapeContains(shape,x/g.cols,y/g.rows));
  const collect=(w,h)=>{const a=[];for(let y=1;y<=g.rows-h+1;y+=h){let xs=[];for(let x=1;x<=g.cols-w+1;x++){const p={x,y,w,h};if(safe(p))xs.push(x);}if(!xs.length)continue;const first=xs[0],last=xs.at(-1),count=Math.floor((last-first)/w)+1,start=first+Math.floor((last-first-(count-1)*w)/2);for(let i=0;i<count;i++){const p={x:start+i*w,y,w,h};if(safe(p))a.push(p);}}return a;};
  let candidates=collect(Math.max(1,Math.floor(g.cols/5)),Math.max(1,Math.floor(g.rows/5)));
  if(candidates.length<20)candidates=collect(Math.max(1,Math.floor(g.cols/5)),1);
  if(candidates.length<20)candidates=collect(1,1);
  if(candidates.length<=20)return candidates;
  return Array.from({length:20},(_,i)=>candidates[Math.round(i*(candidates.length-1)/19)]);
}
function freeStandardSlot(elements,g,shape){
  const used=layout(elements,g).occupied,free=p=>cells(p).every(k=>!used.has(k));
  const p=standardSlots(g,shape).find(free);if(p)return {...p};
  // Keep the 50-element maximum and allow additional safe manual cells.
  for(let y=1;y<=g.rows;y++)for(let x=1;x<=g.cols;x++){const q={x,y,w:1,h:1};if(!cellOutside(shape,q,g)&&free(q))return q;}
  return null;
}
// RoomPilot's header name/power followed by FLOW order (actual source).
const ROOM_AREA_ORDER=['name','power','nowplaying','light','temperature','climate','humidity','co2','openings','lock','switch','cover','battery','offline','vacuum','media','presence'];
function areaProposal(h,b,g,shape,existing=[]){
  if(!h||!b.area||!areaEntities(h,b.area).length)return {elements:[],skipped:[]};
  const all=structuredClone(existing),added=[],skipped=[];
  for(const type of ROOM_AREA_ORDER){
    if(all.some(e=>e.type===type))continue;
    if(type!=='name'&&!entitiesFor(h,b,{type,source:'auto'}).length)continue;
    const e=newElementPlacement(all,g,type,shape);if(!e){skipped.push(type);continue;}
    if(type!=='name')e.source='auto';
    if(['battery','offline','nowplaying'].includes(type))e.visibility='active';
    if(type==='humidity'){e.rules=[{trigger:'above',value:55,color:'var(--error-color,#e34c4c)',priority:1},{trigger:'above',value:70,color:'var(--error-color,#e34c4c)',animation:'pulse',priority:2}];}
    if(type==='co2')e.rules=[{trigger:'at_least',value:1000,color:'var(--warning-color,#e8a124)',priority:1}];
    all.push(e);added.push(e);
  }
  return {elements:added,skipped};
}


// Calculate a visible destination before mutating a card, including imports.
function placeImportedButton(config,value){
  const list=config.buttons||[];
  if(list.length>=20)return null;
  const g=grid(config.grid),item=structuredClone(value);
  item.id=stableId(list,'button');
  const source=item.position||{w:Math.max(1,Math.floor(g.cols/2)),h:Math.min(2,g.rows)};
  const p=rect(source,g);
  item.position={mode:'auto',w:p.w,h:p.h};
  delete item.honeycomb_position;
  const proposed=[...list,item];
  if(config.outer_layout==='honeycomb'){
    if(!honeycombSlots(proposed,honeycombColumns(config)).has(item.id))return null;
    // Honeycomb placement must not resize the independent rectangular grid.
    return {item,grid:{...g}};
  }
  const positions=outerLayout(proposed,g,g.cols);
  if(!positions.has(item.id))return null;
  const rows=Math.max(g.rows,...[...positions.values()].map(q=>q.y+q.h-1));
  if(rows>20)return null;
  return {item,grid:{cols:g.cols,rows:Math.min(20,rows)}};
}
function portableTemplate(button,templates=[]){
  const copy=structuredClone(resolveButton(button,templates));
  for(const key of ['position','honeycomb_position','template_id','template_backup'])delete copy[key];
  return copy;
}


const OUTER_PRESETS=['rectangular','honeycomb','horizontal','vertical','two_columns','three_columns','mosaic','free'];
function layoutPresetName(config){
  if(config.outer_layout==='honeycomb')return 'honeycomb';
  if(OUTER_PRESETS.includes(config.layout_preset)&&config.layout_preset!=='honeycomb')return config.layout_preset;
  const g=grid(config.grid),items=config.buttons||[];
  for(const kind of ['mosaic','two_columns','three_columns','horizontal','vertical']){
    const p=outerPreset(items,kind,g);
    if(p&&p.grid.cols===g.cols&&p.grid.rows===g.rows&&items.every((b,i)=>b.position?.mode!=='auto'&&['x','y','w','h'].every(k=>rect(b.position,g)[k]===p.buttons[i].position[k])))return kind;
  }
  return 'rectangular';
}
function layoutDraft(config,kind){
  if(!OUTER_PRESETS.includes(kind))return null;
  const draft=structuredClone(config),old=grid(draft.grid),result=outerPreset(draft.buttons,kind,old);
  if(!result)return null;
  Object.assign(draft,result);
  if(result.grid){
    const g=grid(result.grid);
    for(const b of [...draft.buttons,...(draft.templates||[])])if(b.alarms)b.alarms=resizeAlarmPositions(b.alarms,old,g,'card');
    if(draft.alarms)draft.alarms=resizeAlarmPositions(draft.alarms,old,g,'card');
  }
  return draft;
}
function reorderList(items,from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length||from===to)return false;
  items.splice(to,0,items.splice(from,1)[0]);return true;
}

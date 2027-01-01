/* FlexButton core: entities. */
const kindMatch=(id,s,type)=>{
  const d=id.split('.')[0],c=s?.attributes?.device_class;
  switch(type){case 'light':case 'brightness':case 'color':case 'color_temperature':case 'hue':case 'saturation':case 'power':return d==='light';
  case 'temperature':return c==='temperature'||(d==='climate'&&s?.attributes?.current_temperature!==undefined);
  case 'humidity':return c==='humidity'||(d==='climate'&&s?.attributes?.current_humidity!==undefined);
  case 'co2':return c==='carbon_dioxide';case 'openings':return d==='binary_sensor'&&['door','window','opening','garage_door'].includes(c);case 'window':return d==='binary_sensor'&&c==='window';
  case 'door':return d==='binary_sensor'&&['door','opening','garage_door'].includes(c);
  case 'fan':case 'lock':case 'switch':case 'cover':case 'vacuum':case 'climate':return d===type;case 'battery':return c==='battery';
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
  const generic=e.type==='icon',domains=asList(e.auto_domain),classes=asList(e.auto_device_class),seed=[...own,...asList(e.condition?.entity)].filter(id=>typeof id==='string'&&id.includes('.')),deviceClassFor=id=>h.states[id]?.attributes?.device_class||h.entities?.[id]?.device_class||h.entities?.[id]?.original_device_class,inferredDomains=[...new Set(seed.map(id=>id.split('.')[0]))],inferredClasses=[...new Set(seed.map(deviceClassFor).filter(Boolean))];const match=id=>{if(!generic){const s=h.states[id];return kindMatch(id,{...s,attributes:{...s?.attributes,device_class:deviceClassFor(id)}},e.type);}const domain=id.split('.')[0],deviceClass=deviceClassFor(id);const ds=domains.length?domains:inferredDomains,cs=classes.length?classes:domains.length?[]:inferredClasses;return (ds.length||cs.length)&&(!ds.length||ds.includes(domain))&&(!cs.length||cs.includes(deviceClass));};
  let auto=areaEntities(h,area).filter(id=>h.states[id]&&match(id)&&(['battery','offline'].includes(e.type)||!h.entities?.[id]?.entity_category));
  if(['light','brightness','color','color_temperature','hue','saturation','power'].includes(e.type)){
    auto=auto.sort((a,b)=>(h.states[b]?.attributes?.entity_id?.length||0)-(h.states[a]?.attributes?.entity_id?.length||0));
    // Match RoomPilot's preferred area light group, without also targeting its members.
    // Explicit button light lists remain authoritative for controls and power.
    const configured=b.light_entity?[b.light_entity]:asList(b.light_entities).length?asList(b.light_entities):asList(b.entity).filter(id=>id.startsWith('light.'));
    if(e.type==='power'||(['brightness','color','color_temperature','hue','saturation'].includes(e.type)&&!e.area)){
      auto=configured.length?configured:buttonLightIds(h,b,area);
    }
    auto=auto.filter(id=>!exclude.has(id));
    if(e.type==='light'||!configured.length){
      const group=auto.find(id=>Array.isArray(h.states[id]?.attributes?.entity_id));
      if(group)auto=[group];
    }
  }
  const inc=asList(e.include);if(generic&&!domains.length&&!classes.length&&!inferredClasses.length&&seed.length&&!inferredDomains.every(d=>['fan'].includes(d)))auto=auto.filter(id=>seed.includes(id));if(generic&&seed.length&&!domains.length&&!classes.length)auto=[...new Set([...auto,...seed.filter(id=>areaEntities(h,area).includes(id)&&h.states[id])])];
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
const VACUUM_COMMANDS=[['start',8192],['pause',4],['stop',8],['return_to_base',16],['locate',512]];
function vacuumSupports(s,flag){return validState(s)&&s.attributes?.supported_features!=null&&!!(Number(s.attributes.supported_features)&flag);}
function vacuumStyle(s){
  const styles={cleaning:['mdi:robot-vacuum','var(--info-color,#2196f3)'],returning:['mdi:home-import-outline','var(--info-color,#2196f3)'],docked:['mdi:robot-vacuum-off','var(--success-color,#4caf50)'],paused:['mdi:pause-circle','var(--warning-color,#ffa600)'],error:['mdi:alert-circle','var(--error-color,#f44336)']};
  return styles[s?.state]||['mdi:robot-vacuum',validState(s)?'var(--secondary-text-color)':'var(--warning-color,#ffa600)'];
}


// Optional declarative numeric color gradient; no evaluation of user JavaScript.
function valueGradient(states,e){
  if(!Array.isArray(e.color_gradient)||!e.color_gradient.length)return '';
  const stops=asList(e.color_gradient).filter(s=>numeric(s?.value)!==null&&typeof s.color==='string'&&/^#[0-9a-f]{6}$/i.test(s.color)).sort((a,b)=>Number(a.value)-Number(b.value));
  const n=numeric(stateValue(states.find(validState),e));if(!stops.length||n===null)return '';
  const low=stops[0],high=stops.at(-1);if(n<=Number(low.value))return low.color;if(n>=Number(high.value))return high.color;
  const j=stops.findIndex(s=>Number(s.value)>=n),a=stops[j-1],b=stops[j],t=(n-Number(a.value))/(Number(b.value)-Number(a.value));
  const rgb=s=>s.color.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16));
  const x=rgb(a),y=rgb(b);return 'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join(',')+')';
}
function viewportVisible(e,width){const minimum=numeric(e.min_viewport_width)??0;return minimum<=0||width>=minimum;}

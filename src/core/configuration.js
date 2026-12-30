/* FlexButton core: configuration. */
function duplicateButton(button,all,templates=[]){
  const copy=structuredClone(resolveButton(button,templates));delete copy.template_id;
  copy.id=stableId(all,'button');copy.position={...copy.position,mode:'auto'};delete copy.honeycomb_position;for(const key of ['free_position','honeycomb_free_position','center_free_position','honeycomb_snap_slot','half_slot','octagon_slot'])delete copy[key];delete copy.template_backup;
  const map=new Map();copy.elements=(copy.elements||[]).map((e,i)=>{const id=copy.id+'-element'+(i+1);map.set(e.id,id);return {...e,id};});
  copy.alarms=(copy.alarms||[]).map((a,i)=>({...a,id:copy.id+'-alarm'+(i+1),...(a.element_id&&map.has(a.element_id)?{element_id:map.get(a.element_id)}:{})}));
  return copy;
}
function normalizeEditorConfig(c){
  const result=structuredClone(c);result.buttons=ensureIds(result.buttons||[],'button').map(normalizeButton);if(result.templates)result.templates=ensureIds(result.templates,'template').map(normalizeButton);if(Array.isArray(result.alarms))result.alarms=ensureIds(result.alarms,'global-alarm').map(a=>({...a,target:'card'}));return result;
}

/* State and entity evaluation. No device actions in pure helpers. */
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
  for(const key of OUTER_PLACEMENT_KEYS)if(b[key]===undefined)delete out[key];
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

function linkTemplate(button,template,templates){
  const original=structuredClone(resolveButton(button,templates));delete original.template_id;delete original.template_backup;
  const linked={id:button.id,template_id:template.id,template_backup:original};
  for(const key of ['name','area','entity','light_entity','light_entities','position','honeycomb_position','size_mode','honeycomb_size','button_size','free_position','honeycomb_free_position','center_free_position','honeycomb_snap_slot','half_slot','octagon_slot'])if(button[key]!==undefined)linked[key]=structuredClone(button[key]);
  return linked;
}
function restoreTemplateBackup(button){
  if(!button.template_backup)return null;
  const result=structuredClone(button.template_backup);result.id=button.id;for(const key of OUTER_PLACEMENT_KEYS)if(button[key]!==undefined)result[key]=structuredClone(button[key]);else delete result[key];for(const key of OUTER_APPEARANCE_KEYS)if(button[key]!==undefined)result[key]=structuredClone(button[key]);else delete result[key];delete result.template_id;delete result.template_backup;return result;
}

/* Group members are separate dialog rows, never implicit service targets. */
function placeImportedButton(config,value){
  const list=config.buttons||[];
  const g=outerGrid(config.grid),item=structuredClone(value);
  item.id=stableId(list,'button');
  const source=item.position||{w:Math.max(1,Math.floor(g.cols/2)),h:Math.min(2,g.rows)};
  const p=rect(source,item.size_mode==='inherit'&&config.default_button_size?{...g,rows:Math.max(g.rows,int(source.h,1,1,Number.MAX_SAFE_INTEGER))}:g);
  item.position={mode:'auto',w:p.w,h:p.h};
  delete item.honeycomb_position;for(const key of ['free_position','honeycomb_free_position','center_free_position','honeycomb_snap_slot','half_slot','octagon_slot'])delete item[key];
  const proposed=[...list,item];
  if(compactEnabled(config))return {item,grid:{...g}};
  if(config.outer_layout==='honeycomb'){
    if(!honeycombSlots(proposed,honeycombColumns(config)).has(item.id))return null;
    // Honeycomb placement must not resize the independent rectangular grid.
    return {item,grid:{...g}};
  }
  const positions=outerLayout(proposed,{...g,rows:Math.max(g.rows,p.h)},g.cols);
  if(!positions.has(item.id))return null;
  const rows=Math.max(g.rows,...[...positions.values()].map(q=>q.y+q.h-1));
  return {item,grid:{cols:g.cols,rows}};
}
function portableTemplate(button,templates=[]){
  const copy=structuredClone(resolveButton(button,templates));
  for(const key of ['position','honeycomb_position','size_mode','honeycomb_size','button_size','free_position','honeycomb_free_position','center_free_position','template_id','template_backup'])delete copy[key];
  return copy;
}

// Responsive and state profiles are declarative, never executable templates.
function responsiveProfile(c,width,height){
  return (c.responsive_profiles||[]).filter(p=>(p.min_width==null||width>=Number(p.min_width))&&(p.max_width==null||width<=Number(p.max_width))&&(!p.orientation||p.orientation==='any'||p.orientation===(width>=height?'landscape':'portrait'))).sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0))[0]||null;
}
function queryDynamicEntities(h,q={}){
  const areas=new Set(asList(q.area)),domains=new Set(asList(q.domain)),labels=new Set(asList(q.label)),states=new Set(asList(q.state));
  const rows=[];
  for(const [id,s] of Object.entries(h?.states||{})){
    const reg=h.entities?.[id],dev=h.devices?.[reg?.device_id],area=reg?.area_id||dev?.area_id||'';
    if(domains.size&&!domains.has(id.split('.')[0])||areas.size&&!areas.has(area)||states.size&&!states.has(s.state)||labels.size&&![...(reg?.labels||[]),...(dev?.labels||[])].some(x=>labels.has(x)))continue;
    if(q.exclude_unavailable&&['unknown','unavailable'].includes(s.state))continue;
    rows.push({id,s,area,name:s.attributes?.friendly_name||id});
  }
  const cmp=(a,b)=>q.sort==='value'?(numeric(b.s.state)??-Infinity)-(numeric(a.s.state)??-Infinity):q.sort==='state'?a.s.state.localeCompare(b.s.state):q.sort==='active'?(Number(isActive(b.s,{}))-Number(isActive(a.s,{}))):a.name.localeCompare(b.name);
  rows.sort((a,b)=>(q.group_by==='area'?a.area.localeCompare(b.area):q.group_by==='domain'?a.id.split('.')[0].localeCompare(b.id.split('.')[0]):0)||cmp(a,b)||a.id.localeCompare(b.id));
  return rows;
}
function advancedConfig(c,h,width,height,pageState){
  if(!(c.responsive_profiles?.length||c.dynamic_buttons?.length||c.buttons.some(b=>b.state_layouts?.length||b.dynamic_elements?.length||b.pages?.length)))return c;
  const next=structuredClone(c),p=responsiveProfile(c,width,height);
  if(p){
    for(const k of ['layout_preset','outer_layout','compact_columns','compact_honeycomb_columns','gap','button_size','grid','inner_grid','free_canvas'])if(p[k]!==undefined)next[k]=structuredClone(p[k]);
    if(p.layout_preset){next.outer_layout=p.layout_preset.startsWith('honeycomb')?'honeycomb':'rectangular';if(MODERN_PRESETS.includes(p.layout_preset)||p.compact_columns!=null)next.button_size=next.button_size||{};if(p.layout_preset==='free')next.free_canvas=true;}
    for(const b of next.buttons){const o=p.buttons?.[b.id];if(o){const {elements,...rest}=o;Object.assign(b,rest);if(elements)b.elements=(b.elements||[]).filter(e=>elements[e.id]?.hidden!==true).map(e=>({...e,...elements[e.id]}));}}
    next.buttons=next.buttons.filter(b=>p.buttons?.[b.id]?.hidden!==true);
  }
  if(h)for(const b of next.buttons){const variants=(b.state_layouts||[]).filter(v=>v.entity&&asList(v.state).includes(h.states?.[v.entity]?.state)).sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0));const v=variants[0];if(v){const {id,entity,state,priority,...rest}=v;Object.assign(b,rest,{id:b.id});}}
  for(const b of next.buttons){if(!b.pages?.length)continue;const i=Math.min(b.pages.length-1,Math.max(0,pageState?.get(b.id)?.index||0)),page=b.pages[i];for(const k of ['name','icon','elements','grid','main','background','design','tap_action','double_tap_action','hold_action'])if(page[k]!==undefined)b[k]=structuredClone(page[k]);b._pageIndex=i;}
  const buttonIds=new Set(next.buttons.map(b=>b.id));if(h)for(const q of next.dynamic_buttons||[]){for(const x of queryDynamicEntities(h,q)){const id='dynamic:'+q.id+':'+x.id;if(buttonIds.has(id))continue;buttonIds.add(id);next.buttons.push({...structuredClone(q.template||{}),id,entity:x.id,name:x.name,icon:q.template?.icon||x.s.attributes?.icon||'mdi:circle',elements:q.template?.elements||[{id:'value',type:q.template?.type||'sensor',entity:x.id,source:'manual',position:{x:1,y:8,w:10,h:3}}]});}}
  if(h)for(const b of next.buttons)for(const q of b.dynamic_elements||[]){b.elements=b.elements||[];for(const x of queryDynamicEntities(h,q)){if(b.elements.length>=50)break;const id='dynamic:'+q.id+':'+x.id;if(b.elements.some(e=>e.id===id))continue;b.elements.push({...structuredClone(q.template||{}),id,entity:x.id,source:'manual',type:q.template?.type||'sensor',position:{mode:'auto',w:5,h:2}});}}
  return next;
}

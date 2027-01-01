/* FlexButton core: actions-dialogs. */
function resolveAction(b,e,kind){
  const key=kind+'_action';
  if(e?.[key])return {action:e[key],element:e};
  if(b[key])return {action:b[key],element:undefined};
  if(kind==='tap')return {action:{action:e&&['window','door','openings','lock','switch','cover','battery','offline','power','presence','light','media','nowplaying','vacuum'].includes(e.type)?'dialog':'more-info'},element:e};
  if(kind==='double_tap'&&e?.type==='light')return {action:{action:'toggle'},element:e};
  if(!e&&b.preset==='room'&&kind==='double_tap')return {action:{action:'toggle'},element:undefined};
  return null;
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

// Resolve the same implicit entity for the editor and actual action execution.
function actionEntity(h,b={},e,a={}){const explicit=[...asList(a.entity),...asList(a.entity_id),...asList(a.target?.entity_id),...asList(a.data?.entity_id),...asList(a.service_data?.entity_id)].find(Boolean);if(explicit)return explicit;if(e){const own=[...asList(e.entities),...asList(e.entity)];const ids=h?entitiesFor(h,b,e):own;return ids.find(id=>typeof id==='string'&&id.includes('.'))||own.find(id=>typeof id==='string'&&id.includes('.'))||(h&&e.source==='auto'&&e.type==='icon'?asList(e.include).find(id=>typeof id==='string'&&id.includes('.')&&!asList(e.exclude).includes(id)):null)||'';}return asList(b.entity)[0]||asList(b.light_entity)[0]||asList(b.light_entities)[0]||(h?entitiesFor(h,b,{type:'light'})[0]:'')||'';}

/* FlexButton core: layout-presets. */
function newButtonPlacement(config,kind,name){
  const g=outerGrid(config.grid),list=config.buttons||[],id=stableId(list,'button');
  const item={...starter(kind,name),id,position:{mode:'auto',...(config.default_button_size?defaultButtonSize(config):{w:Math.max(1,Math.floor(g.cols/2)),h:Math.min(2,g.rows)})},...(config.default_button_size?{size_mode:'inherit'}:{})};const shape=effectiveButtonShape(config,item);const slots=standardSlots(item.grid,shape);for(const [i,e] of item.elements.entries())if(slots[i])e.position={...slots[i]};
  return placeImportedButton(config,item);
}

function outerPreset(items,kind,oldGrid){
  const n=items.length;
  if(kind==='honeycomb'||kind==='honeycomb_big_center')return {outer_layout:'honeycomb',layout_preset:kind,...(kind==='honeycomb_big_center'?{button_size:{}}:{}),buttons:items.map(b=>({...b,honeycomb_position:{mode:'auto'}}))};
  if(MODERN_PRESETS.includes(kind))return {outer_layout:'rectangular',layout_preset:kind,button_size:{}};
  if(kind==='free')return {outer_layout:'rectangular',layout_preset:kind,free_canvas:true};
  const cols=kind==='horizontal'?Math.max(1,n):kind==='vertical'?1:kind==='two_columns'?2:kind==='three_columns'?3:kind==='rectangular'?outerGrid(oldGrid).cols:4;
  const used=new Set(),buttons=[];
  for(const [i,b] of items.entries()){
    const big=kind==='mosaic'&&i%5===0,w=big?2:1,h=big?2:1;let p=null;
    for(let y=1;!p;y++)for(let x=1;x<=cols-w+1&&!p;x++){const q={x,y,w,h};if(cells(q).every(k=>!used.has(k)))p=q;}
    if(!p)return null;cells(p).forEach(k=>used.add(k));buttons.push({...b,position:p,size_mode:big?'custom':'inherit'});
  }
  return {outer_layout:'rectangular',layout_preset:kind,default_button_size:{w:1,h:1},grid:{cols,rows:Math.max(1,...buttons.map(b=>b.position.y+b.position.h-1))},buttons};
}
// Four centered rows of three slots, with four staggered side pairs.
/* Default layout fills continuous horizontal bands, including the center.
   Every band is split into contiguous, contour-safe slots; side slots can
   have a different width where the shape narrows. */
const MODERN_PRESETS=['diamond','bento','staggered','hub','orbit','arc','capsule','radial','octagon','chevron'];
const OUTER_PRESETS=['rectangular','honeycomb','honeycomb_big_center','horizontal','vertical','two_columns','three_columns','mosaic','free',...MODERN_PRESETS];
const EDITOR_PRESETS=['rectangular','honeycomb','honeycomb_big_center',...MODERN_PRESETS,'free'];
function legacyRasterCount(c){const k=layoutPresetName(c);return k==='two_columns'?2:k==='three_columns'?3:k==='vertical'?1:k==='horizontal'?Math.max(1,c.buttons.filter(b=>!b.half_slot).length):null;}
function layoutPresetName(config){
  if(config.outer_layout==='honeycomb')return config.layout_preset==='honeycomb_big_center'?'honeycomb_big_center':'honeycomb';
  if(OUTER_PRESETS.includes(config.layout_preset)&&config.layout_preset!=='honeycomb')return config.layout_preset;
  const g=outerGrid(config.grid),items=config.buttons||[];
  for(const kind of ['mosaic','two_columns','three_columns','horizontal','vertical']){
    const p=outerPreset(items,kind,g);
    if(p&&p.grid.cols===g.cols&&p.grid.rows===g.rows&&items.every((b,i)=>b.position?.mode!=='auto'&&['x','y','w','h'].every(k=>rect(b.position,g)[k]===p.buttons[i].position[k])))return kind;
  }
  return 'rectangular';
}
function layoutDraft(config,kind){
  if(kind==='mosaic')kind='bento';
  if(!OUTER_PRESETS.includes(kind))return null;
  const draft=structuredClone(config),old=outerGrid(draft.grid),result=outerPreset(draft.buttons,kind,old);
  if(!result)return null;
  Object.assign(draft,result);
  if(kind!==layoutPresetName(config))draft.buttons=draft.buttons.map(b=>{const q={...b};if(q.half_slot?.split(':').length===3)delete q.half_slot;return q;});
  if(MODERN_PRESETS.includes(kind)){draft.button_size=config.button_size||{};draft.buttons=draft.buttons.map(b=>{const q={...b};delete q.modern_position;delete q.half_slot;if(kind!=='octagon')delete q.octagon_slot;return q;});}
  if(['free','honeycomb_big_center'].includes(kind))draft.button_size=config.button_size||{};
  if(result.grid){
    const g=outerGrid(result.grid);
    for(const b of [...draft.buttons,...(draft.templates||[])])if(b.alarms)b.alarms=resizeAlarmPositions(b.alarms,old,g,'card');
    if(draft.alarms)draft.alarms=resizeAlarmPositions(draft.alarms,old,g,'card');
  }
  return draft;
}

function defaultButtonSize(config){
  const g=outerGrid(config.grid);
  if(config.default_button_size)return {w:int(config.default_button_size.w,1,1,g.cols),h:int(config.default_button_size.h,1,1,Number.MAX_SAFE_INTEGER)};
  const counts=new Map();
  for(const b of config.buttons||[]){if(b.size_mode==='custom')continue;const p=rect(b.position,g),key=p.w+':'+p.h;counts.set(key,(counts.get(key)||0)+1);}
  const common=[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0];
  if(common){const [w,h]=common.split(':').map(Number);return {w,h};}
  return {w:Math.max(1,Math.floor(g.cols/2)),h:Math.min(2,g.rows)};
}
function inheritsButtonSize(config,b){
  if(b.size_mode==='inherit')return true;
  if(b.size_mode==='custom')return false;
  const p=rect(b.position,outerGrid(config.grid)),d=defaultButtonSize(config);
  return p.w===d.w&&p.h===d.h;
}
// Apply only an explicit size edit. Keep legacy nonstandard spans and fixed
// custom positions where possible; grow the grid instead of clipping.
function sizeLayout(config,size,onlyId=null,mode='inherit'){
  const old=outerGrid(config.grid),g={cols:old.cols,rows:Math.max(old.rows,int(size.h,1,1,Number.MAX_SAFE_INTEGER))},d=defaultButtonSize(config);
  const target={w:int(size.w,d.w,1,g.cols),h:int(size.h,d.h,1,Number.MAX_SAFE_INTEGER)};
  const next=structuredClone(config);
  if(!onlyId)next.default_button_size=target;
  const changed=new Set();
  for(const b of next.buttons){
    const inherit=inheritsButtonSize(config,b);
    if(!onlyId)b.size_mode=inherit?'inherit':'custom';
    if(onlyId?b.id!==onlyId:!inherit)continue;
    const p=rect(b.position,g);
    b.size_mode=onlyId?mode:'inherit';b.position={...rect({...p,...target},g),...(b.position?.mode==='auto'?{mode:'auto'}:{})};
    changed.add(b.id);
  }
  const ordered=[...next.buttons.filter(b=>!changed.has(b.id)),...next.buttons.filter(b=>changed.has(b.id))];
  const positions=outerLayout(ordered,g,g.cols,'preserve',new Set(),true),rows=Math.max(old.rows,...[...positions.values()].map(p=>p.y+p.h-1));
  if(positions.size!==next.buttons.length)return null;
  next.grid={cols:g.cols,rows};
  for(const b of next.buttons){const p=positions.get(b.id);b.position={...p,...(b.position?.mode==='auto'?{mode:'auto'}:{})};}
  if(rows!==old.rows){
    for(const b of [...next.buttons,...(next.templates||[])])if(b.alarms)b.alarms=resizeAlarmPositions(b.alarms,old,next.grid,'card');
    if(next.alarms)next.alarms=resizeAlarmPositions(next.alarms,old,next.grid,'card');
  }
  return next;
}

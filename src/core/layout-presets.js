/* FlexButton core: layout-presets. */
function newButtonPlacement(config,kind,name){
  const g=grid(config.grid),list=config.buttons||[],id=stableId(list,'button');
  const item={...starter(kind,name),id,position:{mode:'auto',w:Math.max(1,Math.floor(g.cols/2)),h:Math.min(2,g.rows)}};const shape=effectiveButtonShape(config,item);const slots=standardSlots(item.grid,shape);for(const [i,e] of item.elements.entries())if(slots[i])e.position={...slots[i]};
  return placeImportedButton(config,item);
}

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

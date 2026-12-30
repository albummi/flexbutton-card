/* FlexButton core: standard-positions. */
function newElementPlacement(elements,g,type,shape){
  if(shape){if(elements.length>=50)return null;const p=freeStandardSlot(elements,g,shape);if(!p)return null;return {id:stableId(elements,'element'),type,min_viewport_width:0,position:p};}
  if(elements.length>=50)return null;
  const item={id:stableId(elements,'element'),type,min_viewport_width:0,position:{mode:'auto',w:Math.min(2,g.cols),h:1}};
  const position=layout([...elements,item],g).positions.get(item.id);
  if(!position)return null;
  return item;
}

/* Flat-top hexagon lattice. Its placement is separate from the rectangular grid,
   so switching layout never rewrites an existing rectangular position. */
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

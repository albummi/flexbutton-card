/* FlexButton 0.0.4-dev – development prototype, not a release. */
(()=>{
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

/* FlexButton core: geometry. */
const grid = (v = {}) => ({cols:int(v.cols,10,1,20), rows:int(v.rows,10,1,20)});
// Outer dimensions have no product cap; inner grids retain their 20-cell limit.
const outerGrid = (v = {}) => ({cols:int(v.cols,10,1,Number.MAX_SAFE_INTEGER), rows:int(v.rows,10,1,Number.MAX_SAFE_INTEGER)});
function rect(v={}, g=grid()) {
  const w=int(v.w,1,1,g.cols), h=int(v.h,1,1,g.rows);
  return {x:int(v.x,1,1,g.cols-w+1),y:int(v.y,1,1,g.rows-h+1),w,h};
}
function cells(p) { const result=[]; for(let y=p.y;y<p.y+p.h;y++) for(let x=p.x;x<p.x+p.w;x++) result.push(`${x}:${y}`); return result; }
function calculateInnerLayout(items, g) {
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
function resizeItems(items,oldG,newG){
  return items.map(item=>({...item,position:{...resizeRect(rect(item.position,oldG),oldG,newG),...(item.position?.mode==='auto'?{mode:'auto'}:{})}}));
}
// Rounded hexagon uses a sampled quadratic corner, shared by renderer and contour tests.
const HEX_POINT_CACHE=new Map();
function hexPoints(rounded=false){
  if(HEX_POINT_CACHE.has(rounded))return HEX_POINT_CACHE.get(rounded);
  const vertices=[[.25,0],[.75,0],[1,.5],[.75,1],[.25,1],[0,.5]];
  if(!rounded){HEX_POINT_CACHE.set(false,vertices);return vertices;}
  const points=[];const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let i=0;i<vertices.length;i++){const v=vertices[i],p=lerp(v,vertices[(i+5)%6],.15),q=lerp(v,vertices[(i+1)%6],.15);
    for(let j=0;j<=8;j++){const t=j/8;points.push(lerp(lerp(p,v,t),lerp(v,q,t),t));}}
  HEX_POINT_CACHE.set(true,points);return points;
}
function shapeContains(shape,x,y,radius=.12){
  if(x<0||x>1||y<0||y>1)return false;
  if(shape==='octagon')return Math.abs(x-.5)+Math.abs(y-.5)<=Math.SQRT1_2+1e-8;
  if(shape==='chevron'){const inset=.25*(1-Math.abs(2*y-1));return x>=inset-1e-8&&x<=.75+inset+1e-8;}
  if(shape==='diamond')return Math.abs(x-.5)+Math.abs(y-.5)<=.5+1e-8;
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
function calculateOuterLayout(items,configured,cols,hideMode='preserve',hidden=new Set(),packCollisions=false){
  const g={cols:clamp(cols,1,configured.cols),rows:configured.rows},map=new Map(),used=new Set();
  const reserve=(id,p)=>{map.set(id,p);bottom=Math.max(bottom,p.y+p.h-1);cells(p).forEach(k=>used.add(k));};
  let bottom=0;const seek=(w,h)=>{for(let y=1;y<=bottom+1;y++)for(let x=1;x<=g.cols-w+1;x++){const p={x,y,w,h};if(cells(p).every(k=>!used.has(k)))return p;}return null;};
  const list=items.filter(b=>hideMode!=='reflow'||!hidden.has(b.id));
  const pending=[];
  for(const b of list){
    const p=rect(b.position,configured);const w=Math.max(1,Math.min(g.cols,Math.round(p.w*g.cols/configured.cols)));
    const x=Math.min(g.cols-w+1,Math.floor((p.x-1)*g.cols/configured.cols)+1);
    const target={x,y:p.y,w,h:p.h};
    if(b.position?.mode==='auto'||hideMode==='reflow'||((packCollisions||g.cols!==configured.cols)&&cells(target).some(k=>used.has(k))))pending.push({b,w,h:p.h});
    else reserve(b.id,target);
  }
  for(const {b,w,h} of pending){const p=seek(w,h);if(p)reserve(b.id,p);}
  return map;
}
function centerRect(p,g,axis){
  const current=rect(p,g);return rect({...current,...(axis==='x'||axis==='both'?{x:Math.floor((g.cols-current.w)/2)+1}:{}),...(axis==='y'||axis==='both'?{y:Math.floor((g.rows-current.h)/2)+1}:{})},g);
}


// Optional compact outer layout. Old explicit grid YAML stays on the old
// renderer until the user deliberately chooses the new size controls.
function compactEnabled(c){return MODERN_PRESETS.includes(c.layout_preset)||!!c.button_size&&typeof c.button_size==='object'&&(c.layout_preset!=='free'||c.free_canvas===true);}
function sizeValue(v){
  if(v==null||String(v).trim()===''||v==='auto')return '';
  const m=String(v).trim().match(/^(\d+(?:\.\d+)?)\s*(px|%)?$/i);
  if(!m)return null;
  const n=Number(m[1]),unit=(m[2]||'px').toLowerCase();
  if(!Number.isFinite(n)||n<=0||n>(unit==='%'?100:2000))return null;
  return n+unit;
}
function sizePixels(v,width,fallback){const s=sizeValue(v);return s?parseFloat(s)*(s.endsWith('%')?width/100:1):fallback;}
function compactColumnCount(c,width,gap){
  const preset=c.layout_preset||'rectangular',honey=c.outer_layout==='honeycomb';
  if(!honey){if(preset==='vertical')return 1;if(preset==='horizontal')return Math.max(1,c.buttons.length);if(preset==='two_columns')return 2;if(preset==='three_columns')return 3;}
  if(honey){
    const value=c.compact_honeycomb_columns??c.honeycomb_columns??3;
    if(value!=='auto')return int(value,3,1,Number.MAX_SAFE_INTEGER);
    const wanted=sizePixels(c.button_size?.width,width,140);
    return Math.max(1,Math.floor((width-wanted)/Math.max(1,.75*wanted+Math.sqrt(3)/2*gap))+1);
  }
  const value=preset==='mosaic'||preset==='free'?'auto':c.compact_columns??'auto';
  return value==='auto'?0:int(value,0,1,Number.MAX_SAFE_INTEGER);
}
function compactDimensions(c,b,width,gap){
  const preset=c.layout_preset||'rectangular',honey=c.outer_layout==='honeycomb';
  const columns=preset==='mosaic'?4:compactColumnCount(c,width,gap)||Math.max(1,Math.min(4,Math.floor((width+gap)/(110+gap))));
  const autoW=honey?Math.max(1,(width-(columns-1)*Math.sqrt(3)/2*gap)/(1+.75*(columns-1))):Math.max(1,(width-(columns-1)*gap)/columns);
  const own=b.button_size||{},base=c.button_size||{},wSpec=own.width??base.width,hSpec=own.height??base.height;
  const shape=effectiveButtonShape(c,b),ratio=honey||shape==='honeycomb_cell'?2/Math.sqrt(3):['circle','square','rounded_square'].includes(shape)?1:0;
  let w=sizePixels(wSpec,width,autoW),h=sizePixels(hSpec,width,ratio?w/ratio:Math.max(48,w*.65));
  // A true circle/square/regular hexagon uses the requested bounding size.
  if(ratio){if(!sizeValue(wSpec)&&sizeValue(hSpec))w=h*ratio;else if(sizeValue(hSpec))w=Math.min(w,h*ratio);h=w/ratio;}
  if(preset==='mosaic'&&!b.button_size){const fit=Math.min(1,autoW/w);w*=fit;h*=fit;const index=c.buttons.findIndex(x=>x.id===b.id);if(index>=0&&index%5===0){w=w*2+gap;h=ratio?w/ratio:h*2+gap;}}
  if(ratio&&w>width){w=width;h=w/ratio;}else w=Math.min(w,width);
  return {width:Math.max(1,w),height:Math.max(1,h)};
}
// Fit each fixed-count row to its available width and retain hexagonal stagger.
function compactRows(c,items,width,gap,columns,honey,fitScale=null){
  const boxes=new Map(),placed=[];let height=0,rowBase=0,commonScale=1;
  const normal=Math.sqrt(3)/2,eps=1e-7;
  for(let offset=0;offset<items.length;offset+=columns){
    const row=items.slice(offset,offset+columns),sizes=row.map(b=>compactDimensions(c,b,width,gap));
    let local=[];
    if(honey){
      const shapeRow=scale=>{
        const out=[],maxH=Math.max(...sizes.map(s=>s.height*scale)),stagger=(maxH+gap)/2;
        for(const [i,s] of sizes.entries()){
          const w=s.width*scale,h=s.height*scale,top=i%2?stagger:0,cy=top+h/2;
          let cx=w/2;
          for(const q of out){
            const dy=Math.abs(cy-q.top-q.height/2),r=(h+q.height)/2+gap;
            const dx=dy>=r-eps?0:Math.max(0,(r-dy/2)/normal);
            cx=Math.max(cx,q.left+q.width/2+Math.max(dx,0.25*(w+q.width)));
          }
          out.push({left:cx-w/2,top,width:w,height:h});
        }
        return out;
      };
      const extent=out=>Math.max(...out.map(p=>p.left+p.width));
      let scale=fitScale??1;local=shapeRow(scale);
      if(fitScale===null&&extent(local)>width+eps){let lo=0,hi=1;for(let i=0;i<28;i++){const mid=(lo+hi)/2;if(extent(shapeRow(mid))<=width)lo=mid;else hi=mid;}scale=lo;local=shapeRow(scale);}
      commonScale=Math.min(commonScale,scale);
      if(offset){
        let next=rowBase;
        for(const p of local)for(const q of placed){
          const dx=Math.abs(p.left+p.width/2-q.left-q.width/2),r=(p.height+q.height)/2+gap;
          if(normal*dx>=r-eps)continue;
          const minDy=Math.min(r,2*(r-normal*dx));
          next=Math.max(next,q.top+q.height/2+minDy-p.top-p.height/2);
        }
        rowBase=next;
      }
    }else{
      const sum=sizes.reduce((a,b)=>a+b.width,0),scale=fitScale??Math.min(1,Math.max(eps,width-gap*(row.length-1))/sum);commonScale=Math.min(commonScale,scale);
      let left=0;for(const size of sizes){const p={left,top:0,width:size.width*scale,height:size.height*scale};local.push(p);left+=p.width+gap;}
      rowBase=offset?height+gap:0;
    }
    for(const [i,p] of local.entries()){
      const box={...p,top:p.top+rowBase};boxes.set(row[i].id,box);placed.push(box);height=Math.max(height,box.top+box.height);
    }
  }
  if(fitScale===null&&commonScale<1-eps)return compactRows(c,items,width,gap,columns,honey,commonScale);
  return {boxes,height,gap,columns};
}
// Shared deterministic geometry, including large multi-cluster dashboards.
function modernGeometry(c,items,width,gap){
  const kind=c.layout_preset,boxes=new Map(),n=items.length;
  if(!n)return {boxes,height:0,gap,columns:0};
  const cols=Math.max(1,Math.min(50,int(c.compact_columns,4,1,50))),g=Math.min(gap,width/(cols*4)),unit=(width-(cols-1)*g)/cols;
  const put=(i,x,y,w,h)=>{if(i<n)boxes.set(items[i].id,{left:x,top:y,width:w,height:h});};
  if(kind==='diamond'){
    const pitch=(width+g*Math.SQRT2)/cols,d=pitch-g*Math.SQRT2;
    let i=0,row=0;
    while(i<n){const offset=row%2, count=offset?Math.max(1,cols-1):cols;
      for(let j=0;j<count&&i<n;j++){const x=offset&&cols===1?0:j*pitch+offset*pitch/2;put(i,x,row*pitch/2,d,d);boxes.get(items[i].id).latticeRow=row;i++;}
      row++;
    }
  }else if(kind==='octagon'){
    const cut=1-1/Math.SQRT2,pitch=unit+g,small=Math.max(0,2*(cut*unit-(Math.SQRT2-1)*g));
    const slots=[],reserved=new Set(),pending=[];let cursor=0;
    const make=(key)=>{
      const m=/^(octagon|diamond):(\d+):(\d+)$/.exec(key||'');if(!m)return null;
      const row=Number(m[2]),col=Number(m[3]),diamond=m[1]==='diamond';
      if(!Number.isSafeInteger(row)||row>n+1||col>=cols-(diamond?1:0)||diamond&&small<=0)return null;
      const size=diamond?small:unit;
      return {key,octagonSlot:key,shape:diamond?'diamond':'octagon',left:col*pitch+(diamond?(pitch+unit-small)/2:0),top:row*pitch+(diamond?(pitch+unit-small)/2:0),width:size,height:size};
    };
    for(const b of items){const q=make(b.octagon_slot);if(q&&!reserved.has(q.key)){boxes.set(b.id,q);reserved.add(q.key);}else pending.push(b);}
    let row=0;
    while(cursor<pending.length){
      for(const kind of ['octagon','diamond'])for(let j=0;j<cols-(kind==='diamond'?1:0)&&cursor<pending.length;j++){
        const q=make(kind+':'+row+':'+j);if(q&&!reserved.has(q.key)){boxes.set(pending[cursor++].id,q);reserved.add(q.key);}
      }
      row++;
    }
    let last=0;for(const q of boxes.values())last=Math.max(last,Number(q.key.split(':')[1]));
    for(let r=0;r<=last+1;r++)for(const type of ['octagon','diamond'])for(let j=0;j<cols-(type==='diamond'?1:0);j++){
      const q=make(type+':'+r+':'+j);if(q)slots.push(q);
    }
    let height=0;for(const q of boxes.values())height=Math.max(height,q.top+q.height);
    return {boxes,height,gap:g,columns:cols,octagonSlots:slots,octagonUnit:unit,octagonPitch:pitch,octagonDiamond:small};
  }else if(kind==='chevron'){
    const extra=g*Math.SQRT2,w=(width-(cols-1)*extra)/(1+.75*(cols-1)),h=w/2,pitch=.75*w+extra;
    for(let i=0;i<n;i++)put(i,(i%cols)*pitch,Math.floor(i/cols)*(h+g),w,h);
  }else if(kind==='bento'){
    const used=new Set();
    for(let i=0;i<n;i++){
      const w=cols>=2&&(i%7===0||i%7===3)?2:1,h=i%7===0?2:1;let p;
      for(let y=0;!p;y++)for(let x=0;x<=cols-w&&!p;x++){const q={x:x+1,y:y+1,w,h};if(cells(q).every(k=>!used.has(k)))p=q;}
      cells(p).forEach(k=>used.add(k));put(i,(p.x-1)*(unit+g),(p.y-1)*(unit+g),w*unit+(w-1)*g,h*unit+(h-1)*g);
    }
  }else if(kind==='staggered'||kind==='capsule'){
    const h=kind==='capsule'?unit*.46:unit*.67;
    let i=0,row=0;while(i<n){const count=kind==='staggered'&&row%2&&cols>1?cols-1:cols,offset=kind==='staggered'&&row%2&&cols>1?(unit+g)/2:0;for(let j=0;j<count&&i<n;j++)put(i++,offset+j*(unit+g),row*(h+g),unit,h);row++;}
  }else if(kind==='hub'){
    const cell=(width-4*g)/5,pitch=cell+g;let i=0,block=0;
    while(i<n){const y=block*5*pitch;put(i++,pitch,y+pitch,3*cell+2*g,3*cell+2*g);for(const [x,r] of [[1,0],[2,0],[3,0],[4,1],[4,2],[4,3],[3,4],[2,4],[1,4],[0,3],[0,2],[0,1],[0,0],[4,0],[4,4],[0,4]])if(i<n)put(i++,x*pitch,y+r*pitch,cell,cell);block++;}
  }else{
    const arc=kind==='arc',radial=kind==='radial';let i=0,block=0;
    const max=arc?7:9;
    while(i<n){const count=Math.min(max,n-i),w=width,small=w*.18,center=w*.31,r=w*.38,cy=arc?w*.53:w*.5,base=block*(arc?w*.72:w);
      put(i++,w/2-center/2,base+cy-center/2,center,center);
      for(let j=0;j<count-1;j++){
        const a=arc?Math.PI+(count===2?Math.PI/2:j*Math.PI/Math.max(1,count-2)):-Math.PI/2+j*2*Math.PI/(count-1);
        put(i++,w/2+r*Math.cos(a)-small/2,base+cy+r*Math.sin(a)-small/2,small,small);
      }block++;
    }
  }
  for(const b of items){const p=boxes.get(b.id);if(!p||!b.button_size)continue;const w=Math.min(width,sizePixels(b.button_size.width,width,p.width)),h=sizePixels(b.button_size.height,width,p.height);p.width=w;p.height=['diamond','orbit','radial','arc'].includes(kind)?w:h;p.left=Math.min(p.left,width-p.width);}
  return {boxes,height:Math.max(0,...[...boxes.values()].map(p=>p.top+p.height)),gap:g,columns:cols};
}
function compactFullGeometry(c,items,width,hidden=new Set()){
  width=Math.max(1,Number(width)||1);
  const honey=c.outer_layout==='honeycomb',configuredGap=int(honey?c.honeycomb_gap??c.gap:c.gap,2,0,40);
  const columns=compactColumnCount(c,width,configuredGap);
  const gap=columns>1?Math.min(configuredGap,width/(2*(columns-1))):configuredGap;
  const visible=items.filter(b=>c.hide_mode!=='reflow'||!hidden.has(b.id));
  if(MODERN_PRESETS.includes(c.layout_preset))return manualGeometry(c,visible,width,modernGeometry(c,visible,width,gap));
  if(c.layout_preset==='honeycomb_big_center')return manualGeometry(c,visible,width,centerHoneycomb(c,visible,width,gap));
  if(honey&&columns&&visible.length){
    const sizes=visible.map(b=>compactDimensions(c,b,width,gap)),first=sizes[0];
    if(sizes.every(p=>Math.abs(p.width-first.width)<1e-6&&Math.abs(p.height-first.height)<1e-6)){
      const w=Math.min(first.width,(width-(columns-1)*Math.sqrt(3)/2*gap)/(1+.75*(columns-1))),h=w*Math.sqrt(3)/2,dx=.75*w+Math.sqrt(3)/2*gap,dy=h+gap,boxes=new Map();let height=0;
      const reservations=honeycombSlots(visible.map(b=>({...b,honeycomb_position:b.honeycomb_snap_slot||{mode:'auto'}})),columns);for(const b of visible){const q=reservations.get(b.id);if(!q)continue;const x=q.x-1,y=q.y-1,p={left:x*dx,top:(y+(x%2)*.5)*dy,width:w,height:h,snapSlot:{x:q.x,y:q.y}};boxes.set(b.id,p);height=Math.max(height,p.top+h);}
      return manualGeometry(c,visible,width,{boxes,height,gap,columns});
    }
  }
  if(columns)return manualGeometry(c,visible,width,compactRows(c,visible,width,gap,columns,honey));
  const boxes=new Map(),placed=[];let height=0;
  for(const b of visible){
    const {width:w,height:h}=compactDimensions(c,b,width,gap);
    const xs=[0,...placed.map(q=>q.left+q.width+gap)].sort((a,b)=>a-b),ys=[0,...placed.map(q=>q.top+q.height+gap)].sort((a,b)=>a-b);
    let best=null;
    for(const y of ys){for(const x of xs){if(x+w>width+1e-5)continue;
      if(placed.some(q=>x<q.left+q.width+gap-1e-5&&x+w+gap>q.left+1e-5&&y<q.top+q.height+gap-1e-5&&y+h+gap>q.top+1e-5))continue;
      best={left:x,top:y,width:w,height:h};break;}if(best)break;}
    const p=best||{left:0,top:height+gap,width:w,height:h};boxes.set(b.id,p);placed.push(p);height=Math.max(height,p.top+p.height);
  }
  return manualGeometry(c,visible,width,{boxes,height,gap,columns:0});
}


// Manual coordinates are fractions of card width, including the vertical axis.
// Keep the layout's automatic starting positions for all unmodified buttons.
function manualPositionKey(c){
  if(MODERN_PRESETS.includes(c.layout_preset))return 'modern_position';
  if(c.layout_preset==='free'&&c.free_canvas)return 'free_position';
  if(c.layout_preset==='honeycomb_big_center')return 'center_free_position';
  if(c.outer_layout==='honeycomb')return 'honeycomb_free_position';
  return null;
}
function manualGeometry(c,items,width,geo){
  const key=manualPositionKey(c);if(!key)return geo;
  for(const b of items){
    const p=b[key],box=geo.boxes.get(b.id);if(!box||!p||numeric(p.x)===null||numeric(p.y)===null)continue;
    box.left=clamp(p.x*width,0,Math.max(0,width-box.width));box.top=Math.max(0,p.y*width);delete box.snapSlot;
  }
  geo.height=Math.max(0,...[...geo.boxes.values()].map(b=>b.top+b.height));return geo;
}
// Find the exit of the exact hexagonal exclusion region along a ray.
// The separating axes enforce the requested side clearance, not a circle gap.
function hexRayExit(dx,dy,q,r){
  let lo=0,hi=Infinity;
  for(const [nx,ny] of [[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]]){
    const v=dx*nx+dy*ny,p=q.cx*nx+q.cy*ny;
    if(Math.abs(v)<1e-10){if(Math.abs(p)>=r-1e-9)return 0;continue;}
    const a=(p-r)/v,b=(p+r)/v;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    if(hi<=lo+1e-9)return 0;
  }
  return Number.isFinite(hi)?Math.max(0,hi):0;
}
function centerHoneycomb(c,items,width,gap){
  if(!items.length)return {boxes:new Map(),height:0,gap,columns:0};
  const base=compactDimensions(c,items[0],width,gap).width;
  const requested=items.map((b,i)=>b.button_size?compactDimensions(c,b,width,gap).width:base*(i===0?1:i<=6?.65:i<=18?.42:.28));
  const calculate=scale=>{
    const out=[{cx:0,cy:0,w:requested[0]*scale}],normal=Math.sqrt(3)/2;
    for(let start=1,ring=1;start<items.length;ring++){
      const count=ring*6,end=Math.min(items.length,start+count);
      for(let i=start;i<end;i++){
        const w=requested[i]*scale,angle=Math.PI/2+(i-start)*2*Math.PI/count,dx=Math.cos(angle),dy=Math.sin(angle);
        let radius=0;
        for(const q of out)radius=Math.max(radius,hexRayExit(dx,dy,q,normal*(w+q.w)/2+gap));
        out.push({cx:radius*dx,cy:radius*dy,w});
      }
      start=end;
    }
    const half=Math.max(...out.map(p=>Math.abs(p.cx)+p.w/2));return {out,half};
  };
  let scale=1,geo=calculate(scale);
  if(geo.half*2>width){let lo=0,hi=1;for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(calculate(mid).half*2<=width)lo=mid;else hi=mid;}geo=calculate(lo);}
  const minY=Math.min(...geo.out.map(p=>p.cy-p.w*Math.sqrt(3)/4)),boxes=new Map();let height=0;
  for(const [i,p] of geo.out.entries()){const h=p.w*Math.sqrt(3)/2,box={left:width/2+p.cx-p.w/2,top:p.cy-h/2-minY,width:p.w,height:h};boxes.set(items[i].id,box);height=Math.max(height,box.top+h);}
  return {boxes,height,gap,columns:0};
}

// Snap to neighboring edges or centers independently along each axis.
// Optional step grid is secondary to magnetic neighbor alignment.
function snapPosition(p,others,width,step=0,threshold=8){
  const maxX=Math.max(0,width-p.width),x=clamp(p.left,0,maxX),y=Math.max(0,p.top);
  const match=(value,length,axis,span,max)=>{
    let best=null;
    for(const q of others)for(const edge of [0,.5,1])for(const anchor of [0,.5,1]){
      const line=q[axis]+q[span]*edge,target=line-length*anchor,dist=Math.abs(target-value);
      if(target>=0&&target<=max&&dist<=threshold&&(!best||dist<best.dist))best={target,line,dist};
    }
    if(!best&&step>0){const target=clamp(Math.round(value/step)*step,0,max);return {target,line:null};}
    return best||{target:value,line:null};
  };
  const a=match(x,p.width,'left','width',maxX),b=match(y,p.height,'top','height',Infinity);
  return {left:a.target,top:b.target,guideX:a.line,guideY:b.line};
}
// Generate the existing automatic positions plus at least one empty row.
// Ghost slots are editor-only; the live layout is not expanded.
function honeycombSnapSlots(c,items,width){
  const gap=int(c.honeycomb_gap??c.gap,2,0,40),cols=compactColumnCount(c,width,gap);
  if(c.layout_preset==='honeycomb_big_center'||!cols)return [];
  const key=manualPositionKey(c),clean=items.filter(b=>!b.half_slot).map(b=>{const copy={...b};delete copy[key];return copy;});
  const base=compactGeometry({...c,buttons:clean},clean,width),out=[...base.boxes.values()].map(p=>({...p}));
  if(out.length&&out.every(p=>p.snapSlot)){const first=out[0],w=first.width,h=first.height,dx=.75*w+Math.sqrt(3)/2*base.gap,dy=h+base.gap;const maxRow=Math.max(...out.map(p=>p.snapSlot.y));const used=new Set(out.map(p=>p.snapSlot.x+':'+p.snapSlot.y));const shift=first.top-(first.snapSlot.y-1+(first.snapSlot.x-1)%2*.5)*dy;for(let y=1;y<=maxRow+1;y++)for(let x=1;x<=cols;x++){if(used.has(x+':'+y))continue;out.push({left:(x-1)*dx,top:shift+(y-1+(x-1)%2*.5)*dy,width:w,height:h,snapSlot:{x,y}});}return out;}
  // For partially occupied rows derive the next positions from the actual
  // automatic row pitch. Use the first row as the standard stagger template.
  const row=out.slice(0,cols);if(!row.length)return out;
  const w=row[0].width,h=row[0].height,dx=.75*w+Math.sqrt(3)/2*base.gap,dy=h+base.gap;
  const count=Math.ceil(clean.length/cols)+1;
  for(let y=0;y<count;y++)for(let x=0;x<cols;x++){
    if(y*cols+x<clean.length)continue;
    const r=row[x]||{left:x*dx,top:row[0].top+x%2*dy/2,width:w,height:h};
    if(r.left+r.width<=width+1e-5)out.push({...r,top:r.top+y*dy});
  }
  return out;
}
function nearestSnapSlot(p,slots,width){
  let best=null;
  for(const s of slots){const left=s.left+(s.width-p.width)/2,top=s.top+(s.height-p.height)/2;
    if(left< -1e-5||left+p.width>width+1e-5||top< -1e-5)continue;
    const d=Math.hypot(p.left-left,p.top-top);
    if(d<=Math.max(12,Math.min(s.width,s.height)*.48)&&(!best||d<best.distance))best={left:Math.max(0,left),top:Math.max(0,top),guideX:s.left+s.width/2,guideY:s.top+s.height/2,slot:s,distance:d};
  }
  return best;
}

function resetManualPosition(config,id,width){
  const key=manualPositionKey(config),selected=config.buttons.find(b=>b.id===id);
  if(!key||!selected||!selected[key])return;
  if(config.outer_layout==='honeycomb'){
    const items=config.buttons.map(b=>resolveButton(b,config.templates)),auto=items.map(b=>{const copy={...b};delete copy[key];return copy;});
    const current=compactGeometry(config,items,width).boxes,standard=compactGeometry(config,auto,width).boxes,old=current.get(id),target=standard.get(id);
    if(old&&target){const cx=target.left+target.width/2,cy=target.top+target.height/2;
      const neighbor=config.buttons.find(b=>b.id!==id&&current.has(b.id)&&Math.hypot(current.get(b.id).left+current.get(b.id).width/2-cx,current.get(b.id).top+current.get(b.id).height/2-cy)<2);
      if(neighbor){const q=current.get(neighbor.id),p=standard.get(neighbor.id),left=clamp(old.left+(old.width-q.width)/2,0,Math.max(0,width-q.width)),top=Math.max(0,old.top+(old.height-q.height)/2);
        if(p&&Math.hypot(left-p.left,top-p.top)<1)delete neighbor[key];else neighbor[key]={x:left/width,y:top/width};
      }
    }
  }
  delete selected[key];
}


// Clear only outer layout overrides. Never touch entity assignments or inner
// elements. The global size, column count, shape and gap remain authoritative.
// Standard refers to the outer layout, not the contents or actions.
// Inherited template styles must not silently restore a local shape or scale.
const OUTER_PLACEMENT_KEYS=['octagon_slot','position','button_size','honeycomb_size','size_mode','modern_position','free_position','honeycomb_free_position','center_free_position','honeycomb_position','honeycomb_snap_slot','half_slot'];
const OUTER_APPEARANCE_KEYS=['shape','honeycomb_shape','scaling','radius','border'];
function resetOuterOverrides(b){
  for(const key of [...OUTER_PLACEMENT_KEYS,...OUTER_APPEARANCE_KEYS])delete b[key];
  if(b.template_id){b.shape='inherit';b.honeycomb_shape='inherit';b.scaling='inherit';b.radius=null;b.border=null;}
  if(b.template_backup)resetOuterOverrides(b.template_backup);
}
function hasOuterOverrides(b){
  return (b.position!=null&&b.position.mode!=='auto')||['octagon_slot','button_size','honeycomb_size','free_position','honeycomb_free_position','center_free_position','honeycomb_snap_slot','half_slot'].some(k=>b[k]!=null)||b.honeycomb_position&&b.honeycomb_position.mode!=='auto'||b.size_mode==='custom'||['shape','honeycomb_shape','scaling'].some(k=>b[k]&&b[k]!=='inherit')||b.radius!=null||!!b.border;
}
function resetStandardButton(c,id,width=320){
  const b=c.buttons.find(x=>x.id===id);if(!b)return false;const d=standardOuterSpan(c);
  if(c.outer_layout==='honeycomb'&&compactEnabled(c))resetManualPosition(c,id,width);
  resetOuterOverrides(b);
  if(c.outer_layout==='honeycomb'){if(!compactEnabled(c))b.honeycomb_position={mode:'auto'};}
  else if(!compactEnabled(c)){b.position={mode:'auto',...d};const fitted=sizeLayout(c,d,id);if(fitted)Object.assign(c,fitted);}
  return true;
}
// A reset must never infer its standard size from individual YAML spans.
function standardOuterSpan(c){
  if(c.default_button_size)return defaultButtonSize(c);
  const g=outerGrid(c.grid),preset=layoutPresetName(c);
  if(['mosaic','two_columns','three_columns','horizontal','vertical'].includes(preset))return {w:1,h:1};
  return {w:Math.max(1,Math.floor(g.cols/2)),h:Math.min(2,g.rows)};
}
function resetStandardLayout(c){
  const legacySize=standardOuterSpan(c);
  if(c.outer_layout==='honeycomb'){
    for(const b of c.buttons){resetOuterOverrides(b);if(!compactEnabled(c))b.honeycomb_position={mode:'auto'};}
  }else if(compactEnabled(c)){
    for(const b of c.buttons)resetOuterOverrides(b);
  }else{
    const preset=layoutPresetName(c),result=outerPreset(c.buttons,preset==='free'?'rectangular':preset,outerGrid(c.grid));
    if(!result)return false;
    Object.assign(c,result);
    for(const b of c.buttons){const p=b.position,mode=b.size_mode;resetOuterOverrides(b);b.position=p;b.size_mode=mode;}
    if(preset!=='mosaic'){const normalized={...legacySize,w:Math.min(legacySize.w,outerGrid(c.grid).cols)};for(const b of c.buttons){b.position={mode:'auto',...normalized};b.size_mode='inherit';}const fitted=sizeLayout(c,normalized);if(fitted)Object.assign(c,fitted);else{c.default_button_size=normalized;c.grid={...c.grid,rows:Math.max(c.grid.rows,normalized.h)};}}if(preset==='free')c.layout_preset='free';
  }
  return true;
}
function hexOverlap(a,b,gap=0){
  const dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2,r=(a.height+b.height)/2+gap;
  return [[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]].every(([x,y])=>Math.abs(x*dx+y*dy)<r-1e-5);
}
function sameSlot(a,b){
  return Math.hypot(a.left+a.width/2-b.left-b.width/2,a.top+a.height/2-b.top-b.height/2)<.5;
}
function honeySlotDestination(p,slot,boxes,id,width,gap){
  const target={...p,left:slot.left+(slot.width-p.width)/2,top:slot.top+(slot.height-p.height)/2};
  if(target.left< -1e-5||target.top< -1e-5||target.left+p.width>width+1e-5)return null;
  const others=[...boxes].filter(([key])=>key!==id),occupant=others.find(([,q])=>sameSlot(q,slot));
  if(others.some(([key,q])=>key!==occupant?.[0]&&hexOverlap(target,q,gap)))return null;
  if(occupant){
    const [key,q]=occupant,replacement={...q,left:p.left+(p.width-q.width)/2,top:p.top+(p.height-q.height)/2};
    if(replacement.left< -1e-5||replacement.top< -1e-5||replacement.left+q.width>width+1e-5||hexOverlap(target,replacement,gap)||others.some(([k,v])=>k!==key&&hexOverlap(replacement,v,gap)))return null;
  }
  return {...target,slot};
}


// Half cells occupy boundary cutouts of the regular flat-top lattice.
// Their slot identity is stable across viewport resizing. Never place a
// half cell over a manually moved or differently sized full cell.
function halfVertices(p,side){
  if(p.vertices)return p.vertices.map(([x,y])=>[p.left+p.width*x,p.top+p.height*y]);
  const inset=p.fullHeight?Math.max(0,.25-.5*p.height/p.fullHeight):0;
  const v=side==='top'?[[inset,0],[1-inset,0],[.75,1],[.25,1]]:side==='bottom'?[[.25,0],[.75,0],[1-inset,1],[inset,1]]:hexPoints(false);
  return v.map(([x,y])=>[p.left+p.width*x,p.top+p.height*y]);
}
function polygonsOverlap(a,b){
  for(const vertices of [a,b])for(let i=0;i<vertices.length;i++){
    const p=vertices[i],q=vertices[(i+1)%vertices.length],nx=q[1]-p[1],ny=p[0]-q[0],length=Math.hypot(nx,ny);
    if(!length)continue;const project=v=>v.map(([x,y])=>(x*nx+y*ny)/length);
    const x=project(a),y=project(b);if(Math.max(...x)<=Math.min(...y)+1e-5||Math.max(...y)<=Math.min(...x)+1e-5)return false;
  }
  return true;
}
function halfHoneycombSlots(c,geo,width){
  if(c.outer_layout!=='honeycomb'||c.layout_preset==='honeycomb_big_center'||!c.half_honeycomb_enabled)return [];
  const full=[...geo.boxes.values()].filter(p=>!p.half),first=full[0],cols=geo.columns;
  if(!first||!cols||full.some(p=>Math.abs(p.width-first.width)>1e-5||Math.abs(p.height-first.height)>1e-5))return [];
  const w=first.width,h=first.height,gap=geo.gap,dx=.75*w+Math.sqrt(3)/2*gap,out=[],bottom=Math.max(...full.map(p=>p.top+p.height));
  // Only edge cutouts with a full-width horizontal boundary.
  for(let col=0;col<cols;col++){
    const left=col*dx;if(left+w>width+1e-5)continue;
    const add=(side,top)=>{const box={left,top,width:w,height:h/2-gap/2,fullHeight:h,half:side,key:side+':'+col};if(box.height>0&&full.every(q=>!polygonsOverlap(halfVertices(box,side),halfVertices(q))))out.push(box);};
    const column=full.filter(q=>Math.abs(q.left-left)<1e-5);if(!column.length)continue;
    const firstTop=Math.min(...column.map(p=>p.top)),lastBottom=Math.max(...column.map(p=>p.top+p.height));
    if(col%2===1&&Math.abs(firstTop-(h+gap)/2)<1e-5)add('top',0);
    // The short column can be even OR odd, depending on the last row count.
    // Offer a half at the next cell's upper half wherever it fits the bottom edge.
    if(Math.abs(lastBottom+gap+(h-gap)/2-bottom)<1e-5)add('bottom',lastBottom+gap);
  }
  return out;
}
function modernHalfEnabled(c){return ['diamond','staggered','octagon'].includes(c.layout_preset)&&c.half_edge_enabled===true;}
function halfLayoutEnabled(c){return modernHalfEnabled(c)||(c.outer_layout==='honeycomb'&&c.layout_preset!=='honeycomb_big_center'&&c.half_honeycomb_enabled===true);}
function modernHalfSlots(c,geo,width){
  if(!modernHalfEnabled(c))return [];
  const full=[...geo.boxes.values()],first=full[0],cols=geo.columns,g=geo.gap,kind=c.layout_preset,out=[];
  if(!first||cols<2)return out;
  if(kind==='octagon'){
    const u=geo.octagonUnit,pitch=geo.octagonPitch,s=geo.octagonDiamond;
    if(!u||!s)return out;
    // The boundary cuts the same interstitial diamond lattice at its centre.
    // Trim against the outer row, preserving the normal clearance on diagonals.
    const bottom=geo.height,eps=1e-5,byRow=new Map();
    for(const p of full){if(p.shape!=='octagon'||!p.octagonSlot)continue;const row=Math.round(p.top/pitch),col=Math.round(p.left/pitch);if(Math.abs(p.top-row*pitch)>eps||Math.abs(p.left-col*pitch)>eps)continue;if(!byRow.has(row))byRow.set(row,new Set());byRow.get(row).add(col);}
    const polygon=p=>p.shape==='diamond'?[[.5,0],[1,.5],[.5,1],[0,.5]].map(([x,y])=>[p.left+x*p.width,p.top+y*p.height]):[[.2928932188,0],[.7071067812,0],[1,.2928932188],[1,.7071067812],[.7071067812,1],[.2928932188,1],[0,.7071067812],[0,.2928932188]].map(([x,y])=>[p.left+x*p.width,p.top+y*p.height]);
    const h=Math.max(0,(s-g)/2),w=2*h;
    if(!h)return out;
    const add=(side,col,top)=>{
      const left=(col+.5)*pitch+u/2-w/2,p={key:'octagon:'+side+':'+col,half:side,shape:'diamond',left,top,width:w,height:h,vertices:side==='top'?[[0,0],[1,0],[.5,1]]:[[.5,0],[1,1],[0,1]]};
      if(full.every(q=>q.left>=left+w||q.left+q.width<=left||q.top>=top+h||q.top+q.height<=top||!polygonsOverlap(halfVertices(p,side),polygon(q))))out.push(p);
    };
    const last=Math.round((bottom-u)/pitch);
    for(let col=0;col<cols-1;col++){
      const a=byRow.get(0),b=byRow.get(last);
      if(a?.has(col)&&a.has(col+1))add('top',col,0);
      if(Math.abs(last*pitch+u-bottom)<eps&&b?.has(col)&&b.has(col+1))add('bottom',col,bottom-h);
    }
    return out;
  }
  const w=first.width,h=first.height;
  if(full.some(p=>Math.abs(p.width-w)>1e-5||Math.abs(p.height-h)>1e-5))return out;
  const rectPoly=p=>[[p.left,p.top],[p.left+p.width,p.top],[p.left+p.width,p.top+p.height],[p.left,p.top+p.height]];
  const diamondPoly=p=>[[p.left+p.width/2,p.top],[p.left+p.width,p.top+p.height/2],[p.left+p.width/2,p.top+p.height],[p.left,p.top+p.height/2]];
  const add=(side,index,left,top,width,height,vertices)=>{
    if(width<=0||height<=0)return;
    const p={key:kind+':'+side+':'+index,half:side,left,top,width,height,vertices};
    if(full.every(q=>!polygonsOverlap(halfVertices(p,side),kind==='diamond'?diamondPoly(q):rectPoly(q))))out.push(p);
  };
  if(kind==='staggered'){
    const pitch=w+g,hw=(w-g)/2,rows=new Set(full.filter(p=>Math.abs(p.left-pitch/2)<1e-5).map(p=>Math.round(p.top/(h+g))));
    for(const row of rows){const y=row*(h+g);add('left',row,0,y,hw,h,[[0,0],[1,0],[1,1],[0,1]]);add('right',row,width-hw,y,hw,h,[[0,0],[1,0],[1,1],[0,1]]);}
  }else{
    const pitch=w+g*Math.SQRT2,hw=w/2,edge=(cols-1)*pitch+w;
    const rows=new Set(full.filter(p=>Number.isInteger(p.latticeRow)).map(p=>p.latticeRow));
    for(const row of rows)if(row%2){
      const y=row*pitch/2;
      add('left',row,0,y,Math.max(0,hw-g/Math.SQRT2),h,[[0,0],[1,.5],[0,1]]);
      add('right',row,edge-Math.max(0,hw-g/Math.SQRT2),y,Math.max(0,hw-g/Math.SQRT2),h,[[1,0],[1,1],[0,.5]]);
    }
    const last=Math.max(...rows),bottom=Math.max(...full.map(p=>p.top+p.height));
    for(let col=0;col<cols-1;col++){const x=(col+.5)*pitch;
      add('top',col,x,0,w,Math.max(0,h/2-g/Math.SQRT2),[[0,0],[1,0],[.5,1]]);
      if(last%2===0)add('bottom',col,x,bottom-Math.max(0,h/2-g/Math.SQRT2),w,Math.max(0,h/2-g/Math.SQRT2),[[.5,0],[1,1],[0,1]]);
    }
  }
  return out;
}
function calculateCompactGeometry(c,items,width,hidden=new Set()){
  const full=items.filter(b=>!b.half_slot),geo=compactFullGeometry({...c,buttons:full},full,width,hidden);
  const slots=modernHalfEnabled(c)?modernHalfSlots(c,geo,width):halfHoneycombSlots(c,geo,width),used=new Set(),byKey=new Map(slots.map(p=>[p.key,p]));const shift=Math.max(0,...slots.map(p=>-p.top));if(shift){for(const p of geo.boxes.values())p.top+=shift;for(const p of slots)p.top+=shift;geo.height+=shift;}
  for(const b of items){if(!b.half_slot||used.has(b.half_slot)||(c.hide_mode==='reflow'&&hidden.has(b.id)))continue;const p=byKey.get(b.half_slot);if(p){used.add(p.key);geo.boxes.set(b.id,p);geo.height=Math.max(geo.height,p.top+p.height);}}
  geo.halfSlots=slots.filter(p=>!used.has(p.key));return geo;
}

function availableHalfSlots(c,id,width){
  if(!halfLayoutEnabled(c))return [];
  const others=c.buttons.filter(b=>b.id!==id).map(b=>resolveButton(b,c.templates));
  const geo=compactGeometry({...c,buttons:others},others,width);
  return geo.halfSlots||[];
}
function setHalfSlot(c,id,key,width){
  const b=c.buttons.find(x=>x.id===id);if(!b)return false;
  if(!key){delete b.half_slot;return true;}
  if(!availableHalfSlots(c,id,width).some(p=>p.key===key))return false;
  if(c.layout_preset==='octagon'){const geo=compactGeometry(c,c.buttons.map(x=>resolveButton(x,c.templates)),width);for(const item of c.buttons){const q=geo.boxes.get(item.id);if(item.id!==id&&q?.octagonSlot)item.octagon_slot=q.octagonSlot;}}resetOuterOverrides(b);b.half_slot=key;return true;
}

// Pin existing lattice assignments before swapping; no content or ID is replaced.
function setOctagonSlot(c,id,key,width){
  const b=c.buttons.find(x=>x.id===id);if(!b)return false;
  if(!key){delete b.octagon_slot;delete b.modern_position;return true;}
  const geo=compactGeometry(c,c.buttons.map(x=>resolveButton(x,c.templates)),width),target=geo.octagonSlots?.find(q=>q.key===key),old=geo.boxes.get(id);
  if(!target||!old?.octagonSlot)return false;
  for(const item of c.buttons){const q=geo.boxes.get(item.id);if(q?.octagonSlot){item.octagon_slot=q.octagonSlot;delete item.modern_position;}}
  const occupied=c.buttons.find(x=>x.id!==id&&x.octagon_slot===key);if(occupied)occupied.octagon_slot=old.octagonSlot;
  b.octagon_slot=key;return true;
}

// Bounded caches shared by runtime and editor. Keys describe geometry only,
// not names, actions or entity values. Clone on return: editor mutations must
// never corrupt a cached layout or another card's geometry.
const GEOMETRY_CACHE={inner:new Map(),outer:new Map(),compact:new Map()};
const GEOMETRY_STATS={hits:0,misses:0};
function geometryMemo(kind,key,calculate){
 const cache=GEOMETRY_CACHE[kind];if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);GEOMETRY_STATS.hits++;return structuredClone(hit);}
 const result=calculate();GEOMETRY_STATS.misses++;cache.set(key,structuredClone(result));while(cache.size>64)cache.delete(cache.keys().next().value);return result;
}
const GEOMETRY_BUTTON_KEYS=['id','position','shape','radius','scaling','size_mode','button_size','honeycomb_position','honeycomb_shape','honeycomb_size','honeycomb_snap_slot','honeycomb_free_position','center_free_position','free_position','modern_position','half_slot','octagon_slot','template_id'];
function geometryItems(items){return items.map(b=>GEOMETRY_BUTTON_KEYS.map(k=>b[k]));}
function layout(items,g){return geometryMemo('inner',JSON.stringify([g,items.map(b=>[b.id,b.position])]),()=>calculateInnerLayout(items,g));}
function outerLayout(items,configured,cols,hideMode='preserve',hidden=new Set(),packCollisions=false){return geometryMemo('outer',JSON.stringify([configured,cols,hideMode,hideMode==='reflow'?[...hidden].sort():[],packCollisions,items.map(b=>[b.id,b.position])]),()=>calculateOuterLayout(items,configured,cols,hideMode,hidden,packCollisions));}
function compactGeometry(c,items,width,hidden=new Set()){
 const {buttons,templates,alarms,dynamic_buttons,responsive_profiles,...settings}=c;
 const key=JSON.stringify([settings,geometryItems(items),width,c.hide_mode==='reflow'?[...hidden].sort():[]]);
 return geometryMemo('compact',key,()=>calculateCompactGeometry(c,items,width,hidden));
}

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

/* FlexButton core: light. */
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
function mainLightIds(h,b){
  const cfg=b.main||{};const own=cfg.entity?[cfg.entity]:asList(cfg.entities);
  return own.length?[...new Set(own)]:buttonLightIds(h,b);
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

// Only the main icon retains configured opacity when all its lights are off.
function mainIconAppearance(states,cfg={}){const appearance=lightAppearance(states,cfg);if(!states.some(s=>s?.state==='on'))appearance.opacity=clamp(Number.isFinite(cfg.opacity)?cfg.opacity:1,0,1);return appearance;}

/* FlexButton core: conditions-alarms. */
function conditionActive(s,c={}){
  if(!validState(s))return false;let raw=c.attribute?s.attributes?.[c.attribute]:s.state;
  if(c.time_since===true)raw=elapsedMinutes(s,c.attribute||'last_changed');
  else if(c.attribute==='volume_level'&&numeric(raw)!==null)raw=numeric(raw)*100;
  if(raw===undefined||raw===null)return false;const n=numeric(raw),v=numeric(c.value),a=numeric(c.from),b=numeric(c.to);
  switch(c.trigger||'true'){case 'above':return n!==null&&v!==null&&n>v;case 'below':return n!==null&&v!==null&&n<v;case 'at_least':return n!==null&&v!==null&&n>=v;case 'at_most':return n!==null&&v!==null&&n<=v;case 'inside':return n!==null&&a!==null&&b!==null&&n>=Math.min(a,b)&&n<=Math.max(a,b);case 'outside':return n!==null&&a!==null&&b!==null&&(n<Math.min(a,b)||n>Math.max(a,b));case 'false':return falseStates.includes(String(raw).toLowerCase());case 'equals':return String(raw)===String(c.value);default:return truthStates.includes(String(raw).toLowerCase());}
}
// An explicit entity always wins. Without one, a rule uses the element's own
// valid values: numeric averages or any matching binary state.
function ownCondition(h,c,states=[],element={}){
  if(!c)return false;if(Array.isArray(c.all)&&!c.all.every(q=>ownCondition(h,q,states,element)))return false;if(c.entity)return conditionActive(h.states[c.entity],c);
  if(c.time_since===true)return states.some(s=>conditionActive(s,c));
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
  if(a.text_mode==='value'){
    const raw=a.time_since===true?elapsedMinutes(s,a.attribute||'last_changed'):a.attribute?s?.attributes?.[a.attribute]:s?.state;
    if(!validState(s)||raw===null||raw===undefined||raw==='')return '—';
    const n=numeric(raw),unit=a.unit??(a.time_since===true?'min':a.attribute==='volume_level'?'%':a.attribute?'':s.attributes?.unit_of_measurement||'');
    const number=n===null?String(raw):new Intl.NumberFormat(h.locale?.language||h.language||'en',{maximumFractionDigits:a.decimals===undefined?10:int(a.decimals,1,0,6),...(a.decimals===undefined?{}:{minimumFractionDigits:int(a.decimals,1,0,6)})}).format(a.attribute==='volume_level'&&!a.time_since?n*100:n);
    return number+(unit?' '+unit:'');
  }
  const limit=a.trigger==='outside'?[a.from??'',a.to??''].join('–'):a.value??'—';
  return String(a.text||'{name}: {value}').replace(/\{([^{}]+)\}/g,(all,k)=>{if(k==='value')return String(value??'—');if(k==='limit')return String(limit);if(k==='name')return s?.attributes?.friendly_name||a.entity||'—';const [id,attr]=k.split('|');const target=h.states[id];return String((attr?target?.attributes?.[attr]:format(target))??'—');});
}
function activeAlarms(h,alarms){return (alarms||[]).filter(a=>conditionActive(h.states[a.entity],a)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));}

/* Config schema and reusable templates. Local fields override the shared template.
   Local element/alarms arrays are complete overrides, never implicitly merged. */
function matchingStyle(h,rules,states=[],element={}){
  const selected=(rules||[]).filter(r=>r&&ownCondition(h,r,states,element)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));
  const style={};for(const r of selected)for(const k of ['icon','color','background','text','animation','image','opacity'])if(style[k]===undefined&&r[k]!==undefined&&r[k]!=='')style[k]=r[k];
  return style;
}
function alarmPosition(a,g){return rect(a.position||{x:1,y:1,w:g.cols,h:Math.min(2,g.rows)},g);}
function alarmLayer(a){return int(a.z,101,-100,110);}
function alarmPlan(alarms,targetKey,gridSize,previewAll=false){
  const surface=new Map(),messages=[],occupied=new Map();
  for(const a of alarms){const target=targetKey(a),show=a.show||'card';if((show.includes('card')||show.includes('frame')||a.effect==='frame')&&!surface.has(target))surface.set(target,a);
    if(!show.includes('icon')&&!show.includes('text'))continue;
    const pos=alarmPosition(a,gridSize);const features=[];
    for(const f of ['icon','text'])if(show.includes(f)&&(previewAll||cells(pos).every(k=>!occupied.get(k)?.has(f))))features.push(f);
    if(!features.length)continue;
    for(const k of cells(pos)){if(!occupied.has(k))occupied.set(k,new Set());for(const f of features)occupied.get(k).add(f);}
    messages.push({alarm:a,position:pos,features});
  }return {surface,messages};
}

/* Grid changes must not reinterpret card-level alarm coordinates as button-level coordinates. */
function resizeAlarmPositions(alarms,oldG,newG,scope){
  return (alarms||[]).map(a=>(a.target==='card')===(scope==='card')?{...a,position:{...resizeRect(rect(a.position,oldG),oldG,newG),...(a.position?.mode==='auto'?{mode:'auto'}:{})}}:a);
}
function alarmDependencies(a){
  const ids=new Set(asList(a.entity));for(const m of String(a.text||'').matchAll(/\{([a-z0-9_]+\.[a-z0-9_]+)(?:\|[^}]+)?\}/gi))ids.add(m[1]);return [...ids];
}

function elapsedMinutes(s,field='last_changed',now=Date.now()){
  const raw=s?.attributes?.[field]??(field==='last_changed'||field==='last_updated'?s?.[field]:undefined);
  if(raw==null||raw==='')return null;
  let time=typeof raw==='number'?raw:Date.parse(raw);
  if(typeof raw==='number'&&raw<1e12)time*=1000;
  return Number.isFinite(time)?Math.max(0,Math.floor((now-time)/60000)):null;
}
function elapsedLabel(minutes,language='en'){
  if(minutes===null)return '—';
  const unit=minutes<60?'minute':'hour',value=minutes<60?minutes:Math.floor(minutes/60);
  try{return new Intl.NumberFormat(language,{style:'unit',unit,unitDisplay:'long'}).format(value);}catch(_){return value+' '+unit+(value===1?'':'s');}
}
// Declarative entity placeholders only. No JS, HTML evaluation or service calls.
function entityText(h,value,track=()=>{},now=Date.now()){
  return String(value??'').replace(/\{([a-z0-9_]+\.[a-z0-9_]+)(?:\|([^{}]+))?\}/gi,(_,id,field)=>{
    track(id);const s=h.states[id];if(!s)return '—';
    if(field?.startsWith('elapsed:'))return elapsedLabel(elapsedMinutes(s,field.slice(8),now),h.locale?.language||h.language||'en');
    const v=field?s.attributes?.[field]:s.state;
    return v===null||v===undefined||v===''?'—':String(v);
  });
}
function clockDependent(config){
  if(!config||typeof config!=='object')return false;
  return config.time_since===true||Object.values(config).some(v=>typeof v==='string'?/\{[a-z0-9_]+\.[a-z0-9_]+\|elapsed:[^{}]+\}/i.test(v):v&&typeof v==='object'&&clockDependent(v));
}

// Follow the rendered CSS contour. Inset polygon edges by the stroke radius so
// the path is inside the clip rather than cutting off half the animated stroke.
function alarmFramePath(w,h,inset,clip='none',radius='0px'){
  const polygon=/^polygon\((.*)\)$/.exec(clip);
  if(polygon){
    const points=polygon[1].split(',').map(p=>p.trim().split(/\s+/)).map(([x,y])=>[parseFloat(x)*(x?.endsWith('%')?w/100:1),parseFloat(y)*(y?.endsWith('%')?h/100:1)]).filter(p=>p.every(Number.isFinite));
    if(points.length>=3){
      const area=points.reduce((s,p,i)=>{const q=points[(i+1)%points.length];return s+p[0]*q[1]-p[1]*q[0];},0),sign=area>=0?1:-1;
      const edges=points.map((p,i)=>{const q=points[(i+1)%points.length],dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy)||1;return {x:p[0]-dy/len*inset*sign,y:p[1]+dx/len*inset*sign,dx,dy};});
      const result=edges.map((b,i)=>{const a=edges[(i+edges.length-1)%edges.length],cross=a.dx*b.dy-a.dy*b.dx;if(Math.abs(cross)<1e-8)return [b.x,b.y];const t=((b.x-a.x)*b.dy-(b.y-a.y)*b.dx)/cross;return [a.x+t*a.dx,a.y+t*a.dy];});
      return 'M'+result.map(p=>p.map(x=>Math.round(x*100)/100).join(' ')).join('L')+'Z';
    }
  }
  const x=Math.min(inset,w/2),y=Math.min(inset,h/2),right=w-x,bottom=h-y;const r=String(radius).split(/\s+/),parse=(v,size)=>parseFloat(v)*(v?.endsWith('%')?size/100:1)||0,rx=Math.max(0,Math.min((right-x)/2,parse(r[0],w)-x)),ry=Math.max(0,Math.min((bottom-y)/2,parse(r[1]||r[0],h)-y));
  return 'M'+(x+rx)+' '+y+'H'+(right-rx)+'Q'+right+' '+y+' '+right+' '+(y+ry)+'V'+(bottom-ry)+'Q'+right+' '+bottom+' '+(right-rx)+' '+bottom+'H'+(x+rx)+'Q'+x+' '+bottom+' '+x+' '+(bottom-ry)+'V'+(y+ry)+'Q'+x+' '+y+' '+(x+rx)+' '+y+'Z';
}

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
  const elements=kind==='empty'?[]:[{id:'name',type:'name',min_viewport_width:0,position:{x:1,y:9,w:10,h:2}}];
  for(const [i,type] of (typeMap[kind]||[]).entries()){
    const e={id:'element'+(i+1),type,min_viewport_width:0,position:{x:1+(i%2)*(kind==='room'?4:5),y:1+Math.floor(i/2)*2,w:kind==='room'?4:5,h:2}};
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
  if(!(c.responsive_profiles?.length||c.buttons.some(b=>b.state_layouts?.length||b.pages?.length)))return c;
  const next=structuredClone(c),p=responsiveProfile(c,width,height);
  if(p){
    for(const k of ['layout_preset','outer_layout','compact_columns','compact_honeycomb_columns','gap','button_size','grid','inner_grid','free_canvas'])if(p[k]!==undefined)next[k]=structuredClone(p[k]);
    if(p.layout_preset){next.outer_layout=p.layout_preset.startsWith('honeycomb')?'honeycomb':'rectangular';if(MODERN_PRESETS.includes(p.layout_preset)||p.compact_columns!=null)next.button_size=next.button_size||{};if(p.layout_preset==='free')next.free_canvas=true;}
    for(const b of next.buttons){const o=p.buttons?.[b.id];if(o){const {elements,...rest}=o;Object.assign(b,rest);if(elements)b.elements=(b.elements||[]).filter(e=>elements[e.id]?.hidden!==true).map(e=>({...e,...elements[e.id]}));}}
    next.buttons=next.buttons.filter(b=>p.buttons?.[b.id]?.hidden!==true);
  }
  if(h)for(const b of next.buttons){const variants=(b.state_layouts||[]).filter(v=>v.entity&&asList(v.state).includes(h.states?.[v.entity]?.state)).sort((a,b)=>(Number(b.priority)||0)-(Number(a.priority)||0));const v=variants[0];if(v){const {id,entity,state,priority,...rest}=v;Object.assign(b,rest,{id:b.id});}}
  for(const b of next.buttons){if(!b.pages?.length)continue;const i=Math.min(b.pages.length-1,Math.max(0,pageState?.get(b.id)?.index||0)),page=b.pages[i];for(const k of ['name','icon','elements','grid','main','background','design','tap_action','double_tap_action','hold_action'])if(page[k]!==undefined)b[k]=structuredClone(page[k]);b._pageIndex=i;}
  return next;
}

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

/* FlexButton core: honeycomb. */
function honeycombColumns(c){return int(c.honeycomb_columns,3,1,Number.MAX_SAFE_INTEGER);}
function honeycombSlots(items,configuredCols,cols=configuredCols,hideMode='preserve',hidden=new Set()){
  configuredCols=int(configuredCols,3,1,Number.MAX_SAFE_INTEGER);cols=int(cols,configuredCols,1,configuredCols);
  const positions=new Map(),used=new Set(),pending=[];
  const reserve=(id,x,y)=>{positions.set(id,{x,y});used.add(x+':'+y);};
  for(const b of items){
    if(hideMode==='reflow'&&hidden.has(b.id))continue;
    const p=b.honeycomb_position;
    if(!p||p.mode==='auto'||hideMode==='reflow'){pending.push(b);continue;}
    const raw=int(p.x,1,1,configuredCols),x=Math.min(cols,Math.floor((raw-1)*cols/configuredCols)+1),y=int(p.y,1,1,Number.MAX_SAFE_INTEGER);
    if(used.has(x+':'+y))pending.push(b);else reserve(b.id,x,y);
  }
  let x=1,y=1;for(const b of pending){while(used.has(x+':'+y)){if(++x>cols){x=1;y++;}}reserve(b.id,x,y);}
  return positions;
}
function honeycombGeometry(width,cols,gap,positions,scale=100){
  cols=int(cols,3,1,Number.MAX_SAFE_INTEGER);width=Math.max(1,Number(width)||1);
  // Limit spacing on extremely narrow containers so a tile cannot become negative.
  const separation=Math.min(int(gap,2,0,40),width/Math.max(1,cols*4));
  const w=(width-(cols-1)*Math.sqrt(3)/2*separation)/(1+.75*(cols-1))*int(scale,100,50,100)/100;
  const h=w*Math.sqrt(3)/2,dx=.75*w+Math.sqrt(3)/2*separation,dy=h+separation;
  const boxes=new Map();let height=0;
  for(const [id,p] of positions){const left=(p.x-1)*dx,top=(p.y-1)*dy+((p.x-1)%2)*dy/2;boxes.set(id,{left,top,width:w,height:h});height=Math.max(height,top+h);}
  return {boxes,height,w,h,dx,dy,gap:separation};
}
function honeycombShape(shape,fallback='hexagon'){const forms=['hexagon','rounded_hexagon','honeycomb_cell'];return forms.includes(shape)?shape:forms.includes(fallback)?fallback:'hexagon';}
function honeycombMove(items,cols,id,target){
  const slots=honeycombSlots(items,cols),from=slots.get(id);
  const x=int(target.x,1,1,cols),y=int(target.y,1,1,Number.MAX_SAFE_INTEGER);
  if(!from)return null;
  const occupied=[...slots].find(([key,p])=>key!==id&&p.x===x&&p.y===y);
  const changes=new Map([[id,{x,y}]]);
  if(occupied)changes.set(occupied[0],{...from});
  return changes;
}

/* Explicit layout templates create editable geometry, not restrictive runtime modes.
   The original configuration is retained in editor undo history. */
function effectiveButtonShape(config,button){
  if(config.layout_preset==='octagon')return 'octagon';
  if(config.layout_preset==='chevron')return 'chevron';
  if(config.layout_preset==='diamond')return 'diamond';
  if(['orbit','radial','arc'].includes(config.layout_preset))return 'circle';
  if(config.layout_preset==='capsule')return 'oval';
  if(config.outer_layout==='honeycomb'){
    const forms=['hexagon','rounded_hexagon','honeycomb_cell'];
    if(forms.includes(button.honeycomb_shape))return button.honeycomb_shape;
    if(forms.includes(config.honeycomb_shape))return config.honeycomb_shape;
    return honeycombShape(button.honeycomb_shape==='inherit'?undefined:button.shape,config.shape);
  }
  return button.shape&&button.shape!=='inherit'?button.shape:config.shape||'rounded_rectangle';
}

function honeycombSize(config,button={}){
  return int(button.honeycomb_size,int(config.honeycomb_size,100,50,100),50,100);
}
function scaledHoneycombBox(box,percent){
  const scale=int(percent,100,50,100)/100,w=box.width*scale,h=box.height*scale;
  return {left:box.left+(box.width-w)/2,top:box.top+(box.height-h)/2,width:w,height:h};
}

function effectiveScaling(c,b){return b.scaling&&b.scaling!=='inherit'?b.scaling:c.scaling||'proportional';}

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

const I18N = {"de":{"prototype":"Entwicklungsprototyp","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Lichthelligkeit übernehmen","follow_color":"Lichtfarbe übernehmen","donate":"FlexButton unterstützen","unplaced":"Nicht genug Rasterplatz","undo":"Rückgängig","redo":"Wiederholen","add":"Hinzufügen","duplicate":"Duplizieren","delete":"Löschen","outer_grid":"Kartenraster","inner_grid":"Button-Raster","layout":"Reihenfolge & Position","general":"Allgemein","elements":"Elemente","element_settings":"Element-Einstellungen","preview":"Vorschau","cols":"Spalten","rows":"Zeilen","x":"Spalte","y":"Zeile","w":"Breite","h":"Höhe","layer":"Ebene","position_mode":"Positionierung","fixed":"Fest","auto":"Automatisch","occupied":"Belegt","overlap":"Überlappungen","outside":"Außerhalb","shape":"Form","light_entities":"Licht-Entitäten","text":"Text","entity":"Entität","attribute":"Attribut","unit":"Einheit","up":"Hoch","down":"Runter","square":"Quadrat","rounded_square":"Abgerundetes Quadrat","hexagon":"Hexagon","rounded_hexagon":"Abgerundetes Hexagon","circle":"Kreis","rectangle":"Rechteck","rounded_rectangle":"Abgerundetes Rechteck","sensor":"Sensor","light":"Licht","temperature":"Temperatur","humidity":"Luftfeuchte","co2":"CO₂","window":"Fenster","door":"Tür","lock":"Schloss","switch":"Schalter","cover":"Rollo","battery":"Batterie","offline":"Offline","media":"Medien","presence":"Anwesenheit","power":"Ein/Aus","line":"Linie","progress":"Fortschritt","ring":"Ring","image":"Bild","spacer":"Abstandshalter","brightness":"Helligkeit","color":"Farbe","area":"Bereich","entities":"Entitäten","source":"Quelle","manual":"Manuell","include":"Zusätzliche Entitäten","exclude":"Entitäten ausschließen","visibility":"Sichtbarkeit","always":"Immer","active":"Wenn aktiv","hidden":"Ausgeblendet","display":"Anzeige","both":"Icon und Text","text_plain":"Text ohne Hintergrund","text_mode":"Textmodus","average":"Durchschnitt","value":"Wert","count":"Anzahl","active_count":"Anzahl aktiv","inactive_count":"Anzahl inaktiv","custom":"Manuell","confirm":"Gruppenaktion bestätigen","confirm_on":"Ausgewählte Geräte einschalten?","confirm_off":"Ausgewählte Geräte ausschalten?","close":"Schließen","min":"Minimum","max":"Maximum","actions":"Aktionen","tap":"Tippen","double_tap":"Doppeltippen","hold":"Halten","inherit":"Vom Hauptbutton übernehmen","none":"Keine","more-info":"Mehr Infos","toggle":"Umschalten","navigate":"Navigation","dialog":"Dialog","url":"URL","navigation_path":"Navigationspfad","url_path":"URL","alarms":"Alarme","trigger":"Trigger","target":"Ziel","main":"Main-Icon","card":"Karte öffnen","element":"Element","element_id":"Element-ID","show":"Darstellung","icon_big":"Großes Icon","card_icon":"Fläche + Icon","card_text":"Fläche + Text","card_text_icon":"Fläche + Text + Icon","text_icon":"Text + Icon","effect":"Effekt","static":"Statisch","pulse":"Pulsieren","above":"Oberhalb","below":"Unterhalb","true":"Wahr","false":"Falsch","from":"Von","to":"Bis","priority":"Priorität","card_settings":"Karteneinstellungen","responsive":"Responsives Raster","hide_mode":"Ausgeblendete Buttons","preserve":"Platz behalten","reflow":"Nachrücken","min_column_width":"Minimale Spaltenbreite","background":"Hintergrund","design":"Aussehen","scaling":"Skalierung","proportional":"Proportional","radius":"Eckenradius","main_color":"Main-Icon-Farbe","main_opacity":"Main-Icon-Deckkraft","background_color":"Hintergrundfarbe","background_opacity":"Hintergrund-Deckkraft","background_entity":"Hintergrund-Entität","background_follow_color":"Hintergrund-Lichtfarbe übernehmen","background_follow_brightness":"Hintergrund-Lichthelligkeit übernehmen","condition":"Bedingung","equals":"Gleich","rules":"Zustandsregeln","animation":"Animation","blink":"Blinken","spin":"Drehen","templates":"Vorlagen","save_template":"Als Vorlage speichern","edit_template":"Vorlage bearbeiten","link_template":"Vorlage verknüpfen","detach_template":"Vorlage ablösen","override_elements":"Elemente überschreiben","inherit_elements":"Elemente erben","back_button":"Zurück zum Button","transfer":"Import und Export","export_button":"Button exportieren","import_button":"Button importieren","import_roompilot":"RoomPilot importieren","export_template":"Vorlage exportieren","import_template":"Vorlage importieren","invalid_import":"Ungültiger Import","import_unresolved_template":"Verknüpfte Vorlage vor Import auflösen","migration_review":"Nicht zugeordnete RoomPilot-Felder prüfen","empty":"Leer","room":"Raum","heating":"Heizung","security":"Sicherheit","energy":"Energie","openings":"Öffnungen","value_entity":"Wert-Entität","text_entity":"Text-Entität","font_size":"Schriftgröße","both_plain":"Icon und Text ohne Hintergrund","other_entity":"Andere Entität","perform-action":"Aktion ausführen","call-service":"Dienst aufrufen","fire-dom-event":"DOM-Ereignis auslösen","service":"Dienst","action_entity":"Aktionsentität","cancel":"Abbrechen","confirm_action":"Bestätigen","no_entities":"Keine Entitäten","unlock":"Entriegeln","open_cover":"Öffnen","stop_cover":"Stopp","close_cover":"Schließen","previous_track":"Vorheriger Titel","play_pause":"Wiedergabe / Pause","next_track":"Nächster Titel","on":"Ein","off":"Aus","dialog_timeout":"Dialog-Timeout (Sekunden)","main_position":"Main-Icon positionieren","submenu":"Untermenü","alpha":"Alphabetisch","state":"Zustand","recent":"Zuletzt geändert","level":"Füllstand","nowplaying":"Aktuelle Wiedergabe","light_entity":"Einzelne Lichtentität","row_height":"Zeilenhöhe","gap":"Abstand","border":"Rahmen","search_elements":"Elemente suchen","align":"Ausrichtung","flex-start":"Links","center":"Mittig","flex-end":"Rechts","font_weight":"Schriftstärke","direction":"Richtung","horizontal":"Nebeneinander","vertical":"Untereinander","forward":"Vorwärts","reverse":"Rückwärts","thickness":"Stärke","graph_color":"Diagrammfarbe","show_value":"Wert anzeigen","fit":"Bildskalierung","contain":"Einpassen","fill":"Füllen","opacity":"Deckkraft","template_backup_notice":"Beim Verknüpfen bleibt eine wiederherstellbare Kopie des bisherigen Buttons erhalten. Lokale Namen, Bereiche, Entitäten und Lichtzuordnungen bleiben bestehen.","restore_backup":"Vorherigen Button wiederherstellen","inherit_confirm":"Lokale Überschreibungen verwerfen und Vorlage erben?","inherit_alarms":"Alarme erben","override_alarms":"Alarme überschreiben","inherited_elements_notice":"Diese Elemente werden geerbt. Zum lokalen Bearbeiten der Positionen und Einstellungen überschreiben.","inherited_alarms_notice":"Diese Alarme werden geerbt. Zum lokalen Bearbeiten überschreiben.","preview_grid":"Vorschauraster anzeigen","color_temperature":"Farbtemperatur","open_entity_list":"Entitätenliste öffnen","battery_limit":"Batterie-Warngrenze (%)","group_members":"Gruppenmitglieder","groups_expanded":"Gruppen standardmäßig aufklappen","at_least":"Mindestens","at_most":"Höchstens","inside":"Innerhalb des Bereichs","own_condition_hint":"Entität leer lassen, um die eigenen Zustände des Buttons oder Elements zu verwenden (numerische Werte werden gemittelt).","main_entity":"Main-Icon-Lichtentität","main_entities":"Main-Icon-Lichtentitäten","background_entities":"Hintergrund-Lichtentitäten","global_alarms":"Globale Alarme","center_x":"Horizontal zentrieren","center_y":"Vertikal zentrieren","center_both":"Mittig ausrichten","action_data":"Dienstdaten (JSON-Objekt)","action_target":"Dienstziel (JSON-Objekt)","transition":"Sanfter Übergang","button_settings":"Button-Einstellungen","position_tab":"Position","element_type":"Elementtyp","smart_home":"Smart Home","appearance":"Gestaltung","values_controls":"Werte und Steuerung","main_icon":"Main-Icon","select_main_icon":"Main-Icon auswählen","live_hidden":"Aktuell ausgeblendet","vacuum":"Saugroboter","fan":"Saugstufe","vac_fan":"Saugstufe","vac_start":"Starten","vac_pause":"Pausieren","vac_stop":"Stoppen","vac_return_to_base":"Zur Station","vac_locate":"Lokalisieren","vac_cleaning":"Reinigt","vac_returning":"Kehrt zurück","vac_docked":"An Station","vac_paused":"Pausiert","vac_idle":"Bereit","vac_error":"Fehler","confirm_mode":"Bestätigungsmodus","confirm_code":"Bestätigungscode","code":"Code","slide":"Schieben","slide_to_confirm":"Zum Bestätigen schieben","confirm_seconds":"Haltedauer (Sekunden)","add_submenu_entry":"Untermenü-Eintrag hinzufügen","submenu_entry":"Untermenü-Eintrag","label":"Bezeichnung","active_state":"Aktiver Zustand","hue":"Farbton","saturation":"Sättigung","show_brightness":"Helligkeitsregler anzeigen","show_color":"RGB-Farbauswahl anzeigen","show_hue":"Farbtonregler anzeigen","show_saturation":"Sättigungsregler anzeigen","show_color_temperature":"Farbtemperaturregler anzeigen","buttons":"Buttons","edit_button":"Button bearbeiten","button_preset":"Startvorlage wählen","add_button":"Button hinzufügen","back_to_buttons":"← Alle Buttons","add_element":"Element hinzufügen","inner_element_hint":"Füge ein Element innerhalb des Rasters dieses Buttons hinzu.","delete_button_confirm":"Diesen Button löschen?","grid_full":"Das Kartenraster ist voll. Verkleinere Buttons oder vergrößere das Raster.","inner_grid_full":"In diesem Button sind keine passenden Rasterzellen frei. Verkleinere oder verschiebe Elemente unter Position.","direct_position_hint":"Ziehe Elemente direkt in der Vorschau. Wähle ein Element, um es an der Ecke zu skalieren oder unten Koordinaten einzugeben.","position_element":"Element positionieren","select_element":"Element auswählen","auto_position_hint":"Automatische Position. Ziehen oder Koordinaten eingeben fixiert das Element an dieser Stelle.","decimals":"Nachkommastellen","advanced":"Erweiterte Einstellungen","image_url":"Bild-URL","position_options":"Platzierungsoptionen","element_general_hint":"Entität, Anzeige und Sichtbarkeit","element_design_hint":"Icon, Farbe, Schrift und Hintergrund","element_actions_hint":"Tippen, Doppeltippen und Halten","element_submenu_hint":"Zusätzliche Bedienelemente und Dialog","element_rules_hint":"Zustandsabhängige Darstellung","element_advanced_hint":"Attribute, Entitätsfilter und Werte","auto_room_hint":"Entitäten werden automatisch aus dem gewählten Raum ermittelt.","outer_layout":"Kartenlayout","rectangular":"Raster","honeycomb":"Wabenlayout (Honeycomb)","honeycomb_columns":"Wabenspalten","honeycomb_gap":"Wabenabstand (px)","honeycomb_shape":"Standard-Wabenform","honeycomb_hint":"Ziehe Buttons zwischen den Waben oder wähle einen Button und tippe auf eine freie Wabe. Bei belegten Waben werden die Plätze getauscht. Rechteckige Rasterpositionen bleiben erhalten.","oval":"Oval","climate":"Klimagerät / Heizung","layout_template":"Layout-Vorlage","two_columns":"2 Spalten","three_columns":"3 Spalten","mosaic":"Mosaik","free":"Freie Platzierung","apply_layout_template":"Layout anwenden","main_layout_hint":"Ziehe Hauptbuttons im Raster und ändere ihre Größe an der Ecke. Vorlagen ändern die Startpositionen; Rückgängig stellt die bisherigen Positionen wieder her.","area_proposal_hint":"Optional: Übernimm vorhandene Gerätearten aus dem Bereich. Ohne Vorschlag kannst du leer beginnen.","suggest_from_area":"Vorschlag aus Bereich","show_standard_slots":"Standardplätze anzeigen","honeycomb_cell":"Wabe","default_button_shape":"Standardform der Hauptbuttons","button_shape":"Form dieses Hauptbuttons","button_shape_hint":"Standard übernimmt die Form der Karte. Eine eigene Form gilt nur für diesen Hauptbutton.","honeycomb_shape_hint":"Die Wabenform wird separat vom Rechteckraster gespeichert. Standard übernimmt die Wabenform der Karte.","auto_other_area":"Automatisch (anderer Bereich)","no_area":"Kein Bereich","layout_preview_pending":"Entwurf – Verschieben, Größe und Layout werden erst mit Anwenden gespeichert.","layout_preview_current":"Layout bearbeiten – Änderungen erst mit Anwenden übernehmen.","reorder":"Reihenfolge verschieben","edit_element":"Element bearbeiten","sort_order_hint":"Am Griff ziehen. Die Reihenfolge beeinflusst automatische Platzierung; feste Positionen änderst du in der Vorschau.","default_scaling":"Standard-Skalierung","button_scaling":"Skalierung dieses Buttons","override_dialog_timeout":"Eigenen Dialog-Timeout verwenden","button_light_override_hint":"Ein/Aus verwendet die Lichtzuordnung des Hauptbuttons. Für eine andere Auswahl verwende Manuell.","main_entity_section":"Hauptentität","min_viewport_width":"Mindest-Bildschirmbreite (px, 0 = immer)","element_radius":"Element-Rundung (%)","icon_size":"Icon-Größe (px)","row_aspect_ratio":"Zeilen-Seitenverhältnis (Breite / Höhe, 0 = feste Höhe)","custom_event_data":"Custom-Event-Daten (JSON)","layout_discard_confirm":"Nicht angewendete Layoutänderungen verwerfen?","default_shape_scope_hint":"Die Standardform gilt für Hauptbuttons ohne eigene Form. Individuelle Formen stellst du im jeweiligen Button unter Design ein.","reset_button_shapes":"Alle Buttons auf Standardform zurücksetzen","inherit_button_size":"Standardgröße übernehmen","default_honeycomb_size":"Standardgröße der Waben (%)","button_honeycomb_size":"Größe ausgewählte Wabe (%)","honeycomb_size_hint":"Waben können innerhalb ihres Platzes von 50 bis 100 % skaliert werden. Weniger Wabenspalten ergeben größere Plätze. Am Griff ziehen, um eine Wabe zu skalieren.","main_size_layout_hint":"Die Größe dieses Buttons änderst du im Hauptbutton-Layout am Ziehgriff oder in den Größenfeldern.","default_button_width":"Standardbreite (Rasterzellen)","default_button_height":"Standardhöhe (Rasterzellen)","selected_button_size":"Größe ausgewählter Button","standard_button_size":"Standardgröße der Buttons","compact_width":"Breite (px oder %)","compact_height":"Höhe (px oder %)","compact_local_width":"Individuelle Breite (px oder %)","compact_local_height":"Individuelle Höhe (px oder %)","compact_size_hint":"Leer = automatisch. Prozentwerte beziehen sich auf die Kartenbreite. Eine feste Spaltenzahl hat Vorrang: Zu große Buttons werden passend verkleinert. Waben bleiben versetzt.","invalid_size":"Positive Größe in px oder % eingeben, oder leer lassen.","enable_compact_layout":"Kompakte automatische Anordnung verwenden","legacy_grid_settings":"Bisheriges Raster (optional)","buttons_per_row":"Buttons nebeneinander","columns_from_preset":"Durch Layout-Vorlage festgelegt","honeycomb_big_center":"Honeycomb Big Center","manual_placement_hint":"Ziehe Buttons frei. Mit Fangfunktion rasten Waben an vorbereiteten Plätzen ein; bei anderen Formen helfen Kanten- und Mittellinien sowie ein Fangraster. Ohne Fangfunktion sind auch Überlappungen möglich.","reset_manual_positions":"Automatische Positionen wiederherstellen","set_big_center":"Als große Mitte verwenden","inner_grid_settings":"Innenraster – erweiterte Einstellungen","snap_enabled":"Fangfunktion und Hilfslinien","snap_grid":"Fangraster (px, 0 = nur Nachbarn)","snap_empty_slot":"Freier Wabenplatz","reset_selected_position":"Standardposition übernehmen","reset_standard_layout":"Alle Buttons auf Standard zurücksetzen","preview_elements":"Normale Icons und Elemente anzeigen","preview_alarms":"Alarme anzeigen","preview_hidden":"Bedingt ausgeblendete Elemente anzeigen","preview_solo":"Nur ausgewähltes Element bearbeiten","reset_alarm_layer":"Alarm auf oberste Ebene zurücksetzen","edit_alarm_position":"Position im visuellen Editor bearbeiten","alarm_position_preview_hint":"Alarmposition und Ebene werden direkt in der Vorschau eingestellt.","select_overlapping_button":"Button auswählen (auch überlagerte)","enable_half_honeycomb":"Halbe Waben aktivieren","add_half_honeycomb":"Halbe Wabe hinzufügen","half_honeycomb":"Halbe Wabe","outer_preview_mode":"Vorschau der Buttons","all":"Alle Buttons","live":"Live-Zustand","selected":"Nur ausgewählter Button","time_since":"Zeit seit Zeitstempel (Minuten)","icon_from_entity":"Icon der Entität verwenden","entity_text_hint":"Text unterstützt {sensor.name|attribut} und {sensor.name|elapsed:last_changed}.","additional_conditions":"Zusätzliche Bedingungen (UND)","reset_selected_layout":"Ausgewählten Button auf Standard zurücksetzen","reset_layout_hint":"Standard verwenden setzt die äußere Anordnung aller Buttons zurück: Form, Größe, Position, Rundung, Rahmen, Skalierung und Halb-Waben. Inhalte, Entitäten, Aktionen und Alarme bleiben erhalten.","honeycomb_cell_kind":"Wabenart – voll oder halbe Randwabe","full":"Volle Wabe","use_standard_layout":"Standard verwenden","inherit_shape_only":"Nur Standardform übernehmen","alarm_text_mode":"Alarminhalt","alarm_value_hint":"Zeigt den aktuellen Zustand bzw. das gewählte Attribut an. Leere Einheit = automatisch, leere Nachkommastellen = automatisch.","alarm_text_hint":"Platzhalter: {value} aktueller Wert, {name} Entitätsname, {limit} Grenzwert.","overall_layout":"Gesamtes Layout","selected_button_settings":"Ausgewählter Button","advanced_layout":"Erweiterte Layout-Einstellungen","magnet_settings":"Magnetraster","touch_drag":"Touch-Verschieben aktivieren","inner_preview_mode":"Vorschau","single":"Einzelner Button","entire_card":"Gesamte Karte","visual_editor":"Visueller Editor","button_advanced":"Erweiterte Einstellungen","replace_area_confirm":"Vorhandene Elemente und ihre Einstellungen durch einen neuen Bereichsvorschlag ersetzen? Name, Position und Alarme bleiben erhalten.","support_heading":"FlexButton unterstützen","support_description":"FlexButton ist ein kostenloses Open-Source-Projekt. Wenn dir die Karte gefällt, freue ich mich über einen Kaffee oder einen Stern auf GitHub.","support_github":"GitHub","light_settings":"Licht","light_on_animation":"Licht-an-Animation","main_opacity_percent":"Icon-Deckkraft (%)","background_opacity_percent":"Hintergrund-Deckkraft (%)","bold":"Fett","style":"Style","diamond":"Diamond","bento":"Bento","staggered":"Versetztes Raster","hub":"Hub","orbit":"Orbit","arc":"Bogen","capsule":"Kapseln","radial":"Radial","design_presets":"Design-Vorlagen","design_style":"Stil","design_theme":"Theme","glass":"Glas / Milchglas","shadow":"Weiche Schatten","gradient":"Farbverlauf","accent":"Akzentrahmen","ios":"iOS","minimal":"Minimal","neon":"Neon","dark":"Dunkel","warm":"Warm","design_blur":"Unschärfe (px)","design_shadow":"Schatten (px)","gradient_start":"Startfarbe","gradient_end":"Endfarbe","gradient_angle":"Winkel (°)","design_accent":"Akzentfarbe","ghost_preview":"Zielvorschau beim Ziehen","reload_notice":"FlexButton wurde aktualisiert. Bitte Oberfläche neu laden.","reload_now":"Neu laden","octagon":"Achteck","chevron":"Chevron","octagon_position":"Octagon-Position","responsive_profiles":"Responsive Profile","dynamic_buttons":"Dynamische Buttons","dynamic_elements":"Dynamische Elemente","state_layouts":"Zustandslayouts","diagnostics":"Diagnose","batch_tools":"Mehrfachbearbeitung","dial":"Drehregler","vertical_slider":"Vertikaler Regler","sparkline":"Verlaufsdiagramm","mode_selector":"Modusauswahl","countdown":"Countdown","aggregate":"Berechnung","history_hours":"Verlauf in Stunden","same_size":"Gleiche Größe","align_horizontal":"Horizontal ausrichten","align_vertical":"Vertikal ausrichten","copy_style":"Stil kopieren","move_left":"Nach links","move_right":"Nach rechts","move_up":"Nach oben","move_down":"Nach unten","build":"Geladener Build","refresh":"Aktualisieren","sum":"Summe","start":"Start","pause":"Pause","haptic_feedback":"Haptisches Feedback","haptic_intensity":"Intensität","medium":"Mittel","strong":"Stark","control":"Bedienelement","page_cycle":"Automatischer Seitenwechsel","page_interval":"Intervall (Sekunden)","page_indicator":"Seitenanzeige","page_navigation":"Manuelle Navigation","add_page":"Seite hinzufügen","page_settings":"Seiteneinstellungen","previous_page":"Vorherige Seite","next_page":"Nächste Seite","render_time":"Renderzeit","collisions":"Kollisionen","distribute_horizontal":"Horizontal verteilen","distribute_vertical":"Vertikal verteilen","min_width":"Mindestbreite","max_width":"Maximalbreite","orientation":"Ausrichtung","portrait":"Hochformat","landscape":"Querformat","any":"Beliebig","device_preview":"Gerätevorschau","domain":"Entitätstyp","group_by":"Gruppieren nach","exclude_unavailable":"Nicht verfügbare ausschließen","copy_elements":"Elemente übernehmen","paste_style":"Stil einfügen","copy":"Kopieren","paste":"Einfügen","show_min_max":"Minimum und Maximum","thresholds":"Grenzwerte","performance":"Performance","low_performance_mode":"Ressourcensparmodus","frame":"Alarmrahmen","frame_icon":"Rahmen + Icon","frame_text":"Rahmen + Text","frame_text_icon":"Rahmen + Text + Icon","frame_color":"Rahmenfarbe","frame_width":"Rahmenstärke (px)","frame_duration":"Umlaufdauer (s)","frame_length":"Segmentlänge (%)","frame_glow":"Leuchteffekt","frame_animated":"Animierter Rahmen","dynamic_query_hint":"Wähle die gewünschten Filter. Leere Filter gelten für alle Werte. Die passenden Entitäten erzeugen automatisch Buttons oder Elemente.","dynamic_filters":"Entitäten auswählen","dynamic_appearance":"Darstellung und Reihenfolge","dynamic_results":"Passende Entitäten","dynamic_edit_hint":"Doppeltippen: dynamische Regel bearbeiten","auto_domain":"Entitätsdomains (z. B. binary_sensor)","auto_device_class":"Geräteklassen (z. B. door, window)","auto_icon_hint":"Kommagetrennte Filter. Ohne Filter werden gespeicherte Entitäten als Kategorie-Vorlage verwendet; ohne Vorlage keine automatische Auswahl.","card_popup":"Karten-Popup","card_popup_error":"Karte konnte nicht geladen werden","card_type":"Kartentyp","card_search":"Karte suchen","card_editor_unavailable":"Kein visueller Editor verfügbar. Konfiguration unten bearbeiten.","card_config_json":"Kartenkonfiguration (JSON)","show_close_button":"Schließen-Kreuz anzeigen","close_on_outside":"Außerhalb tippen zum Schließen","close_on_escape":"Escape zum Schließen","dim_background":"Hintergrund abdunkeln","popup_transparent":"Transparenter Hintergrund","popup_width":"Breite (px, 0 = auto)","popup_height":"Höhe (px, 0 = auto)","popup_max_width":"Maximale Breite (px)","popup_max_height":"Maximale Höhe (px)","popup_padding":"Innenabstand (px)","popup_radius":"Eckenradius (px)","popup_blur":"Hintergrundunschärfe (px)","popup_animation":"Popup-Animation","fade":"Einblenden","scale":"Vergrößern","fullscreen":"Vollbild","edit":"Bearbeiten","dialog_inherit_design":"Design in Dialogen und Pop-ups übernehmen","full_light_slider":"Lichtslider auf Button-Fläche","slider_gradient":"Farbverlauf","slider_track":"Reglerspur anzeigen","slider_tap_toggle":"Tippen schaltet Licht","bottom-top":"Unten → oben","top-bottom":"Oben → unten","left-right":"Links → rechts","right-left":"Rechts → links"},"en":{"prototype":"Development prototype","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Follow light brightness","follow_color":"Follow light color","donate":"Support FlexButton","unplaced":"Not enough grid space","undo":"Undo","redo":"Redo","add":"Add","duplicate":"Duplicate","delete":"Delete","outer_grid":"Outer grid","inner_grid":"Inner grid","layout":"Layout & position","general":"General","elements":"Elements","element_settings":"Element settings","preview":"Preview","cols":"Columns","rows":"Rows","x":"Column","y":"Row","w":"Width","h":"Height","layer":"Layer","position_mode":"Placement","fixed":"Fixed","auto":"Automatic","occupied":"Occupied","overlap":"Overlaps","outside":"Outside","shape":"Shape","light_entities":"Light entities","text":"Text","entity":"Entity","attribute":"Attribute","unit":"Unit","up":"Up","down":"Down","square":"Square","rounded_square":"Rounded square","hexagon":"Hexagon","rounded_hexagon":"Rounded hexagon","circle":"Circle","rectangle":"Rectangle","rounded_rectangle":"Rounded rectangle","sensor":"Sensor","light":"Light","temperature":"Temperature","humidity":"Humidity","co2":"CO₂","window":"Window","door":"Door","lock":"Lock","switch":"Switch","cover":"Cover","battery":"Battery","offline":"Offline","media":"Media","presence":"Presence","power":"On/Off","line":"Line","progress":"Progress","ring":"Ring","image":"Image","spacer":"Spacer","brightness":"Brightness","color":"Color","area":"Area","entities":"Entities","source":"Source","manual":"Manual","include":"Additional entities","exclude":"Exclude entities","visibility":"Visibility","always":"Always","active":"When active","hidden":"Hidden","display":"Display","both":"Icon and text","text_plain":"Plain text","text_mode":"Text mode","average":"Average","value":"Value","count":"Count","active_count":"Active count","inactive_count":"Inactive count","custom":"Custom","confirm":"Confirm group action","confirm_on":"Turn selected devices on?","confirm_off":"Turn selected devices off?","close":"Close","min":"Minimum","max":"Maximum","actions":"Actions","tap":"Tap","double_tap":"Double tap","hold":"Hold","inherit":"Inherit parent button action","none":"None","more-info":"More info","toggle":"Toggle","navigate":"Navigate","dialog":"Dialog","url":"URL","navigation_path":"Navigation path","url_path":"URL","alarms":"Alarms","trigger":"Trigger","target":"Target","main":"Main icon","card":"Card Popup","element":"Element","element_id":"Element ID","show":"Show","icon_big":"Large icon","card_icon":"Surface + icon","card_text":"Surface + text","card_text_icon":"Surface + text + icon","text_icon":"Text + icon","effect":"Effect","static":"Static","pulse":"Pulse","above":"Above","below":"Below","true":"True","false":"False","from":"From","to":"To","priority":"Priority","card_settings":"Card settings","responsive":"Responsive grid","hide_mode":"Hidden buttons","preserve":"Keep place","reflow":"Reflow","min_column_width":"Minimum column width","background":"Background","design":"Design","scaling":"Scaling","proportional":"Proportional","radius":"Corner radius","main_color":"Main icon color","main_opacity":"Main icon opacity","background_color":"Background color","background_opacity":"Background opacity","background_entity":"Background entity","background_follow_color":"Follow background light color","background_follow_brightness":"Follow background light brightness","condition":"Condition","equals":"Equals","rules":"State rules","animation":"Animation","blink":"Blink","spin":"Spin","templates":"Templates","save_template":"Save as template","edit_template":"Edit template","link_template":"Link template","detach_template":"Detach template","override_elements":"Override elements","inherit_elements":"Inherit elements","back_button":"Back to button","transfer":"Import and export","export_button":"Export button","import_button":"Import button","import_roompilot":"Import RoomPilot","export_template":"Export template","import_template":"Import template","invalid_import":"Invalid import","import_unresolved_template":"Resolve linked template before import","migration_review":"Review unmapped RoomPilot fields","empty":"Empty","room":"Room","heating":"Heating","security":"Security","energy":"Energy","openings":"Openings","value_entity":"Value entity","text_entity":"Text entity","font_size":"Font size","both_plain":"Icon and text without background","other_entity":"Other entity","perform-action":"Perform action","call-service":"Call service","fire-dom-event":"Fire DOM event","service":"Service","action_entity":"Action entity","cancel":"Cancel","confirm_action":"Confirm","no_entities":"No entities","unlock":"Unlock","open_cover":"Open","stop_cover":"Stop","close_cover":"Close","previous_track":"Previous track","play_pause":"Play / pause","next_track":"Next track","on":"On","off":"Off","dialog_timeout":"Dialog timeout (seconds)","main_position":"Position main icon","submenu":"Submenu","alpha":"Alphabetical","state":"State","recent":"Most recent","level":"Level","nowplaying":"Now playing","light_entity":"Single light entity","row_height":"Row height","gap":"Gap","border":"Border","search_elements":"Search elements","align":"Alignment","flex-start":"Left","center":"Center","flex-end":"Right","font_weight":"Font weight","direction":"Direction","horizontal":"Side by side","vertical":"Stacked","forward":"Forward","reverse":"Reverse","thickness":"Thickness","graph_color":"Graph color","show_value":"Show value","fit":"Image fit","contain":"Contain","fill":"Fill","opacity":"Opacity","template_backup_notice":"Linking preserves a restorable copy of the previous button. Local name, area, entity and light assignments remain.","restore_backup":"Restore previous button","inherit_confirm":"Discard local overrides and inherit the template?","inherit_alarms":"Inherit alarms","override_alarms":"Override alarms","inherited_elements_notice":"These elements are inherited. Override to edit their positions and settings locally.","inherited_alarms_notice":"These alarms are inherited. Override to edit locally.","preview_grid":"Show preview grid","color_temperature":"Color temperature","open_entity_list":"Open entity list","battery_limit":"Low battery threshold (%)","group_members":"Group members","groups_expanded":"Expand groups by default","at_least":"At least","at_most":"At most","inside":"Inside range","own_condition_hint":"Leave the entity empty to use this button or element's own states (numeric values are averaged).","main_entity":"Main icon light entity","main_entities":"Main icon light entities","background_entities":"Background light entities","global_alarms":"Global alarms","center_x":"Center horizontally","center_y":"Center vertically","center_both":"Center both","action_data":"Service data (JSON object)","action_target":"Service target (JSON object)","transition":"Smooth transition","button_settings":"Button settings","position_tab":"Position","element_type":"Element type","smart_home":"Smart home","appearance":"Appearance","values_controls":"Values and controls","main_icon":"Main icon","select_main_icon":"Select main icon","live_hidden":"Currently hidden","vacuum":"Robot vacuum","fan":"Fan speed","vac_fan":"Fan speed","vac_start":"Start","vac_pause":"Pause","vac_stop":"Stop","vac_return_to_base":"Return to dock","vac_locate":"Locate","vac_cleaning":"Cleaning","vac_returning":"Returning","vac_docked":"Docked","vac_paused":"Paused","vac_idle":"Idle","vac_error":"Error","confirm_mode":"Confirmation mode","confirm_code":"Confirmation code","code":"Code","slide":"Slide","slide_to_confirm":"Slide to confirm","confirm_seconds":"Hold duration (seconds)","add_submenu_entry":"Add submenu entry","submenu_entry":"Submenu entry","label":"Label","active_state":"Active state","hue":"Hue","saturation":"Saturation","show_brightness":"Show brightness control","show_color":"Show RGB color picker","show_hue":"Show hue slider","show_saturation":"Show saturation slider","show_color_temperature":"Show color temperature control","buttons":"Buttons","edit_button":"Edit button","button_preset":"Start with a preset","add_button":"Add button","back_to_buttons":"← All buttons","add_element":"Add element","inner_element_hint":"Add an element inside this button’s grid.","delete_button_confirm":"Delete this button?","grid_full":"The card grid has no space left. Reduce button sizes or increase the grid.","inner_grid_full":"No free cells in this button. Open Position to resize or rearrange the elements.","direct_position_hint":"Drag elements directly on the preview. Select one to resize at the corner or enter coordinates below.","position_element":"Element to position","select_element":"Select an element","auto_position_hint":"Automatic position. Moving it or entering coordinates fixes it at that location.","decimals":"Decimal places","advanced":"Advanced settings","image_url":"Image URL","position_options":"Placement options","element_general_hint":"Entity, display and visibility","element_design_hint":"Icon, color, font and background","element_actions_hint":"Tap, double tap and hold","element_submenu_hint":"Additional controls and dialog","element_rules_hint":"State-dependent appearance","element_advanced_hint":"Attributes, entity filters and values","auto_room_hint":"Entities are discovered automatically from the selected room.","outer_layout":"Card layout","rectangular":"Grid","honeycomb":"Honeycomb","honeycomb_columns":"Honeycomb columns","honeycomb_gap":"Honeycomb gap (px)","honeycomb_shape":"Default honeycomb shape","honeycomb_hint":"Drag buttons between honeycomb cells, or select a button and tap an empty cell. Dropping on an occupied cell swaps positions. Rectangular coordinates are retained.","oval":"Oval","climate":"Climate / heating","layout_template":"Layout template","two_columns":"2 columns","three_columns":"3 columns","mosaic":"Mosaic","free":"Free placement","apply_layout_template":"Apply layout","main_layout_hint":"Drag main buttons and resize at the corner. Templates set initial positions; undo restores previous positions.","area_proposal_hint":"Optional: add detected device types from the area. Skip to start empty.","suggest_from_area":"Suggest from area","show_standard_slots":"Show standard positions","honeycomb_cell":"Regular honeycomb cell","default_button_shape":"Default main-button shape","button_shape":"This main-button shape","button_shape_hint":"Default inherits the card shape. An override applies to this button only.","honeycomb_shape_hint":"Honeycomb shape is independent of the rectangular grid. Default inherits the card's honeycomb shape.","auto_other_area":"Automatic (different area)","no_area":"No area","layout_preview_pending":"Draft – placement, size and layout are saved only with Apply.","layout_preview_current":"Edit layout – use Apply to save changes.","reorder":"Reorder","edit_element":"Edit element","sort_order_hint":"Drag the handle. Order affects automatic placement; change fixed positions in the preview.","default_scaling":"Default scaling","button_scaling":"This button's scaling","override_dialog_timeout":"Override dialog timeout","button_light_override_hint":"Power uses the main button's light selection. Choose Manual for another selection.","main_entity_section":"Main entity","min_viewport_width":"Minimum screen width (px, 0 = always)","element_radius":"Element corner radius (%)","icon_size":"Icon size (px)","row_aspect_ratio":"Row aspect ratio (width / height, 0 = fixed height)","custom_event_data":"Custom event data (JSON)","layout_discard_confirm":"Discard unapplied layout changes?","default_shape_scope_hint":"The default applies to buttons without an override. Set individual shapes in each button's Design.","reset_button_shapes":"Reset all buttons to default shape","inherit_button_size":"Use default size","default_honeycomb_size":"Default honeycomb size (%)","button_honeycomb_size":"Selected honeycomb size (%)","honeycomb_size_hint":"Cells scale from 50 to 100% within their slot. Reduce columns for larger slots. Drag the handle to resize one cell.","main_size_layout_hint":"Resize this button in the main layout using its handle or size fields.","default_button_width":"Default width (grid cells)","default_button_height":"Default height (grid cells)","selected_button_size":"Selected button size","standard_button_size":"Default button size","compact_width":"Width (px or %)","compact_height":"Height (px or %)","compact_local_width":"Individual width (px or %)","compact_local_height":"Individual height (px or %)","compact_size_hint":"Blank = automatic. Percentages use card width. Fixed column counts take priority: oversized buttons shrink to fit. Honeycomb stays staggered.","invalid_size":"Enter a positive size in px or %, or leave blank.","enable_compact_layout":"Use compact automatic layout","legacy_grid_settings":"Legacy grid (optional)","buttons_per_row":"Buttons per row","columns_from_preset":"Set by layout preset","honeycomb_big_center":"Honeycomb Big Center","manual_placement_hint":"Drag buttons freely. Snap to prepared honeycomb slots or align other shapes using edge and center guides and a snap grid. Turn snapping off for unrestricted overlap.","reset_manual_positions":"Restore automatic positions","set_big_center":"Use as large center","inner_grid_settings":"Inner grid – advanced settings","snap_enabled":"Snap and alignment guides","snap_grid":"Snap grid (px, 0 = neighbors only)","snap_empty_slot":"Empty honeycomb slot","reset_selected_position":"Restore selected position","reset_standard_layout":"Reset all buttons to default layout","preview_elements":"Show normal icons and elements","preview_alarms":"Show alarms","preview_hidden":"Show conditionally hidden elements","preview_solo":"Edit selected element only","reset_alarm_layer":"Restore top alarm layer","edit_alarm_position":"Edit position in visual editor","alarm_position_preview_hint":"Set alarm position and layer directly in the preview.","select_overlapping_button":"Select button (including overlapping)","enable_half_honeycomb":"Enable half honeycomb cells","add_half_honeycomb":"Add half honeycomb cell","half_honeycomb":"Half honeycomb cell","outer_preview_mode":"Button preview","all":"All buttons","live":"Live state","selected":"Selected button only","time_since":"Time since timestamp (minutes)","icon_from_entity":"Use entity icon","entity_text_hint":"Text supports {sensor.name|attribute} and {sensor.name|elapsed:last_changed}.","additional_conditions":"Additional conditions (AND)","reset_selected_layout":"Reset selected button to defaults","reset_layout_hint":"Use standard resets the outer layout of all buttons: shape, size, position, radius, border, scaling and half-cell assignments. Contents, entities, actions and alarms remain.","honeycomb_cell_kind":"Cell type – full or half edge cell","full":"Full cell","use_standard_layout":"Use default layout","inherit_shape_only":"Inherit shape only","alarm_text_mode":"Alarm content","alarm_value_hint":"Shows the current state or selected attribute. Empty unit and decimals use automatic formatting.","alarm_text_hint":"Placeholders: {value} current value, {name} entity name, {limit} threshold.","overall_layout":"Overall layout","selected_button_settings":"Selected button","advanced_layout":"Advanced layout settings","magnet_settings":"Snapping","touch_drag":"Enable touch dragging","inner_preview_mode":"Preview","single":"Single button","entire_card":"Entire card","visual_editor":"Visual editor","button_advanced":"Advanced settings","replace_area_confirm":"Replace existing elements and their settings with a new area proposal? Name, position and alarms are retained.","support_heading":"Support FlexButton","support_description":"FlexButton is a free open-source project. If you enjoy it, consider a coffee or a star on GitHub.","support_github":"GitHub","light_settings":"Lighting","light_on_animation":"Light-on animation","main_opacity_percent":"Icon opacity (%)","background_opacity_percent":"Background opacity (%)","bold":"Bold","style":"Style","diamond":"Diamond","bento":"Bento","staggered":"Staggered","hub":"Hub","orbit":"Orbit","arc":"Arc","capsule":"Capsules","radial":"Radial","design_presets":"Design presets","design_style":"Style","design_theme":"Theme","glass":"Glass / frosted","shadow":"Soft shadows","gradient":"Gradient","accent":"Accent border","ios":"iOS","minimal":"Minimal","neon":"Neon","dark":"Dark","warm":"Warm","design_blur":"Blur (px)","design_shadow":"Shadow (px)","gradient_start":"Start color","gradient_end":"End color","gradient_angle":"Angle (°)","design_accent":"Accent color","ghost_preview":"Drag destination preview","reload_notice":"FlexButton has been updated. Reload the interface to use the new version.","reload_now":"Reload","octagon":"Octagon","chevron":"Chevron","octagon_position":"Octagon position","responsive_profiles":"Responsive profiles","dynamic_buttons":"Dynamic buttons","dynamic_elements":"Dynamic elements","state_layouts":"State layouts","diagnostics":"Diagnostics","batch_tools":"Batch editing","dial":"Dial","vertical_slider":"Vertical slider","sparkline":"History chart","mode_selector":"Mode selector","countdown":"Countdown","aggregate":"Aggregation","history_hours":"History hours","same_size":"Same size","align_horizontal":"Align horizontally","align_vertical":"Align vertically","copy_style":"Copy style","move_left":"Move left","move_right":"Move right","move_up":"Move up","move_down":"Move down","build":"Loaded build","refresh":"Refresh","sum":"Sum","start":"Start","pause":"Pause","haptic_feedback":"Haptic feedback","haptic_intensity":"Intensity","medium":"Medium","strong":"Strong","control":"Control","page_cycle":"Automatic page cycling","page_interval":"Interval (seconds)","page_indicator":"Page indicator","page_navigation":"Manual navigation","add_page":"Add page","page_settings":"Page settings","previous_page":"Previous page","next_page":"Next page","render_time":"Render time","collisions":"Collisions","distribute_horizontal":"Distribute horizontally","distribute_vertical":"Distribute vertically","min_width":"Minimum width","max_width":"Maximum width","orientation":"Orientation","portrait":"Portrait","landscape":"Landscape","any":"Any","device_preview":"Device preview","domain":"Entity domain","group_by":"Group by","exclude_unavailable":"Exclude unavailable","copy_elements":"Copy elements","paste_style":"Paste style","copy":"Copy","paste":"Paste","show_min_max":"Minimum and maximum","thresholds":"Thresholds","performance":"Performance","low_performance_mode":"Low performance mode","frame":"Alarm frame","frame_icon":"Frame + icon","frame_text":"Frame + text","frame_text_icon":"Frame + text + icon","frame_color":"Frame color","frame_width":"Frame width (px)","frame_duration":"Lap duration (s)","frame_length":"Segment length (%)","frame_glow":"Glow","frame_animated":"Animated frame","dynamic_query_hint":"Choose filters. Empty filters match any value. Matching entities automatically create buttons or elements.","dynamic_filters":"Select entities","dynamic_appearance":"Appearance and order","dynamic_results":"Matching entities","dynamic_edit_hint":"Double tap: edit dynamic rule","auto_domain":"Entity domains (e.g. binary_sensor)","auto_device_class":"Device classes (e.g. door, window)","auto_icon_hint":"Comma-separated filters. Without filters, saved entities provide the category; without a seed, no automatic selection.","card_popup":"Card popup","card_popup_error":"Could not load card","card_type":"Card type","card_search":"Search cards","card_editor_unavailable":"Visual editor unavailable. Edit configuration below.","card_config_json":"Card configuration (JSON)","show_close_button":"Show close button","close_on_outside":"Close on outside click","close_on_escape":"Close on Escape","dim_background":"Dim background","popup_transparent":"Transparent background","popup_width":"Width (px, 0 = auto)","popup_height":"Height (px, 0 = auto)","popup_max_width":"Maximum width (px)","popup_max_height":"Maximum height (px)","popup_padding":"Padding (px)","popup_radius":"Corner radius (px)","popup_blur":"Backdrop blur (px)","popup_animation":"Popup animation","fade":"Fade","scale":"Scale","fullscreen":"Fullscreen","edit":"Edit","dialog_inherit_design":"Inherit design in dialogs and popups","full_light_slider":"Full-button light slider","slider_gradient":"Gradient","slider_track":"Show slider track","slider_tap_toggle":"Tap toggles light","bottom-top":"Bottom to top","top-bottom":"Top to bottom","left-right":"Left to right","right-left":"Right to left"},"es":{"prototype":"Prototipo de desarrollo","button":"Botón","name":"Nombre","icon":"Icono","follow_brightness":"Seguir brillo de luz","follow_color":"Seguir color de luz","donate":"Apoyar FlexButton","unplaced":"Espacio insuficiente","undo":"Deshacer","redo":"Rehacer","add":"Añadir","duplicate":"Duplicar","delete":"Eliminar","outer_grid":"Cuadrícula exterior","inner_grid":"Cuadrícula interior","layout":"Diseño y posición","general":"General","elements":"Elementos","element_settings":"Ajustes del elemento","preview":"Vista previa","cols":"Columnas","rows":"Filas","x":"Columna","y":"Fila","w":"Anchura","h":"Altura","layer":"Capa","position_mode":"Posición","fixed":"Fija","auto":"Automática","occupied":"Ocupadas","overlap":"Solapamientos","outside":"Fuera","shape":"Forma","light_entities":"Entidades de luz","text":"Texto","entity":"Entidad","attribute":"Atributo","unit":"Unidad","up":"Subir","down":"Bajar","square":"Cuadrado","rounded_square":"Cuadrado redondeado","hexagon":"Hexágono","rounded_hexagon":"Hexágono redondeado","circle":"Círculo","rectangle":"Rectángulo","rounded_rectangle":"Rectángulo redondeado","sensor":"Sensor","light":"Luz","temperature":"Temperatura","humidity":"Humedad","co2":"CO₂","window":"Ventana","door":"Puerta","lock":"Cerradura","switch":"Interruptor","cover":"Persiana","battery":"Batería","offline":"Sin conexión","media":"Multimedia","presence":"Presencia","power":"Encendido/apagado","line":"Línea","progress":"Progreso","ring":"Anillo","image":"Imagen","spacer":"Espaciador","brightness":"Brillo","color":"Color","area":"Área","entities":"Entidades","source":"Fuente","manual":"Manual","include":"Entidades adicionales","exclude":"Excluir entidades","visibility":"Visibilidad","always":"Siempre","active":"Cuando activo","hidden":"Oculto","display":"Visualización","both":"Icono y texto","text_plain":"Texto sin fondo","text_mode":"Modo de texto","average":"Promedio","value":"Valor","count":"Recuento","active_count":"Activos","inactive_count":"Inactivos","custom":"Personalizado","confirm":"Confirmar acción de grupo","confirm_on":"¿Encender dispositivos?","confirm_off":"¿Apagar dispositivos?","close":"Cerrar","min":"Mínimo","max":"Máximo","actions":"Acciones","tap":"Toque","double_tap":"Doble toque","hold":"Mantener","inherit":"Heredar acción del botón principal","none":"Ninguna","more-info":"Más información","toggle":"Alternar","navigate":"Navegar","dialog":"Diálogo","url":"URL","navigation_path":"Ruta de navegación","url_path":"URL","alarms":"Alarmas","trigger":"Disparador","target":"Objetivo","main":"Icono principal","card":"Abrir tarjeta","element":"Elemento","element_id":"ID de elemento","show":"Mostrar","icon_big":"Icono grande","card_icon":"Superficie + icono","card_text":"Superficie + texto","card_text_icon":"Superficie + texto + icono","text_icon":"Texto + icono","effect":"Efecto","static":"Estático","pulse":"Pulso","above":"Superior","below":"Inferior","true":"Verdadero","false":"Falso","from":"Desde","to":"Hasta","priority":"Prioridad","card_settings":"Ajustes de tarjeta","responsive":"Cuadrícula adaptable","hide_mode":"Botones ocultos","preserve":"Conservar espacio","reflow":"Reorganizar","min_column_width":"Anchura mínima de columna","background":"Fondo","design":"Diseño","scaling":"Escala","proportional":"Proporcional","radius":"Radio de esquinas","main_color":"Color del icono principal","main_opacity":"Opacidad del icono principal","background_color":"Color de fondo","background_opacity":"Opacidad de fondo","background_entity":"Entidad de fondo","background_follow_color":"Seguir color de luz de fondo","background_follow_brightness":"Seguir brillo de luz de fondo","condition":"Condición","equals":"Igual","rules":"Reglas de estado","animation":"Animación","blink":"Parpadeo","spin":"Giro","templates":"Plantillas","save_template":"Guardar como plantilla","edit_template":"Editar plantilla","link_template":"Vincular plantilla","detach_template":"Desvincular plantilla","override_elements":"Sobrescribir elementos","inherit_elements":"Heredar elementos","back_button":"Volver al botón","transfer":"Importar y exportar","export_button":"Exportar botón","import_button":"Importar botón","import_roompilot":"Importar RoomPilot","export_template":"Exportar plantilla","import_template":"Importar plantilla","invalid_import":"Importación inválida","import_unresolved_template":"Resolver plantilla vinculada antes de importar","migration_review":"Revisar campos RoomPilot sin convertir","empty":"Vacío","room":"Habitación","heating":"Calefacción","security":"Seguridad","energy":"Energía","openings":"Aberturas","value_entity":"Entidad de valor","text_entity":"Entidad de texto","font_size":"Tamaño de fuente","both_plain":"Icono y texto sin fondo","other_entity":"Otra entidad","perform-action":"Ejecutar acción","call-service":"Llamar servicio","fire-dom-event":"Emitir evento DOM","service":"Servicio","action_entity":"Entidad de acción","cancel":"Cancelar","confirm_action":"Confirmar","no_entities":"Sin entidades","unlock":"Desbloquear","open_cover":"Abrir","stop_cover":"Detener","close_cover":"Cerrar","previous_track":"Pista anterior","play_pause":"Reproducir / pausar","next_track":"Pista siguiente","on":"Encendido","off":"Apagado","dialog_timeout":"Tiempo de diálogo (segundos)","main_position":"Posicionar icono principal","submenu":"Submenú","alpha":"Alfabético","state":"Estado","recent":"Más reciente","level":"Nivel","nowplaying":"Reproduciendo","light_entity":"Entidad de luz individual","row_height":"Altura de fila","gap":"Separación","border":"Borde","search_elements":"Buscar elementos","align":"Alineación","flex-start":"Izquierda","center":"Centro","flex-end":"Derecha","font_weight":"Grosor de letra","direction":"Dirección","horizontal":"En horizontal","vertical":"En vertical","forward":"Adelante","reverse":"Inversa","thickness":"Grosor","graph_color":"Color de gráfico","show_value":"Mostrar valor","fit":"Ajuste de imagen","contain":"Contener","fill":"Rellenar","opacity":"Opacidad","template_backup_notice":"Al vincular se conserva una copia recuperable del botón anterior. Se mantienen el nombre, el área, las entidades y las luces locales.","restore_backup":"Restaurar botón anterior","inherit_confirm":"¿Descartar cambios locales y heredar la plantilla?","inherit_alarms":"Heredar alarmas","override_alarms":"Sobrescribir alarmas","inherited_elements_notice":"Estos elementos son heredados. Sobrescríbalos para editar posiciones y ajustes locales.","inherited_alarms_notice":"Estas alarmas son heredadas. Sobrescríbalas para editarlas localmente.","preview_grid":"Mostrar cuadrícula de vista previa","color_temperature":"Temperatura de color","open_entity_list":"Abrir lista de entidades","battery_limit":"Umbral de batería baja (%)","group_members":"Miembros del grupo","groups_expanded":"Expandir grupos por defecto","at_least":"Como mínimo","at_most":"Como máximo","inside":"Dentro del rango","own_condition_hint":"Deje la entidad vacía para usar los estados del botón o elemento (se promedian los valores numéricos).","main_entity":"Entidad de luz del icono principal","main_entities":"Entidades de luz del icono principal","background_entities":"Entidades de luz del fondo","global_alarms":"Alarmas globales","center_x":"Centrar horizontalmente","center_y":"Centrar verticalmente","center_both":"Centrar ambos","action_data":"Datos del servicio (objeto JSON)","action_target":"Destino del servicio (objeto JSON)","transition":"Transición suave","button_settings":"Ajustes de botón","position_tab":"Posición","element_type":"Tipo de elemento","smart_home":"Hogar inteligente","appearance":"Apariencia","values_controls":"Valores y controles","main_icon":"Icono principal","select_main_icon":"Seleccionar icono principal","live_hidden":"Oculto actualmente","vacuum":"Robot aspirador","fan":"Potencia","vac_fan":"Potencia","vac_start":"Iniciar","vac_pause":"Pausar","vac_stop":"Detener","vac_return_to_base":"Volver a la base","vac_locate":"Localizar","vac_cleaning":"Limpiando","vac_returning":"Regresando","vac_docked":"En la base","vac_paused":"En pausa","vac_idle":"Inactivo","vac_error":"Error","confirm_mode":"Modo de confirmación","confirm_code":"Código de confirmación","code":"Código","slide":"Deslizar","slide_to_confirm":"Deslizar para confirmar","confirm_seconds":"Duración de pulsación (segundos)","add_submenu_entry":"Añadir entrada de submenú","submenu_entry":"Entrada de submenú","label":"Etiqueta","active_state":"Estado activo","hue":"Tono","saturation":"Saturación","show_brightness":"Mostrar control de brillo","show_color":"Mostrar selector RGB","show_hue":"Mostrar control de tono","show_saturation":"Mostrar control de saturación","show_color_temperature":"Mostrar control de temperatura de color","buttons":"Botones","edit_button":"Editar botón","button_preset":"Elegir plantilla inicial","add_button":"Añadir botón","back_to_buttons":"← Todos los botones","add_element":"Añadir elemento","inner_element_hint":"Añade un elemento dentro de la cuadrícula de este botón.","delete_button_confirm":"¿Eliminar este botón?","grid_full":"La cuadrícula está llena. Reduce el tamaño de los botones o amplía la cuadrícula.","inner_grid_full":"No hay celdas libres en este botón. Abre Posición para redimensionar o mover los elementos.","direct_position_hint":"Arrastra los elementos directamente en la vista previa. Selecciona uno para ajustar su tamaño o introducir coordenadas.","position_element":"Elemento que posicionar","select_element":"Seleccionar elemento","auto_position_hint":"Posición automática. Arrastrar o introducir coordenadas fija la posición.","decimals":"Decimales","advanced":"Ajustes avanzados","image_url":"URL de imagen","position_options":"Opciones de posición","element_general_hint":"Entidad, visualización y visibilidad","element_design_hint":"Icono, color, fuente y fondo","element_actions_hint":"Toque, doble toque y pulsación","element_submenu_hint":"Controles adicionales y diálogo","element_rules_hint":"Apariencia según estado","element_advanced_hint":"Atributos, filtros y valores","auto_room_hint":"Las entidades se detectan automáticamente en la habitación seleccionada.","outer_layout":"Diseño de tarjeta","rectangular":"Cuadrícula","honeycomb":"Panal","honeycomb_columns":"Columnas del panal","honeycomb_gap":"Separación del panal (px)","honeycomb_shape":"Forma predeterminada del panal","honeycomb_hint":"Arrastra los botones entre celdas o selecciona uno y toca una celda libre. Las celdas ocupadas intercambian posiciones. Se conservan las coordenadas rectangulares.","oval":"Óvalo","climate":"Climatización","layout_template":"Plantilla de diseño","two_columns":"2 columnas","three_columns":"3 columnas","mosaic":"Mosaico","free":"Posición libre","apply_layout_template":"Aplicar diseño","main_layout_hint":"Arrastra los botones y ajusta su tamaño por la esquina. Deshacer restaura las posiciones anteriores.","area_proposal_hint":"Opcional: añade los tipos de dispositivos detectados en el área. Puedes empezar sin elementos.","suggest_from_area":"Sugerir desde el área","show_standard_slots":"Mostrar posiciones estándar","honeycomb_cell":"Celda de panal regular","default_button_shape":"Forma predeterminada de botones","button_shape":"Forma de este botón","button_shape_hint":"La forma predeterminada hereda la tarjeta. La forma propia solo afecta a este botón.","honeycomb_shape_hint":"La forma del panal es independiente de la cuadrícula. Se hereda la forma del panal de la tarjeta.","auto_other_area":"Automático (otra área)","no_area":"Sin área","layout_preview_pending":"Borrador: aplica para guardar posiciones, tamaños y diseño.","layout_preview_current":"Editar diseño: aplica para guardar.","reorder":"Reordenar","edit_element":"Editar elemento","sort_order_hint":"Arrastra el asa. El orden afecta la colocación automática; cambia posiciones fijas en la vista previa.","default_scaling":"Escalado predeterminado","button_scaling":"Escalado de este botón","override_dialog_timeout":"Personalizar tiempo de diálogo","button_light_override_hint":"Encendido/apagado usa las luces del botón principal. Usa Manual para otra selección.","main_entity_section":"Entidad principal","min_viewport_width":"Ancho mínimo de pantalla (px, 0 = siempre)","element_radius":"Redondeo del elemento (%)","icon_size":"Tamaño del icono (px)","row_aspect_ratio":"Relación de aspecto de fila (0 = altura fija)","custom_event_data":"Datos de evento personalizado (JSON)","layout_discard_confirm":"¿Descartar cambios de diseño no aplicados?","default_shape_scope_hint":"La forma predeterminada se aplica a botones sin forma propia. Cambia la forma individual en Diseño.","reset_button_shapes":"Restablecer todas las formas","inherit_button_size":"Usar tamaño predeterminado","default_honeycomb_size":"Tamaño predeterminado del panal (%)","button_honeycomb_size":"Tamaño de celda seleccionada (%)","honeycomb_size_hint":"Escala entre 50 y 100 % dentro de la celda. Reduce columnas para celdas mayores. Arrastra el asa para cambiar una celda.","main_size_layout_hint":"Cambia el tamaño en el diseño principal con el asa o los campos.","default_button_width":"Anchura predeterminada (celdas)","default_button_height":"Altura predeterminada (celdas)","selected_button_size":"Tamaño del botón seleccionado","standard_button_size":"Tamaño predeterminado","compact_width":"Anchura (px o %)","compact_height":"Altura (px o %)","compact_local_width":"Anchura individual (px o %)","compact_local_height":"Altura individual (px o %)","compact_size_hint":"Vacío = automático. Los porcentajes usan el ancho de la tarjeta. El número fijo de columnas tiene prioridad. El panal permanece escalonado.","invalid_size":"Introduce un tamaño positivo en px o %, o deja vacío.","enable_compact_layout":"Usar disposición compacta automática","legacy_grid_settings":"Cuadrícula anterior (opcional)","buttons_per_row":"Botones por fila","columns_from_preset":"Definido por la plantilla","honeycomb_big_center":"Panal con centro grande","manual_placement_hint":"Arrastra libremente. Ajusta a celdas del panal o alinea bordes y centros mediante guías y cuadrícula. Desactiva el ajuste para superponer libremente.","reset_manual_positions":"Restaurar posiciones automáticas","set_big_center":"Usar como centro grande","inner_grid_settings":"Cuadrícula interior – ajustes avanzados","snap_enabled":"Ajuste y guías de alineación","snap_grid":"Cuadrícula (px, 0 = solo vecinos)","snap_empty_slot":"Celda libre","reset_selected_position":"Restaurar posición seleccionada","reset_standard_layout":"Restablecer todos los botones","preview_elements":"Mostrar iconos y elementos normales","preview_alarms":"Mostrar alarmas","preview_hidden":"Mostrar elementos ocultos por condición","preview_solo":"Editar solo el elemento seleccionado","reset_alarm_layer":"Restaurar capa superior de alarma","edit_alarm_position":"Editar posición visualmente","alarm_position_preview_hint":"Ajusta posición y capa en la vista previa.","select_overlapping_button":"Seleccionar botón (también superpuesto)","enable_half_honeycomb":"Activar medias celdas","add_half_honeycomb":"Añadir media celda","half_honeycomb":"Media celda","outer_preview_mode":"Vista previa de botones","all":"Todos los botones","live":"Estado en vivo","selected":"Solo botón seleccionado","time_since":"Tiempo desde la marca temporal (minutos)","icon_from_entity":"Usar icono de entidad","entity_text_hint":"El texto admite {sensor.name|attribute} y {sensor.name|elapsed:last_changed}.","additional_conditions":"Condiciones adicionales (Y)","reset_selected_layout":"Restablecer botón seleccionado","reset_layout_hint":"Usar estándar restablece forma, tamaño, posición, radio, borde, escala y medias celdas de todos los botones. Conserva contenidos, entidades, acciones y alarmas.","honeycomb_cell_kind":"Tipo de celda – completa o media","full":"Celda completa","use_standard_layout":"Usar diseño predeterminado","inherit_shape_only":"Heredar solo la forma","alarm_text_mode":"Contenido de alarma","alarm_value_hint":"Muestra el estado actual o atributo seleccionado. Unidad y decimales vacíos: formato automático.","alarm_text_hint":"Marcadores: {value} valor actual, {name} nombre, {limit} umbral.","overall_layout":"Diseño general","selected_button_settings":"Botón seleccionado","advanced_layout":"Opciones avanzadas","magnet_settings":"Ajuste magnético","touch_drag":"Activar arrastre táctil","inner_preview_mode":"Vista previa","single":"Botón individual","entire_card":"Tarjeta completa","visual_editor":"Editor visual","button_advanced":"Opciones avanzadas","replace_area_confirm":"¿Reemplazar los elementos existentes y sus ajustes? Se conservan el nombre, la posición y las alarmas.","support_heading":"Apoya FlexButton","support_description":"FlexButton es un proyecto gratuito de código abierto. Si te gusta, puedes invitarme a un café o dar una estrella en GitHub.","support_github":"GitHub","light_settings":"Iluminación","light_on_animation":"Animación al encender","main_opacity_percent":"Opacidad del icono (%)","background_opacity_percent":"Opacidad del fondo (%)","bold":"Negrita","style":"Estilo","diamond":"Rombo","bento":"Bento","staggered":"Cuadrícula escalonada","hub":"Centro","orbit":"Órbita","arc":"Arco","capsule":"Cápsulas","radial":"Radial","design_presets":"Diseños","design_style":"Estilo","design_theme":"Tema","glass":"Cristal","shadow":"Sombras suaves","gradient":"Degradado","accent":"Borde de acento","ios":"iOS","minimal":"Minimal","neon":"Neón","dark":"Oscuro","warm":"Cálido","design_blur":"Desenfoque (px)","design_shadow":"Sombra (px)","gradient_start":"Color inicial","gradient_end":"Color final","gradient_angle":"Ángulo (°)","design_accent":"Color de acento","ghost_preview":"Vista previa de destino","reload_notice":"FlexButton se ha actualizado. Recarga la interfaz.","reload_now":"Recargar","octagon":"Octágono","chevron":"Chevrón","octagon_position":"Posición en octágono","responsive_profiles":"Perfiles adaptables","dynamic_buttons":"Botones dinámicos","dynamic_elements":"Elementos dinámicos","state_layouts":"Diseños por estado","diagnostics":"Diagnóstico","batch_tools":"Edición múltiple","dial":"Dial","vertical_slider":"Control vertical","sparkline":"Gráfico histórico","mode_selector":"Selector de modo","countdown":"Cuenta atrás","aggregate":"Agregación","history_hours":"Horas de historial","same_size":"Mismo tamaño","align_horizontal":"Alinear horizontalmente","align_vertical":"Alinear verticalmente","copy_style":"Copiar estilo","move_left":"Mover a la izquierda","move_right":"Mover a la derecha","move_up":"Mover arriba","move_down":"Mover abajo","build":"Compilación cargada","refresh":"Actualizar","sum":"Suma","start":"Iniciar","pause":"Pausar","haptic_feedback":"Respuesta háptica","haptic_intensity":"Intensidad","medium":"Media","strong":"Fuerte","control":"Control","page_cycle":"Rotación automática de páginas","page_interval":"Intervalo (segundos)","page_indicator":"Indicador de página","page_navigation":"Navegación manual","add_page":"Añadir página","page_settings":"Ajustes de página","previous_page":"Página anterior","next_page":"Página siguiente","render_time":"Tiempo de renderizado","collisions":"Colisiones","distribute_horizontal":"Distribuir horizontalmente","distribute_vertical":"Distribuir verticalmente","min_width":"Ancho mínimo","max_width":"Ancho máximo","orientation":"Orientación","portrait":"Vertical","landscape":"Horizontal","any":"Cualquiera","device_preview":"Vista previa del dispositivo","domain":"Dominio de entidad","group_by":"Agrupar por","exclude_unavailable":"Excluir no disponibles","copy_elements":"Copiar elementos","paste_style":"Pegar estilo","copy":"Copiar","paste":"Pegar","show_min_max":"Mínimo y máximo","thresholds":"Umbrales","performance":"Rendimiento","low_performance_mode":"Modo de bajo consumo","frame":"Marco de alarma","frame_icon":"Marco + icono","frame_text":"Marco + texto","frame_text_icon":"Marco + texto + icono","frame_color":"Color del marco","frame_width":"Grosor del marco (px)","frame_duration":"Duración de vuelta (s)","frame_length":"Longitud del segmento (%)","frame_glow":"Resplandor","frame_animated":"Marco animado","dynamic_query_hint":"Selecciona los filtros. Los filtros vacíos coinciden con todos los valores. Las entidades coincidentes crean botones o elementos.","dynamic_filters":"Seleccionar entidades","dynamic_appearance":"Aspecto y orden","dynamic_results":"Entidades coincidentes","dynamic_edit_hint":"Doble toque: editar regla dinámica","auto_domain":"Dominios de entidad (p. ej. binary_sensor)","auto_device_class":"Clases de dispositivo (p. ej. door, window)","auto_icon_hint":"Filtros separados por comas. Sin filtros se usa la categoría de entidades guardadas; sin ejemplo no hay selección automática.","card_popup":"Ventana de tarjeta","card_popup_error":"No se pudo cargar la tarjeta","card_type":"Tipo de tarjeta","card_search":"Buscar tarjetas","card_editor_unavailable":"Editor visual no disponible. Editar abajo.","card_config_json":"Configuración (JSON)","show_close_button":"Mostrar botón de cierre","close_on_outside":"Cerrar al pulsar fuera","close_on_escape":"Cerrar con Escape","dim_background":"Oscurecer fondo","popup_transparent":"Fondo transparente","popup_width":"Ancho (px, 0 = auto)","popup_height":"Alto (px, 0 = auto)","popup_max_width":"Ancho máximo (px)","popup_max_height":"Altura máxima (px)","popup_padding":"Relleno (px)","popup_radius":"Radio (px)","popup_blur":"Desenfoque (px)","popup_animation":"Animación","fade":"Fundido","scale":"Escalar","fullscreen":"Pantalla completa","edit":"Editar","dialog_inherit_design":"Heredar diseño en diálogos y ventanas","full_light_slider":"Deslizador de luz en todo el botón","slider_gradient":"Degradado","slider_track":"Mostrar pista","slider_tap_toggle":"Pulsar enciende o apaga","bottom-top":"De abajo arriba","top-bottom":"De arriba abajo","left-right":"De izquierda a derecha","right-left":"De derecha a izquierda"},"it":{"prototype":"Prototipo di sviluppo","button":"Pulsante","name":"Nome","icon":"Icona","follow_brightness":"Segui luminosità","follow_color":"Segui colore luce","donate":"Sostieni FlexButton","unplaced":"Spazio insufficiente","undo":"Annulla","redo":"Ripeti","add":"Aggiungi","duplicate":"Duplica","delete":"Elimina","outer_grid":"Griglia esterna","inner_grid":"Griglia interna","layout":"Disposizione e posizione","general":"Generale","elements":"Elementi","element_settings":"Impostazioni elemento","preview":"Anteprima","cols":"Colonne","rows":"Righe","x":"Colonna","y":"Riga","w":"Larghezza","h":"Altezza","layer":"Livello","position_mode":"Posizione","fixed":"Fissa","auto":"Automatica","occupied":"Occupate","overlap":"Sovrapposizioni","outside":"Fuori","shape":"Forma","light_entities":"Entità luce","text":"Testo","entity":"Entità","attribute":"Attributo","unit":"Unità","up":"Su","down":"Giù","square":"Quadrato","rounded_square":"Quadrato arrotondato","hexagon":"Esagono","rounded_hexagon":"Esagono arrotondato","circle":"Cerchio","rectangle":"Rettangolo","rounded_rectangle":"Rettangolo arrotondato","sensor":"Sensore","light":"Luce","temperature":"Temperatura","humidity":"Umidità","co2":"CO₂","window":"Finestra","door":"Porta","lock":"Serratura","switch":"Interruttore","cover":"Tapparella","battery":"Batteria","offline":"Offline","media":"Media","presence":"Presenza","power":"On/Off","line":"Linea","progress":"Progresso","ring":"Anello","image":"Immagine","spacer":"Spaziatore","brightness":"Luminosità","color":"Colore","area":"Area","entities":"Entità","source":"Fonte","manual":"Manuale","include":"Entità aggiuntive","exclude":"Escludi entità","visibility":"Visibilità","always":"Sempre","active":"Quando attivo","hidden":"Nascosto","display":"Visualizzazione","both":"Icona e testo","text_plain":"Testo senza sfondo","text_mode":"Modalità testo","average":"Media","value":"Valore","count":"Conteggio","active_count":"Attivi","inactive_count":"Inattivi","custom":"Personalizzato","confirm":"Conferma azione di gruppo","confirm_on":"Accendere i dispositivi?","confirm_off":"Spegnere i dispositivi?","close":"Chiudi","min":"Minimo","max":"Massimo","actions":"Azioni","tap":"Tocco","double_tap":"Doppio tocco","hold":"Pressione","inherit":"Eredita azione del pulsante principale","none":"Nessuna","more-info":"Più informazioni","toggle":"Commutare","navigate":"Naviga","dialog":"Dialogo","url":"URL","navigation_path":"Percorso di navigazione","url_path":"URL","alarms":"Allarmi","trigger":"Trigger","target":"Destinazione","main":"Icona principale","card":"Apri scheda","element":"Elemento","element_id":"ID elemento","show":"Mostra","icon_big":"Icona grande","card_icon":"Superficie + icona","card_text":"Superficie + testo","card_text_icon":"Superficie + testo + icona","text_icon":"Testo + icona","effect":"Effetto","static":"Statico","pulse":"Impulso","above":"Sopra","below":"Sotto","true":"Vero","false":"Falso","from":"Da","to":"A","priority":"Priorità","card_settings":"Impostazioni scheda","responsive":"Griglia adattiva","hide_mode":"Pulsanti nascosti","preserve":"Mantieni spazio","reflow":"Riorganizza","min_column_width":"Larghezza minima colonna","background":"Sfondo","design":"Aspetto","scaling":"Scala","proportional":"Proporzionale","radius":"Raggio angoli","main_color":"Colore icona principale","main_opacity":"Opacità icona principale","background_color":"Colore sfondo","background_opacity":"Opacità sfondo","background_entity":"Entità sfondo","background_follow_color":"Segui colore luce sfondo","background_follow_brightness":"Segui luminosità sfondo","condition":"Condizione","equals":"Uguale","rules":"Regole di stato","animation":"Animazione","blink":"Lampeggio","spin":"Rotazione","templates":"Modelli","save_template":"Salva come modello","edit_template":"Modifica modello","link_template":"Collega modello","detach_template":"Scollega modello","override_elements":"Sovrascrivi elementi","inherit_elements":"Eredita elementi","back_button":"Torna al pulsante","transfer":"Importa ed esporta","export_button":"Esporta pulsante","import_button":"Importa pulsante","import_roompilot":"Importa RoomPilot","export_template":"Esporta modello","import_template":"Importa modello","invalid_import":"Importazione non valida","import_unresolved_template":"Risolvi modello collegato prima di importare","migration_review":"Controlla campi RoomPilot non convertiti","empty":"Vuoto","room":"Stanza","heating":"Riscaldamento","security":"Sicurezza","energy":"Energia","openings":"Aperture","value_entity":"Entità valore","text_entity":"Entità testo","font_size":"Dimensione carattere","both_plain":"Icona e testo senza sfondo","other_entity":"Altra entità","perform-action":"Esegui azione","call-service":"Chiama servizio","fire-dom-event":"Emetti evento DOM","service":"Servizio","action_entity":"Entità azione","cancel":"Annulla","confirm_action":"Conferma","no_entities":"Nessuna entità","unlock":"Sblocca","open_cover":"Apri","stop_cover":"Ferma","close_cover":"Chiudi","previous_track":"Brano precedente","play_pause":"Riproduci / pausa","next_track":"Brano successivo","on":"Acceso","off":"Spento","dialog_timeout":"Timeout finestra (secondi)","main_position":"Posiziona icona principale","submenu":"Sottomenu","alpha":"Alfabetico","state":"Stato","recent":"Più recente","level":"Livello","nowplaying":"In riproduzione","light_entity":"Singola entità luce","row_height":"Altezza riga","gap":"Spaziatura","border":"Bordo","search_elements":"Cerca elementi","align":"Allineamento","flex-start":"Sinistra","center":"Centro","flex-end":"Destra","font_weight":"Spessore carattere","direction":"Direzione","horizontal":"Affiancati","vertical":"Impilati","forward":"Avanti","reverse":"Inversa","thickness":"Spessore","graph_color":"Colore grafico","show_value":"Mostra valore","fit":"Adattamento immagine","contain":"Contieni","fill":"Riempi","opacity":"Opacità","template_backup_notice":"Il collegamento conserva una copia ripristinabile del pulsante precedente. Nome, area, entità e luci locali restano invariati.","restore_backup":"Ripristina pulsante precedente","inherit_confirm":"Scartare le modifiche locali ed ereditare il modello?","inherit_alarms":"Eredita allarmi","override_alarms":"Sovrascrivi allarmi","inherited_elements_notice":"Questi elementi sono ereditati. Sovrascrivili per modificare posizioni e impostazioni locali.","inherited_alarms_notice":"Questi allarmi sono ereditati. Sovrascrivili per modificarli localmente.","preview_grid":"Mostra griglia di anteprima","color_temperature":"Temperatura colore","open_entity_list":"Apri elenco entità","battery_limit":"Soglia batteria scarica (%)","group_members":"Membri del gruppo","groups_expanded":"Espandi gruppi per impostazione predefinita","at_least":"Almeno","at_most":"Al massimo","inside":"Dentro l'intervallo","own_condition_hint":"Lascia vuota l'entità per usare gli stati del pulsante o elemento (media dei valori numerici).","main_entity":"Entità luce icona principale","main_entities":"Entità luci icona principale","background_entities":"Entità luci sfondo","global_alarms":"Allarmi globali","center_x":"Centra orizzontalmente","center_y":"Centra verticalmente","center_both":"Centra entrambi","action_data":"Dati servizio (oggetto JSON)","action_target":"Destinazione servizio (oggetto JSON)","transition":"Transizione fluida","button_settings":"Impostazioni pulsante","position_tab":"Posizione","element_type":"Tipo di elemento","smart_home":"Casa intelligente","appearance":"Aspetto","values_controls":"Valori e controlli","main_icon":"Icona principale","select_main_icon":"Seleziona icona principale","live_hidden":"Attualmente nascosto","vacuum":"Robot aspirapolvere","fan":"Potenza","vac_fan":"Potenza","vac_start":"Avvia","vac_pause":"Pausa","vac_stop":"Arresta","vac_return_to_base":"Torna alla base","vac_locate":"Localizza","vac_cleaning":"Pulizia","vac_returning":"Ritorno","vac_docked":"Alla base","vac_paused":"In pausa","vac_idle":"Inattivo","vac_error":"Errore","confirm_mode":"Modalità di conferma","confirm_code":"Codice di conferma","code":"Codice","slide":"Scorri","slide_to_confirm":"Scorri per confermare","confirm_seconds":"Durata pressione (secondi)","add_submenu_entry":"Aggiungi voce sottomenu","submenu_entry":"Voce sottomenu","label":"Etichetta","active_state":"Stato attivo","hue":"Tonalità","saturation":"Saturazione","show_brightness":"Mostra controllo luminosità","show_color":"Mostra selettore RGB","show_hue":"Mostra controllo tonalità","show_saturation":"Mostra controllo saturazione","show_color_temperature":"Mostra controllo temperatura colore","buttons":"Pulsanti","edit_button":"Modifica pulsante","button_preset":"Scegli modello iniziale","add_button":"Aggiungi pulsante","back_to_buttons":"← Tutti i pulsanti","add_element":"Aggiungi elemento","inner_element_hint":"Aggiungi un elemento nella griglia di questo pulsante.","delete_button_confirm":"Eliminare questo pulsante?","grid_full":"La griglia è piena. Riduci la dimensione dei pulsanti o amplia la griglia.","inner_grid_full":"Non ci sono celle libere nel pulsante. Apri Posizione per ridimensionare o spostare gli elementi.","direct_position_hint":"Trascina gli elementi direttamente nell'anteprima. Selezionane uno per ridimensionarlo o inserire le coordinate.","position_element":"Elemento da posizionare","select_element":"Seleziona elemento","auto_position_hint":"Posizione automatica. Trascinare o inserire coordinate fissa la posizione.","decimals":"Cifre decimali","advanced":"Impostazioni avanzate","image_url":"URL immagine","position_options":"Opzioni di posizione","element_general_hint":"Entità, visualizzazione e visibilità","element_design_hint":"Icona, colore, carattere e sfondo","element_actions_hint":"Tocco, doppio tocco e pressione","element_submenu_hint":"Controlli aggiuntivi e dialogo","element_rules_hint":"Aspetto in base allo stato","element_advanced_hint":"Attributi, filtri e valori","auto_room_hint":"Le entità vengono rilevate automaticamente dalla stanza selezionata.","outer_layout":"Layout scheda","rectangular":"Griglia","honeycomb":"Nido d'ape","honeycomb_columns":"Colonne del nido d'ape","honeycomb_gap":"Spazio tra celle (px)","honeycomb_shape":"Forma predefinita delle celle","honeycomb_hint":"Trascina i pulsanti tra le celle o selezionane uno e tocca una cella libera. Le celle occupate si scambiano. Le coordinate rettangolari restano salvate.","oval":"Ovale","climate":"Climatizzazione","layout_template":"Modello layout","two_columns":"2 colonne","three_columns":"3 colonne","mosaic":"Mosaico","free":"Posizione libera","apply_layout_template":"Applica layout","main_layout_hint":"Trascina i pulsanti e ridimensionali dall'angolo. Annulla ripristina le posizioni precedenti.","area_proposal_hint":"Facoltativo: aggiungi i tipi di dispositivi rilevati nell'area. Puoi iniziare da zero.","suggest_from_area":"Suggerisci dall'area","show_standard_slots":"Mostra posizioni standard","honeycomb_cell":"Cella esagonale regolare","default_button_shape":"Forma predefinita dei pulsanti","button_shape":"Forma di questo pulsante","button_shape_hint":"La forma predefinita è ereditata dalla scheda. Una forma propria vale solo per questo pulsante.","honeycomb_shape_hint":"La forma esagonale è indipendente dalla griglia. Il valore predefinito eredita la forma della scheda.","auto_other_area":"Automatico (altra area)","no_area":"Nessuna area","layout_preview_pending":"Bozza: applica per salvare posizione, dimensione e layout.","layout_preview_current":"Modifica layout: applica per salvare.","reorder":"Riordina","edit_element":"Modifica elemento","sort_order_hint":"Trascina la maniglia. L'ordine influenza il posizionamento automatico; modifica le posizioni fisse nell'anteprima.","default_scaling":"Scala predefinita","button_scaling":"Scala di questo pulsante","override_dialog_timeout":"Tempo dialogo personalizzato","button_light_override_hint":"Accensione usa le luci del pulsante principale. Scegli Manuale per altre entità.","main_entity_section":"Entità principale","min_viewport_width":"Larghezza minima schermo (px, 0 = sempre)","element_radius":"Arrotondamento elemento (%)","icon_size":"Dimensione icona (px)","row_aspect_ratio":"Proporzione riga (0 = altezza fissa)","custom_event_data":"Dati evento personalizzato (JSON)","layout_discard_confirm":"Scartare le modifiche al layout non applicate?","default_shape_scope_hint":"La forma predefinita vale per i pulsanti senza forma propria. Modifica la forma individuale in Design.","reset_button_shapes":"Ripristina tutte le forme predefinite","inherit_button_size":"Usa dimensione predefinita","default_honeycomb_size":"Dimensione predefinita celle (%)","button_honeycomb_size":"Dimensione cella selezionata (%)","honeycomb_size_hint":"Le celle scalano dal 50 al 100 % nel proprio spazio. Riduci le colonne per celle più grandi. Trascina la maniglia per ridimensionare.","main_size_layout_hint":"Ridimensiona il pulsante nel layout principale con la maniglia o i campi.","default_button_width":"Larghezza predefinita (celle)","default_button_height":"Altezza predefinita (celle)","selected_button_size":"Dimensione pulsante selezionato","standard_button_size":"Dimensione predefinita","compact_width":"Larghezza (px o %)","compact_height":"Altezza (px o %)","compact_local_width":"Larghezza individuale (px o %)","compact_local_height":"Altezza individuale (px o %)","compact_size_hint":"Vuoto = automatico. Le percentuali usano la larghezza della scheda. Il numero fisso di colonne ha priorità. Le celle restano sfalsate.","invalid_size":"Inserisci una dimensione positiva in px o %, oppure lascia vuoto.","enable_compact_layout":"Usa layout compatto automatico","legacy_grid_settings":"Griglia precedente (opzionale)","buttons_per_row":"Pulsanti per riga","columns_from_preset":"Definito dal modello","honeycomb_big_center":"Nido d'ape con centro grande","manual_placement_hint":"Trascina liberamente. Aggancia alle celle o allinea bordi e centri con guide e griglia. Disattiva l’aggancio per sovrapporre liberamente.","reset_manual_positions":"Ripristina posizioni automatiche","set_big_center":"Usa come centro grande","inner_grid_settings":"Griglia interna – impostazioni avanzate","snap_enabled":"Aggancio e guide di allineamento","snap_grid":"Griglia (px, 0 = solo vicini)","snap_empty_slot":"Cella libera","reset_selected_position":"Ripristina posizione selezionata","reset_standard_layout":"Ripristina tutti i pulsanti","preview_elements":"Mostra icone ed elementi normali","preview_alarms":"Mostra allarmi","preview_hidden":"Mostra elementi nascosti da condizioni","preview_solo":"Modifica solo elemento selezionato","reset_alarm_layer":"Ripristina livello superiore allarme","edit_alarm_position":"Modifica posizione visivamente","alarm_position_preview_hint":"Imposta posizione e livello nell’anteprima.","select_overlapping_button":"Seleziona pulsante (anche sovrapposto)","enable_half_honeycomb":"Attiva mezze celle","add_half_honeycomb":"Aggiungi mezza cella","half_honeycomb":"Mezza cella","outer_preview_mode":"Anteprima pulsanti","all":"Tutti i pulsanti","live":"Stato live","selected":"Solo pulsante selezionato","time_since":"Tempo dal timestamp (minuti)","icon_from_entity":"Usa icona entità","entity_text_hint":"Il testo supporta {sensor.name|attribute} e {sensor.name|elapsed:last_changed}.","additional_conditions":"Condizioni aggiuntive (E)","reset_selected_layout":"Ripristina pulsante selezionato","reset_layout_hint":"Usa standard ripristina forma, dimensione, posizione, raggio, bordo, scala e mezze celle di tutti i pulsanti. Mantiene contenuti, entità, azioni e allarmi.","honeycomb_cell_kind":"Tipo di cella – intera o metà","full":"Cella intera","use_standard_layout":"Usa layout predefinito","inherit_shape_only":"Eredita solo la forma","alarm_text_mode":"Contenuto allarme","alarm_value_hint":"Mostra lo stato attuale o l'attributo selezionato. Unità e decimali vuoti: formato automatico.","alarm_text_hint":"Segnaposto: {value} valore attuale, {name} nome, {limit} soglia.","overall_layout":"Layout generale","selected_button_settings":"Pulsante selezionato","advanced_layout":"Impostazioni avanzate","magnet_settings":"Aggancio magnetico","touch_drag":"Attiva trascinamento touch","inner_preview_mode":"Anteprima","single":"Singolo pulsante","entire_card":"Scheda completa","visual_editor":"Editor visuale","button_advanced":"Impostazioni avanzate","replace_area_confirm":"Sostituire gli elementi esistenti e le loro impostazioni? Nome, posizione e allarmi restano invariati.","support_heading":"Sostieni FlexButton","support_description":"FlexButton è un progetto open source gratuito. Se ti piace, offri un caffè o una stella su GitHub.","support_github":"GitHub","light_settings":"Illuminazione","light_on_animation":"Animazione luce accesa","main_opacity_percent":"Opacità icona (%)","background_opacity_percent":"Opacità sfondo (%)","bold":"Grassetto","style":"Stile","diamond":"Rombo","bento":"Bento","staggered":"Griglia sfalsata","hub":"Hub","orbit":"Orbita","arc":"Arco","capsule":"Capsule","radial":"Radiale","design_presets":"Modelli design","design_style":"Stile","design_theme":"Tema","glass":"Vetro satinato","shadow":"Ombre morbide","gradient":"Gradiente","accent":"Bordo accento","ios":"iOS","minimal":"Minimal","neon":"Neon","dark":"Scuro","warm":"Caldo","design_blur":"Sfocatura (px)","design_shadow":"Ombra (px)","gradient_start":"Colore iniziale","gradient_end":"Colore finale","gradient_angle":"Angolo (°)","design_accent":"Colore accento","ghost_preview":"Anteprima destinazione","reload_notice":"FlexButton è stato aggiornato. Ricarica l’interfaccia.","reload_now":"Ricarica","octagon":"Ottagono","chevron":"Chevron","octagon_position":"Posizione nell’ottagono","responsive_profiles":"Profili responsivi","dynamic_buttons":"Pulsanti dinamici","dynamic_elements":"Elementi dinamici","state_layouts":"Layout per stato","diagnostics":"Diagnostica","batch_tools":"Modifica multipla","dial":"Manopola","vertical_slider":"Cursore verticale","sparkline":"Grafico storico","mode_selector":"Selettore modalità","countdown":"Conto alla rovescia","aggregate":"Aggregazione","history_hours":"Ore di storico","same_size":"Stessa dimensione","align_horizontal":"Allinea orizzontalmente","align_vertical":"Allinea verticalmente","copy_style":"Copia stile","move_left":"Sposta a sinistra","move_right":"Sposta a destra","move_up":"Sposta in alto","move_down":"Sposta in basso","build":"Build caricato","refresh":"Aggiorna","sum":"Somma","start":"Avvia","pause":"Pausa","haptic_feedback":"Feedback aptico","haptic_intensity":"Intensità","medium":"Media","strong":"Forte","control":"Controllo","page_cycle":"Rotazione automatica delle pagine","page_interval":"Intervallo (secondi)","page_indicator":"Indicatore pagina","page_navigation":"Navigazione manuale","add_page":"Aggiungi pagina","page_settings":"Impostazioni pagina","previous_page":"Pagina precedente","next_page":"Pagina successiva","render_time":"Tempo di rendering","collisions":"Collisioni","distribute_horizontal":"Distribuisci orizzontalmente","distribute_vertical":"Distribuisci verticalmente","min_width":"Larghezza minima","max_width":"Larghezza massima","orientation":"Orientamento","portrait":"Verticale","landscape":"Orizzontale","any":"Qualsiasi","device_preview":"Anteprima dispositivo","domain":"Dominio entità","group_by":"Raggruppa per","exclude_unavailable":"Escludi non disponibili","copy_elements":"Copia elementi","paste_style":"Incolla stile","copy":"Copia","paste":"Incolla","show_min_max":"Minimo e massimo","thresholds":"Soglie","performance":"Prestazioni","low_performance_mode":"Modalità risparmio risorse","frame":"Cornice di allarme","frame_icon":"Cornice + icona","frame_text":"Cornice + testo","frame_text_icon":"Cornice + testo + icona","frame_color":"Colore cornice","frame_width":"Spessore cornice (px)","frame_duration":"Durata giro (s)","frame_length":"Lunghezza segmento (%)","frame_glow":"Bagliore","frame_animated":"Cornice animata","dynamic_query_hint":"Seleziona i filtri. I filtri vuoti corrispondono a tutti i valori. Le entità corrispondenti creano pulsanti o elementi.","dynamic_filters":"Seleziona entità","dynamic_appearance":"Aspetto e ordine","dynamic_results":"Entità corrispondenti","dynamic_edit_hint":"Doppio tocco: modifica regola dinamica","auto_domain":"Domini entità (es. binary_sensor)","auto_device_class":"Classi dispositivo (es. door, window)","auto_icon_hint":"Filtri separati da virgola. Senza filtri si usa la categoria delle entità salvate; senza esempio nessuna selezione automatica.","card_popup":"Popup scheda","card_popup_error":"Impossibile caricare la scheda","card_type":"Tipo di scheda","card_search":"Cerca schede","card_editor_unavailable":"Editor visivo non disponibile. Modifica sotto.","card_config_json":"Configurazione (JSON)","show_close_button":"Mostra chiusura","close_on_outside":"Chiudi al tocco esterno","close_on_escape":"Chiudi con Escape","dim_background":"Oscura sfondo","popup_transparent":"Sfondo trasparente","popup_width":"Larghezza (px, 0 = auto)","popup_height":"Altezza (px, 0 = auto)","popup_max_width":"Larghezza massima (px)","popup_max_height":"Altezza massima (px)","popup_padding":"Spaziatura (px)","popup_radius":"Raggio (px)","popup_blur":"Sfocatura (px)","popup_animation":"Animazione","fade":"Dissolvenza","scale":"Scala","fullscreen":"Schermo intero","edit":"Modifica","dialog_inherit_design":"Eredita design in finestre e popup","full_light_slider":"Slider luce su tutto il pulsante","slider_gradient":"Gradiente","slider_track":"Mostra traccia","slider_tap_toggle":"Tocco accende o spegne","bottom-top":"Dal basso in alto","top-bottom":"Dall'alto in basso","left-right":"Da sinistra a destra","right-left":"Da destra a sinistra"}};
const tr=(h,k)=>I18N[(h?.language||'en').slice(0,2)]?.[k]||I18N.en[k]||k;
const node=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};

const css=`:host{display:block}.grid{display:grid;gap:8px;grid-auto-rows:64px}.tile{position:relative;display:grid;isolation:isolate;overflow:hidden;background:var(--ha-card-background,var(--card-background-color,#fff));color:var(--primary-text-color);border:1px solid var(--divider-color,#8883);border-radius:16px;box-sizing:border-box;container-type:size}.square,.rectangle{border-radius:0}.circle{border-radius:50%}.hexagon{clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);border-radius:0}.rounded_hexagon{clip-path:polygon(28% 0,72% 0,78% 3%,98% 43%,100% 50%,98% 57%,78% 97%,72% 100%,28% 100%,22% 97%,2% 57%,0 50%,2% 43%,22% 3%)}.main{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;transition:opacity .2s,color .2s}.main ha-icon{--mdc-icon-size:58cqmin}.inner{display:grid;position:absolute;inset:6px;pointer-events:none}.item{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;font-size:clamp(10px,8cqmin,20px);font-weight:400;pointer-events:none}.item ha-icon{--mdc-icon-size:clamp(12px,12cqmin,30px)}.warn{color:var(--error-color,#b00020);font-size:12px}.editor{display:grid;gap:12px}.editor button{font:inherit;padding:8px;border:1px solid var(--divider-color,#8885);background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:8px}.editor label{display:grid;gap:4px}.editor a{color:var(--primary-color,#1680bc)}@media(prefers-reduced-motion:reduce){.main{transition:none}}`;

const RUNTIME_CSS='.item .fb-nowplaying{display:block;min-width:0;max-width:100%;width:0;flex:1 1 0;overflow:hidden;white-space:nowrap}.fb-nowplaying-track{display:inline-block;flex:none;width:max-content;max-width:none;white-space:nowrap;text-overflow:clip;overflow:visible}.fb-nowplaying.overflow .fb-nowplaying-track{animation:fb-nowplaying-scroll var(--marquee-duration,6s) linear infinite}@keyframes fb-nowplaying-scroll{0%,15%{transform:translateX(0)}45%,60%{transform:translateX(var(--marquee-distance,0))}90%,100%{transform:translateX(0)}}@media(prefers-reduced-motion:reduce){.fb-nowplaying.overflow .fb-nowplaying-track{animation:none}.fb-nowplaying{overflow:hidden;text-overflow:ellipsis}}:host(.fb-offscreen) .fb-nowplaying-track{animation-play-state:paused}:host(.fb-offscreen) .fb-alarm-frame .runner,:host(.fb-offscreen) .alarm-active::after,:host(.fb-offscreen) .alarm-pulse{animation-play-state:paused!important}.grid{position:relative}.fb-alarm-frame{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:102;display:none}.fb-alarm-frame.on{display:block}.fb-alarm-frame path{fill:none;stroke:var(--fb-frame-color);stroke-width:var(--fb-frame-width,3px);vector-effect:non-scaling-stroke}.fb-alarm-frame .track{opacity:.26}.fb-alarm-frame .runner{stroke-linecap:round;animation:fb-frame-run var(--fb-frame-duration,3s) linear infinite}.fb-alarm-frame.glow .runner{filter:drop-shadow(0 0 3px var(--fb-frame-color))}@keyframes fb-frame-run{to{stroke-dashoffset:-100}}.fb-alarm-frame.static .track,.fb-low-performance .fb-alarm-frame .track{opacity:1}.fb-alarm-frame.static .runner,.fb-low-performance .fb-alarm-frame .runner{display:none;animation:none;filter:none}@media(prefers-reduced-motion:reduce){.fb-alarm-frame .track{opacity:1}.fb-alarm-frame .runner{display:none;animation:none;filter:none}}.fb-low-performance .tile{backdrop-filter:none!important;box-shadow:none!important}.fb-low-performance .tile *{backdrop-filter:none!important}.tile.octagon{clip-path:polygon(29.2893% 0,70.7107% 0,100% 29.2893%,100% 70.7107%,70.7107% 100%,29.2893% 100%,0 70.7107%,0 29.2893%);border-radius:0!important}.tile.chevron{clip-path:polygon(0 0,75% 0,100% 50%,75% 100%,0 100%,25% 50%);border-radius:0!important}.tile.diamond{clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);border-radius:0!important}.fb-alarm-text{min-width:0;max-width:100%;overflow:hidden;overflow-wrap:anywhere;white-space:normal}.tile.honeycomb_cell{width:min(100%,calc(var(--fb-height,128px) * 1.154700538));height:auto;max-height:none;aspect-ratio:1.154700538;align-self:center;justify-self:center;border-radius:0!important}.grid.fb-honeycomb>.tile.honeycomb_cell{align-self:auto;justify-self:auto}.tile.oval{border-radius:50%!important}.tile.oval{width:100%;height:100%;align-self:stretch;justify-self:stretch}.grid.fb-honeycomb{display:block;position:relative;min-width:0}.grid.fb-honeycomb>.tile{position:absolute;margin:0;max-width:none;max-height:none;box-sizing:border-box}.grid.fb-honeycomb>.tile[hidden]{display:none!important}.grid.fb-honeycomb>.tile:not([hidden]){display:grid}:host{background:transparent!important;box-shadow:none!important;border:0!important;min-width:0}.grid{background:transparent;box-shadow:none;border:0;isolation:isolate}.grid>.tile{overflow:hidden}.tile.hexagon,.tile.rounded_hexagon{border-radius:0!important}.grid,.tile,.inner{min-width:0;min-height:0}.tile>.inner{position:absolute;display:grid;top:6px;right:6px;bottom:6px;left:6px;align-items:stretch;justify-items:stretch;grid-auto-flow:row}.inner>.item{min-height:0;min-width:0;align-self:stretch;justify-self:stretch;box-sizing:border-box}.inner>.item[hidden]{display:none!important}.fb-submenu-trigger{flex:0 0 auto;padding:0 4px!important;min-width:16px;cursor:pointer}.fb-submenu-entry{display:flex;align-items:center;gap:8px;width:100%;margin:4px 0;text-align:left}.fb-submenu-value{margin-left:auto;color:var(--secondary-text-color);font-size:12px}.fb-submenu-entry.active{border-color:var(--primary-color)}.item button{background-image:linear-gradient(to right,#438ad955 var(--fb-confirm-progress,0%),transparent var(--fb-confirm-progress,0%))}.fb-slide{position:relative;display:flex;align-items:center;justify-content:center;min-height:44px;background:var(--divider-color,#8883);border-radius:24px;padding:4px;box-sizing:border-box;touch-action:none}.fb-slide-grip{position:absolute;left:4px;top:4px;bottom:4px;min-width:40px;touch-action:none;border-radius:20px!important}.fb-slide span{font-size:13px;padding:0 40px}.fb-state-transition{transition:color .25s,background-color .25s,opacity .25s}@media(prefers-reduced-motion:reduce){.fb-state-transition{transition:none}}.alarm-active.alarm-pulse{animation:none}.alarm-active::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--alarm-color,#e34c4c);opacity:.16;pointer-events:none;z-index:0}.grid.alarm-active::after{z-index:99;opacity:.10}.item.alarm-active{position:relative}.alarm-active.alarm-pulse::after{animation:fb-alarm-surface 1.2s ease-in-out infinite}@keyframes fb-alarm-surface{0%,100%{opacity:.08}50%{opacity:.32}}@media(prefers-reduced-motion:reduce){.alarm-active.alarm-pulse::after{animation:none}}.fb-dialog-entry{min-width:0}.fb-group{margin:4px 0 8px 12px;padding-left:9px;border-left:1px solid var(--divider-color)}.fb-group summary{cursor:pointer;padding:7px 0;color:var(--primary-color)}.fb-light-row{display:flex;flex-wrap:wrap;gap:8px;padding:4px 0 8px}.fb-light-row label{flex:1;min-width:85px;display:grid;gap:3px;font-size:12px}.fb-light-row input[type=range]{width:100%;margin:0}.fb-preview-grid{position:absolute;inset:0;pointer-events:none;z-index:102;background-image:linear-gradient(to right,#8297b4aa 1px,transparent 1px),linear-gradient(to bottom,#8297b4aa 1px,transparent 1px);border:1px solid #8297b4aa;box-sizing:border-box}.tile.square,.tile.rounded_square,.tile.circle{width:min(100%,var(--fb-height,128px));height:auto;max-height:none;aspect-ratio:1;align-self:center;justify-self:center}.tile.circle{border-radius:50%!important}.tile.square,.tile.rectangle{border-radius:0!important}.tile .item[data-plain=true]{background:transparent!important}.tile .main{z-index:0}.tile .inner{z-index:1}.fb-global-alarm{position:absolute!important;pointer-events:none}.grid{position:relative}.item[data-direction=vertical] hr{height:100%;width:var(--line-width,1px)}.item[data-direction=horizontal] hr{height:var(--line-width,1px)}.item .ring span{width:var(--ring-inner,75%);height:var(--ring-inner,75%)}.item .bar-fill{background:var(--graph-color,var(--primary-color,#438ad9))}.alarm-large ha-icon{--mdc-icon-size:clamp(28px,32cqmin,90px)}.fb-global-alarm{z-index:110;pointer-events:none;background:var(--card-background-color,#fff);border-radius:8px}.main.alarm-active,.item.alarm-active{opacity:1!important;color:var(--alarm-color)!important}.main.alarm-active ha-icon,.item.alarm-active ha-icon{color:var(--alarm-color)!important}.tile.alarm-active{outline:2px solid var(--alarm-color);outline-offset:-2px}.fb-background{position:absolute;inset:0;pointer-events:none;transition:opacity .2s,background .2s}.positioned-main{position:relative;inset:auto;min-width:0;min-height:0;overflow:hidden}.positioned-main ha-icon{--mdc-icon-size:58cqmin;max-width:100%;max-height:100%}.fixed-scale .item{font-size:13px}.fixed-scale .item ha-icon{--mdc-icon-size:22px}.fixed-scale .main ha-icon{--mdc-icon-size:64px}.fb-state-pulse{animation:fb-alarm 1.8s ease-in-out infinite}.fb-state-blink{animation:fb-blink 1.1s step-end infinite}.fb-state-spin{animation:fb-spin 2s linear infinite}@keyframes fb-blink{50%{opacity:.25}}@keyframes fb-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.fb-state-pulse,.fb-state-blink,.fb-state-spin{animation:none}}.tile{cursor:pointer}.tile:focus-visible,.item:focus-visible{outline:2px solid var(--primary-color)}.item.interactive{pointer-events:auto;cursor:pointer;gap:3px}.item .fb-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.item button{color:inherit;background:transparent;border:none;padding:2px;cursor:pointer;font:inherit}.item input{min-width:0;max-width:100%;width:100%;pointer-events:auto}.item .bar{position:relative;width:100%;height:65%;border-radius:8px;overflow:hidden;background:#8883;display:grid;place-items:center}.item .bar-fill{position:absolute;inset:0;transform-origin:left center;background:var(--primary-color,#438ad9);opacity:.5}.item .bar span{z-index:1}.item .ring{border-radius:50%;aspect-ratio:1;max-width:100%;max-height:100%;height:100%;display:grid;place-items:center}.item .ring span{border-radius:50%;background:var(--card-background-color,#fff);width:75%;height:75%;display:grid;place-items:center}.item img{max-width:100%;max-height:100%;object-fit:contain}.item hr{border:0;background:currentColor;width:100%;height:1px}.alarm-active{box-shadow:inset 0 0 0 2px var(--alarm-color,#e34c4c)}.alarm-pulse{animation:fb-alarm 1.2s ease-in-out infinite}@keyframes fb-alarm{0%,100%{opacity:1}50%{opacity:.45}}.fb-alarm-text{min-width:0;max-width:100%;max-height:100%;overflow:hidden;overflow-wrap:anywhere;line-height:1.15}.alarm-message{min-width:0;min-height:0;overflow:hidden;pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--alarm-color,#e34c4c);font-weight:400;z-index:101}.fb-dialog{border:1px solid var(--divider-color,#8886);background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:16px;max-width:min(440px,90vw);width:90vw;max-height:80vh;overflow:auto;box-sizing:border-box}.fb-dialog::backdrop{background:#0007}.fb-dialog .fb-row{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--divider-color,#8883)}.fb-dialog button{background:transparent;color:inherit;border:1px solid var(--divider-color,#8885);border-radius:8px;padding:8px;cursor:pointer}.fb-dialog input{max-width:100%;min-width:0}.fb-dialog .fb-grow{flex:1}.tile[hidden],.item[hidden],.alarm-message[hidden],.item [hidden]{display:none!important}.tile.rounded_square{border-radius:16px}.tile.circle{border-radius:50%}@media(prefers-reduced-motion:reduce){.alarm-pulse{animation:none}}.tile.diamond{clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);border-radius:0!important}.tile[data-design-theme]:not([data-design-theme=default]){background:var(--fb-design-fill)!important;border-color:var(--fb-design-accent)}.tile[data-design=glass]{background:var(--fb-design-fill,rgba(170,190,220,.13))!important;backdrop-filter:blur(var(--fb-design-blur,12px));-webkit-backdrop-filter:blur(var(--fb-design-blur,12px));border-color:var(--fb-design-accent,#ffffff55)}.tile[data-design=shadow]{box-shadow:inset 0 1px 5px #ffffff18,inset 0 -3px var(--fb-design-shadow,10px) #0003}.tile[data-design=gradient]{background:linear-gradient(var(--fb-design-angle,135deg),var(--fb-design-start,#7851b8),var(--fb-design-end,#2167a9))!important}.tile[data-design=accent]{border:2px solid var(--fb-design-accent,#6a9de8);box-shadow:inset 0 0 var(--fb-design-shadow,10px) var(--fb-design-accent,#6a9de8)}';

const DEFAULT_ICONS={climate:'mdi:thermostat',vacuum:'mdi:robot-vacuum',openings:'mdi:door-closed',nowplaying:'mdi:music-note',light:'mdi:lightbulb',temperature:'mdi:thermometer',humidity:'mdi:water-percent',co2:'mdi:molecule-co2',window:'mdi:window-closed',door:'mdi:door-closed',lock:'mdi:lock',switch:'mdi:toggle-switch',cover:'mdi:blinds',battery:'mdi:battery',offline:'mdi:wifi-off',media:'mdi:music',presence:'mdi:account',power:'mdi:power',icon:'mdi:gesture-tap',sensor:'mdi:gauge'};
function setAnimation(n,mode,active){for(const k of ['pulse','blink','spin','transition'])n.classList.toggle('fb-state-'+k,active&&mode===k);}
function placeNode(n,p){n.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;if(n.classList.contains('tile'))n.style.setProperty('--fb-height','calc('+p.h+' * var(--fb-row,64px) + '+(p.h-1)+' * var(--fb-gap,8px))');}
function gesture(n,actions,slider=null){
  let hold=null,click=null,held=false,start=null;
  n.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopPropagation();start=[e.clientX,e.clientY];held=false;slider?.start(e);clearTimeout(hold);if(actions.hold)hold=setTimeout(()=>{held=true;slider?.cancel();actions.hold();},500);});
  n.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10){clearTimeout(hold);held=true;slider?.move(e);} });
  n.addEventListener('pointerup',e=>{e.stopPropagation();clearTimeout(hold);if(!start){return;}start=null;if(slider?.end(e,held))return;if(held)return;if(actions.double_tap){if(click){clearTimeout(click);click=null;actions.double_tap();}else click=setTimeout(()=>{click=null;actions.tap?.();},250);}else actions.tap?.();});
  for(const name of ['pointercancel','pointerleave'])n.addEventListener(name,()=>{clearTimeout(hold);held=true;start=null;slider?.cancel();});
  n.addEventListener('keydown',e=>{if(e.target!==n)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();actions.tap?.();}});
  n.addEventListener('contextmenu',e=>{if(actions.hold)e.preventDefault();});
}

/* Install method families without changing the public class or its descriptors. */
function installMethods(klass,methods){
  for(const [key,descriptor] of Object.entries(Object.getOwnPropertyDescriptors(methods))){
    if(Object.prototype.hasOwnProperty.call(klass.prototype,key))throw Error('Duplicate method: '+key);
    Object.defineProperty(klass.prototype,key,{...descriptor,enumerable:false});
  }
}

class FlexButtonCard extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.views=[];this.watch=[];this._width=0;this._viewportWidth=window.innerWidth;this._viewportResize=()=>{if(this._sourceConfig?.responsive_profiles?.length){this.refreshAdvanced();}const width=window.innerWidth,old=this._viewportWidth;this._viewportWidth=width;if(this.views.some(v=>v.iv.some(({e})=>viewportVisible(e,width)!==viewportVisible(e,old))))this.update();};this._ro=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width||0;if(width&&width!==this._width){this._width=width;requestAnimationFrame(()=>{if(this.isConnected&&this._width===width)this.reflow();this.queueAlarmFrames();this.queueNowPlayingMeasure();});}}):null;}
  connectedCallback(){this._viewportWidth=window.innerWidth;this._ro?.observe(this);if(typeof IntersectionObserver==='function'){this._visibilityObserver ||= new IntersectionObserver(entries=>{for(const e of entries)e.target.classList.toggle('fb-offscreen',!e.isIntersecting);});this._visibilityObserver.observe(this);}this.syncClock();this.syncPages();this.queueAlarmFrames();this.queueNowPlayingMeasure();window.addEventListener('resize',this._viewportResize);}
  disconnectedCallback(){this.closeCardPopup?.();window.removeEventListener('resize',this._viewportResize);this._ro?.disconnect();this._marqueeObserver?.disconnect();cancelAnimationFrame(this._marqueeRaf||0);this._marqueeRaf=0;this._visibilityObserver?.disconnect();clearInterval(this._clockTimer);this._clockTimer=null;clearInterval(this._pageTimer);this._pageTimer=null;cancelAnimationFrame(this._frameRaf||0);this._frameRaf=0;if(this.dialog?.open)this.dialog.close();}
  setConfig(config){if(!Array.isArray(config.buttons)||!config.buttons.length)throw Error('buttons: at least one required');this._sourceConfig=normalizeEditorConfig(config);this._pageState=new Map();const next=advancedConfig(this._sourceConfig,this._hass,window.innerWidth,window.innerHeight,this._pageState);const reused=this.config&&this.wrap&&this.replaceAdvancedTiles(next);this.config=next;this._hasAdvanced=this.config!==this._sourceConfig;this._advancedSignature=this._hasAdvanced?JSON.stringify(this.config):null;this._stateVariantIds=new Set(this._sourceConfig.buttons.flatMap(b=>(b.state_layouts||[]).map(v=>v.entity)).filter(Boolean));this._usesClock=clockDependent(this.config);this.syncClock();if(!reused)this.build();this.syncPages();if(this._hass)this.update();}
  refreshAdvanced(){const c=this._sourceConfig;if(!c||!(c.responsive_profiles?.length||c.buttons.some(b=>b.state_layouts?.length||b.pages?.length)))return false;const next=advancedConfig(c,this._hass,window.innerWidth,window.innerHeight,this._pageState),signature=JSON.stringify(next);if(signature===this._advancedSignature)return false;this._advancedSignature=signature;const partial=this.replaceAdvancedTiles(next);this.config=next;this._usesClock=clockDependent(next);this.syncClock();if(!partial)this.build();if(this._hass)this.update();return true;}
  syncPages(){clearInterval(this._pageTimer);this._pageTimer=null;if(!this.isConnected||this._sourceConfig?.editor_preview||!this._sourceConfig?.buttons.some(b=>b.pages?.length>1&&b.page_cycle?.enabled))return;this._pageTimer=setInterval(()=>{if(!this.isConnected||document.hidden||this.dialog?.open)return;const now=Date.now();let changed=false;for(const b of this._sourceConfig.buttons){if(!b.page_cycle?.enabled||!(b.pages?.length>1))continue;const state=this._pageState.get(b.id)||{index:0,at:now};if(!this._pageState.has(b.id))this._pageState.set(b.id,state);if(state.active||now-state.at<Math.max(1,Number(b.page_cycle.interval)||5)*1000)continue;state.index=(state.index+1)%b.pages.length;state.at=now;changed=true;}if(changed)this.refreshAdvanced();},500);}
  changePage(id,delta){const b=this._sourceConfig?.buttons.find(x=>x.id===id);if(!b?.pages?.length)return;const s=this._pageState.get(id)||{index:0};s.index=(s.index+delta+b.pages.length)%b.pages.length;s.at=Date.now();this._pageState.set(id,s);this.haptic('tap');this.refreshAdvanced();}
  syncClock(){clearInterval(this._clockTimer);this._clockTimer=null;const countdown=this.config?.buttons.some(b=>b.elements?.some(e=>e.type==='countdown'));if(this.isConnected&&(this._usesClock||countdown))this._clockTimer=setInterval(()=>{if(!this.isConnected||document.hidden||!this._hass)return;if(countdown)for(const view of this.views)for(const v of view.iv)if(v.e.type==='countdown')this.updateAdvancedElement(v,view.b,this.ids(view.b,v.e).map(id=>this._hass.states[id]));if(this._usesClock)this.update();},countdown?1000:15000);}
  stateVariantChanged(old,h){for(const id of this._stateVariantIds||[])if(old.states[id]?.state!==h.states[id]?.state)return true;return false;}
  set hass(h){const old=this._hass;this._hass=h;if(this._popupCard)this._popupCard.hass=h;if(this._hasAdvanced&&(!old||this.stateVariantChanged(old,h))&&this.refreshAdvanced())return;if(!old||old.entities!==h.entities||old.devices!==h.devices||old.areas!==h.areas||old.language!==h.language||old.locale?.language!==h.locale?.language||old.locale?.number_format!==h.locale?.number_format||this.watch.some(id=>old.states[id]!==h.states[id]))this.update();else this.updateDialog();}
  get hass(){return this._hass;}
  t(k){return tr(this._hass,k);}
  ids(b,e){return entitiesFor(this._hass,b,e);}
  static getStubConfig(){return {gap:2,button_size:{},grid:{cols:4,rows:2},buttons:[{id:'room',name:'Room',icon:'mdi:sofa',position:{x:1,y:1,w:2,h:2},elements:[]}]};}
  static getConfigElement(){return document.createElement('flexbutton-card-editor');}
  getGridOptions(){return {columns:12,rows:'auto',min_columns:3};}
  getLayoutOptions(){return {grid_columns:4,grid_rows:'auto'};}
  getCardSize(){return 3;}
}

/* FlexButtonCard – layout. */
installMethods(FlexButtonCard, {
  reflow(){if(!this.config||!this.wrap)return;if(compactEnabled(this.config)){this.reflowCompact();return;}if(this.config.outer_layout==='honeycomb'){this.reflowHoneycomb();return;}const g=outerGrid(this.config.grid),minimum=int(this.config.min_column_width,110,40,400),gap=int(this.config.gap,2,0,40);const fixedColumns=['two_columns','three_columns','horizontal','vertical'].includes(this.config.layout_preset);const cols=!fixedColumns&&this.config.responsive&&this._width?Math.max(1,Math.min(g.cols,Math.floor((this._width+gap)/(minimum+gap)))):g.cols;const ratio=numeric(this.config.row_aspect_ratio),width=ratio!==null&&ratio>0?(this._width||this.wrap.clientWidth):0;if(ratio!==null&&ratio>0&&width>0)this.wrap.style.setProperty('--fb-row',Math.max(1,(width-(cols-1)*gap)/cols/ratio)+'px');const hidden=new Set(this.views.filter(v=>v.tile.dataset.invisible==='true').map(v=>v.b.id));const key=cols+'|'+[...hidden].join(',')+'|'+this.config.hide_mode;if(this._layoutKey!==key){this._layoutKey=key;const initial=this._initialOuterLayout;this._initialOuterLayout=null;const l=initial?.cols===cols&&!hidden.size?initial.positions:outerLayout(this.views.map(v=>v.b),g,cols,this.config.hide_mode||'preserve',hidden);const rows=Math.max(1,...[...l.values()].map(p=>p.y+p.h-1));this._runtimeGrid={cols,rows};this.wrap.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';this.wrap.style.gridTemplateRows='repeat('+rows+',var(--fb-row))';for(const v of this.views){const p=l.get(v.b.id);v.tile.hidden=!p;if(p)placeNode(v.tile,p);}}for(const overlay of this.wrap.querySelectorAll('.fb-global-alarm')){if(overlay._configuredPosition&&this._runtimeGrid)placeNode(overlay,resizeRect(overlay._configuredPosition,g,this._runtimeGrid));}},
  reflowCompact(){
    const c=this.config,width=this._width||this.wrap.clientWidth||320,hidden=c.hide_mode==='reflow'?new Set(this.views.filter(v=>v.tile.dataset.invisible==='true').map(v=>v.b.id)):new Set(),key='compact|'+width+'|'+[...hidden].join(',');
    if(this._layoutKey!==key){
      this._layoutKey=key;const geo=compactGeometry(c,this.views.map(v=>v.b),width,hidden);this._packedGeometry=geo;
      this.wrap.classList.add('fb-honeycomb','fb-compact');this.wrap.style.height=geo.height+'px';this.wrap.style.gap='0';this.wrap.style.gridTemplateColumns='';this.wrap.style.gridTemplateRows='';
      for(const v of this.views){const box=geo.boxes.get(v.b.id);v.tile.hidden=!box;if(!box)continue;if(c.layout_preset==='octagon'){v.tile.classList.toggle('diamond',box.shape==='diamond');v.tile.classList.toggle('octagon',box.shape!=='diamond');}if(box.half)v.tile.style.clipPath='polygon('+halfVertices(box,box.half).map(([x,y])=>((x-box.left)/box.width*100)+'% '+((y-box.top)/box.height*100)+'%').join(',')+')';Object.assign(v.tile.style,{gridArea:'',left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',maxWidth:'none',maxHeight:'none',alignSelf:'auto',justifySelf:'auto',aspectRatio:'auto'});}
    }
    const g=outerGrid(c.grid);for(const n of this.wrap.querySelectorAll('.fb-global-alarm'))if(n._configuredPosition){const p=rect(n._configuredPosition,g);Object.assign(n.style,{gridArea:'',left:(p.x-1)/g.cols*100+'%',top:(p.y-1)/g.rows*100+'%',width:p.w/g.cols*100+'%',height:p.h/g.rows*100+'%'});}
  },
  reflowHoneycomb(){const c=this.config,configured=honeycombColumns(c),width=this._width||this.wrap.clientWidth||320,gap=int(c.honeycomb_gap??c.gap,2,0,40),minimum=int(c.min_column_width,110,40,400);const cols=c.responsive?Math.max(1,Math.min(configured,Math.floor((width+gap)/(minimum*.75+gap)))):configured;const hidden=new Set(this.views.filter(v=>v.tile.dataset.invisible==='true').map(v=>v.b.id));const key=['honeycomb',width,cols,gap,c.hide_mode,[...hidden].join(',')].join('|');if(this._layoutKey!==key){this._layoutKey=key;const slots=honeycombSlots(this.views.map(v=>v.b),configured,cols,c.hide_mode||'preserve',hidden),sizes=this.views.map(v=>honeycombSize(c,v.b)),uniform=sizes.every(n=>n===sizes[0]),geo=honeycombGeometry(width,cols,gap,slots,uniform?sizes[0]:100);this.wrap.classList.add('fb-honeycomb');this.wrap.style.height=geo.height+'px';this.wrap.style.gap='0';this.wrap.style.gridTemplateColumns='';this.wrap.style.gridTemplateRows='';for(const v of this.views){const cell=geo.boxes.get(v.b.id);v.tile.hidden=!cell;if(cell){const box=uniform?cell:scaledHoneycombBox(cell,honeycombSize(c,v.b));v.tile.style.gridArea='';Object.assign(v.tile.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});}}}const g=outerGrid(c.grid);for(const n of this.wrap.querySelectorAll('.fb-global-alarm'))if(n._configuredPosition){const p=rect(n._configuredPosition,g);Object.assign(n.style,{gridArea:'',left:(p.x-1)/g.cols*100+'%',top:(p.y-1)/g.rows*100+'%',width:p.w/g.cols*100+'%',height:p.h/g.rows*100+'%'});}}
});

/* FlexButtonCard – actions. */
installMethods(FlexButtonCard, {
  haptic(kind='tap'){const h=this.config?.haptic_feedback;if(!h?.enabled||this.config.editor_preview||h[kind]===false||!this.isConnected)return;try{const level=h.intensity==='strong'?'heavy':h.intensity==='medium'?'medium':'light';this.dispatchEvent(new CustomEvent('haptic',{detail:level,bubbles:true,composed:true}));if(typeof navigator.vibrate==='function')navigator.vibrate(level==='heavy'?35:level==='medium'?20:10);}catch(_){}},
  more(id){if(id)this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));},
  run(a,b,e){
    if(!a||a.action==='none'||!this._hass||this.config?.editor_preview||!this.isConnected)return;const h=this._hass,id=actionEntity(h,b,e,a);
    switch(a.action){case 'more-info':this.more(id);break;case 'toggle':if(switchable(h,id))h.callService('homeassistant','toggle',{entity_id:id});break;
    case 'navigate':if(typeof a.navigation_path==='string'&&/^(\/(?!\/)|#)/.test(a.navigation_path)){history.pushState(null,'',a.navigation_path);window.dispatchEvent(new CustomEvent('location-changed'));}break;
    case 'url':if(typeof a.url_path==='string'&&/^https?:\/\//i.test(a.url_path))window.open(a.url_path,'_blank','noopener,noreferrer');break;
    case 'perform-action':case 'call-service':{const s=String(a.perform_action||a.service||'').split('.');if(s.length===2&&s.every(x=>/^[a-z0-9_]+$/.test(x))){const data={...(a.service_data||a.data||{})};if(id&&!data.entity_id&&!a.target)data.entity_id=id;h.callService(s[0],s[1],data,a.target);}break;}
    case 'fire-dom-event':this.dispatchEvent(new CustomEvent('ll-custom',{detail:a,bubbles:true,composed:true}));break;
    case 'card':this.openCardPopup(a);break;
    case 'dialog':case '__dlg':this.openDialog(b,e);break;}
  },
  bind(n,b,e){const a={};for(const kind of ['tap','double_tap','hold']){const result=resolveAction(b,e,kind);if(result&&result.action.action!=='none')a[kind]=()=>{if(n.isConnected){this.haptic(kind);this.run(result.action,b,result.element);}};}
    n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',e?.name||b.name||this.t(e?.type||'button'));const slider=!e&&b.light_slider?.enabled?this.bindMainLightSlider(n,b,a):null;gesture(n,a,slider);},
  preparePower(b,e){
    if(this.config?.editor_preview||!this.isConnected||!this._hass)return null;
    const plan=powerPlan(this._hass,this.ids(b,e));if(!plan.targets.length)return null;
    const originalConfig=this.config;
    const run=()=>{if(!this.isConnected||this.config!==originalConfig||this.config.editor_preview)return;const current=new Set(this.ids(b,e));const targets=plan.targets.filter(id=>current.has(id)&&switchable(this._hass,id));if(targets.length){this.haptic('tap');this._hass.callService('homeassistant',plan.action,{entity_id:targets});}};
    return {run,message:this.t(plan.action==='turn_off'?'confirm_off':'confirm_on')};
  },
  groupPower(b,e){
    const prepared=this.preparePower(b,e);if(!prepared)return;
    const mode=confirmationMode(e);
    if(mode==='none')prepared.run();
    else if(mode==='slide')this.slideConfirmation(prepared);
    else this.confirmAction(prepared.message,prepared.run,mode==='code'?e.confirm_code:null);
  },
  bindPowerHold(p,b,e){
    let pointer=null,start=0,frame=0,prepared=null,origin=null;
    const duration=int(e.confirm_seconds,3,1,30)*1000;
    const reset=()=>{cancelAnimationFrame(frame);frame=0;pointer=null;prepared=null;p.style.removeProperty('--fb-confirm-progress');};
    const tick=now=>{if(pointer===null||!p.isConnected||p.disabled||document.hidden){reset();return;}
      const progress=clamp((now-start)/duration,0,1);p.style.setProperty('--fb-confirm-progress',(progress*100)+'%');
      if(progress>=1){const next=prepared;reset();next?.run();}else frame=requestAnimationFrame(tick);};
    p.addEventListener('pointerdown',ev=>{if(ev.button!==0||pointer!==null||p.disabled)return;ev.stopPropagation();prepared=this.preparePower(b,e);if(!prepared)return;pointer=ev.pointerId;origin=[ev.clientX,ev.clientY];start=performance.now();try{p.setPointerCapture(pointer);}catch(_){}frame=requestAnimationFrame(tick);});
    p.addEventListener('pointermove',ev=>{if(pointer===ev.pointerId&&Math.hypot(ev.clientX-origin[0],ev.clientY-origin[1])>20)reset();});
    for(const name of ['pointerup','pointercancel','lostpointercapture','blur'])p.addEventListener(name,reset);
    p.addEventListener('contextmenu',ev=>ev.preventDefault());
    p.addEventListener('click',ev=>{ev.stopPropagation();if(ev.detail===0)this.groupPower(b,e);});
  },
  slideConfirmation({message,run}){
    this._dialogTimeout=this.config.dialog_timeout;
    const d=this.createDialog(message),track=node('div','fb-slide'),label=node('span'),grip=node('button','fb-slide-grip');label.textContent=this.t('slide_to_confirm');grip.type='button';grip.textContent='→';grip.setAttribute('aria-label',this.t('slide_to_confirm'));track.append(label,grip);d.append(track);this.dialogButton(d,this.t('cancel'),()=>d.close());
    let pointer=null,origin=0,travel=1,progress=0,done=false;
    const finish=()=>{if(done||!d.open)return;done=true;d.close();run();};
    const draw=()=>grip.style.transform='translateX('+(progress*travel)+'px)';
    grip.addEventListener('pointerdown',ev=>{if(ev.button!==0||pointer!==null)return;ev.preventDefault();pointer=ev.pointerId;origin=ev.clientX;travel=Math.max(1,track.clientWidth-grip.offsetWidth-8);progress=0;try{grip.setPointerCapture(pointer);}catch(_){}});
    grip.addEventListener('pointermove',ev=>{if(ev.pointerId!==pointer)return;progress=clamp((ev.clientX-origin)/travel,0,1);draw();});
    const end=(ev,commit)=>{if(pointer===null||ev.pointerId!==pointer)return;pointer=null;if(commit&&progress>=.9)finish();else{progress=0;draw();}};
    grip.addEventListener('pointerup',ev=>end(ev,true));for(const name of ['pointercancel','lostpointercapture'])grip.addEventListener(name,ev=>end(ev,false));
    grip.addEventListener('click',ev=>{if(ev.detail===0&&d.open){d.close();this.confirmAction(message,run);}});
  }
});

/* Card popup: lazy creation, live hass and deterministic teardown. */
let activeFlexCardPopup=null;
installMethods(FlexButtonCard,{
 async openCardPopup(a){
  if(activeFlexCardPopup||!this.isConnected||this.config?.editor_preview||typeof a.card?.type!=='string')return;
  const opt=a.popup||{},dialog=node('dialog'),content=node('div'),header=node('div'),title=node('strong'),previous=document.activeElement;
  const widths={small:360,medium:560,large:900,fullscreen:1600};
  dialog.setAttribute('aria-label',opt.title||a.card.title||this.t('card_popup'));
  Object.assign(dialog.style,{padding:'12px',border:'0',borderRadius:'16px',background:'var(--card-background-color,#fff)',color:'var(--primary-text-color,#222)',width:opt.size==='fullscreen'?'calc(100vw - 24px)':'min(calc(100vw - 32px), '+(widths[opt.size]||560)+'px)',maxHeight:'calc(100dvh - 32px)',boxSizing:'border-box',overflow:'auto'});
  const px=(v,def)=>Number.isFinite(Number(v))&&Number(v)>0?Number(v)+'px':def;Object.assign(dialog.style,{width:px(opt.width,dialog.style.width),height:px(opt.height,opt.size==='fullscreen'?'calc(100dvh - 24px)':'auto'),maxWidth:opt.max_width>0?'min(calc(100vw - 24px), '+Number(opt.max_width)+'px)':'calc(100vw - 24px)',maxHeight:opt.max_height>0?'min(calc(100dvh - 24px), '+Number(opt.max_height)+'px)':'calc(100dvh - 24px)',padding:Math.max(0,Math.min(64,Number(opt.padding??12)))+'px',borderRadius:Math.max(0,Math.min(64,Number(opt.radius??16)))+'px',background:opt.transparent?'transparent':dialog.style.background});dialog.className='fb-card-popup';const style=node('style');style.textContent='.fb-card-popup::backdrop{background:'+(opt.dim_background===false?'transparent':'rgba(0,0,0,.55)')+';backdrop-filter:blur('+Math.max(0,Math.min(30,Number(opt.blur)||0))+'px)}';dialog.append(style);
  Object.assign(header.style,{display:'flex',justifyContent:'space-between',alignItems:'center'});title.textContent=opt.show_title?(opt.title||a.card.title||'Card popup'):'';header.append(title);
  if(opt.show_close_button!==false||(opt.close_on_outside===false&&opt.close_on_escape===false)){const close=node('button');close.type='button';close.textContent='×';close.setAttribute('aria-label',this.t('cancel'));Object.assign(close.style,{minWidth:'44px',minHeight:'44px',fontSize:'24px',border:'0',background:'transparent',color:'inherit'});close.addEventListener('click',()=>dialog.close());header.append(close);}
  if(header.children.length>1||opt.show_title)dialog.append(header);dialog.append(content);content.textContent='…';
  this._cardPopup=dialog;activeFlexCardPopup=this;
  dialog.addEventListener('close',()=>{if(this._cardPopup===dialog){this._popupCard=null;this._cardPopup=null;}if(activeFlexCardPopup===this)activeFlexCardPopup=null;dialog.remove();previous?.focus?.();},{once:true});
  dialog.addEventListener('cancel',e=>{if(opt.close_on_escape===false)e.preventDefault();});
  dialog.addEventListener('click',e=>{if(opt.close_on_outside===false||e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
  try{applyDialogDesign(dialog,this.config,{transparent:!!opt.transparent});this.shadowRoot.append(dialog);dialog.showModal();if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&['fade','scale'].includes(opt.animation))dialog.animate([{opacity:0,transform:opt.animation==='scale'?'scale(.96)':'none'},{opacity:1,transform:'none'}],{duration:160});const card=await createFlexEmbeddedCard(a.card);if(this._cardPopup!==dialog||!dialog.open)return;card.style.display='block';content.replaceChildren(card);this._popupCard=card;card.hass=this._hass;await card.updateComplete;}catch(err){if(this._cardPopup!==dialog)return;if(!dialog.open){this.closeCardPopup();return;}this._popupCard=null;content.textContent=this.t('card_popup_error')+': '+String(err?.message||err);}
 },
 closeCardPopup(){const d=this._cardPopup;if(d?.open)d.close();else if(d){d.remove();this._cardPopup=null;this._popupCard=null;if(activeFlexCardPopup===this)activeFlexCardPopup=null;}}
});

// HA helpers may return a Promise, especially for lazily imported custom cards.
async function createFlexEmbeddedCard(config){
 if(typeof config?.type!=='string'||!config.type.trim())throw Error('Missing card type');
 const value=structuredClone(config);
 if(typeof window.loadCardHelpers==='function'){
   const helpers=await window.loadCardHelpers();
   if(typeof helpers?.createCardElement==='function'){
     const card=await helpers.createCardElement(value);
     if(card instanceof HTMLElement)return card;
   }
 }
 const tag=value.type.startsWith('custom:')?value.type.slice(7):'hui-'+value.type+'-card';
 if(!customElements.get(tag))throw Error('Card unavailable: '+value.type);
 const card=document.createElement(tag);if(typeof card.setConfig!=='function')throw Error('Invalid card: '+value.type);
 card.setConfig(value);return card;
}

/* FlexButtonCard – light-controls. */
installMethods(FlexButtonCard, {
  lightControl(parent,b,e,type){
    const input=node('input');input.type=type==='color'?'color':'range';if(type==='brightness'||type==='saturation'){input.min='0';input.max='100';}if(type==='hue'){input.min='0';input.max='359';}if(type==='color_temperature'){input.min='2000';input.max='6500';input.step='1';}
    input.setAttribute('aria-label',this.t(type));for(const event of ['pointerdown','pointerup','click','keydown','pointermove'])input.addEventListener(event,x=>x.stopPropagation());
    input.addEventListener('pointerdown',()=>{input._editing=true;});for(const ev of ['pointerup','pointercancel','blur'])input.addEventListener(ev,()=>{input._editing=false;});
    const set=()=>{if(this.config?.editor_preview||!this.isConnected||!input.isConnected||input.disabled)return;const ids=this.ids(b,e).filter(id=>id.startsWith('light.')&&compatibleLight(this._hass.states[id],type));if(!ids.length)return;const data={entity_id:ids};
      if(type==='brightness')data.brightness_pct=clamp(Number(input.value),0,100);
      else if(type==='color_temperature'){const range=lightTemperatureRange(ids.map(id=>this._hass.states[id]));if(!range)return;data.color_temp_kelvin=Math.round(clamp(Number(input.value),range.min,range.max));}
      else if(type==='hue'||type==='saturation'){const value=Number(input.value);if(!Number.isFinite(value))return;const groups=new Map();for(const id of ids){const hs=lightHS(this._hass.states[id]?.attributes)||[0,100];const next=type==='hue'?[clamp(value,0,359),hs[1]]:[hs[0],clamp(value,0,100)];const key=JSON.stringify(next);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(id);}for(const [key,targets] of groups)this._hass.callService('light','turn_on',{entity_id:targets,hs_color:JSON.parse(key)});return;}
      else{if(!/^#[0-9a-f]{6}$/i.test(input.value))return;data.rgb_color=[1,3,5].map(i=>parseInt(input.value.slice(i,i+2),16));}
      this._hass.callService('light','turn_on',data);};
    input.addEventListener('change',set);parent.append(input);return input;},
  updateControl(input,states,type){
    const compatible=states.filter(s=>compatibleLight(s,type));input.disabled=!compatible.length;if(!compatible.length)return;if(input._editing)return;
    if(type==='brightness')input.value=String(Math.round(compatible.reduce((v,s)=>v+(s.state==='off'?0:(numeric(s.attributes?.brightness)??255)/255*100),0)/compatible.length));
    else if(type==='color_temperature'){const range=lightTemperatureRange(compatible);input.disabled=!range;if(range){input.min=String(range.min);input.max=String(range.max);input.value=String(range.value);input.title=range.value+' K';}}
    else if(type==='hue'||type==='saturation'){const hs=averageHS(compatible);if(hs){input.value=String(hs[type==='hue'?0:1]);input.title=input.value+(type==='hue'?'°':'%');}else input.title='—';}
    else{const rgbColors=compatible.map(s=>rgb(s.attributes||{})).filter(Boolean);if(rgbColors.length)input.value='#'+[0,1,2].map(i=>Math.round(rgbColors.reduce((v,c)=>v+c[i],0)/rgbColors.length).toString(16).padStart(2,'0')).join('');}}
});

installMethods(FlexButtonCard,{
 bindMainLightSlider(tile,b,actions){
  const cfg=b.light_slider||{},direction=cfg.direction||'bottom-top',horizontal=['left-right','right-left'].includes(direction),preview=this.config.editor_preview;
  const fill=node('div','fb-main-slider-fill');fill.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:0;opacity:.65;border-radius:inherit';tile.insertBefore(fill,tile.querySelector('.main'));if(!preview)tile.style.touchAction=horizontal?'pan-y':'pan-x';
  const targets=()=>{const h=this._hass;if(!h)return [];const explicit=[...asList(b.light_entity),...asList(b.light_entities)].filter(id=>typeof id==='string'&&id.startsWith('light.')),own=asList(b.entity).filter(id=>typeof id==='string'&&id.startsWith('light.'));return [...new Set(explicit.length?explicit:own.length?own:buttonLightIds(h,b))].filter(id=>compatibleLight(h.states[id],'brightness'));};
  let active=false,drag=false,origin=null,level=0;
  const draw=value=>{level=clamp(value,0,100);const color=b.main?.follow_color===false?(b.main?.color||'var(--primary-color,#438ad9)'):lightAppearance(targets().map(id=>this._hass.states[id]),{follow_brightness:false,color:b.main?.color||'var(--primary-color,#438ad9)'}).color;
    const axis={'bottom-top':'to top','top-bottom':'to bottom','left-right':'to right','right-left':'to left'}[direction]||'to top';
    const track=cfg.slider_track===false?'transparent':'var(--divider-color,#8883)';
    fill.style.background='linear-gradient('+axis+', '+color+' 0%, '+color+' '+level+'%, '+track+' '+level+'%)';
    if(cfg.slider_gradient!==false)fill.style.background='linear-gradient('+axis+', '+color+' 0%, color-mix(in srgb, '+color+' 55%, transparent) '+level+'%, '+track+' '+level+'%)';
    tile.dataset.sliderBrightness=String(Math.round(level));};
  const fromPointer=e=>{const r=tile.getBoundingClientRect();const v=horizontal?(e.clientX-r.left)/Math.max(1,r.width):(e.clientY-r.top)/Math.max(1,r.height);return clamp((['bottom-top','right-left'].includes(direction)?1-v:v)*100,0,100);};
  const send=()=>{const ids=targets();if(preview||!ids.length||!tile.isConnected)return;this._hass.callService('light',Math.round(level)<=0?'turn_off':'turn_on',Math.round(level)<=0?{entity_id:ids}:{entity_id:ids,brightness_pct:Math.round(level)});};
  tile._fbUpdateMainSlider=()=>{if(active)return;const ids=targets();fill.hidden=!ids.length&&!preview;draw(ids.length?ids.reduce((sum,id)=>{const s=this._hass.states[id];return sum+(s.state==='on'?(numeric(s.attributes?.brightness)??255)/255*100:0);},0)/ids.length:preview?65:0);};
  if(preview){tile._fbUpdateMainSlider();return null;}
  if(cfg.slider_tap_toggle)actions.tap=()=>{const ids=targets();if(ids.length)this._hass.callService('light',ids.some(id=>this._hass.states[id]?.state==='on')?'turn_off':'turn_on',{entity_id:ids});};
  tile._fbUpdateMainSlider();
  return {start:e=>{active=targets().length>0;drag=false;origin=[e.clientX,e.clientY];},move:e=>{if(!active)return;const dx=Math.abs(e.clientX-origin[0]),dy=Math.abs(e.clientY-origin[1]);if(!drag&&(horizontal?dx<dy:dy<dx)){active=false;return;}if(!drag){drag=true;try{tile.setPointerCapture(e.pointerId);}catch(_){}}draw(fromPointer(e));},end:(e,held)=>{const commit=active&&drag;active=false;drag=false;if(commit){draw(fromPointer(e));send();}return commit;},cancel:()=>{active=false;drag=false;tile._fbUpdateMainSlider();}};
 }
});

/* FlexButtonCard – dialogs. */
installMethods(FlexButtonCard, {
  dialogButton(parent,label,fn){const x=node('button');x.type='button';x.textContent=label;x.addEventListener('click',fn);parent.append(x);return x;},
  createDialog(title){if(this.dialog?.open)this.dialog.close();const d=node('dialog','fb-dialog');this.dialog=d;this.dialogRows=[];this.dialogInfo=null;this.dialogControls=[];this._submenuRows=null;const close=this.dialogButton(d,this.t('close'),()=>d.close());const header=node('h3');header.textContent=title;d.append(header);const id='flexbutton-dialog-title';header.id=id;d.setAttribute('aria-labelledby',id);
    const arm=()=>{clearTimeout(this._dlgTimer);const seconds=numeric(this._dialogTimeout)||0;if(seconds>0)this._dlgTimer=setTimeout(()=>{if(d.open)d.close();},seconds*1000);};
    d.addEventListener('pointerdown',arm);d.addEventListener('keydown',arm);d.addEventListener('wheel',arm,{passive:true});d.addEventListener('touchmove',arm,{passive:true});d.addEventListener('click',ev=>{if(ev.target===d){const p=d.getBoundingClientRect();if(ev.clientX<p.left||ev.clientX>p.right||ev.clientY<p.top||ev.clientY>p.bottom)d.close();}});
    d.addEventListener('close',()=>{d.remove();if(this.dialog===d){clearTimeout(this._dlgTimer);this.dialog=null;this.dialogRows=[];this.dialogInfo=null;this.dialogControls=[];}},{once:true});applyDialogDesign(d,this.config);this.shadowRoot.append(d);d.showModal();arm();return d;},
  confirmAction(message,fn,code=null){this._dialogTimeout=this.config.dialog_timeout;const d=this.createDialog(message);this.dialogButton(d,this.t('cancel'),()=>d.close());const expected=String(code??'');let input=null;if(/^\d+$/.test(expected)){input=node('input');input.type='password';input.inputMode='numeric';input.autocomplete='off';input.setAttribute('aria-label',this.t('confirm_code'));d.append(input);}const confirm=this.dialogButton(d,this.t('confirm_action'),()=>{if(input&&input.value!==expected)return;d.close();fn();});if(input){confirm.disabled=true;input.addEventListener('input',()=>{confirm.disabled=input.value!==expected;});}},
  openDialog(b,e){if(!this._hass||this.config?.editor_preview)return;const item=e||{type:'light',entities:buttonLightIds(this._hass,b)};this._dialogTimeout=item.dialog_timeout??b.dialog_timeout??this.config.dialog_timeout;const d=this.createDialog(item.name||b.name||this.t(item.type||'button'));this.dialogInfo={b,item};this.dialogControls=[];this._expandedGroups=new Map();const list=node('div');d.append(list);this.dialogList=list;this.renderDialogRows();
    if(['light',...LIGHT_CONTROL_TYPES].includes(item.type))for(const t of lightDialogTypes(item)){const row=node('label','fb-row');row.textContent=this.t(t);const input=this.lightControl(row,b,item,t);d.append(row);this.dialogControls.push({input,t});}this.updateDialog();},
  renderDialogRows(){if(!this.dialogInfo||!this.dialogList)return;const {b,item}=this.dialogInfo,entries=dialogTree(this._hass,b,item);this.dialogList.replaceChildren();this.dialogRows=[];this.dialogKey=dialogTreeKey(entries);if(!entries.length){const p=node('p');p.textContent=this.t('no_entities');this.dialogList.append(p);}
    const render=(list,parent)=>{for(const {id,name,path,children} of list){const container=node('div','fb-dialog-entry');parent.append(container);const r=node('div','fb-row');container.append(r);const label=this.dialogButton(r,name,()=>this.more(id));label.className='fb-grow';const state=node('span');r.append(state);const row={id,state,buttons:[],controls:[]};this.dialogRows.push(row);const domain=id.split('.')[0];
      if(SWITCHABLE_DOMAINS.has(domain)){const x=this.dialogButton(r,this.t('power'),()=>{const s=this._hass.states[id];if(switchable(this._hass,id))this._hass.callService('homeassistant','toggle',{entity_id:id});});row.buttons.push({x,kind:'toggle'});}
      if(domain==='lock'){const x=this.dialogButton(r,this.t('lock'),()=>{const s=this._hass.states[id];if(!validState(s)||!['locked','unlocked'].includes(s.state))return;const act=s.state==='locked'?'unlock':'lock';this._hass.callService('lock',act,{entity_id:id});});row.buttons.push({x,kind:'lock'});}
      if(domain==='cover')for(const [action,key,bit] of [['open_cover','open_cover',1],['stop_cover','stop_cover',8],['close_cover','close_cover',2]]){const x=this.dialogButton(r,this.t(key),()=>{const s=this._hass.states[id];if(validState(s)&&(Number(s.attributes?.supported_features)&bit))this._hass.callService('cover',action,{entity_id:id});});row.buttons.push({x,kind:'feature',bit});}
      if(domain==='vacuum'){for(const [action,bit] of VACUUM_COMMANDS){const x=this.dialogButton(r,this.t('vac_'+action),()=>{if(vacuumSupports(this._hass.states[id],bit))this._hass.callService('vacuum',action,{entity_id:id});});row.buttons.push({x,kind:'vacuum',bit});}const fan=node('select');fan.setAttribute('aria-label',this.t('vac_fan'));const label=node('label');label.textContent=this.t('vac_fan');label.append(fan);container.append(label);row.fan=fan;row.fanLabel=label;fan.addEventListener('change',()=>{const state=this._hass.states[id];if(vacuumSupports(state,32)&&asList(state.attributes?.fan_speed_list).includes(fan.value))this._hass.callService('vacuum','set_fan_speed',{entity_id:id,fan_speed:fan.value});});}
      if(domain==='media_player')for(const [action,key,bit] of [['media_previous_track','previous_track',16],['media_play_pause','play_pause',16384],['media_next_track','next_track',32]]){const x=this.dialogButton(r,this.t(key),()=>{const s=this._hass.states[id];if(validState(s)&&(Number(s.attributes?.supported_features)&bit))this._hass.callService('media_player',action,{entity_id:id});});row.buttons.push({x,kind:'feature',bit});}
      if(domain==='light'&&['light',...LIGHT_CONTROL_TYPES,'power'].includes(item.type)){
        const controls=node('div','fb-light-row');for(const t of lightDialogTypes(item))if(compatibleLight(this._hass.states[id],t)){const lab=node('label');lab.textContent=this.t(t);const input=this.lightControl(lab,b,{type:'light',entity:id,source:'manual'},t);row.controls.push({input,t});controls.append(lab);}if(controls.children.length)container.append(controls);
      }
      if(children.length){const details=node('details','fb-group');details.open=this._expandedGroups?.get(path)??!!item.groups_expanded;const sum=node('summary');sum.textContent=this.t('group_members')+' ('+children.length+')';details.append(sum);details.addEventListener('toggle',()=>this._expandedGroups?.set(path,details.open));container.append(details);render(children,details);}
    }};render(entries,this.dialogList);},
  openSubmenu(b,e,trigger){
    if(this.config?.editor_preview||!this._hass||!trigger.isConnected)return;this._dialogTimeout=e.dialog_timeout??b.dialog_timeout??this.config.dialog_timeout;
    const d=this.createDialog(e.name||this.t(e.type)||this.t('submenu'));trigger.setAttribute('aria-expanded','true');
    d.addEventListener('close',()=>{trigger.setAttribute('aria-expanded','false');if(trigger.isConnected)trigger.focus({preventScroll:true});},{once:true});
    this._submenuRows=submenuEntries(e).map((entry,i)=>{const button=node('button','fb-submenu-entry'),icon=node('ha-icon'),label=node('span'),value=node('span','fb-submenu-value');button.type='button';button.append(icon,label,value);d.append(button);
      button.addEventListener('click',()=>{if(!d.open)return;const a=entry.action|| (entry.entity?{action:'more-info'}:null);d.close();if(a)this.run(a,b,{type:'icon',entity:entry.entity,source:'manual'});});
      return {entry,button,icon,label,value,index:i};});this.updateDialog();},
  updateSubmenu(){for(const row of this._submenuRows||[]){const info=submenuState(row.entry,this._hass);row.label.textContent=info.label||this.t('submenu_entry')+' '+(row.index+1);row.value.textContent=info.value;row.icon.setAttribute('icon',info.icon);row.icon.style.color=info.color;row.button.classList.toggle('active',!!info.active);row.button.disabled=!row.entry.entity&&!row.entry.action;}},
  updateDialog(){if(!this.dialog?.open)return;if(this._submenuRows){this.updateSubmenu();return;}if(!this.dialogInfo)return;const {b,item}=this.dialogInfo,entries=dialogTree(this._hass,b,item);if(dialogTreeKey(entries)!==this.dialogKey)this.renderDialogRows();
    for(const row of this.dialogRows){const s=this._hass.states[row.id],attrs=s?.attributes||{};let value=s?.state||'—';if(typeof this._hass.formatEntityState==='function'&&s){try{value=this._hass.formatEntityState(s);}catch(_){}}if(validState(s)&&row.id.startsWith('cover.')&&numeric(attrs.current_position)!==null)value+=' · '+attrs.current_position+'%';if(item.type==='offline'&&s?.last_changed)value+=' · '+new Date(s.last_changed).toLocaleString(this._hass.language||'en');if(row.id.startsWith('vacuum.')){const battery=numeric(attrs.battery_level);if(validState(s)&&battery!==null)value+=' · '+Math.round(battery)+'%';}row.state.textContent=value;if(row.fan){const fans=asList(attrs.fan_speed_list).filter(v=>typeof v==='string');const key=JSON.stringify(fans);if(row.fan.dataset.options!==key){row.fan.dataset.options=key;row.fan.replaceChildren();for(const speed of fans){const opt=node('option');opt.value=speed;opt.textContent=speed;row.fan.append(opt);}}row.fan.disabled=!vacuumSupports(s,32)||!fans.length;row.fanLabel.hidden=row.fan.disabled;if(this.shadowRoot.activeElement!==row.fan)row.fan.value=attrs.fan_speed||'';}
      for(const {x,kind,bit} of row.buttons){x.disabled=!validState(s)||(kind==='toggle'&&!['on','off'].includes(s?.state))||(kind==='lock'&&!['locked','unlocked'].includes(s?.state))||(kind==='feature'&&!(Number(attrs.supported_features)&bit));if(kind==='vacuum'){x.disabled=!vacuumSupports(s,bit);x.hidden=!vacuumSupports(s,bit);}if(kind==='lock')x.textContent=this.t(s?.state==='locked'?'unlock':'lock');if(kind==='toggle')x.textContent=this.t(s?.state==='on'?'on':'off');}for(const {input,t} of row.controls||[])if(this.shadowRoot.activeElement!==input)this.updateControl(input,[s],t);}
    const states=this.ids(b,item).map(id=>this._hass.states[id]);for(const {input,t} of this.dialogControls||[])if(this.shadowRoot.activeElement!==input)this.updateControl(input,states,t);}
});

/* FlexButtonCard – alarms. */
installMethods(FlexButtonCard, {
  renderAlarmMessage(n,entry,b){const {alarm:a,position,features}=entry;n.hidden=false;n.replaceChildren();placeNode(n,position);n.dataset.alarmId=a.id||'';n.style.zIndex=String(alarmLayer(a));n.classList.toggle('alarm-pulse',a.effect==='pulse');n.classList.toggle('alarm-large',a.show==='icon_big');n.style.setProperty('--alarm-color',a.color||'var(--error-color,#e34c4c)');if(features.includes('icon')){const i=node('ha-icon');i.setAttribute('icon',a.icon||'mdi:alert');n.append(i);}n.style.fontWeight=String((a.bold??Number(a.font_weight)>=600)?700:400);n.style.fontSize=a.font_size!==undefined?(b&&effectiveScaling(this.config,b)!=='fixed'&&a.target!=='card'?'min('+int(a.font_size,14,8,90)+'px, '+(int(a.font_size,14,8,90)*.85)+'cqmin)':int(a.font_size,14,8,90)+'px'):'';n.classList.toggle('alarm-has-text',features.includes('text'));if(features.includes('text')){const text=node('span','fb-alarm-text');const value=alarmText(this._hass,{...a,decimals:this.config.decimals??a.decimals});text.textContent=value;n.append(text);}if(b&&(a.tap_action||a.double_tap_action||a.hold_action)&&!n.dataset.bound){n.dataset.bound='1';n.style.pointerEvents='auto';this.bind(n,b,a);}},
  clearAlarmFrame(target){const svg=target?._fbAlarmFrame;if(svg){svg.classList.remove('on');this._alarmFrames?.delete(target);}},
  setAlarmFrame(target,a){
    if(!target)return;const ns='http://www.w3.org/2000/svg';let svg=target._fbAlarmFrame;
    if(!svg){svg=document.createElementNS(ns,'svg');svg.classList.add('fb-alarm-frame');svg.setAttribute('aria-hidden','true');for(const cls of ['track','runner']){const path=document.createElementNS(ns,'path');path.classList.add(cls);path.setAttribute('pathLength','100');svg.append(path);}target.append(svg);target._fbAlarmFrame=svg;}
    const style={color:a.frame_color||a.color||'var(--error-color,#e34c4c)',width:int(a.frame_width,3,1,16),duration:clamp(numeric(a.frame_duration)??3,.5,60),length:int(a.frame_length,25,5,95),glow:a.frame_glow===true,animated:a.frame_animated!==false};
    const key=JSON.stringify(style);if(svg._styleKey!==key){svg._styleKey=key;svg._frameStyle=style;svg.style.setProperty('--fb-frame-color',style.color);svg.style.setProperty('--fb-frame-width',style.width+'px');svg.style.setProperty('--fb-frame-duration',style.duration+'s');svg.classList.toggle('glow',style.glow);svg.classList.toggle('static',!style.animated);svg.lastElementChild.setAttribute('stroke-dasharray',style.length+' '+(100-style.length));}
    svg.classList.add('on');(this._alarmFrames ||= new Set()).add(target);this.queueAlarmFrames();
  },
  queueAlarmFrames(){
    if(!this.isConnected||!this._alarmFrames?.size||this._frameRaf)return;
    this._frameRaf=requestAnimationFrame(()=>{this._frameRaf=0;const measured=[];for(const target of this._alarmFrames){if(!target.isConnected){this._alarmFrames.delete(target);continue;}const svg=target._fbAlarmFrame,w=target.clientWidth,h=target.clientHeight;if(!w||!h)continue;const cs=getComputedStyle(target),clip=cs.clipPath||'none',radius=cs.borderTopLeftRadius;const inset=svg._frameStyle.width/2+.5,key=[w,h,clip,radius,inset].join('|');if(svg._geometryKey===key)continue;measured.push([svg,key,w,h,alarmFramePath(w,h,inset,clip,radius)]);}for(const [svg,key,w,h,path] of measured){svg._geometryKey=key;svg.setAttribute('viewBox','0 0 '+w+' '+h);for(const n of svg.children)n.setAttribute('d',path);}});
  },
  applyAlarm(n,a){if(!n)return;if(a.effect==='frame'||a.show?.includes('frame')){this.setAlarmFrame(n,a);if(!a.show?.includes('card'))return;}n.style.setProperty('--alarm-color',a.color||'var(--error-color,#e34c4c)');n.classList.add('alarm-active');if(a.effect==='pulse')n.classList.add('alarm-pulse');}
});

/* FlexButtonCard – render. */
const DESIGN_STYLES=['default','glass','shadow','gradient','accent'];
const DESIGN_THEMES=['default','ios','minimal','neon','dark','warm'];
function applyDesign(tile,c,b){
  const d={...c.design,...b.design};
  const palettes={ios:['rgba(180,200,230,.16)','rgba(255,255,255,.5)'],minimal:['rgba(128,128,128,.08)','rgba(128,128,128,.25)'],neon:['rgba(82,40,130,.2)','#a779ff'],dark:['#232832','#434b5b'],warm:['rgba(230,160,80,.18)','#e7b77b']};
  const p=palettes[d.theme];if(p){tile.style.setProperty('--fb-design-fill',p[0]);tile.style.setProperty('--fb-design-accent',p[1]);}
  if(d.style&&DESIGN_STYLES.includes(d.style))tile.dataset.design=d.style;
  if(d.theme&&DESIGN_THEMES.includes(d.theme))tile.dataset.designTheme=d.theme;
  tile.style.setProperty('--fb-design-blur',int(d.blur,12,0,30)+'px');
  tile.style.setProperty('--fb-design-shadow',int(d.shadow,10,0,30)+'px');
  tile.style.setProperty('--fb-design-angle',int(d.angle,135,0,360)+'deg');
  if(d.accent)tile.style.setProperty('--fb-design-accent',String(d.accent));
  if(d.start)tile.style.setProperty('--fb-design-start',String(d.start));
  if(d.end)tile.style.setProperty('--fb-design-end',String(d.end));
}
function applyDialogDesign(surface,c,options={}){
  if(c?.dialog_inherit_design===false||!c)return;
  applyDesign(surface,c,{});const d=c.design||{},s=surface.style;
  if(!options.transparent&&d.theme&&d.theme!=='default')s.background='var(--fb-design-fill,var(--card-background-color,#fff))';
  if(d.theme==='dark')s.color='#f5f5f5';
  if(d.style==='glass'&&!options.transparent){s.background='var(--fb-design-fill,rgba(170,190,220,.28))';if(!c.low_performance_mode){s.backdropFilter='blur(var(--fb-design-blur,12px))';s.webkitBackdropFilter=s.backdropFilter;}else s.background='var(--card-background-color,#fff)';s.borderColor='var(--fb-design-accent,#ffffff55)';s.borderStyle='solid';s.borderWidth='1px';}
  if(d.style==='shadow'&&!c.low_performance_mode)s.boxShadow='0 8px var(--fb-design-shadow,10px) rgba(0,0,0,.32)';
  if(d.style==='gradient'&&!options.transparent)s.background='linear-gradient(var(--fb-design-angle,135deg),var(--fb-design-start,#7851b8),var(--fb-design-end,#2167a9))';
  if(d.style==='accent'){s.border='2px solid var(--fb-design-accent,#6a9de8)';if(!c.low_performance_mode)s.boxShadow='0 0 var(--fb-design-shadow,10px) var(--fb-design-accent,#6a9de8)';}
}
installMethods(FlexButtonCard, {
  build(){const started=performance.now();if(this.dialog?.open)this.dialog.close();this._alarmFrames?.clear();this._marqueeNodes?.clear();this._marqueeObserver?.disconnect();cancelAnimationFrame(this._frameRaf||0);this._frameRaf=0;this.shadowRoot.replaceChildren();let st=null;if(typeof CSSStyleSheet==='function'&&'adoptedStyleSheets' in this.shadowRoot){try{if(!FlexButtonCard._sharedStyle){const sheet=new CSSStyleSheet();sheet.replaceSync(css+RUNTIME_CSS);FlexButtonCard._sharedStyle=sheet;}this.shadowRoot.adoptedStyleSheets=[FlexButtonCard._sharedStyle];}catch(_){st=null;}}if(!this.shadowRoot.adoptedStyleSheets?.length){st=this._styleNode||(this._styleNode=node('style'));if(!st.textContent)st.textContent=css+RUNTIME_CSS;}const wrap=node('div','grid');wrap.classList.toggle('fb-low-performance',this.config.low_performance_mode===true);this.wrap=wrap;this._layoutKey=null;this._initialOuterLayout=null;this._packedGeometry=null;this._hadGlobalAlarms=false;if(st)this.shadowRoot.append(st);this.shadowRoot.append(wrap);const g=outerGrid(this.config.grid);wrap.style.gridTemplateColumns='repeat('+g.cols+',minmax(0,1fr))';wrap.style.gap=int(this.config.gap,2,0,40)+'px';wrap.style.setProperty('--fb-gap',int(this.config.gap,2,0,40)+'px');wrap.style.setProperty('--fb-row',int(this.config.row_height,64,24,240)+'px');wrap.style.gridAutoRows='var(--fb-row)';const honeycomb=this.config.outer_layout==='honeycomb';const buttons=this.config.buttons.map(b=>{const resolved=resolveButton(b,this.config.templates);return {...resolved,scaling:effectiveScaling(this.config,resolved),shape:effectiveButtonShape(this.config,resolved)};});const compact=compactEnabled(this.config),l=honeycomb||compact?null:outerLayout(buttons,g,g.cols);this.views=[];this.watch=[];
    for(const [bi,b] of buttons.entries()){const view=this.buildTile(b,bi,buttons.length,wrap,g,l?.get(b.id),compact,honeycomb);if(view)this.views.push(view);}
    if(l)this._initialOuterLayout={positions:l,cols:g.cols};this.wrap.style.background=typeof this.config.background==='string'&&this.config.background.trim()?this.config.background:'transparent';this.reflow();this._lastRenderMs=performance.now()-started;this._buildCount=(this._buildCount||0)+1;},
  buildTile(b,bi,count,wrap,g,p,compact,honeycomb){if(b.half_slot&&!this.config.editor_half_preview&&!(compact&&halfLayoutEnabled(this.config)))return null;if(!p&&!honeycomb&&!compact)return null;const tile=node('div','tile');tile.style.zIndex=String(count-bi);tile.classList.add(SHAPES.includes(b.shape)||['diamond','octagon','chevron'].includes(b.shape)?b.shape:'rounded_rectangle');applyDesign(tile,this.config,b);if(p)placeNode(tile,p);if(['hexagon','rounded_hexagon','honeycomb_cell'].includes(b.shape))tile.style.clipPath='polygon('+hexPoints(b.shape==='rounded_hexagon').map(([x,y])=>(x*100).toFixed(3)+'% '+(y*100).toFixed(3)+'%').join(',')+')';if(b.half_slot){const parts=b.half_slot.split(':'),modern=parts.length===3,side=modern?parts[1]:parts[0];tile.dataset.half=side;tile.style.clipPath=modern?(parts[0]==='staggered'?'none':side==='left'?'polygon(0 0,100% 50%,0 100%)':side==='right'?'polygon(100% 0,100% 100%,0 50%)':side==='top'?'polygon(0 0,100% 0,50% 100%)':'polygon(50% 0,100% 100%,0 100%)'):side==='top'?'polygon(0 0,100% 0,75% 100%,25% 100%)':'polygon(25% 0,75% 0,100% 100%,0 100%)';}if(b.radius!=null||this.config.radius!=null)tile.style.borderRadius=int(b.radius??this.config.radius,16,0,100)+'px';if(b.border??this.config.border)tile.style.border=b.border??this.config.border;if(b.background?.color||b.background?.follow_color)tile.style.background='transparent';if(b.scaling==='fixed')tile.classList.add('fixed-scale');const bg=node('div','fb-background');tile.append(bg);const main=node('div','main'),icon=node('ha-icon');if(this.config.editor_preview&&(!this.config.editor_selected_button||this.config.editor_selected_button===b.id)&&(this.config.editor_show_elements===false||this.config.editor_focus_alarm||this.config.editor_focus_id))main.style.visibility='hidden';icon.setAttribute('icon',b.icon||'mdi:home');main.append(icon);const inner=node('div','inner');const ig=grid(b.grid||this.config.inner_grid);inner.style.gridTemplateRows='repeat('+ig.rows+',minmax(0,1fr))';inner.style.gridTemplateColumns='repeat('+ig.cols+',minmax(0,1fr))';tile.append(main,inner);if(b.main?.position){main.classList.add('positioned-main');placeNode(main,rect(b.main.position,ig));main.style.zIndex=String(int(b.main.z,0,-100,100));inner.append(main);}wrap.append(tile);this.bind(tile,b);this.installPageNavigation(tile,b);const els=(b.elements||[]).slice(0,50).map(e=>({...e,decimals:this.config.decimals??e.decimals}));const ll=layout(els,ig);const iv=[];
      for(const [ei,e] of els.entries()){const ep=ll.positions.get(e.id);if(!ep||e.type==='spacer')continue;const n=node('div','item');placeNode(n,ep);n.style.zIndex=String(els.length-ei);inner.append(n);const v={e,n};
        if(['dial','vertical_slider','sparkline','mode_selector','countdown','aggregate'].includes(e.type)){n.classList.add('interactive');this.buildAdvancedElement(v,b);}
        else if(LIGHT_CONTROL_TYPES.includes(e.type)){n.classList.add('interactive');v.input=this.lightControl(n,b,e,e.type);}
        else if(e.type==='power'){n.classList.add('interactive');const p=node('button'),ic=node('ha-icon');ic.setAttribute('icon','mdi:power');p.append(ic);p.setAttribute('aria-label',this.t('power'));const txt=node('button');n.append(p,txt);for(const c of [p,txt])for(const ev of ['pointerdown','pointerup'])c.addEventListener(ev,a=>a.stopPropagation());if(confirmationMode(e)==='hold')this.bindPowerHold(p,b,e);else p.addEventListener('click',()=>this.groupPower(b,e));txt.addEventListener('click',()=>this.openDialog(b,e));v.text=txt;v.power=p;v.powerIcon=ic;}
        else if(e.type==='line'){n.dataset.direction=e.direction==='vertical'?'vertical':'horizontal';n.style.setProperty('--line-width',int(e.thickness,1,1,20)+'px');n.append(node('hr'));}
        else if(e.type==='image'){v.image=node('img');v.image.alt=e.name||'';v.image.style.objectFit=['cover','contain','fill'].includes(e.fit)?e.fit:'contain';v.image.style.opacity=String(clamp(numeric(e.opacity)??1,0,1));n.append(v.image);}
        else if(['progress','ring'].includes(e.type)){v.graph=node('div',e.type==='ring'?'ring':'bar');v.graph.style.setProperty('--ring-inner',String(100-2*int(e.thickness,12,2,45))+'%');if(e.graph_color)v.graph.style.setProperty('--graph-color',e.graph_color);if(e.type==='progress'){v.fill=node('div','bar-fill');v.graph.append(v.fill);}v.text=node('span');v.graph.append(v.text);n.append(v.graph);}
        else{if(e.icon||DEFAULT_ICONS[e.type]){v.icon=node('ha-icon');v.icon.setAttribute('icon',e.icon||DEFAULT_ICONS[e.type]);n.append(v.icon);}v.text=node('span','fb-text');n.append(v.text);}
        if(![...LIGHT_CONTROL_TYPES,'power','line','dial','vertical_slider','sparkline','mode_selector','countdown','aggregate'].includes(e.type)){n.classList.add('interactive');this.bind(n,b,e);}if(submenuEntries(e).length){n.classList.add('interactive');const arrow=node('button','fb-submenu-trigger');arrow.type='button';arrow.textContent='⌄';arrow.setAttribute('aria-label',this.t('submenu'));arrow.setAttribute('aria-expanded','false');arrow.setAttribute('aria-haspopup','dialog');for(const ev of ['pointerdown','pointerup','pointercancel','dblclick','keydown'])arrow.addEventListener(ev,a=>a.stopPropagation());arrow.addEventListener('click',ev=>{ev.stopPropagation();this.openSubmenu(b,e,arrow);});n.append(arrow);}iv.push(v);}
      if(this.config.editor_preview&&(!this.config.editor_selected_button||this.config.editor_selected_button===b.id)&&(!this.config.editor_selected_button||this.config.editor_selected_button===b.id)&&this.config.editor_grid_overlay){const overlay=node('div','fb-preview-grid');overlay.style.backgroundSize=(100/ig.cols)+'% '+(100/ig.rows)+'%';inner.append(overlay);}const alarm=node('div','alarm-message');inner.append(alarm);alarm.hidden=true;const view={b,tile,main,icon,inner,iv,alarm,ig,bg};
      if(ll.unplaced.length){const warning=node('div','warn');warning.textContent=this.t('unplaced');tile.append(warning);}return view;},

  update(){if(!this._hass||!this.config)return;const h=this._hass,minute=this._usesClock?Math.floor(Date.now()/60000):null,watched=new Set(),allAlarms=[];let localWatch=null,elementWatch=null,visibilityChanged=false;const track=id=>{watched.add(id);if(localWatch)localWatch.add(id);if(elementWatch)elementWatch.add(id);};const watch=ids=>{ids.forEach(track);return ids.map(id=>h.states[id]);};const trackCondition=c=>{if(c?.entity)track(c.entity);for(const q of c?.all||[])trackCondition(q);};
    for(const view of this.views){const {b,tile,main,icon,iv,alarm,ig,bg}=view;const prev=view._stateCache;
      const sameContext=prev&&prev.entities===h.entities&&prev.devices===h.devices&&prev.areas===h.areas&&prev.language===h.language&&prev.locale?.language===h.locale?.language&&prev.locale?.number_format===h.locale?.number_format&&prev.width===this._viewportWidth&&prev.minute===minute;
      if(sameContext&&prev.states.every(([id,state])=>h.states[id]===state)){for(const [id] of prev.states)watched.add(id);allAlarms.push(...prev.global);continue;}
      localWatch=new Set();if(tile._fbUpdateMainSlider){for(const id of [...asList(b.entity),...asList(b.light_entity),...asList(b.light_entities)])if(typeof id==='string')track(id);tile._fbUpdateMainSlider();}const areas=new Set([b.area,...iv.map(v=>v.e.area)].filter(Boolean));for(const area of areas)for(const id of areaEntities(h,area))track(id);const source=buttonLightIds(h,b);const lights=watch(mainLightIds(h,b));const a=mainIconAppearance(lights,b.main||{});main.style.color=a.color;icon.style.color=a.color;main.style.opacity=a.opacity;
      const back=b.background||{},backStates=watch(asList(back.entities).length?asList(back.entities):asList(back.entity).length?asList(back.entity):source);
      const ba=lightAppearance(backStates,{color:back.color||'transparent',opacity:numeric(back.opacity)??.05,follow_color:back.follow_color===true,follow_brightness:back.follow_brightness===true});
      bg.style.background=ba.color;bg.style.opacity=ba.opacity;trackCondition(b.condition);
      const bs=watch(asList(b.entity).length?asList(b.entity):source);const visible=displayVisible(h,b,bs);const invis=String(!visible);if(tile.dataset.invisible!==invis){visibilityChanged=true;tile.dataset.invisible=invis;tile.style.visibility=visible?'visible':'hidden';}
      for(const rule of b.rules||[])trackCondition(rule);const style=matchingStyle(h,b.rules,bs,b);icon.setAttribute('icon',style.icon||b.icon||h.areas?.[b.area]?.icon||'mdi:home');if(style.color){main.style.color=style.color;icon.style.color=style.color;}if(style.background)bg.style.background=style.background;
      setAnimation(main,style.animation??b.main?.animation,true);
      for(const n of [tile,main,...iv.map(v=>v.n)]){n.classList.remove('alarm-active','alarm-pulse');n.style.removeProperty('--alarm-color');this.clearAlarmFrame(n);}
      for(const v of iv){const {e,n}=v;const cached=v._stateCache;
        if(sameContext&&cached&&(e.type!=='name'||cached.parentText===style.text)&&cached.states.every(([id,state])=>h.states[id]===state)){for(const [id] of cached.states)track(id);continue;}
        elementWatch=new Set();const own=[...asList(e.entities),...asList(e.entity)];if((e.source||(own.length?'manual':'auto'))!=='manual'){for(const area of new Set([e.area,b.area].filter(Boolean)))for(const id of areaEntities(h,area))track(id);for(const id of source)track(id);}
        const ids=this.ids(b,e),rawStates=watch(ids),states=e.type==='offline'?dialogEntries(h,b,e).map(x=>x.state):rawStates;trackCondition(e.condition);n.hidden=this.config.editor_preview&&(!this.config.editor_selected_button||this.config.editor_selected_button===b.id)&&(this.config.editor_show_elements===false||this.config.editor_focus_alarm)||this.config.editor_preview&&(!this.config.editor_selected_button||this.config.editor_selected_button===b.id)&&this.config.editor_focus_id&&this.config.editor_focus_id!==e.id||!(this.config.editor_preview&&this.config.editor_show_hidden)&&(!displayVisible(h,e,states)||!viewportVisible(e,this._viewportWidth));const valueStates=e.value_entity&&(!e.text_mode||['value','average','name'].includes(e.text_mode))?watch([e.value_entity]):states;
        let value=e.type==='name'?e.text||b.name||h.areas?.[b.area]?.name||'':e.type==='text'||(e.type==='icon'&&!ids.length)?e.text||'':summaryValue(valueStates,e);
        let other=null;if(e.text_mode==='other_entity'){other=e.text_entity?watch([e.text_entity])[0]:null;value=validState(other)?other.state:'—';}
        for(const rule of e.rules||[])trackCondition(rule);const st=matchingStyle(h,e.rules,states,e);if(st.text!==undefined)value=st.text;if(e.type==='name'&&style.text!==undefined)value=style.text;if(st.text!==undefined||(e.type==='name'&&style.text!==undefined)||['text','name','icon'].includes(e.type)||e.text_mode==='custom')value=entityText(h,value,track);
        n.dataset.plain=String(['both_plain','text_plain'].includes(e.display));const gradient=valueGradient(valueStates,e);n.style.background=st.background||e.background||'';n.style.color=st.color||gradient||e.color||'';if(e.radius!==undefined)n.style.borderRadius=String(int(e.radius,0,0,100))+'%';if(e.icon_size!==undefined)n.style.setProperty('--mdc-icon-size',int(e.icon_size,20,8,90)+'px');if(e.text_shadow)n.style.textShadow=e.text_shadow;n.style.justifyContent=e.align||'center';n.style.fontWeight=String((e.bold??Number(e.font_weight)>=600)?700:400);if(e.font_size)n.style.fontSize=b.scaling==='fixed'?int(e.font_size,12,8,90)+'px':'min('+int(e.font_size,12,8,90)+'px, '+(int(e.font_size,12,8,90)*.85)+'cqh, '+(int(e.font_size,12,8,90)*.85)+'cqw)';setAnimation(n,st.animation??e.animation,true);
        let unit=e.unit??(e.type==='light'||e.type==='brightness'?'%':valueStates.find(validState)?.attributes?.unit_of_measurement||'');if(['window','door','openings','lock','switch','power','presence','battery','offline','text','name'].includes(e.type))unit=e.unit||'';if(other)unit=e.unit??other.attributes?.unit_of_measurement??'';if(st.text!==undefined||['count','active_count','inactive_count','custom','name','battery','fan'].includes(e.text_mode))unit='';
        if(v.advanced)this.updateAdvancedElement(v,b,rawStates);
        if(v.input){if(this.shadowRoot.activeElement!==v.input)this.updateControl(v.input,states,e.type);}
        if(v.power){const plan=powerPlan(h,ids);v.power.disabled=!plan.targets.length;v.power.hidden=['text','text_plain'].includes(e.display);v.powerIcon.style.color=plan.action==='turn_off'?'var(--primary-color)':'var(--secondary-text-color)';v.power.setAttribute('aria-label',this.t(plan.action==='turn_off'?'confirm_off':'confirm_on'));}
        if(v.text){if(st.text===undefined&&(!e.text_mode||['value','average'].includes(e.text_mode))){if(['media','nowplaying'].includes(e.type)&&states[0]?.state==='playing'&&!e.attribute)value=states[0].attributes?.media_title||value;if(e.type==='nowplaying'&&states[0]?.state!=='playing')value='—';if(e.type==='vacuum'&&validState(valueStates[0])){const state=valueStates[0].state;value=['cleaning','returning','docked','paused','idle','error'].includes(state)?this.t('vac_'+state):state;}}const displayText=value==='—'||!unit?value:value+' '+unit;if(e.type==='nowplaying')this.setNowPlayingText(v.text,displayText);else if(v.text.textContent!==displayText)v.text.textContent=displayText;v.text.hidden=e.display==='icon'||(v.graph&&e.show_value===false);if(v.power)v.text.setAttribute('aria-label',this.t('open_entity_list'));}
        if(v.icon){const vacuum=e.type==='vacuum'?vacuumStyle(states.find(validState)||states[0]):null;v.icon.setAttribute('icon',st.icon||(e.icon_from_entity?valueStates[0]?.attributes?.icon:null)||e.icon||vacuum?.[0]||DEFAULT_ICONS[e.type]||'mdi:circle');v.icon.hidden=['text','text_plain'].includes(e.display);if(e.icon_size!==undefined)v.icon.style.setProperty('--mdc-icon-size',int(e.icon_size,20,8,90)+'px');v.icon.style.color=st.color||gradient||e.color||vacuum?.[1]|| (states.some(s=>isActive(s,e))?'var(--primary-color)':'var(--secondary-text-color)');}
        if(v.graph){const val=numeric(value),lo=numeric(e.min)??0,hi=numeric(e.max)??100;const f=val!==null&&hi>lo?clamp((val-lo)/(hi-lo),0,1):0;if(v.fill){v.fill.style.transformOrigin=e.direction==='reverse'?'right center':'left center';v.fill.style.transform='scaleX('+f+')';}else v.graph.style.background='conic-gradient(var(--graph-color,var(--primary-color,#438ad9)) '+(f*360)+'deg,#8883 0)';}
        if(v.image){const url=st.image||e.image||states[0]?.attributes?.entity_picture||'';v.image.style.opacity=String(clamp(numeric(st.opacity)??numeric(e.opacity)??1,0,1));if(/^(https?:\/\/|\/(?!\/))/i.test(url)){if(v.image.getAttribute('src')!==url)v.image.setAttribute('src',url);}else v.image.removeAttribute('src');}
        v._stateCache={states:[...elementWatch].map(id=>[id,h.states[id]]),parentText:style.text};elementWatch=null;
      }
      const alarms=(b.alarms||[]).slice(0,10);for(const alarmConfig of alarms)watch(alarmDependencies(alarmConfig));const editing=this.config.editor_preview===true&&(!this.config.editor_selected_button||this.config.editor_selected_button===b.id),active=editing&&this.config.editor_show_alarms!==undefined?(this.config.editor_show_alarms?[...alarms].sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0)):[]):activeAlarms(h,alarms);const local=active.filter(a=>a.target!=='card'&&(!editing||!this.config.editor_focus_id)&&(!editing||!this.config.editor_focus_alarm||a.id===this.config.editor_focus_alarm)),global=active.filter(a=>a.target==='card').map(a=>({...a,_button:b}));allAlarms.push(...global);
      const plan=alarmPlan(local,a=>a.target==='main'?'main':a.target==='element'?'element:'+a.element_id:'button',ig,editing&&this.config.editor_show_alarms===true);
      for(const [target,a] of plan.surface){const dest=target==='main'?main:target.startsWith('element:')?iv.find(v=>v.e.id===target.slice(8))?.n:tile;this.applyAlarm(dest,a);}
      for(const extra of alarm.parentNode.querySelectorAll('.fb-extra-alarm'))extra.remove();
      alarm.hidden=true;alarm.replaceChildren();alarm.classList.remove('alarm-pulse','alarm-large');alarm.style.pointerEvents='none';delete alarm.dataset.bound;
      // Use a fresh interactive node when the active alarm changes, avoiding stale event callbacks.
      for(const [index,entry] of plan.messages.entries()){let n=alarm;if(index>0||entry.alarm.tap_action||entry.alarm.double_tap_action||entry.alarm.hold_action){n=node('div','alarm-message fb-extra-alarm');alarm.parentNode.append(n);}this.renderAlarmMessage(n,entry,b);}
      view._stateCache={entities:h.entities,devices:h.devices,areas:h.areas,language:h.language,locale:h.locale,width:this._viewportWidth,minute,states:[...localWatch].map(id=>[id,h.states[id]]),global};localWatch=null;
    }
    const globalConfigs=(this.config.alarms||[]).slice(0,10);const hasGlobal=globalConfigs.length>0||allAlarms.length>0;if(hasGlobal||this._hadGlobalAlarms){for(const alarmConfig of globalConfigs)watch(alarmDependencies(alarmConfig));allAlarms.push(...activeAlarms(h,globalConfigs).map(a=>({...a,target:'card',_button:{entity:a.entity}})));const global=allAlarms.sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));const g=outerGrid(this.config.grid);const plan=alarmPlan(global,()=> 'card',g);this.wrap.classList.remove('alarm-active','alarm-pulse');this.wrap.style.removeProperty('--alarm-color');this.clearAlarmFrame(this.wrap);if(plan.surface.has('card'))this.applyAlarm(this.wrap,plan.surface.get('card'));
    for(const extra of this.wrap.querySelectorAll('.fb-global-alarm'))extra.remove();
    for(const entry of plan.messages){const n=node('div','alarm-message fb-global-alarm');this.wrap.append(n);this.renderAlarmMessage(n,entry,entry.alarm._button);n._configuredPosition=entry.position;}
    }const layoutNeeded=visibilityChanged||hasGlobal||this._hadGlobalAlarms;this._hadGlobalAlarms=hasGlobal;this.watch=[...watched];if(layoutNeeded)this.reflow();this.queueAlarmFrames();this.updateDialog();
  }
});

installMethods(FlexButtonCard,{
 buildAdvancedElement(v,b){
  const {e,n}=v;v.advanced=true;
  const control=node('div','fb-advanced-control');control.style.cssText='display:flex;align-items:center;justify-content:center;flex-direction:column;gap:3px;width:100%;height:100%;min-height:0;min-width:0';n.append(control);v.advancedRoot=control;
  for(const ev of ['pointerdown','pointerup','click','dblclick','keydown'])control.addEventListener(ev,a=>a.stopPropagation());
  if(['dial','vertical_slider'].includes(e.type)){
   const input=node('input');input.type='range';input.style.cssText=e.type==='vertical_slider'?'writing-mode:vertical-lr;direction:rtl;height:75%;width:30px':'width:85%';input.min=e.min??0;input.max=e.max??100;input.step=e.step??1;input.setAttribute('aria-label',e.name||this.t(e.type));control.append(input);v.range=input;
   const val=node('span');control.append(val);v.advancedValue=val;
   if(e.type==='dial'){
 const dial=node('div');dial.style.cssText='position:relative;aspect-ratio:1;max-width:100%;height:72%;border-radius:50%;touch-action:none;cursor:pointer';dial.setAttribute('aria-hidden','true');control.prepend(dial);input.style.cssText='position:absolute;width:1px;height:1px;opacity:0';
 const draw=()=>{const f=clamp((Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min)||1),0,1);dial.style.background='conic-gradient(from 225deg,var(--primary-color) '+(f*270)+'deg,#8884 0 270deg,transparent 0)';};v.drawDial=draw;let pointer=null;
 const move=ev=>{const box=dial.getBoundingClientRect(),angle=(Math.atan2(ev.clientX-box.left-box.width/2,-(ev.clientY-box.top-box.height/2))*180/Math.PI+360)%360,relative=(angle-225+360)%360,f=relative>270?(relative>315?0:1):relative/270,step=Number(input.step)||1,lo=Number(input.min),hi=Number(input.max);input.value=String(clamp(lo+Math.round(f*(hi-lo)/step)*step,lo,hi));input.dispatchEvent(new Event('input'));};
 dial.addEventListener('pointerdown',ev=>{if(input.disabled||ev.button!==0)return;pointer=ev.pointerId;dial.setPointerCapture(pointer);move(ev);});dial.addEventListener('pointermove',ev=>{if(pointer===ev.pointerId)move(ev);});dial.addEventListener('pointerup',ev=>{if(pointer!==ev.pointerId)return;pointer=null;input.dispatchEvent(new Event('change'));});dial.addEventListener('pointercancel',()=>{pointer=null;});input.addEventListener('input',draw);draw();
 }
   input.addEventListener('input',()=>{val.textContent=input.value;});
   input.addEventListener('change',()=>{this.haptic('control');const id=v.advancedId;if(!id||this.config.editor_preview||!this.isConnected)return;const domain=id.split('.')[0],value=Number(input.value),map={light:['turn_on','brightness_pct'],climate:['set_temperature','temperature'],number:['set_value','value'],input_number:['set_value','value'],media_player:['volume_set','volume_level'],cover:['set_cover_position','position']};const m=map[domain];if(m)this._hass.callService(domain,m[0],{entity_id:id,[m[1]]:domain==='media_player'?value/100:value});});
  }else if(e.type==='mode_selector'){const select=node('select');select.style.maxWidth='100%';select.setAttribute('aria-label',e.name||this.t(e.type));control.append(select);v.modeSelect=select;select.addEventListener('change',()=>{const id=v.advancedId;if(!id||this.config.editor_preview||!this.isConnected)return;this.haptic('control');const domain=id.split('.')[0],map={input_select:['select_option','option'],select:['select_option','option'],climate:['set_hvac_mode','hvac_mode'],fan:['set_preset_mode','preset_mode']};const m=map[domain];if(m)this._hass.callService(domain,m[0],{entity_id:id,[m[1]]:select.value});});}
  else if(e.type==='sparkline'){const canvas=node('canvas');canvas.width=240;canvas.height=80;canvas.style.cssText='width:100%;height:70%';control.append(canvas);v.chart=canvas;const val=node('span');control.append(val);v.advancedValue=val;}
  else{const val=node('span');control.append(val);v.advancedValue=val;if(e.type==='countdown'){const row=node('div');row.style.cssText='display:flex;gap:3px';for(const action of ['start','pause','cancel']){const btn=node('button');btn.textContent=this.t(action);btn.addEventListener('click',()=>{if(!this.config.editor_preview&&this.isConnected&&v.advancedId?.startsWith('timer.'))this._hass.callService('timer',action,{entity_id:v.advancedId});});row.append(btn);}control.append(row);}}
 },
 updateAdvancedElement(v,b,states){
  const {e}=v,s=states.find(validState);const id=s?.entity_id||this.ids(b,e)[0];v.advancedId=id;
  if(v.range){const a=s?.attributes||{},domain=id?.split('.')[0],value=domain==='light'?(Number(a.brightness)||0)*100/255:domain==='climate'?a.temperature:domain==='media_player'?Number(a.volume_level)*100:domain==='cover'?a.current_position:numeric(s?.state);v.range.disabled=!s||!['light','climate','number','input_number','media_player','cover'].includes(domain);if(v.range!==this.shadowRoot.activeElement&&Number.isFinite(value))v.range.value=String(value);v.advancedValue.textContent=Number.isFinite(value)?String(Math.round(value*10)/10):'—';v.drawDial?.();}
  else if(v.modeSelect){const a=s?.attributes||{},options=a.options||a.hvac_modes||a.preset_modes||[];const key=JSON.stringify(options);if(v.modeKey!==key){v.modeKey=key;v.modeSelect.replaceChildren();for(const x of options){const o=node('option');o.value=x;o.textContent=x;v.modeSelect.append(o);}}v.modeSelect.disabled=!s||!options.length;v.modeSelect.value=a.preset_mode||s?.state||'';}
  else if(e.type==='aggregate'){const vals=states.map(x=>numeric(x?.state)).filter(x=>x!==null);const op=e.aggregate||'average';const value=op==='count'?states.filter(validState).length:!vals.length?null:op==='sum'?vals.reduce((a,x)=>a+x,0):op==='min'?Math.min(...vals):op==='max'?Math.max(...vals):vals.reduce((a,x)=>a+x,0)/vals.length;v.advancedValue.textContent=value===null?'—':String(Math.round(value*100)/100);}
  else if(e.type==='countdown'){const end=Date.parse(s?.attributes?.finishes_at||'');const sec=Number.isFinite(end)?Math.max(0,Math.ceil((end-Date.now())/1000)):null;v.advancedValue.textContent=sec===null?(s?.attributes?.remaining||s?.state||'—'):Math.floor(sec/3600)+':'+String(Math.floor(sec/60)%60).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
  else if(e.type==='sparkline'){v.advancedValue.textContent=s?.state||'—';if(!id||!this._hass?.callApi)return;const now=Date.now();if(v.historyId===id&&now-(v.historyAt||0)<60000)return;v.historyId=id;v.historyAt=now;const start=new Date(now-Math.max(1,Math.min(168,Number(e.history_hours)||24))*3600000).toISOString();this.sharedHistory(id,e.history_hours||24).then(data=>{if(v.historyId!==id||!v.chart.isConnected)return;const points=(data?.[0]||[]).map(x=>({value:numeric(x.state),time:typeof x.last_changed==='number'?x.last_changed*1000:Date.parse(x.last_changed||x.last_updated||'')})).filter(x=>x.value!==null);const vals=points.map(x=>x.value);const ctx=v.chart.getContext('2d');ctx.clearRect(0,0,240,80);if(vals.length<2)return;const lo=vals.reduce((a,x)=>Math.min(a,x),Infinity),hi=vals.reduce((a,x)=>Math.max(a,x),-Infinity);const timeMin=Date.parse(start),timeMax=now;const px=i=>Number.isFinite(points[i].time)?clamp((points[i].time-timeMin)/(timeMax-timeMin),0,1)*240:i/(vals.length-1)*240;for(const threshold of e.thresholds||[]){const value=Number(threshold.value);if(!Number.isFinite(value)||value<lo||value>hi)continue;const y=76-(value-lo)/(hi-lo||1)*72;ctx.strokeStyle=threshold.color||'#e9a23b';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(240,y);ctx.stroke();}ctx.strokeStyle=e.color||'#438ad9';ctx.lineWidth=2;ctx.beginPath();vals.forEach((x,i)=>{const a=px(i),y=76-(x-lo)/(hi-lo||1)*72;i?ctx.lineTo(a,y):ctx.moveTo(a,y);});ctx.stroke();if(e.fill){ctx.lineTo(px(vals.length-1),80);ctx.lineTo(px(0),80);ctx.closePath();ctx.globalAlpha=.16;ctx.fillStyle=e.color||'#438ad9';ctx.fill();ctx.globalAlpha=1;}if(e.show_min_max)v.advancedValue.textContent=(s?.state||'—')+' · '+lo+'–'+hi;}).catch(()=>{});}
 }
});

installMethods(FlexButtonCard,{
 installPageNavigation(tile,b){
  if(this.config.editor_preview||!(b.pages?.length>1))return;
  const get=()=>{let s=this._pageState.get(b.id);if(!s){s={index:b._pageIndex||0,at:Date.now()};this._pageState.set(b.id,s);}return s;};
  tile.addEventListener('pointerdown',()=>{get().active=true;},{capture:true});
  for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave'])tile.addEventListener(event,()=>{const s=get();s.active=false;s.at=Date.now();},{capture:true});
  tile.addEventListener('focusin',()=>{get().active=true;});tile.addEventListener('focusout',()=>{const s=get();s.active=false;s.at=Date.now();});
  const pc=b.page_cycle||{};if(pc.navigation===false&&pc.indicator===false)return;
  const bar=node('div','fb-page-navigation');bar.style.cssText='position:absolute;bottom:2px;left:15%;right:15%;display:flex;align-items:center;justify-content:center;gap:4px;z-index:110;pointer-events:none;font-size:10px';
  const button=(delta,label)=>{const n=node('button');n.type='button';n.textContent=delta<0?'‹':'›';n.setAttribute('aria-label',this.t(label));n.style.cssText='pointer-events:auto;padding:0 6px;min-height:20px';for(const ev of ['pointerdown','pointerup','dblclick','keydown'])n.addEventListener(ev,e=>e.stopPropagation());n.addEventListener('click',e=>{e.stopPropagation();this.changePage(b.id,delta);});return n;};
  if(pc.navigation!==false)bar.append(button(-1,'previous_page'));if(pc.indicator!==false){const label=node('span');label.textContent=(Number(b._pageIndex||0)+1)+' / '+b.pages.length;bar.append(label);}if(pc.navigation!==false)bar.append(button(1,'next_page'));tile.append(bar);
 }
});

installMethods(FlexButtonCard,{
 sharedHistory(id,hours){
   const period=Math.max(1,Math.min(168,Number(hours)||24)),key=period+':'+id,now=Date.now();this._historyCache ||= new Map();const old=this._historyCache.get(key);if(old&&now-old.at<60000)return old.promise;
   this._historyPending ||= new Map();let batch=this._historyPending.get(period);
   if(!batch){batch=new Map();this._historyPending.set(period,batch);queueMicrotask(()=>{this._historyPending.delete(period);const ids=[...batch.keys()],start=new Date(Date.now()-period*3600000).toISOString();Promise.resolve().then(()=>this._hass.callApi('GET','history/period/'+start+'?filter_entity_id='+encodeURIComponent(ids.join(','))+'&minimal_response&no_attributes')).then(data=>{const byId=new Map((data||[]).filter(x=>x[0]?.entity_id).map(x=>[x[0].entity_id,x]));if(ids.length===1&&data?.[0]&&!byId.size)byId.set(ids[0],data[0]);for(const [id,resolve] of batch)resolve([byId.get(id)||[]]);}).catch(()=>{for(const resolve of batch.values())resolve([]);});});}
   const promise=new Promise(resolve=>batch.set(id,resolve));this._historyCache.set(key,{at:now,promise});if(this._historyCache.size>256)for(const [k,v] of this._historyCache){if(now-v.at>=60000||this._historyCache.size>256)this._historyCache.delete(k);if(this._historyCache.size<=256)break;}return promise;
 },
 replaceAdvancedTiles(next){
   const previous=this.config,withoutButtons=x=>{const {buttons,...rest}=x;return rest;};if(!previous||JSON.stringify(withoutButtons(previous))!==JSON.stringify(withoutButtons(next))||previous.buttons.length!==next.buttons.length||this.views.length!==next.buttons.length)return false;
   const changed=[];for(let i=0;i<next.buttons.length;i++){const a=previous.buttons[i],b=next.buttons[i];if(a.id!==b.id)return false;if(JSON.stringify(a)===JSON.stringify(b))continue;const structural=x=>JSON.stringify([x.position,x.modern_position,x.free_position,x.honeycomb_position,x.honeycomb_snap_slot,x.half_slot,x.octagon_slot,x.button_size,x.size_mode,x.shape,x.honeycomb_shape,x.visibility,x.condition]);if(structural(a)!==structural(b))return false;changed.push(i);}
   if(!changed.length)return true;
   const g=outerGrid(next.grid),compact=compactEnabled(next),honey=next.outer_layout==='honeycomb';this.config=next;for(const i of changed){const old=this.views[i],resolved=resolveButton(next.buttons[i],next.templates),b={...resolved,scaling:effectiveScaling(next,resolved),shape:effectiveButtonShape(next,resolved)},p=compact||honey?null:rect(next.buttons[i].position,g),view=this.buildTile(b,i,next.buttons.length,this.wrap,g,p,compact,honey);if(!view)return false;this.clearAlarmFrame(old.tile);old.tile.replaceWith(view.tile);this.views[i]=view;}
   this._layoutKey=null;this.reflow();this.queueAlarmFrames();this._partialBuildCount=(this._partialBuildCount||0)+changed.length;return true;
 }
});

installMethods(FlexButtonCard,{
 setNowPlayingText(n,value){const text=String(value??'');if(n._marqueeText===text)return;n._marqueeText=text;n.classList.add('fb-nowplaying');const track=node('span','fb-nowplaying-track');track.textContent=text;if(n.firstElementChild)this._marqueeObserver?.unobserve(n.firstElementChild);n.replaceChildren(track);n._marqueeExcess=null;n.classList.remove('overflow');n.style.removeProperty('--marquee-distance');n.style.removeProperty('--marquee-duration');(this._marqueeNodes ||= new Set()).add(n);if(typeof ResizeObserver==='function'){this._marqueeObserver ||= new ResizeObserver(()=>this.queueNowPlayingMeasure());this._marqueeObserver.observe(n);this._marqueeObserver.observe(track);}this.queueNowPlayingMeasure();},
 queueNowPlayingMeasure(){if(!this._marqueeNodes?.size||this._marqueeRaf)return;this._marqueeRaf=requestAnimationFrame(()=>{this._marqueeRaf=0;const changes=[];for(const n of this._marqueeNodes){if(!n.isConnected){this._marqueeNodes.delete(n);continue;}const track=n.firstElementChild;if(!track||n.hidden||!n.getClientRects().length)continue;const parent=n.parentElement;if(!parent)continue;const ps=getComputedStyle(parent),siblings=[...parent.children].filter(x=>x!==n&&!x.hidden);const gap=parseFloat(ps.columnGap)||0;const usable=parent.clientWidth-(parseFloat(ps.paddingLeft)||0)-(parseFloat(ps.paddingRight)||0)-siblings.reduce((sum,x)=>sum+x.getBoundingClientRect().width,0)-gap*siblings.length;const available=n.clientWidth||Math.max(0,usable);const excess=Math.ceil(Math.max(track.scrollWidth,track.getBoundingClientRect().width)-available);if(available>0)changes.push([n,excess]);}for(const [n,excess] of changes){const active=excess>1;if(n._marqueeExcess===excess&&n.classList.contains('overflow')===active)continue;n._marqueeExcess=excess;n.classList.toggle('overflow',active);if(active){n.style.setProperty('--marquee-distance',-excess+'px');n.style.setProperty('--marquee-duration',Math.max(4,excess/28*2+2)+'s');}}});}
});

const EDITOR_CSS = '.fb-compact-box.fb-live-hidden{opacity:.55;border-style:dotted!important}.fb-compact-box.fb-filtered-out{display:none!important}.fb-half-slot{position:absolute;pointer-events:auto;background:color-mix(in srgb,var(--primary-color,#1680bc) 20%,transparent)!important;color:var(--primary-color,#1680bc);border:0!important;padding:0!important;cursor:pointer;font-size:20px}.fb-direct-grid .fb-alarm-box{border-color:var(--error-color,#e34c4c);background:#e34c4c18}.fb-direct-grid .fb-alarm-box.selected{border:2px solid var(--error-color,#e34c4c)}.fb-snap-slots{position:absolute;inset:0;pointer-events:none;z-index:0}.fb-snap-slot{position:absolute;pointer-events:auto;padding:0!important;margin:0;box-sizing:border-box;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);border:0!important;background:color-mix(in srgb,var(--primary-color,#1680bc) 13%,transparent)!important;cursor:pointer}.fb-snap-slot::after{content:"+";color:var(--primary-color,#1680bc);font-size:20px}.fb-snap-guide{position:absolute;z-index:8;pointer-events:none;background:var(--primary-color,#1680bc);box-shadow:0 0 2px var(--card-background-color,#fff)}.fb-snap-guide[hidden]{display:none!important}.fb-snap-x{width:1px;top:0;bottom:0}.fb-snap-y{height:1px;left:0;right:0}.fb-compact-box{position:absolute;margin:0;padding:0!important;box-sizing:border-box;border:1px dashed transparent!important;background:transparent!important;touch-action:none;cursor:grab;z-index:1}.fb-compact-box.selected{border-color:var(--primary-color,#1680bc)!important}.fb-compact-resize{position:absolute;bottom:7%;right:12%;width:18px;height:18px;border-radius:4px 0 0 0;background:var(--primary-color,#1680bc);cursor:nwse-resize;touch-action:none}.fb-compact-box:not(.selected) .fb-compact-resize{opacity:.55}.fb-compact-size{display:grid;gap:8px;min-width:0}.fb-compact-size input{min-width:0;width:100%;box-sizing:border-box}.fb-honey-resize{position:absolute;bottom:5%;right:27%;width:17px;height:17px;border-radius:4px 0 0 0;background:var(--primary-color,#438ad9);cursor:nwse-resize;touch-action:none}.fb-honey-cell:not(.selected) .fb-honey-resize{opacity:.55}.fb-unified-layout{position:relative;isolation:isolate;width:100%;min-width:0}.fb-unified-layout>.fb-layout-preview{position:absolute;inset:0 auto auto 0;width:100%;pointer-events:none;z-index:0}.fb-unified-layout .fb-honey-cell{z-index:1}.fb-unified-layout .fb-honey-cell.filled{background:transparent!important;color:transparent!important}.fb-unified-layout .fb-honey-cell.selected{background:#438ad925!important;outline:2px solid var(--primary-color);outline-offset:-3px}.fb-unified-layout .fb-honey-cell:not(.filled){background:#8882;border:1px dashed #8885}.fb-unified-grid{aspect-ratio:auto!important;min-height:0!important;border:0!important;background:transparent;z-index:1}.fb-unified-grid .fb-outer-box{background:transparent!important;color:transparent!important}.fb-unified-grid .fb-outer-box .fb-handle{color:var(--primary-color)}.fb-unified-grid .fb-outer-box::before{display:none!important}.fb-unified-grid .fb-cell{background:transparent!important;border-color:#8882!important}.fb-unified-grid .fb-cell.collision{background:#e55a!important}.fb-layout-commit{position:relative;background:var(--card-background-color,#fff);padding:6px;z-index:0}.fb-layout-preview-stage{border:1px dashed var(--divider-color,#8886);border-radius:8px;padding:8px;max-height:420px;overflow:auto;min-width:0}.fb-layout-preview{display:block}.fb-sort-handle{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;flex:0 0 34px;font-size:20px!important;padding:2px!important;min-height:40px}.fb-sort-target{outline:2px dashed var(--primary-color,#1680bc);outline-offset:-2px}.fb-sorting{opacity:.55}.fb-element-list{display:grid;gap:6px}.fb-element-list-row{border:1px solid var(--divider-color,#8885);border-radius:10px;padding:4px;min-width:0}.fb-element-list-header{display:flex;gap:4px;align-items:center}.fb-element-edit{display:flex;align-items:center;justify-content:space-between;flex:1;min-width:0;text-align:left;background:transparent!important;border:0!important}.fb-element-edit span{overflow:hidden;text-overflow:ellipsis}.fb-element-delete{font-size:24px!important}.fb-element-list-row>.fb-context-editor{margin:4px 0;padding:6px}.fb-element-list-row>.fb-context-editor>summary{display:none}.fb-outer-box[data-shape=honeycomb_cell]{container-type:size}.fb-outer-box[data-shape=honeycomb_cell]::before{inset:auto;left:50%;top:50%;width:min(100cqw,calc(100cqh * 1.154700538));height:auto;aspect-ratio:1.154700538;transform:translate(-50%,-50%);border-radius:0;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)}.fb-layout-presets,.fb-area-proposal{display:grid;gap:8px;margin:8px 0;padding:8px;border:1px solid var(--divider-color,#8885);border-radius:10px}.fb-layout-presets select,.fb-area-proposal button{width:100%;min-height:44px}.fb-outer-box{isolation:isolate;background:transparent!important}.fb-outer-box::before{content:"";position:absolute;inset:1px;z-index:-1;background:var(--secondary-background-color,#484848);border-radius:12px}.fb-outer-box[data-shape=oval]::before,.fb-outer-box[data-shape=circle]::before{border-radius:50%}.fb-outer-box[data-shape=hexagon]::before,.fb-outer-box[data-shape=rounded_hexagon]::before{clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);border-radius:0}.fb-outer-box[data-shape=rectangle]::before,.fb-outer-box[data-shape=square]::before{border-radius:0}.fb-standard-slot{display:grid;place-items:center;pointer-events:none;border:1px dashed #73c89688;color:var(--primary-text-color);font-size:10px;opacity:.7;z-index:0}.fb-honey-editor{position:relative;width:100%;margin:12px 0;touch-action:pan-y}.fb-honey-editor .fb-honey-cell{position:absolute;margin:0;padding:4px;box-sizing:border-box;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);border:0;border-radius:0;background:var(--divider-color,#8884);overflow:hidden;font-size:12px;touch-action:none;user-select:none;-webkit-user-select:none}.fb-honey-editor .fb-honey-cell.filled{background:var(--secondary-background-color,#484848);color:var(--primary-text-color)}.fb-honey-editor .fb-honey-cell.selected{background:var(--primary-color,#1680bc);color:var(--text-primary-color,#fff)}.fb-context-editor{display:grid;gap:8px}.fb-element-title{display:flex;align-items:center;gap:8px;padding:8px 0}.fb-element-group{margin:6px 0}.fb-element-group>summary{padding:5px 0;line-height:1.4}.fb-element-group>summary small{display:block;color:var(--secondary-text-color);font-weight:400;font-size:12px;margin-left:12px}.fb-element-group[open]>summary{margin-bottom:10px}.fb-element-group>label{margin-bottom:10px}.fb-element-group label>input:not([type=checkbox]),.fb-element-group label>select,.fb-element-group label>textarea{width:100%;min-height:40px}.fb-position-options{font-size:13px}.fb-element-group>small{display:block;color:var(--secondary-text-color);margin:4px 0 8px}.fb-preview-stage{position:relative;min-width:0}.fb-grid.fb-direct-grid{position:absolute;min-height:0;aspect-ratio:auto;box-sizing:border-box;border:0;z-index:5;touch-action:pan-y}.fb-direct-grid .fb-box{touch-action:none;background:#438ad91c;color:var(--primary-text-color);text-shadow:0 1px 3px var(--card-background-color,#000);border:1px dashed #438ad9;white-space:nowrap;overflow:hidden;font-size:10px;padding:0;user-select:none;-webkit-user-select:none}.fb-direct-grid .fb-box.selected{background:#438ad944;border:2px solid var(--primary-color,#438ad9)}.fb-direct-grid .fb-handle{width:12px;height:12px;border-top-left-radius:3px}.fb-direct-grid .fb-cell{border-color:#8297b455}.fb-direct-grid .fb-cell.used{background:transparent}.fb-direct-grid .fb-cell.collision{background:repeating-linear-gradient(45deg,#d34c4c66 0 3px,#d34c4c11 3px 6px)}.fb-quick-position{display:grid;gap:6px;margin-top:8px}.fb-quick-position select,.fb-quick-position input{width:100%;min-width:0}.fb-quick-fields{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.fb-position-hint{display:block;margin:6px 0;color:var(--secondary-text-color)}:host{display:block;width:100%;min-width:0}.fb-panel{width:100%;min-width:0;grid-template-columns:minmax(0,1fr);box-sizing:border-box}.fb-panel>*{min-width:0;max-width:100%;box-sizing:border-box}.fb-panel details,.fb-panel label{min-width:0;box-sizing:border-box}.fb-editor-heading{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}.fb-editor-heading strong{font-size:18px}.fb-history{display:flex;gap:4px;flex-wrap:wrap}.fb-button-list{display:grid;gap:8px;margin:8px 0}.fb-button-list-row{display:flex;align-items:center;gap:6px;border:1px solid var(--divider-color,#8885);border-radius:10px;padding:4px;min-width:0}.fb-button-edit{display:flex;align-items:center;gap:8px;flex:1;min-width:0;min-height:44px;text-align:left;border:0!important;background:transparent!important}.fb-button-edit span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.fb-button-edit ha-icon,.fb-icon-action ha-icon{--mdc-icon-size:20px;flex-shrink:0}.fb-button-row-actions{display:flex;flex:0 0 auto;gap:2px}.fb-icon-action{display:grid;place-items:center;min-height:40px;width:32px;padding:4px!important;border:0!important;background:transparent!important}.fb-count{display:block;color:var(--secondary-text-color);text-align:right}.fb-add-button,.fb-element-add{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin:8px 0}.fb-panel .fb-add-button select,.fb-panel .fb-element-add select,.fb-panel .fb-element-add input{display:block;min-width:0;width:100%;min-height:44px;box-sizing:border-box}.fb-panel .fb-primary{width:100%;min-height:44px;background:var(--primary-color,#1680bc);color:var(--text-primary-color,#fff);border-color:transparent;font-weight:600}.fb-editor-nav{display:grid;gap:8px}.fb-editor-nav strong{font-size:17px;overflow-wrap:anywhere}.fb-back{text-align:left}.fb-panel .fb-tabs button{min-width:0;overflow-wrap:anywhere;padding:8px 4px;min-height:44px}.fb-panel select{max-width:100%}.fb-panel .fb-row select{flex:1 1 140px;min-width:min(100%,140px)}.fb-main-box{border-style:dashed!important;background:#8297b42a!important}.fb-box.fb-live-hidden{opacity:.55;border-style:dotted;text-decoration:line-through}.fb-box.fb-live-hidden::before{content:"◌";margin-right:3px}.fb-box.selected{outline:2px solid var(--primary-color);outline-offset:-2px}.fb-panel>details[hidden]{display:none!important}.fb-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.fb-tabs button[aria-pressed=true]{background:var(--primary-color);color:var(--text-primary-color,#fff)}.fb-box.fb-config-hidden{opacity:.55;text-decoration:line-through}.fb-box.fb-auto{border-style:dashed}.fb-panel .fb-row input[type=search]{flex:1;min-width:100px}.fb-panel{display:grid;gap:8px}.fb-panel details{border:1px solid var(--divider-color,#8885);border-radius:8px;padding:8px}.fb-panel summary{cursor:pointer;font-weight:600}.fb-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.fb-row select{flex:1;min-width:80px}.fb-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:8px}.fb-panel input,.fb-panel select,.fb-panel textarea{font:inherit;min-width:0;color:var(--primary-text-color);background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#8885);border-radius:6px;padding:6px;box-sizing:border-box}.fb-panel textarea{width:100%;min-height:110px}.fb-grid{display:grid;position:relative;min-height:170px;aspect-ratio:1.35;touch-action:none;border:1px solid var(--divider-color,#8888);overflow:hidden}.fb-cell{box-sizing:border-box;border:1px solid #8883;min-width:0;pointer-events:none}.fb-cell.used{background:#438ad933}.fb-cell.collision{background:repeating-linear-gradient(45deg,#d34c4c88 0 3px,#d34c4c22 3px 6px)}.fb-cell.outside{background:repeating-linear-gradient(135deg,#8885 0 3px,transparent 3px 6px)}.fb-box{position:relative;z-index:2;min-width:0;min-height:0;border:1px solid #438ad9;background:#438ad92a;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:11px;cursor:grab;touch-action:none;padding:2px;box-sizing:border-box;text-align:center}.fb-box.selected{z-index:4;border:2px solid var(--primary-color,#438ad9)}.fb-handle{position:absolute;bottom:0;right:0;width:18px;height:18px;background:var(--primary-color,#438ad9);cursor:nwse-resize;touch-action:none}.fb-legend{font-size:12px;color:var(--secondary-text-color);line-height:1.5}.fb-error{color:var(--error-color,#b00020)}.fb-preview{max-width:100%;pointer-events:none}.fb-panel button:disabled{opacity:.5}.fb-panel .fb-box:focus-visible{outline:2px solid var(--primary-color)}.fb-panel label.fb-check{display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:8px;min-width:0}.fb-panel label.fb-check input[type=checkbox]{flex:0 0 auto;width:18px;height:18px;margin:0;padding:0}.fb-check-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.fb-panel .fb-check-pair label{font-size:12px}.fb-selected-settings{display:grid;gap:8px}.fb-panel .fb-global-layout{margin:0}.fb-panel .fb-edit-selected{width:100%}.fb-panel .fb-drag-toggle{margin:4px 0}.fb-panel .fb-grid,.fb-panel .fb-box,.fb-panel .fb-compact-box,.fb-panel .fb-honey-editor .fb-honey-cell,.fb-panel .fb-direct-grid .fb-box{touch-action:pan-y}.fb-panel .fb-handle,.fb-panel .fb-compact-resize,.fb-panel .fb-honey-resize,.fb-panel .fb-drag-enabled .fb-box,.fb-panel .fb-drag-enabled .fb-compact-box,.fb-panel .fb-drag-enabled .fb-honey-cell,.fb-panel .fb-drag-enabled.fb-grid{touch-action:none}.fb-support{margin-top:16px;display:grid;grid-template-columns:32px 1fr;gap:12px;padding:16px;border:1px solid var(--divider-color,#8885);border-radius:16px;background:var(--secondary-background-color,var(--card-background-color,#fff))}.fb-support>ha-icon{color:var(--primary-color);--mdc-icon-size:26px}.fb-support-copy{display:grid;gap:4px}.fb-support-copy small{color:var(--secondary-text-color);line-height:1.4}.fb-support-links{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px}.fb-support-links a{display:flex;align-items:center;justify-content:center;gap:6px;flex:1;padding:9px 12px;border:1px solid var(--divider-color,#8885);border-radius:10px;text-decoration:none}.fb-support-links a ha-icon{--mdc-icon-size:18px}.fb-touch-ready{outline:2px solid var(--primary-color)!important}.fb-touch-grip{outline:2px solid var(--primary-color)}.fb-panel .fb-snap-slot{font-size:20px;color:var(--primary-color)}.fb-panel .fb-grid,.fb-panel .fb-box,.fb-panel .fb-compact-box,.fb-panel .fb-honey-editor,.fb-panel .fb-honey-editor .fb-honey-cell,.fb-panel .fb-direct-grid,.fb-panel .fb-direct-grid .fb-box{touch-action:none}.fb-panel .fb-unified-layout>.fb-layout-preview,.fb-panel .fb-preview{pointer-events:none!important}.fb-panel .fb-compact-box,.fb-panel .fb-honey-cell,.fb-panel .fb-box{pointer-events:auto!important;user-select:none;-webkit-user-select:none}.fb-panel .fb-compact-box{background:transparent!important;clip-path:none}.fb-panel .fb-element-add{display:flex;align-items:center;gap:8px}.fb-panel .fb-element-add select{flex:1;min-width:0}.fb-panel .fb-element-add button{flex:0 0 42px}.fb-light-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px}.fb-light-heading{font-weight:600;margin-top:8px}.fb-panel .fb-snap-slot{font-size:0}.fb-panel .fb-magnet-settings{display:grid;gap:6px}.fb-typography{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:12px}.fb-typography .fb-check{min-height:36px}.fb-typography input:not([type=checkbox]){width:100%;min-width:0;box-sizing:border-box}.fb-drag-ghost{position:absolute;pointer-events:none;z-index:10000;border:2px dashed var(--primary-color,#438ad9);background:color-mix(in srgb,var(--primary-color,#438ad9) 22%,transparent);box-sizing:border-box;border-radius:12px}.fb-drag-ghost[hidden]{display:none!important}.fb-design-fields{display:grid;gap:8px}.fb-panel .fb-drag-ghost,.fb-panel .fb-grid-drag-ghost{z-index:2147483640!important;pointer-events:none!important;box-sizing:border-box;border:3px dashed var(--primary-color,#438ad9)!important;background:rgba(67,138,217,.35)!important;color:var(--primary-text-color,#fff);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;outline:1px solid var(--primary-text-color,#fff);border-radius:8px}.fb-panel .fb-grid-drag-ghost{position:relative;min-width:0;min-height:0}.fb-panel .fb-drag-ghost[hidden],.fb-panel .fb-grid-drag-ghost[hidden]{display:none!important}.fb-drag-source{opacity:.55}.fb-panel .fb-snap-slot,.fb-panel .fb-half-slot{font-size:20px!important}.fb-panel{overflow-anchor:none}.fb-panel .fb-drag-ghost,.fb-panel .fb-grid-drag-ghost{background:transparent!important;border:0!important;outline:none!important;opacity:.65;border-radius:0;display:block;overflow:hidden}.fb-panel .fb-drag-ghost>* ,.fb-panel .fb-grid-drag-ghost>*{pointer-events:none!important}.fb-panel .fb-drag-source{opacity:1}.fb-page-detail{padding:8px;display:grid;gap:8px;min-width:0}.fb-page-preview{display:block;max-width:350px;width:100%;margin:auto}.fb-page-detail .fb-element-list{min-width:0}.fb-context-menu button{flex:1 1 40%}.fb-dynamic-target-layer{position:absolute;inset:0;pointer-events:none;z-index:5}.fb-dynamic-target{position:absolute;pointer-events:auto;background:transparent!important;border:1px dashed var(--primary-color)!important;display:flex;justify-content:flex-end;align-items:flex-start}.fb-dynamic-target span{background:var(--card-background-color);border-radius:8px;padding:2px 6px}.fb-dynamic-fields{display:grid;gap:8px;padding:8px 0}.fb-dynamic-fields select[multiple]{min-height:60px}.fb-dynamic-result{padding:4px 0}.fb-context-menu .fb-context-close{flex:0 0 34px;margin-left:auto}.fb-context-menu button{min-height:44px;font-size:15px;flex:1 1 43%;padding:10px}.fb-context-heading{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px}.fb-context-heading .fb-context-close{flex:0 0 44px;font-size:24px}.fb-panel .fb-grid-drag-ghost:not([hidden]){display:block!important;position:relative;min-width:0;min-height:0;overflow:visible;opacity:.8;outline:1px dashed var(--primary-color)!important}.fb-panel .fb-grid-drag-ghost:not([hidden])>*{visibility:visible!important}.fb-context-menu button{min-height:44px;font-size:13px;padding:6px}.fb-context-heading .fb-context-close{flex:0 0 44px}.fb-preview-stage>.fb-grid-drag-ghost:not([hidden]){position:absolute!important;z-index:2147483640!important;pointer-events:none!important;display:block!important;background:var(--card-background-color,#222)!important;opacity:.85!important;outline:2px dashed var(--primary-color,#438ad9)!important}.fb-button-list,.fb-button-manager,.fb-add-button,.fb-add-button label{width:100%;min-width:0;box-sizing:border-box}.fb-add-button select{width:100%!important;min-width:0;box-sizing:border-box}';

const SHAPES=['square','rounded_square','hexagon','rounded_hexagon','honeycomb_cell','circle','oval','rectangle','rounded_rectangle'];
const TYPES=['name','text','sensor','light','temperature','climate','humidity','co2','openings','window','door','lock','switch','cover','battery','offline','vacuum','media','nowplaying','presence','power','icon','line','progress','ring','image','spacer','brightness','color','hue','saturation','color_temperature','dial','vertical_slider','sparkline','mode_selector','countdown','aggregate'];

class FlexButtonEditor extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.selectedButton=null;this.selectedElement=null;this.scope='outer';this.editorTab='elements';this.editingTemplate=null;this.undoStack=[];this.redoStack=[];this._opened=new Set(['overall_layout','visual_editor','preview']);this.previewGrid=true;}
  setConfig(c){if(this.config&&JSON.stringify(normalizeEditorConfig(c))===JSON.stringify(this.config))return;this.config=normalizeEditorConfig(c);this._layoutDraft=null;this._layoutDirty=false;this.undoStack=[];this.redoStack=[];this.render();}
  set hass(h){const old=this._hass?.language;this._hass=h;if(old!==h?.language)this.render();else{if(this.preview)this.preview.hass=h;if(this.layoutPreview)this.layoutPreview.hass=h;}for(const panel of this.shadowRoot.querySelectorAll('.fb-card-config'))panel._fbUpdateHass?.(h);this.refreshRasterVisibility();for(const picker of this.shadowRoot.querySelectorAll('ha-entity-picker,input'))if(picker._fbResolveEntity){const id=picker._fbResolveEntity();if(id&&picker.value!==id&&picker!==this.shadowRoot.activeElement)picker.value=id;}}
  t(key){return tr(this._hass,key);}
  emit(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:structuredClone(this.config)},bubbles:true,composed:true}));}
  change(fn){if(this._layoutDirty&&!window.confirm(this.t('layout_discard_confirm')))return;this.captureOpenSections();const before=structuredClone(this.config);this.undoStack.push(before);if(this.undoStack.length>50)this.undoStack.shift();this.redoStack=[];fn();const dirty=this._layoutDirty;this._layoutDraft=null;this._layoutDirty=false;if(dirty||!this.refreshEditorChange(before))this.render();this.emit();}
  history(undo){const from=undo?this.undoStack:this.redoStack,to=undo?this.redoStack:this.undoStack;if(!from.length)return;to.push(structuredClone(this.config));this.config=from.pop();this._layoutDraft=null;this._layoutDirty=false;this.render();this.emit();}
  selected(){if(this.editingTemplate){const template=(this.config.templates||[]).find(t=>t.id===this.editingTemplate);if(template)return template;this.editingTemplate=null;}const a=this.config.buttons;let b=a.find(b=>b.id===this.selectedButton);if(!b){b=a[0];this.selectedButton=b?.id||null;}return b;}
}

/* FlexButtonEditor – fields. */
installMethods(FlexButtonEditor, {
  action(parent,key,fn,disabled=false){const e=node('button');e.dataset.editorKey='action:'+key;e.type='button';e.textContent=this.t(key);e.disabled=disabled;e.addEventListener('click',ev=>this.withEditorAnchor(e,()=>fn(ev)));parent.append(e);return e;},
  field(parent,key,value,fn,opts={}){
    const l=node('label');l.dataset.editorKey='field:'+key;l.textContent=this.t(key);const nativeType=!opts.options&&!opts.type?(['entity','value_entity','text_entity','background_entity','main_entity','light_entity','action_entity'].includes(key)?'ha-entity-picker':key==='area'?'ha-area-picker':key==='icon'?'ha-icon-picker':null):null;const native=nativeType&&customElements.get(nativeType);const e=node(native?nativeType:opts.options?'select':'input');e.setAttribute('aria-label',this.t(key));if(native){l.textContent='';e.hass=this._hass;e.label=this.t(key);e.value=value??'';if(nativeType==='ha-entity-picker'){const initial=value??'';customElements.whenDefined(nativeType).then(()=>{if(e.isConnected&&!e.value&&initial)e.value=initial;});}e.addEventListener('value-changed',ev=>{ev.stopPropagation();this.withEditorAnchor(e,()=>fn(ev.detail?.value??''));});l.append(e);parent.append(l);return e;}if(opts.options){for(const v of opts.options){const o=node('option');o.value=v;o.textContent=v==='card'?'Card Popup':this.t(v);e.append(o);}}else{e.type=opts.type||'text';if(opts.min!==undefined)e.min=opts.min;if(opts.max!==undefined)e.max=opts.max;if(opts.type==='number'&&opts.max===1)e.step='0.05';}
    if(e.type==='checkbox'){e.checked=!!value;l.classList.add('fb-check');}else e.value=value??'';
    e.addEventListener('change',()=>this.withEditorAnchor(e,()=>fn(e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value)));if(e.type==='checkbox')l.prepend(e);else l.append(e);parent.append(l);return e;
  },
  multiField(parent,key,values,fn){if(customElements.get('ha-selector')&&this._hass){const l=node('label');l.dataset.editorKey='field:'+key;l.textContent=this.t(key);const e=node('ha-selector');e.hass=this._hass;e.selector={entity:{multiple:true}};e.value=values;e.addEventListener('value-changed',ev=>{ev.stopPropagation();this.withEditorAnchor(e,()=>fn(asList(ev.detail?.value)));});l.append(e);parent.append(l);}else this.field(parent,key,values.join(', '),v=>fn(v.split(',').map(s=>s.trim()).filter(Boolean)));},
  section(root,key){const d=node('details');d.dataset.section=key;d.open=this._opened.has(key);const s=node('summary');s.textContent=this.t(key);d.append(s);d.addEventListener('toggle',()=>{if(!d.isConnected)return;if(d.open)this._opened.add(key);else this._opened.delete(key);});root.append(d);return d;},
  posFields(parent,item,g,commit=fn=>this.change(fn),resize=null){
    const p=rect(item.position,g),row=node('div','fb-fields');parent.append(row);
    this.field(row,'position_mode',item.position?.mode||'fixed',v=>commit(()=>{item.position={...p,...(v==='auto'?{mode:'auto'}:{})};}),{options:['fixed','auto']});
    for(const k of ['x','y','w','h'])this.field(row,k,p[k],v=>{if(resize&&['w','h'].includes(k)){resize({...p,[k]:v});return;}commit(()=>{item.position={...rect({...p,[k]:v},g),...(item.position?.mode==='auto'?{mode:'auto'}:{})};});},{type:'number',min:1,max:k==='x'||k==='w'?g.cols:k==='h'&&resize?undefined:g.rows});
  },
  resizeGrid(parent,g,fn,commit=cb=>this.change(cb),outer=false){const row=node('div','fb-fields');parent.append(row);for(const k of ['cols','rows'])this.field(row,k,g[k],v=>commit(()=>fn((outer?outerGrid:grid)({...g,[k]:v}))),{type:'number',min:1,max:outer?undefined:20});}
});

/* FlexButtonEditor – conditions-actions. */
installMethods(FlexButtonEditor, {
  conditionFields(parent,c){const hint=node('small');hint.textContent=this.t('own_condition_hint');parent.append(hint);for(const k of ['entity','attribute'])this.field(parent,k,c[k]||'',v=>this.change(()=>{c[k]=v;}));this.field(parent,'trigger',c.trigger||'true',v=>this.change(()=>{c.trigger=v;}),{options:['true','false','above','below','at_least','at_most','inside','outside','equals']});this.field(parent,'time_since',c.time_since===true,v=>this.change(()=>{c.time_since=v;}),{type:'checkbox'});for(const k of ['value','from','to'])this.field(parent,k,c[k]??'',v=>this.change(()=>{c[k]=v;}));},
  visibilityFields(parent,c){this.field(parent,'visibility',c.visibility||'always',v=>this.change(()=>{c.visibility=v;if(v==='condition'&&!c.condition)c.condition={trigger:'true'};}),{options:['always','active','hidden','condition']});if(c.visibility==='condition')this.conditionFields(parent,c.condition);},
  ruleFields(parent,c,inline=false){const d=inline?parent:node('details');if(!inline){parent.append(d);const summary=node('summary');summary.textContent=this.t('rules');d.append(summary);}const rules=c.rules||[];this.action(d,'add',()=>this.change(()=>{c.rules=[...rules,{trigger:'true',priority:0}];}));for(const r of rules){const row=node('div','fb-fields');d.append(row);this.conditionFields(row,r);this.field(row,'priority',r.priority||0,v=>this.change(()=>{r.priority=v;}),{type:'number'});for(const k of ['icon','color','background','text'])this.field(row,k,r[k]||'',v=>this.change(()=>{r[k]=v;}));if(c.type==='image'){this.field(row,'image_url',r.image||'',v=>this.change(()=>{r.image=v;}));this.field(row,'opacity',r.opacity??'',v=>this.change(()=>{if(v==='')delete r.opacity;else if(numeric(v)!==null)r.opacity=clamp(Number(v),0,1);}));}const extra=node('details');const sum=node('summary');sum.textContent=this.t('additional_conditions');extra.append(sum);row.append(extra);this.action(extra,'add',()=>this.change(()=>{r.all=[...(r.all||[]),{entity:'',trigger:'true'}];}));for(const q of r.all||[]){const group=node('div','fb-fields');extra.append(group);this.conditionFields(group,q);this.action(group,'delete',()=>this.change(()=>{r.all=r.all.filter(x=>x!==q);}));}this.field(row,'animation',r.animation||'none',v=>this.change(()=>{r.animation=v;}),{options:['none','pulse','blink','spin','transition']});this.action(row,'delete',()=>this.change(()=>{c.rules=rules.filter(x=>x!==r);}));}},
  submenuFields(parent,item){
    const entries=submenuEntries(item);
    this.action(parent,'add_submenu_entry',()=>this.change(()=>{item.submenu=[...entries,{label:'',entity:'',icon:'',action:{action:'more-info'}}];}),entries.length>=5);
    for(const entry of entries){const d=node('details'),summary=node('summary');summary.textContent=entry.label||entry.entity||this.t('submenu_entry');d.append(summary);parent.append(d);
      for(const key of ['label','entity','icon','color','active_state'])this.field(d,key,entry[key]||'',v=>this.change(()=>{entry[key]=v;}));
      this.field(d,'tap',entry.action?.action||(entry.entity?'more-info':'none'),v=>this.change(()=>{entry.action={...entry.action,action:v};}),{options:['none','more-info','toggle','navigate','url','perform-action','call-service','fire-dom-event','dialog','card']});
      const a=entry.action||{};if(a.action==='card')this.cardPopupFields(d,a,item,entry);if(['navigate','url'].includes(a.action)){const k=a.action==='navigate'?'navigation_path':'url_path';this.field(d,k,a[k]||'',v=>this.change(()=>{a[k]=v;}));}
      if(['perform-action','call-service'].includes(a.action)){this.field(d,'service',a.perform_action||a.service||'',v=>this.change(()=>{a.perform_action=v;}));for(const key of ['data','target']){const l=node('label');l.textContent=this.t('action_'+key);const input=node('textarea');input.value=JSON.stringify(a[key]||{},null,2);l.append(input);d.append(l);input.addEventListener('change',()=>{try{const v=JSON.parse(input.value);if(!v||typeof v!=='object'||Array.isArray(v))throw Error();this.change(()=>{a[key]=v;});}catch(_){input.setCustomValidity(this.t('invalid_import'));input.reportValidity();}});input.addEventListener('input',()=>input.setCustomValidity(''));}}
      const i=entries.indexOf(entry);for(const [key,delta] of [['up',-1],['down',1]])this.action(d,key,()=>this.change(()=>{const copy=[...entries];[copy[i],copy[i+delta]]=[copy[i+delta],copy[i]];item.submenu=copy;}),i+delta<0||i+delta>=entries.length);
      this.action(d,'delete',()=>this.change(()=>{item.submenu=entries.filter(x=>x!==entry);}));
    }
  },
  actionFields(parent,c,button=null){const defaultEntity=a=>actionEntity(this._hass,button||c,button?c:undefined,a);for(const k of ['tap','double_tap','hold']){const field=k+'_action';this.field(parent,k,c[field]?.action||'inherit',v=>this.change(()=>{if(v==='inherit')delete c[field];else c[field]={...c[field],action:v,...(v==='card'&&!c[field]?.card?{card:{type:'entities',entities:[...new Set(asList(c.entities).concat(asList(c.entity),asList(button?.entity)))]}}:{})};}),{options:['inherit','none','more-info','toggle','navigate','dialog','card','url','perform-action','call-service','fire-dom-event']});if(c[field]?.action==='card')this.cardPopupFields(parent,c[field],button||c,c);if(c[field]?.action==='fire-dom-event'){const label=node('label');label.textContent=this.t('custom_event_data');const input=node('textarea');const payload={...c[field]};delete payload.action;input.value=JSON.stringify(payload,null,2);label.append(input);parent.append(label);input.addEventListener('change',()=>{try{const data=JSON.parse(input.value);if(!data||typeof data!=='object'||Array.isArray(data))throw Error();this.change(()=>{c[field]={...data,action:'fire-dom-event'};});}catch(_){input.setCustomValidity(this.t('invalid_import'));input.reportValidity();}});input.addEventListener('input',()=>input.setCustomValidity(''));}if(['navigate','url'].includes(c[field]?.action)){const path=c[field].action==='navigate'?'navigation_path':'url_path';this.field(parent,path,c[field][path]||'',v=>this.change(()=>{c[field][path]=v;}));}if(['more-info','toggle','perform-action','call-service'].includes(c[field]?.action)){const picker=this.field(parent,'action_entity',defaultEntity(c[field]),v=>this.change(()=>{c[field].entity=v;delete c[field].entity_id;}));picker._fbResolveEntity=()=>defaultEntity(c[field]);}if(['perform-action','call-service'].includes(c[field]?.action)){this.field(parent,'service',c[field].perform_action||c[field].service||'',v=>this.change(()=>{c[field].perform_action=v;}));for(const key of ['data','target']){const label=node('label');label.textContent=this.t('action_'+key);const input=node('textarea');input.value=JSON.stringify(c[field][key]||(key==='data'?c[field].service_data:undefined)||{},null,2);label.append(input);parent.append(label);input.addEventListener('change',()=>{try{const value=JSON.parse(input.value);if(!value||typeof value!=='object'||Array.isArray(value))throw Error();this.change(()=>{c[field][key]=value;if(key==='data')delete c[field].service_data;});}catch(_){input.setCustomValidity(this.t('invalid_import'));input.reportValidity();}});input.addEventListener('input',()=>input.setCustomValidity(''));}}}},
  alarmFields(parent,b,g,globalOnly=false){const alarms=b.alarms||[];this.action(parent,'add',()=>this.change(()=>{b.alarms=[...alarms,{id:stableId(alarms,'alarm'),entity:'',trigger:'above',value:0,priority:0,target:globalOnly?'card':'button',show:'card_text_icon',effect:'pulse'}];}),alarms.length>=10);
    const rows=node('div','fb-element-list');parent.append(rows);for(const a of alarms){const row=node('div','fb-element-list-row');row.dataset.sortId=a.id;rows.append(row);this.sortHandle(row,rows,alarms,a,false);const d=node('details');row.append(d);const s=node('summary');s.textContent=a.entity||this.t('alarms');d.append(s);for(const k of ['entity','attribute','color'])this.field(d,k,a[k]||'',v=>this.change(()=>{a[k]=v;}));this.field(d,'time_since',a.time_since===true,v=>this.change(()=>{a.time_since=v;}),{type:'checkbox'});for(const k of (['inside','outside'].includes(a.trigger)?['from','to']:['true','false'].includes(a.trigger)?[]:['value']))this.field(d,k,a[k]??0,v=>this.change(()=>{a[k]=v;}),k==='value'&&a.trigger==='equals'?{}:{type:'number'});
      for(const [k,options,def] of [['trigger',['above','below','at_least','at_most','inside','outside','true','false','equals'],'above'],['target',globalOnly?['card']:['main','button','card','element'],globalOnly?'card':'button'],['show',['icon','icon_big','card','card_icon','card_text','card_text_icon','text','text_icon','frame','frame_icon','frame_text','frame_text_icon'],'card'],['effect',['static','pulse','frame'],'pulse']])this.field(d,k,a[k]||def,v=>this.change(()=>{a[k]=v;}),{options});
      if((a.show||'card').includes('icon'))this.field(d,'icon',a.icon||'',v=>this.change(()=>{a.icon=v;}));if((a.show||'card').includes('text')){
        this.field(d,'alarm_text_mode',a.text_mode==='value'?'value':'custom',v=>this.change(()=>{a.text_mode=v;}),{options:['custom','value']});
        if(a.text_mode==='value'){
          this.field(d,'unit',a.unit??'',v=>this.change(()=>{if(v==='')delete a.unit;else a.unit=v;}));
          const hint=node('small');hint.textContent=this.t('alarm_value_hint');d.append(hint);
        }else{
          this.field(d,'text',a.text||'',v=>this.change(()=>{a.text=v;}));
          const hint=node('small');hint.textContent=this.t('alarm_text_hint');d.append(hint);
        }
        const typography=node('div','fb-typography');d.append(typography);this.field(typography,'font_size',a.font_size??'',v=>this.change(()=>{if(v==='')delete a.font_size;else if(numeric(v)!==null)a.font_size=int(v,14,8,90);}));this.field(typography,'bold',a.bold??Number(a.font_weight)>=600,v=>this.change(()=>{a.bold=v;delete a.font_weight;}),{type:'checkbox'});
      }
      if(a.effect==='frame'||a.show?.includes('frame')){this.field(d,'frame_color',a.frame_color||a.color||'',v=>this.change(()=>{a.frame_color=v;}));for(const [k,def,min,max] of [['frame_width',3,1,16],['frame_duration',3,.5,60],['frame_length',25,5,95]])this.field(d,k,a[k]??def,v=>this.change(()=>{a[k]=clamp(numeric(v)??def,min,max);}),{type:'number',min,max,step:k==='frame_duration'?.5:1});for(const [k,def] of [['frame_animated',true],['frame_glow',false]])this.field(d,k,a[k]??def,v=>this.change(()=>{a[k]=v;}),{type:'checkbox'});}
      if(a.target==='element')this.field(d,'element_id',a.element_id||'',v=>this.change(()=>{a.element_id=v;}),{options:['',...new Set([...(resolveButton(b,this.config.templates).elements||[]).map(x=>x.id),...asList(a.element_id)])]});
      if(a.target==='card')this.posFields(d,a,outerGrid(this.config.grid));else{const hint=node('small');hint.textContent=this.t('alarm_position_preview_hint');d.append(hint);this.action(d,'edit_alarm_position',()=>{this._previewAlarms=true;this.previewGrid=true;const entries=(resolveButton(b,this.config.templates).elements||[]).slice();for(const q of (resolveButton(b,this.config.templates).alarms||[]).filter(q=>q.target!=='card'&&/icon|text/.test(q.show||'card'))){const id=stableId(entries,'preview-alarm-');entries.push({id});if(q.id===a.id){this.selectedElement=id;break;}}this._opened.add('preview');this.render();});}const actionGroup=node('details');const actionSummary=node('summary');actionSummary.textContent=this.t('actions');actionGroup.append(actionSummary);d.append(actionGroup);this.actionFields(actionGroup,a);this.action(d,'delete',()=>this.change(()=>{b.alarms=alarms.filter(x=>x!==a);}));}}
});

installMethods(FlexButtonEditor,{
 cardPopupFields(parent,a,b,element){
  const panel=node('div','fb-fields');panel.classList.add('fb-card-config');parent.append(panel);
  const ids=[...new Set([...asList(element?.entities),...asList(element?.entity),...asList(b.entity)])];let config=structuredClone(a.card||{type:'entities',entities:ids});
  const native=node('div'),preview=node('details'),caption=node('summary'),previewSlot=node('div'),raw=node('details'),rawTitle=node('summary'),rawInput=node('textarea');
  let editor=null,card=null,revision=0;
  const save=value=>{if(!value||typeof value.type!=='string'||JSON.stringify(value)===JSON.stringify(a.card))return;const before=structuredClone(this.config);this.undoStack.push(before);if(this.undoStack.length>50)this.undoStack.shift();this.redoStack=[];a.card=structuredClone(value);config=structuredClone(value);rawInput.value=JSON.stringify(config,null,2);this.emit();drawPreview();};
  const catalog=['alarm-panel','area','button','calendar','conditional','entities','entity','entity-filter','gauge','glance','grid','history-graph','horizontal-stack','humidifier','iframe','light','logbook','map','markdown','media-control','picture','picture-elements','picture-entity','picture-glance','plant-status','sensor','statistics-graph','thermostat','tile','todo-list','vertical-stack','weather-forecast'];const types=[...new Set([config.type,...catalog,...(window.customCards||[]).filter(x=>x.type).map(x=>x.type.startsWith('custom:')?x.type:'custom:'+x.type)])];
  const search=node('input');search.placeholder=this.t('card_search');search.setAttribute('aria-label',this.t('card_search'));const select=node('select');select.setAttribute('aria-label',this.t('card_type'));const fill=()=>{select.replaceChildren();for(const type of types.filter(t=>t===config.type||t.toLowerCase().includes(search.value.toLowerCase()))){const o=node('option');o.value=type;o.textContent=(window.customCards||[]).find(x=>'custom:'+x.type===type)?.name||type;select.append(o);}select.value=config.type;};search.addEventListener('input',fill);fill();panel.append(search,select,native);
  const getHelpers=()=>typeof window.loadCardHelpers==='function'?window.loadCardHelpers():Promise.resolve(null);
  const defaultConfig=async type=>{const helpers=await getHelpers(),tag=type.startsWith('custom:')?type.slice(7):'hui-'+type+'-card';let cls=customElements.get(tag);if(!cls){try{await createFlexEmbeddedCard({type,entity:ids[0],entities:ids});}catch(_){}cls=customElements.get(tag);}try{const stub=await cls?.getStubConfig?.(this._hass,ids,Object.keys(this._hass?.states||{}));if(stub)return {...stub,type};}catch(_){}return {type,...(['vertical-stack','horizontal-stack','grid'].includes(type)?{cards:[{type:'markdown',content:'…'}]}:type==='markdown'?{content:'…'}:type==='entities'?{entities:ids}:{entity:ids[0]||''})};};
  select.addEventListener('change',async()=>{const type=select.value,token=++revision;try{const value=await defaultConfig(type);if(token!==revision||!panel.isConnected)return;save(value);await mountEditor();}catch(_){if(token===revision)native.textContent=this.t('card_popup_error');}});
  caption.textContent=this.t('preview');preview.append(caption,previewSlot);preview.open=true;panel.append(preview);rawTitle.textContent=this.t('card_config_json');raw.append(rawTitle,rawInput);rawInput.value=JSON.stringify(config,null,2);panel.append(raw);
  async function drawPreview(){if(!previewSlot.isConnected||!preview.open)return;const value=structuredClone(config),token=JSON.stringify(value);try{const helpers=await getHelpers();if(!previewSlot.isConnected||token!==JSON.stringify(config))return;if(card&&card._fbCardType===value.type){card.setConfig(value);}else{card=await createFlexEmbeddedCard(value);if(!previewSlot.isConnected||token!==JSON.stringify(config))return;card._fbCardType=value.type;card.style.display='block';card.style.pointerEvents='none';card.inert=true;previewSlot.replaceChildren(card);}card.hass=panel._fbHass;}catch(err){previewSlot.textContent=String(err?.message||err);card=null;}}
  const mountEditor=async()=>{const token=++revision;native.replaceChildren();editor=null;try{const helpers=await getHelpers();if(token!==revision||!panel.isConnected)return;const probe=await createFlexEmbeddedCard(config);const cls=probe.constructor;let next=await cls.getConfigElement?.();if(!next&&customElements.get('hui-card-element-editor')){next=node('hui-card-element-editor');next.value=structuredClone(config);}if(!next&&cls.getConfigForm&&customElements.get('ha-form')){const form=await cls.getConfigForm();next=node('ha-form');next.schema=form.schema||form;next.data=structuredClone(config);next.addEventListener('value-changed',ev=>{ev.stopPropagation();save({...ev.detail.value,type:config.type});});}if(token!==revision||!panel.isConnected)return;if(next){editor=next;next.hass=this._hass;next.lovelace=this.lovelace;if(next.setConfig)next.setConfig(structuredClone(config));next.addEventListener('config-changed',ev=>{ev.stopPropagation();save(ev.detail?.config);});next.addEventListener('value-changed',ev=>{if(next.localName==='hui-card-element-editor'){ev.stopPropagation();save(ev.detail?.value);}});native.append(next);}else native.textContent=this.t('card_editor_unavailable');}catch(_){if(token===revision)native.textContent=this.t('card_editor_unavailable');}};
  rawInput.addEventListener('change',()=>{try{const value=JSON.parse(rawInput.value);if(!value||typeof value.type!=='string')throw Error();rawInput.setCustomValidity('');save(value);mountEditor();fill();}catch(_){rawInput.setCustomValidity(this.t('invalid_import'));rawInput.reportValidity();}});
  panel._fbHass=this._hass;panel._fbUpdateHass=h=>{panel._fbHass=h;if(editor)editor.hass=h;if(card)card.hass=h;};preview.addEventListener('toggle',()=>{if(preview.open)drawPreview();else{previewSlot.replaceChildren();card=null;}});mountEditor();drawPreview();
  const set=(key,value)=>this.change(()=>{a.popup={...a.popup,[key]:value};});
  this.field(panel,'size',a.popup?.size||'auto',v=>set('size',v),{options:['auto','small','medium','large','fullscreen']});
  this.field(panel,'show_title',a.popup?.show_title===true,v=>set('show_title',v),{type:'checkbox'});if(a.popup?.show_title)this.field(panel,'title',a.popup.title||'',v=>set('title',v));
  for(const key of ['show_close_button','close_on_outside','close_on_escape','dim_background'])this.field(panel,key,a.popup?.[key]!==false,v=>set(key,v),{type:'checkbox'});
  this.field(panel,'popup_transparent',a.popup?.transparent===true,v=>set('transparent',v),{type:'checkbox'});for(const [key,def,max] of [['width',0,2000],['height',0,2000],['max_width',0,2000],['max_height',0,2000],['padding',12,64],['radius',16,64],['blur',0,30]])this.field(panel,'popup_'+key,a.popup?.[key]??def,v=>set(key,Math.max(0,Math.min(max,v))),{type:'number',min:0,max});this.field(panel,'popup_animation',a.popup?.animation||'none',v=>set('animation',v),{options:['none','fade','scale']});
 }
});

/* FlexButtonEditor – templates. */
installMethods(FlexButtonEditor, {
  transferPanel(root,b){const d=this.section(root,'transfer');const text=node('textarea');text.setAttribute('aria-label',this.t('transfer'));d.append(text);const status=node('div');status.setAttribute('role','status');d.append(status);const show=fn=>{try{fn();}catch(e){status.textContent=this.t(['import_unresolved_template','grid_full'].includes(e.message)?e.message:'invalid_import');}};
    this.action(d,'export_button',()=>{const v=structuredClone(resolveButton(b,this.config.templates));delete v.template_id;text.value=exportObject('button',v);},!b||!!this.editingTemplate);
    const addImported=v=>{const placement=placeImportedButton(this.config,v);if(!placement)throw Error('grid_full');this.change(()=>{this.config.buttons.push(placement.item);this.config.grid={...this.config.grid,...placement.grid};this.editingTemplate=null;this.selectedButton=placement.item.id;this.selectedElement=null;this.scope='outer';this._opened.add('layout');});};
    this.action(d,'import_button',()=>show(()=>addImported(importObject(text.value,'button'))),!!this.editingTemplate);
    this.action(d,'import_roompilot',()=>show(()=>{const v=migrateRoomPilot(JSON.parse(text.value));if(v.elements.length>50)throw Error('invalid_import');addImported(v);}),!!this.editingTemplate);
    if(b?.migration){const msg=node('p','fb-error');msg.textContent=this.t('migration_review')+': '+b.migration.unmapped.join(', ');d.append(msg);}
    this.action(d,'export_template',()=>{text.value=exportObject('template',portableTemplate(b,this.config.templates));},!this.editingTemplate);
    this.action(d,'import_template',()=>show(()=>{const v=portableTemplate(importObject(text.value,'template'));this.change(()=>{const all=this.config.templates||[];v.id=stableId(all,'template');this.config.templates=[...all,v];this.editingTemplate=v.id;this.scope='inner';this.editorTab='elements';this.selectedElement=null;this._opened.add('transfer');this._opened.add('general');});}));
  },
  templatePanel(root,b){const d=this.section(root,'templates');const all=this.config.templates||[];
    this.action(d,'save_template',()=>this.change(()=>{const t=portableTemplate(b,all);t.id=stableId(all,'template');this.config.templates=[...all,t];}),!b||!!this.editingTemplate);
    if(this.editingTemplate)this.action(d,'back_button',()=>{this.editingTemplate=null;this.scope='outer';this.selectedElement=null;this.render();});
    for(const t of all){const row=node('div','fb-row');d.append(row);const text=node('span');text.textContent=(t.name||t.id)+' ('+this.config.buttons.filter(x=>x.template_id===t.id).length+')';row.append(text);
      this.action(row,'edit_template',()=>{this.editingTemplate=t.id;this.scope='inner';this.editorTab='elements';this.selectedElement=null;this._opened.add('general');this._opened.add('transfer');this.render();});
      this.action(row,'link_template',()=>this.change(()=>{const replacement=linkTemplate(b,t,all);this.config.buttons=this.config.buttons.map(x=>x===b?replacement:x);this.selectedElement=null;}),!b||!!this.editingTemplate||b?.template_id===t.id);
      this.action(row,'delete',()=>this.change(()=>{this.config.buttons=this.config.buttons.map(x=>{if(x.template_id!==t.id)return x;const v=structuredClone(resolveButton(x,all));delete v.template_id;return v;});this.config.templates=all.filter(x=>x!==t);if(this.editingTemplate===t.id)this.editingTemplate=null;}));}
    if(b?.template_id){const note=node('p');note.textContent=this.t('template_backup_notice');d.append(note);if(b.template_backup)this.action(d,'restore_backup',()=>this.change(()=>{const v=restoreTemplateBackup(b);this.config.buttons=this.config.buttons.map(x=>x===b?v:x);this.selectedElement=null;}));this.action(d,'detach_template',()=>this.change(()=>{const v=structuredClone(resolveButton(b,all));delete v.template_id;this.config.buttons=this.config.buttons.map(x=>x===b?v:x);}));
      if(!b.elements)this.action(d,'override_elements',()=>this.change(()=>{b.elements=structuredClone(resolveButton(b,all).elements||[]);}));
      if(b.elements)this.action(d,'inherit_elements',()=>{if(window.confirm(this.t('inherit_confirm')))this.change(()=>{delete b.elements;this.selectedElement=null;});});if(b.alarms)this.action(d,'inherit_alarms',()=>{if(window.confirm(this.t('inherit_confirm')))this.change(()=>{delete b.alarms;});});else this.action(d,'override_alarms',()=>this.change(()=>{b.alarms=structuredClone(resolveButton(b,all).alarms||[]);}));}
  }
});

/* FlexButtonEditor – layout-editor. */
installMethods(FlexButtonEditor, {
  openVisualButton(id){
    if(this._layoutDirty){if(!window.confirm(this.t('layout_discard_confirm')))return;this._layoutDraft=null;this._layoutDirty=false;}
    this.scope='inner';this.editingTemplate=null;this.selectedButton=id;this.selectedElement=null;this.render();
  },
  visualTap(id){
    const previous=this._lastVisualTap,now=performance.now();
    if(previous?.id===id&&now-previous.time<380){this._lastVisualTap=null;this.openVisualButton(id);return;}
    this._lastVisualTap={id,time:now};const anchor=[...this.shadowRoot.querySelectorAll('[data-button-id],[data-element-id]')].find(n=>n.dataset.buttonId===id||n.dataset.elementId===id);this.captureOpenSections();this.withEditorAnchor(anchor,()=>{this.selectedButton=id;this.render();});
  },
  canVisualDrag(e,handle){return true;},
  touchGrip(box,handle){},
  emptySlotTap(key,fn){
    const now=performance.now(),last=this._lastEmptyTap;
    if(last?.key===key&&now-last.time<450){this._lastEmptyTap=null;fn();}
    else this._lastEmptyTap={key,time:now};
  },
  addVisualButton(cfg,slot,half=false){
    this.layoutEdit(()=>{const items=cfg.buttons,id=stableId(items,'button');const item={...starter('empty',this.t('button')),id,position:{mode:'auto'}};
      if(cfg.layout_preset==='octagon'&&slot.octagonSlot){for(const b of items){const q=this.layoutPreview?._packedGeometry?.boxes.get(b.id);if(q?.octagonSlot){b.octagon_slot=q.octagonSlot;delete b.modern_position;}}item.octagon_slot=slot.octagonSlot;}
      else if(half){if(items.some(b=>b.half_slot===slot.key))return;item.half_slot=slot.key;item.grid=['left','right'].includes(slot.half)?{cols:5,rows:10}:{cols:10,rows:5};}
      else if(compactEnabled(cfg)){if(slot.snapSlot)item.honeycomb_snap_slot={...slot.snapSlot};else{const w=this.layoutPreview?._width||320;item.honeycomb_free_position={x:slot.left/w,y:slot.top/w};}}
      else item.honeycomb_position={x:slot.x,y:slot.y};
      items.push(item);this.selectedButton=id;});
  },
  refreshRasterVisibility(){if(!this._hass)return;for(const {box,item,button} of this._rasterMarkers||[]){const h=this._hass,b=button||resolveButton(item,this.config.templates),e=button?item:b;const states=button?entitiesFor(h,b,e).map(id=>h.states[id]):(asList(b.entity).length?asList(b.entity):buttonLightIds(h,b)).map(id=>h.states[id]);const hidden=!displayVisible(h,e,states);box.classList.toggle('fb-live-hidden',hidden);if(box.dataset.previewMode==='live')box.classList.toggle('fb-filtered-out',hidden&&item.id!==this.selectedButton);box.setAttribute('aria-label',box.dataset.label+(hidden?' – '+this.t('live_hidden'):''));}},
  honeycombEditor(panel,list,selected){
    const c=this._layoutDraft||this.config,cols=honeycombColumns(c),slots=honeycombSlots(list,cols),hint=node('small');hint.textContent=this.t('honeycomb_hint');panel.append(hint);
    const stage=node('div','fb-honey-editor fb-unified-layout');panel.append(stage);this.mountLayoutPreview(stage,c);
    const last=Math.max(1,...[...slots.values()].map(p=>p.y));const cellsMap=new Map();for(let y=1;y<=last+1;y++)for(let x=1;x<=cols;x++)cellsMap.set(x+':'+y,{x,y});
    const nodes=new Map();
    const move=(id,target)=>{const changes=honeycombMove(list,cols,id,target);if(changes)this.layoutEdit(()=>{for(const b of list)if(changes.has(b.id))b.honeycomb_position=changes.get(b.id);this.selectedButton=id;});};
    for(const [key,p] of cellsMap){
      const item=list.find(b=>{const s=slots.get(b.id);return s&&s.x===p.x&&s.y===p.y;});
      const button=node('button','fb-honey-cell');button.type='button';button.dataset.slot=key;button.dataset.buttonId=item?.id||'';button.classList.toggle('filled',!!item);button.classList.toggle('selected',!!item&&item.id===selected?.id);
      button.textContent=item?.name||'+';const resizeHandle=node('span','fb-honey-resize');resizeHandle.setAttribute('aria-hidden','true');if(item)button.append(resizeHandle);button.setAttribute('aria-label',(item?.name||this.t('empty'))+' · '+p.x+', '+p.y);
      stage.append(button);nodes.set(key,button);if(item)this.touchGrip(button,resizeHandle);
      let gesture=null;
      button.addEventListener('pointerdown',ev=>{if(!item||ev.button!==0||!this.canVisualDrag(ev,resizeHandle))return;gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,moved:false,resize:ev.target===resizeHandle,percent:honeycombSize(c,item),width:button.getBoundingClientRect().width};try{button.setPointerCapture(ev.pointerId);}catch(_){}});
      button.addEventListener('pointermove',ev=>{if(!gesture||gesture.id!==ev.pointerId)return;const x=ev.clientX-gesture.x,y=ev.clientY-gesture.y;if(Math.hypot(x,y)>12)gesture.moved=true;if(gesture.moved&&gesture.resize){gesture.next=int(gesture.percent+x/Math.max(1,gesture.width)*200,gesture.percent,50,100);const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile)tile.style.transform='scale('+gesture.next/gesture.percent+')';return;}if(gesture.moved){button.style.transform='translate('+x+'px,'+y+'px)';button.style.zIndex='5';const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile){tile.style.transform=button.style.transform;tile.style.zIndex='5';}}});
      button.addEventListener('pointerup',ev=>{if(!gesture||gesture.id!==ev.pointerId)return;const g=gesture;gesture=null;if(this._contextHeldPointer===ev.pointerId)return;button.style.transform='';button.style.zIndex='';const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile){tile.style.transform='';tile.style.zIndex='';}if(!g.moved){button._suppressClick=true;this.visualTap(item.id);return;}button._suppressClick=true;if(g.resize){if(g.next!==undefined)this.layoutEdit(()=>{item.honeycomb_size=g.next;this.selectedButton=item.id;});return;}const r=button.getBoundingClientRect(),tx=r.left+r.width/2+ev.clientX-g.x,ty=r.top+r.height/2+ev.clientY-g.y;let best=null,dist=Infinity;for(const [k,n] of nodes){const b=n.getBoundingClientRect(),d=Math.hypot(tx-b.left-b.width/2,ty-b.top-b.height/2);if(d<dist){dist=d;best=k;}}if(best&&dist<Math.max(r.width,r.height)*.8)move(item.id,cellsMap.get(best));});
      const cancel=()=>{gesture=null;button.style.transform='';button.style.zIndex='';const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile){tile.style.transform='';tile.style.zIndex='';}};button.addEventListener('pointercancel',cancel);button.addEventListener('lostpointercapture',cancel);
      button.addEventListener('click',()=>{if(button._suppressClick){button._suppressClick=false;return;}if(item)this.visualTap(item.id);else this.emptySlotTap('legacy:'+key,()=>this.addVisualButton(c,p));});
    }
    const sync=()=>{if(!stage.isConnected)return;const width=stage.clientWidth||300,sizes=list.map(b=>honeycombSize(c,b)),uniform=sizes.every(n=>n===sizes[0]),geo=honeycombGeometry(width,cols,c.honeycomb_gap??c.gap??2,cellsMap,uniform?(sizes[0]??100):100);stage.style.height=geo.height+'px';for(const [k,cell] of geo.boxes){const n=nodes.get(k),item=list.find(b=>b.id===n.dataset.buttonId),box=!uniform&&item?scaledHoneycombBox(cell,honeycombSize(c,item)):cell;Object.assign(n.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});}};
    sync();if(typeof ResizeObserver==='function'){this._honeyObserver=new ResizeObserver(()=>requestAnimationFrame(sync));this._honeyObserver.observe(stage);}
    if(selected&&slots.has(selected.id)){const p=slots.get(selected.id),fields=node('div','fb-fields');panel.append(fields);this.field(fields,'position_mode',selected.honeycomb_position?.mode==='auto'||!selected.honeycomb_position?'auto':'fixed',v=>this.layoutEdit(()=>{selected.honeycomb_position={...p,...(v==='auto'?{mode:'auto'}:{})};}),{options:['auto','fixed']});for(const k of ['x','y'])this.field(fields,k,p[k],v=>move(selected.id,{...p,[k]:v}),{type:'number',min:1,max:k==='x'?cols:undefined});}
  },
  raster(root,items,g,shape,selected,select,readOnly=false,mainItem=null,button=null,overlayStage=null,alarmEntries=[],showElements=true,focus=false,showHidden=false){
    const outer=this.scope==='outer'&&!overlayStage;if(outer){const p=outerLayout(items,g,g.cols);g={...g,rows:Math.max(g.rows,...[...p.values()].map(q=>q.y+q.h-1))};}const wrap=node('div','fb-grid');wrap.style.gridTemplate='repeat('+g.rows+',minmax(0,1fr)) / repeat('+g.cols+',minmax(0,1fr))';if(overlayStage){wrap.classList.add('fb-direct-grid');overlayStage.append(wrap);}else if(outer){const stage=node('div','fb-unified-layout fb-rect-editor');root.append(stage);this.mountLayoutPreview(stage,this._layoutDraft||this.config);stage.append(wrap);wrap.classList.add('fb-unified-grid');const sync=()=>{if(!stage.isConnected)return;const cfg=this._layoutDraft||this.config,gap=int(cfg.gap,8,0,40),rh=cfg.row_aspect_ratio>0?(stage.clientWidth-(g.cols-1)*gap)/g.cols/Number(cfg.row_aspect_ratio):int(cfg.row_height,64,24,240);wrap.style.gap=gap+'px';wrap.style.height=Math.max(1,g.rows*rh+(g.rows-1)*gap)+'px';};sync();this._layoutObserver?.disconnect();if(typeof ResizeObserver==='function'){this._layoutObserver=new ResizeObserver(()=>requestAnimationFrame(sync));this._layoutObserver.observe(stage);}}else root.append(wrap);
    const legend=node('div','fb-legend');root.append(legend);
    const paint=(list)=>{
      const outerLayoutPositions=outer?outerLayout(list,g,g.cols):null;const l=outer?layout(list.map(b=>({...b,position:outerLayoutPositions.get(b.id)||b.position})),g):layout(list,g);wrap.replaceChildren();if(mainItem)l.positions.set(mainItem.id,rect(mainItem.position,g));for(const a of alarmEntries)l.positions.set(a.id,a.position);const visibleList=[...(showElements?list:[]),...(mainItem?[mainItem]:[]),...alarmEntries].filter(a=>!focus||!selected||a.id===selected);
      for(let y=1;y<=g.rows;y++)for(let x=1;x<=g.cols;x++){const ids=l.occupied.get(x+':'+y)||[];const c=node('div','fb-cell');if(ids.length)c.classList.add('used');if(ids.length>1)c.classList.add('collision');if(cellOutside(shape,{x,y},g))c.classList.add('outside');c.style.gridArea=y+' / '+x;c.title=ids.map(id=>list.find(i=>i.id===id)?.name||list.find(i=>i.id===id)?.type||id).join(', ');wrap.append(c);}
      let outside=0;for(const item of visibleList){let p=l.positions.get(item.id);if(!p)continue;if(cells(p).some(k=>{const [x,y]=k.split(':').map(Number);return cellOutside(shape,{x,y},g);}))outside++;
        const box=node('div','fb-box');const itemReadOnly=readOnly&&!item._main&&!item._alarm;if(item._alarm)box.classList.add('fb-alarm-box');if(item._main)box.classList.add('fb-main-box');if(item.visibility==='hidden')box.classList.add('fb-config-hidden');if(item.position?.mode==='auto')box.classList.add('fb-auto');box.setAttribute('role','button');box.tabIndex=0;box.dataset.elementId=item.id;if(this.scope==='outer'&&!overlayStage){box.classList.add('fb-outer-box');const cfg=this._layoutDraft||this.config,shape=effectiveButtonShape(cfg,resolveButton(item,cfg.templates));box.dataset.shape=shape;}box.textContent=item.name||this.t(item.type||'button')+(list.filter(e=>e.type===item.type).length>1?' '+(list.filter(e=>e.type===item.type).indexOf(item)+1):'');box.title=box.textContent+' ('+p.x+', '+p.y+')';box.dataset.label=box.textContent;box.setAttribute('aria-label',box.dataset.label);box.style.zIndex=String(item._main?1:item._alarm?list.length+3:Math.max(2,list.length-list.indexOf(item)+1));if(item.id===selected)box.classList.add('selected');if(!item._main&&!item._alarm)this._rasterMarkers.push({box,item,button});box.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;
        box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(item.id);}});
        const handle=node('span','fb-handle');handle.setAttribute('aria-hidden','true');if(!itemReadOnly&&(!overlayStage||selected===item.id))box.append(handle);wrap.append(box);this.touchGrip(box,handle);
        box.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;if(!this.canVisualDrag(ev,handle)){return;}ev.preventDefault();if(itemReadOnly){select(item.id);return;}if(overlayStage&&!item._main&&!item._alarm)p=layout(list,g).positions.get(item.id)||p;const bounds=wrap.getBoundingClientRect(),startX=ev.clientX,startY=ev.clientY,resize=ev.target===handle;let next=p,moved=false;const ghost=node('div','fb-grid-drag-ghost');ghost.hidden=true;ghost.setAttribute('aria-hidden','true');const view=outer?this.layoutPreview?.views.find(v=>v.b.id===item.id):this._previewView?.()||this.preview?.views[0];const source=outer?view?.tile:item._main?view?.main:item._alarm?[...view?.inner?.querySelectorAll('.alarm-message')||[]].find(n=>n.dataset.alarmId===item.alarmId):view?.iv.find(v=>v.e.id===item.id)?.n;(overlayStage?this.shadowRoot:wrap).append(ghost);if(overlayStage){ghost.style.cssText='position:fixed;z-index:2147483640;pointer-events:none;box-sizing:border-box;overflow:visible;outline:2px dashed var(--primary-color,#438ad9);background:var(--card-background-color,#222);border-radius:4px';}const pointer=ev.pointerId;try{box.setPointerCapture(pointer);}catch(_){}
          const move=e=>{if(e.pointerId!==pointer||(!moved&&Math.hypot(e.clientX-startX,e.clientY-startY)<12))return;const dx=Math.round((e.clientX-startX)*g.cols/bounds.width),dy=Math.round((e.clientY-startY)*g.rows/bounds.height);next=resize?rect({...p,w:clamp(p.w+dx,1,g.cols-p.x+1),h:clamp(p.h+dy,1,g.rows-p.y+1)},g):rect({...p,x:p.x+dx,y:p.y+dy},g);if(next.x===p.x&&next.y===p.y&&next.w===p.w&&next.h===p.h&&!moved)return;const signature=[next.x,next.y,next.w,next.h].join(':');if(ghost._last===signature)return;ghost._last=signature;moved=['x','y','w','h'].some(k=>next[k]!==p[k]);if(moved&&!ghost.firstChild){const current=this._previewView?.()||this.preview?.views[0];this.ghostReplica(ghost,overlayStage&&!item._main&&!item._alarm?current?.iv.find(v=>v.e.id===item.id)?.n||source:source);if(!ghost.firstChild){const fallback=node('span');fallback.textContent=box.dataset.label;ghost.append(fallback);}}ghost.hidden=!moved||this.config.ghost_preview===false;ghost.style.gridArea=next.y+' / '+next.x+' / span '+next.h+' / span '+next.w;if(overlayStage){Object.assign(ghost.style,{position:'fixed',left:(bounds.left+(next.x-1)*bounds.width/g.cols)+'px',top:(bounds.top+(next.y-1)*bounds.height/g.rows)+'px',width:(next.w*bounds.width/g.cols)+'px',height:(next.h*bounds.height/g.rows)+'px',gridArea:'auto'});}if(!ghost.hidden){ghost.style.setProperty('display','block','important');ghost.style.setProperty('visibility','visible','important');ghost.style.setProperty('opacity','.9','important');box.classList.add('fb-drag-source');}else box.style.gridArea=ghost.style.gridArea;if(!ghost.hidden)return;const projected=layout(list.map(a=>a.id===item.id?{...a,position:next}:a),g);if(outer){const v=this.layoutPreview?.views.find(v=>v.b.id===item.id);if(v&&ghost.hidden)placeNode(v.tile,next);}if(overlayStage){const view=this._previewView?.()||this.preview?.views[0];if(!ghost.hidden){}else if(item._main&&view)placeNode(view.main,next);else if(item._alarm&&view){for(const n of view.inner.querySelectorAll('.alarm-message'))if(n.dataset.alarmId===item.alarmId)placeNode(n,next);}else if(view){for(const v of view.iv){const q=projected.positions.get(v.e.id);if(q)placeNode(v.n,q);}for(const n of wrap.querySelectorAll('.fb-box')){const q=projected.positions.get(n.dataset.elementId);if(q&&(n!==box||ghost.hidden))n.style.gridArea=q.y+' / '+q.x+' / span '+q.h+' / span '+q.w;}}}for(const c of wrap.querySelectorAll('.fb-cell')){const [y,x]=c.style.gridArea.split('/').map(Number);const n=projected.occupied.get(x+':'+y)?.length||0;c.classList.toggle('used',n>0);c.classList.toggle('collision',n>1);}};
          const clean=()=>{ghost.remove();box.classList.remove('fb-drag-source');box.removeEventListener('pointermove',move);box.removeEventListener('pointerup',up);box.removeEventListener('pointercancel',cancel);box.removeEventListener('lostpointercapture',cancel);};const up=e=>{if(e.pointerId!==pointer)return;clean();if(this._contextHeldPointer===e.pointerId)return;if(moved&&!outer&&overlayStage&&!item._main&&!item._alarm){this.commitInnerPosition(item,next,g,wrap,box);return;}if(moved)this.withEditorAnchor(box,()=> (outer?this.layoutEdit.bind(this):this.change.bind(this))(()=>{if(item._main||item._alarm)item.apply(next);else{if(outer&&(p.w!==next.w||p.h!==next.h))item.size_mode='custom';item.position=next;}if(this.scope==='inner')this.selectedElement=item.id;else this.selectedButton=item.id;}));else if(outer)this.visualTap(item.id);else select(item.id);};const cancel=e=>{if(e.pointerId!==pointer)return;clean();if(this._contextHeldPointer!==e.pointerId){box.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;}};box.addEventListener('pointermove',move);box.addEventListener('pointerup',up);box.addEventListener('pointercancel',cancel);box.addEventListener('lostpointercapture',cancel);
        });
      }
      legend.textContent=this.t('occupied')+': '+l.occupied.size+' / '+(g.cols*g.rows)+' · '+this.t('overlap')+': '+l.collisions.length+' · '+this.t('outside')+': '+outside+' · '+this.t('unplaced')+': '+l.unplaced.length;legend.classList.toggle('fb-error',!!(l.collisions.length||outside||l.unplaced.length));
    };paint(items);this.refreshRasterVisibility();return wrap;
  },
  mountLayoutPreview(stage,cfg){
    const live=node('flexbutton-card','fb-layout-preview');live.inert=true;stage.prepend(live);this.layoutPreview=live;
    live.setConfig({...structuredClone(cfg),editor_preview:true,responsive:false,hide_mode:'preserve',buttons:cfg.buttons.map(b=>({...b,visibility:this._outerPreviewMode==='live'?b.visibility:this._outerPreviewMode==='selected'&&b.id!==this.selectedButton?'hidden':'always'}))});if(this._hass)live.hass=this._hass;
  },
  layoutEdit(fn){
    if(!this._layoutDraft)return;this.captureOpenSections();fn();this._layoutDirty=true;this.render();
  },
  layoutPresetPanel(panel){
    const presets=node('div','fb-layout-presets');panel.append(presets);
    const label=node('label');label.textContent=this.t('layout_template');const select=node('select');select.setAttribute('aria-label',this.t('layout_template'));
    for(const kind of EDITOR_PRESETS){const opt=node('option');opt.value=kind;opt.textContent=this.t(kind);select.append(opt);}
    select.value=legacyRasterCount(this._layoutDraft||this.config)!==null?'rectangular':layoutPresetName(this._layoutDraft||this.config);label.append(select);presets.append(label);
    select.addEventListener('change',()=>{const previous=this._layoutDraft||this.config,draft=layoutDraft(previous,select.value);if(!draft)return;if(select.value==='free'){const live=this.layoutPreview,w=live?.wrap?.clientWidth||0;if(w&&live?.views)for(const b of draft.buttons){if(b.free_position)continue;const tile=live.views.find(v=>v.b.id===b.id)?.tile;if(!tile)continue;const r=tile.getBoundingClientRect(),origin=live.wrap.getBoundingClientRect();b.free_position={x:Math.max(0,r.left-origin.left)/w,y:Math.max(0,r.top-origin.top)/w};}}this._layoutDraft=draft;this._layoutDirty=true;this.render();});
    const hint=node('small');hint.textContent=this.t(this._layoutDirty?'layout_preview_pending':'layout_preview_current');presets.append(hint);
  },
  compactEditor(panel,cfg,selected){
    this.field(panel,'outer_preview_mode',this._outerPreviewMode||'all',v=>{this._outerPreviewMode=v;this.render();},{options:['all','live','selected']});const stage=node('div','fb-unified-layout fb-compact-editor');if(this._touchDrag)stage.classList.add('fb-drag-enabled');panel.append(stage);this.mountLayoutPreview(stage,cfg);
    const live=this.layoutPreview,items=cfg.buttons,nodes=new Map(),manualKey=manualPositionKey(cfg),viewFor=id=>live.views.find(v=>v.b.id===id);const picker=node('select');picker.setAttribute('aria-label',this.t('select_overlapping_button'));for(const b of items){const opt=node('option');opt.value=b.id;opt.textContent=b.name||b.id;picker.append(opt);}picker.value=selected?.id||'';picker.addEventListener('change',()=>{this.selectedButton=picker.value;this.render();});const label=node('label');label.textContent=this.t('select_overlapping_button');label.append(picker);panel.insertBefore(label,stage);
    const snap=!!manualKey&&cfg.snap_enabled!==false&&this._snapEnabled!==false,step=this._snapGrid??5,regularHoney=cfg.outer_layout==='honeycomb'&&cfg.layout_preset!=='honeycomb_big_center';
    const ghostPreview=node('div','fb-drag-ghost');ghostPreview.hidden=true;ghostPreview.setAttribute('aria-hidden','true');stage.append(ghostPreview);const ghosts=node('div','fb-snap-slots'),guideX=node('div','fb-snap-guide fb-snap-x'),guideY=node('div','fb-snap-guide fb-snap-y');
    guideX.hidden=guideY.hidden=true;stage.append(ghosts,guideX,guideY);
    let slots=[];
    const width=()=>stage.clientWidth||320;
    const moveTo=(item,p,destination,swap=false)=>{
      const w=width(),all=live._packedGeometry?.boxes;if(!all)return;if(cfg.layout_preset==='octagon'&&destination.slot?.octagonSlot){setOctagonSlot(cfg,item.id,destination.slot.octagonSlot,w);return;}
      if(swap){const target=destination.slot||destination,cx=target.left+target.width/2,cy=target.top+target.height/2;
        const occupied=items.find(b=>b!==item&&all.has(b.id)&&Math.hypot(all.get(b.id).left+all.get(b.id).width/2-cx,all.get(b.id).top+all.get(b.id).height/2-cy)<.5);
        if(occupied){const q=all.get(occupied.id);if(regularHoney&&p.snapSlot&&destination.slot?.snapSlot&&!item[manualKey]){occupied.honeycomb_snap_slot={...p.snapSlot};delete occupied[manualKey];}else{delete occupied.honeycomb_snap_slot;occupied[manualKey]={x:clamp(p.left+(p.width-q.width)/2,0,Math.max(0,w-q.width))/w,y:Math.max(0,p.top+(p.height-q.height)/2)/w};}}
      }
      if(regularHoney&&destination.slot?.snapSlot){item.honeycomb_snap_slot={...destination.slot.snapSlot};delete item[manualKey];}else{delete item.honeycomb_snap_slot;item[manualKey]={x:clamp(destination.left,0,Math.max(0,w-p.width))/w,y:Math.max(0,destination.top)/w};}
    };
    const align=(item,p,dx,dy)=>{
      const raw={...p,left:clamp(p.left+dx,0,Math.max(0,width()-p.width)),top:Math.max(0,p.top+dy)};
      if(cfg.layout_preset==='octagon'&&snap){const cx=p.left+p.width/2+dx,cy=p.top+p.height/2+dy;let best=null;for(const q of live._packedGeometry?.octagonSlots||[]){const distance=Math.hypot(cx-q.left-q.width/2,cy-q.top-q.height/2);if(!best||distance<best.distance)best={...q,slot:q,distance};}if(best&&best.distance<Math.max(16,best.width*.65))return best;}
      if(!snap)return raw;
      if(regularHoney){const boxes=live._packedGeometry.boxes,gap=live._packedGeometry.gap;const allowed=slots.filter(slot=>honeySlotDestination(p,slot,boxes,item.id,width(),gap));const slot=nearestSnapSlot(raw,allowed,width());if(slot)return slot;return {...p,guideX:null,guideY:null};}
      const others=[...live._packedGeometry.boxes].filter(([id])=>id!==item.id).map(([,p])=>p);
      return snapPosition(raw,others,width(),regularHoney?0:step,8);
    };
    const showGuides=p=>{guideX.hidden=p.guideX==null;guideY.hidden=p.guideY==null;if(!guideX.hidden)guideX.style.left=p.guideX+'px';if(!guideY.hidden)guideY.style.top=p.guideY+'px';};

    for(const item of items){
      const box=node('button','fb-compact-box');box.type='button';box.dataset.buttonId=item.id;box.setAttribute('aria-label',(item.name||item.id));box.classList.toggle('selected',item.id===selected?.id);
      if(cfg.layout_preset==='diamond')box.style.clipPath='polygon(50% 0,100% 50%,50% 100%,0 50%)';if(cfg.outer_layout==='honeycomb')box.style.clipPath=item.half_slot?.startsWith('top:')?'polygon(0 0,100% 0,75% 100%,25% 100%)':item.half_slot?'polygon(25% 0,75% 0,100% 100%,0 100%)':'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)';
      const handle=node('span','fb-compact-resize');handle.setAttribute('aria-hidden','true');if(!item.half_slot)box.append(handle);stage.append(box);this.touchGrip(box,handle);nodes.set(item.id,box);box.style.zIndex=String(items.length-items.indexOf(item)+2);box.dataset.previewMode=this._outerPreviewMode||'all';this._rasterMarkers.push({box,item});
      let gesture=null;
      const clean=()=>{ghostPreview.hidden=true;ghostPreview.replaceChildren();guideX.hidden=guideY.hidden=true;box.style.transform='';box.style.zIndex=String(items.length-items.indexOf(item)+2);const tile=live.views.find(v=>v.b.id===item.id)?.tile;if(tile){tile.style.transform='';tile.style.zIndex=String(items.length-items.indexOf(item));}gesture=null;};
      box.addEventListener('pointerdown',e=>{if(e.button!==0||!this.canVisualDrag(e,handle))return;e.preventDefault();const p=live._packedGeometry?.boxes.get(item.id);if(!p)return;if(item.half_slot){this.visualTap(item.id);return;}gesture={pointer:e.pointerId,x:e.clientX,y:e.clientY,p,resize:e.target===handle,moved:false};try{box.setPointerCapture(e.pointerId);}catch(_){}});
      box.addEventListener('pointermove',e=>{if(!gesture||gesture.pointer!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>12)gesture.moved=true;if(!gesture.moved)return;const tile=live.views.find(v=>v.b.id===item.id)?.tile;if(gesture.resize){const w=Math.max(16,Math.min(stage.clientWidth||320,gesture.p.width+dx)),h=Math.max(16,Math.min(2000,gesture.p.height+dy));gesture.size={width:Math.round(w)+'px',height:Math.round(h)+'px'};const d=compactDimensions(cfg,{...resolveButton(item,cfg.templates),button_size:gesture.size},stage.clientWidth||320,0);box.style.transformOrigin='top left';box.style.transform='scale('+d.width/gesture.p.width+','+d.height/gesture.p.height+')';if(tile){tile.style.transformOrigin='top left';tile.style.transform=box.style.transform;}}else{if(manualKey){gesture.destination=align(item,gesture.p,dx,dy);showGuides(gesture.destination);}const x=gesture.destination?gesture.destination.left-gesture.p.left:dx,y=gesture.destination?gesture.destination.top-gesture.p.top:dy;if(cfg.ghost_preview!==false){ghostPreview.hidden=false;Object.assign(ghostPreview.style,{left:gesture.p.left+x+'px',top:gesture.p.top+y+'px',width:gesture.p.width+'px',height:gesture.p.height+'px',clipPath:tile?getComputedStyle(tile).clipPath:box.style.clipPath});}if(cfg.ghost_preview===false){box.style.transform='translate('+x+'px,'+y+'px)';if(tile)tile.style.transform=box.style.transform;}else if(!ghostPreview.firstChild)this.ghostReplica(ghostPreview,tile);}box.style.zIndex='5';if(tile)tile.style.zIndex='5';});
      box.addEventListener('pointerup',e=>{if(!gesture||gesture.pointer!==e.pointerId)return;const g=gesture;clean();if(this._contextHeldPointer===e.pointerId)return;if(!g.moved){this.visualTap(item.id);return;}this.withEditorAnchor(box,()=>this.layoutEdit(()=>{if(g.resize&&g.size)item.button_size=g.size;else if(!g.resize&&manualKey){const destination=align(item,g.p,e.clientX-g.x,e.clientY-g.y);moveTo(item,g.p,destination,!!destination.slot);}else if(!g.resize){const x=g.p.left+g.p.width/2+e.clientX-g.x,y=g.p.top+g.p.height/2+e.clientY-g.y;let closest=item.id,dist=Infinity;for(const [id,p] of live._packedGeometry.boxes){const d=Math.hypot(x-p.left-p.width/2,y-p.top-p.height/2);if(d<dist){dist=d;closest=id;}}reorderList(items,items.indexOf(item),items.findIndex(b=>b.id===closest));}this.selectedButton=item.id;}));});
      box.addEventListener('pointercancel',e=>{clean();if(this._contextHeldPointer!==e.pointerId)this.render();});box.addEventListener('lostpointercapture',e=>{if(gesture){clean();if(this._contextHeldPointer!==e.pointerId)this.render();}});
      box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.selectedButton=item.id;this.render();}else if(!item.half_slot&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const from=items.indexOf(item),to=from+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1);this.layoutEdit(()=>{if(manualKey){const p=live._packedGeometry?.boxes.get(item.id),w=stage.clientWidth||320,step=e.shiftKey?10:1;if(p)item[manualKey]={x:clamp(p.left+(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0),0,Math.max(0,w-p.width))/w,y:Math.max(0,p.top+(e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0))/w};}else reorderList(items,from,to);this.selectedButton=item.id;});}});
    }
    const sync=()=>{if(!stage.isConnected)return;const width=stage.clientWidth;if(!width)return;if(live._width!==width){live._width=width;live.reflow();}const geo=live._packedGeometry;if(!geo)return;if(stage._lastGeometry===geo)return;stage._lastGeometry=geo;const viewsById=new Map(live.views.map(v=>[v.b.id,v]));slots=regularHoney?honeycombSnapSlots(cfg,items.map(b=>resolveButton(b,cfg.templates)),width):[];ghosts.replaceChildren();let extent=geo.height;if(cfg.layout_preset==='octagon'){const occupied=new Set([...geo.boxes.values()].map(p=>p.octagonSlot));for(const p of geo.octagonSlots||[]){if(occupied.has(p.key)||p.top>=geo.height||p.shape!=='diamond')continue;const ghost=node('button','fb-half-slot');ghost.type='button';ghost.textContent='+';ghost.setAttribute('aria-label',this.t('octagon_position')+' '+p.key);Object.assign(ghost.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px',clipPath:'polygon(50% 0,100% 50%,50% 100%,0 50%)'});ghost.addEventListener('click',()=>this.emptySlotTap(p.key,()=>this.addVisualButton(cfg,p)));ghosts.append(ghost);extent=Math.max(extent,p.top+p.height);}}for(const p of slots){const occupied=[...geo.boxes.values()].some(q=>sameSlot(q,p)||hexOverlap(p,q,0));if(occupied)continue;const ghost=node('button','fb-snap-slot');ghost.type='button';ghost.setAttribute('aria-label',this.t('snap_empty_slot'));ghost.textContent='+';Object.assign(ghost.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px'});ghost.addEventListener('click',()=>this.emptySlotTap('full:'+(p.snapSlot?`${p.snapSlot.x}:${p.snapSlot.y}`:`${p.left}:${p.top}`),()=>this.addVisualButton(cfg,p)));ghosts.append(ghost);extent=Math.max(extent,p.top+p.height);}for(const p of geo.halfSlots||[]){const ghost=node('button','fb-half-slot');ghost.type='button';ghost.textContent='+';ghost.setAttribute('aria-label',this.t('add_half_honeycomb')+' '+p.key);Object.assign(ghost.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px',clipPath:'polygon('+halfVertices(p,p.half).map(([x,y])=>((x-p.left)/p.width*100)+'% '+((y-p.top)/p.height*100)+'%').join(',')+')'});ghost.addEventListener('click',()=>this.emptySlotTap('half:'+p.key,()=>this.addVisualButton(cfg,p,true)));ghosts.append(ghost);extent=Math.max(extent,p.top+p.height);}stage.style.height=extent+'px';for(const n of nodes.values())n.hidden=true;for(const [id,p] of geo.boxes){const n=nodes.get(id);if(n){n.hidden=this._outerPreviewMode==='selected'&&id!==selected?.id;if(!p.half){const tile=viewsById.get(id)?.tile;if(tile)n.style.clipPath=getComputedStyle(tile).clipPath;}if(p.half)n.style.clipPath='polygon('+halfVertices(p,p.half).map(([x,y])=>((x-p.left)/p.width*100)+'% '+((y-p.top)/p.height*100)+'%').join(',')+')';Object.assign(n.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px'});}}};
    sync();this.refreshRasterVisibility();if(typeof ResizeObserver==='function'){this._layoutObserver=new ResizeObserver(()=>requestAnimationFrame(sync));this._layoutObserver.observe(stage);}
  },
  compactSizeFields(panel,cfg,selected,selectedPanel){
    const sizePanel=node('div','fb-compact-size');panel.append(sizePanel);const heading=node('strong');heading.textContent=this.t('standard_button_size');sizePanel.append(heading);
    const enabled=compactEnabled(cfg),activate=()=>{if(!cfg.button_size)cfg.button_size={};if(cfg.layout_preset==='free')cfg.free_canvas=true;};
    const setSize=(target,key,value,input)=>{const parsed=sizeValue(value);if(parsed===null){input.setCustomValidity(this.t('invalid_size'));input.reportValidity();return;}this.layoutEdit(()=>{activate();const owner=target||cfg;owner.button_size={...owner.button_size,[key]:parsed};if(target&&!parsed){delete owner.button_size[key];if(!Object.keys(owner.button_size).length)delete owner.button_size;}});};
    const pair=(owner,keys)=>{const row=node('div','fb-fields');(owner===cfg?sizePanel:selectedPanel).append(row);for(const [i,key] of ['width','height'].entries()){const input=this.field(row,keys[i],owner?.button_size?.[key]||'',value=>setSize(owner===cfg?null:owner,key,value,input),{type:'text'});input.placeholder=this.t(owner===cfg?'auto':'inherit');input.addEventListener('input',()=>input.setCustomValidity(''));}};
    const preset=layoutPresetName(cfg),honey=cfg.outer_layout==='honeycomb';
    if(['rectangular','honeycomb','bento','diamond','staggered','capsule','octagon','chevron'].includes(preset)||legacyRasterCount(cfg)!==null){
      const key=honey?'compact_honeycomb_columns':'compact_columns',current=legacyRasterCount(cfg)??cfg[key]??(honey?cfg.honeycomb_columns??3:enabled?'auto':outerGrid(cfg.grid).cols);
      const colInput=this.field(sizePanel,'buttons_per_row',String(current),v=>{const value=v.trim().toLowerCase();if(value!==''&&value!=='auto'&&(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)<1)){colInput.setCustomValidity(this.t('invalid_size'));colInput.reportValidity();return;}this.layoutEdit(()=>{activate();if(legacyRasterCount(cfg)!==null)cfg.layout_preset='rectangular';cfg[key]=value==='auto'||value===''?'auto':Number(value);});},{type:'text'});
      colInput.placeholder=this.t('auto');colInput.addEventListener('input',()=>colInput.setCustomValidity(''));const suggestions=node('datalist');suggestions.id='fb-columns-list';for(const value of ['auto','1','2','3','4','5','6','8','10','12','20','30','50']){const opt=node('option');opt.value=value;suggestions.append(opt);}colInput.setAttribute('list',suggestions.id);sizePanel.append(suggestions);
    }else if(enabled&&['two_columns','three_columns','horizontal','vertical'].includes(preset)){
      const count=compactColumnCount(cfg,320,8),note=node('small');note.textContent=this.t('buttons_per_row')+': '+count+' · '+this.t('columns_from_preset');sizePanel.append(note);
    }
    if(['diamond','staggered','octagon'].includes(preset))this.field(sizePanel,'enable_half_honeycomb',!!cfg.half_edge_enabled,v=>this.layoutEdit(()=>{if(v)activate();cfg.half_edge_enabled=v;}),{type:'checkbox'});
    if(preset==='honeycomb')this.field(sizePanel,'enable_half_honeycomb',!!cfg.half_honeycomb_enabled,v=>this.layoutEdit(()=>{if(v)activate();cfg.half_honeycomb_enabled=v;}),{type:'checkbox'});const manualKey=manualPositionKey(cfg);if(enabled&&manualKey){const magnet=node('div','fb-magnet-settings');magnet.dataset.section='magnet_settings';sizePanel.append(magnet);this.field(magnet,'snap_enabled',cfg.snap_enabled!==false,v=>this.layoutEdit(()=>{cfg.snap_enabled=v;}),{type:'checkbox'});if(cfg.snap_enabled!==false&&preset!=='honeycomb')this.field(magnet,'snap_grid',String(this._snapGrid??5),v=>{this._snapGrid=Number(v);this.render();},{options:['0','5','10','20']});if(selected)this.action(selectedPanel,'reset_selected_position',()=>this.layoutEdit(()=>{resetManualPosition(cfg,selected.id,this.layoutPreview?._width||320);delete selected.honeycomb_snap_slot;}),!selected[manualKey]&&!selected.honeycomb_snap_slot);const note=node('small');note.textContent=this.t('manual_placement_hint');magnet.append(note);this.action(magnet,'reset_manual_positions',()=>this.layoutEdit(()=>{for(const b of cfg.buttons){delete b[manualKey];delete b.honeycomb_snap_slot;}}),!cfg.buttons.some(b=>b[manualKey]||b.honeycomb_snap_slot));if(selected&&preset==='honeycomb_big_center')this.action(selectedPanel,'set_big_center',()=>this.layoutEdit(()=>{reorderList(cfg.buttons,cfg.buttons.indexOf(selected),0);for(const b of cfg.buttons)delete b[manualKey];}),cfg.buttons[0]===selected);}
    pair(cfg,['compact_width','compact_height']);const hint=node('small');hint.textContent=this.t('compact_size_hint');sizePanel.append(hint);
    if(!enabled)this.action(sizePanel,'enable_compact_layout',()=>this.layoutEdit(activate));
    if(selected&&enabled&&preset==='octagon'&&!selected.half_slot){const w=this.layoutPreview?._width||320,geo=this.layoutPreview?._packedGeometry||compactGeometry(cfg,cfg.buttons.map(b=>resolveButton(b,cfg.templates)),w),choices=geo.octagonSlots||[],byKey=new Map(choices.map(q=>[q.key,q])),owners=new Map(cfg.buttons.map(b=>[geo.boxes.get(b.id)?.octagonSlot,b]));const input=this.field(selectedPanel,'octagon_position',geo.boxes.get(selected.id)?.octagonSlot||'auto',v=>this.layoutEdit(()=>{setOctagonSlot(cfg,selected.id,v==='auto'?null:v,w);}),{options:['auto',...choices.map(q=>q.key)]});for(const option of input.options){const q=byKey.get(option.value);if(q){const [,r,col]=q.key.split(':');const owner=owners.get(q.key);option.textContent=this.t(q.shape)+' · '+(Number(r)+1)+' / '+(Number(col)+1)+(owner?' · '+(owner.name||owner.id):'');}}}
    if(selected&&enabled&&halfLayoutEnabled(cfg)){const w=this.layoutPreview?._width||320,choices=availableHalfSlots(cfg,selected.id,w).map(p=>p.key);if(selected.half_slot&&!choices.includes(selected.half_slot))choices.unshift(selected.half_slot);const cellKind=this.field(selectedPanel,'honeycomb_cell_kind',selected.half_slot||'full',v=>this.layoutEdit(()=>{setHalfSlot(cfg,selected.id,v==='full'?null:v,w);}),{options:['full',...choices]});for(const option of cellKind.options){if(option.value==='full')continue;const parts=option.value.split(':'),side=parts.length===3?parts[1]:parts[0],col=parts.at(-1);option.textContent=this.t('half_honeycomb')+' · '+this.t(side)+' '+(Number(col)+1);}}
    if(selected&&enabled&&!selected.half_slot){const label=node('strong');label.textContent=this.t('selected_button_size')+': '+(selected.name||selected.id);selectedPanel.append(label);pair(selected,['compact_local_width','compact_local_height']);}
    if(enabled)this.field(sizePanel,'gap',cfg.outer_layout==='honeycomb'?cfg.honeycomb_gap??cfg.gap??2:cfg.gap??2,v=>this.layoutEdit(()=>{cfg[cfg.outer_layout==='honeycomb'?'honeycomb_gap':'gap']=int(v,2,0,40);}),{type:'number',min:0,max:40});
  },
  ghostReplica(target,source){
    if(!source)return;
    target.replaceChildren();const clone=source.cloneNode(true);
    const copy=(a,b)=>{
      if(!a||!b)return;const css=getComputedStyle(a);for(const key of ['display','position','inset','top','left','right','bottom','width','height','min-width','min-height','max-width','max-height','box-sizing','padding','margin','gap','align-items','justify-content','flex-direction','flex','grid-template-columns','grid-template-rows','grid-area','font','font-size','font-weight','line-height','color','background','border','border-radius','box-shadow','text-shadow','opacity','object-fit','clip-path','--mdc-icon-size'])b.style.setProperty(key,css.getPropertyValue(key));
      b.removeAttribute('id');b.removeAttribute('tabindex');
      if(a.shadowRoot){let shadow=b.shadowRoot;if(!shadow){try{shadow=b.attachShadow({mode:'open'});}catch(_){shadow=null;}}if(shadow){shadow.replaceChildren(...Array.from(a.shadowRoot.childNodes,n=>n.cloneNode(true)));for(let i=0;i<a.shadowRoot.children.length;i++)copy(a.shadowRoot.children[i],shadow.children[i]);}}
      for(let i=0;i<a.children.length;i++)copy(a.children[i],b.children[i]);
    };
    try{copy(source,clone);}catch(_){}clone.style.position='absolute';clone.style.inset='0';clone.style.width='100%';clone.style.height='100%';clone.style.margin='0';clone.style.transform='none';clone.style.gridArea='auto';clone.style.pointerEvents='none';target.style.clipPath=getComputedStyle(source).clipPath;clone.hidden=false;clone.style.visibility='visible';target.append(clone);target.inert=true;
  },
  renderOuterLayout(root,panel,list,b,outerG){
    if(this.scope!=='outer')return;
    if(!this._layoutDraft)this._layoutDraft=structuredClone(this.config);
    const cfg=this._layoutDraft,items=cfg.buttons,selected=items.find(x=>x.id===this.selectedButton)||items[0],g=outerGrid(cfg.grid);
    const overall=this.section(root,'overall_layout');panel=this.section(root,'visual_editor');overall.classList.add('fb-global-layout');this.layoutPresetPanel(overall);
    const selectedPanel=node('div','fb-selected-settings');const selectedTitle=node('strong');selectedTitle.textContent=this.t('selected_button_settings')+(selected?' · '+(selected.name||selected.id):'');selectedPanel.append(selectedTitle);
    const advanced=this.section(overall,'advanced_layout');this.field(advanced,'ghost_preview',cfg.ghost_preview!==false,v=>this.layoutEdit(()=>{cfg.ghost_preview=v;}),{type:'checkbox'});
    const honey=cfg.outer_layout==='honeycomb',fixedShape=honey||['diamond','orbit','radial','arc','capsule','octagon','chevron'].includes(cfg.layout_preset),shapeKey=honey?'honeycomb_shape':'shape',forms=honey?['hexagon','rounded_hexagon','honeycomb_cell']:SHAPES;
    // Keep the interactive preview above all geometry controls. In particular,
    // a sticky footer must not cover the pointer target on a narrow phone.
    if(compactEnabled(cfg))this.compactEditor(panel,cfg,selected);else if(honey)this.honeycombEditor(panel,items,selected);else this.raster(panel,items,g,'rectangle',selected?.id,id=>{this.selectedButton=id;this.render();});
    panel.append(selectedPanel);if(selected){if(!fixedShape)this.field(selectedPanel,'button_shape',selected[shapeKey]||'inherit',v=>this.layoutEdit(()=>{selected[shapeKey]=v;}),{options:['inherit',...forms]});this.field(selectedPanel,'button_scaling',selected.scaling||'inherit',v=>this.layoutEdit(()=>{selected.scaling=v;}),{options:['inherit','proportional','fixed']});}const resetRow=node('div','fb-row');advanced.append(resetRow);this.action(resetRow,'reset_standard_layout',()=>this.layoutEdit(()=>{resetStandardLayout(cfg);this._outerPreviewMode='all';}));
    if(!fixedShape)this.field(overall,'default_button_shape',honey?effectiveButtonShape(cfg,{}):cfg.shape||'rounded_rectangle',v=>this.layoutEdit(()=>{cfg[shapeKey]=v;}),{options:forms});
    const shapeNote=node('small');shapeNote.textContent=this.t('default_shape_scope_hint');if(!fixedShape)overall.append(shapeNote);
    if(selected)this.action(selectedPanel,'reset_selected_layout',()=>this.layoutEdit(()=>{resetStandardButton(cfg,selected.id,this.layoutPreview?._width||320);}) );const resetHint=node('small');resetHint.textContent=this.t('reset_layout_hint');advanced.append(resetHint);
    this.compactSizeFields(overall,cfg,selected,selectedPanel);const magnet=overall.querySelector('[data-section=magnet_settings]');if(magnet)advanced.append(magnet);
    if(!compactEnabled(cfg)){const legacy=this.section(advanced,'legacy_grid_settings');
    if(honey){
      this.field(legacy,'honeycomb_columns',honeycombColumns(cfg),v=>this.layoutEdit(()=>{cfg.honeycomb_columns=int(v,3,1,Number.MAX_SAFE_INTEGER);}),{type:'number',min:1});
      this.field(legacy,'honeycomb_gap',cfg.honeycomb_gap??2,v=>this.layoutEdit(()=>{cfg.honeycomb_gap=int(v,2,0,40);}),{type:'number',min:0,max:40});
      this.field(legacy,'default_honeycomb_size',honeycombSize(cfg),v=>this.layoutEdit(()=>{cfg.honeycomb_size=int(v,100,50,100);}),{type:'number',min:50,max:100});
      if(selected){this.field(selectedPanel,'button_honeycomb_size',honeycombSize(cfg,selected),v=>this.layoutEdit(()=>{selected.honeycomb_size=int(v,100,50,100);}),{type:'number',min:50,max:100});}
      const hint=node('small');hint.textContent=this.t('honeycomb_size_hint');legacy.append(hint);
    }else{
      const size=defaultButtonSize(cfg),sizeFields=node('div','fb-fields');legacy.append(sizeFields);const editSize=(next,id=null,mode='inherit')=>{const changed=sizeLayout(cfg,next,id,mode);if(!changed){this._sizeError=this.t('grid_full');this.render();return;}this._sizeError='';this.layoutEdit(()=>{this._layoutDraft=changed;});};
      this.field(sizeFields,'default_button_width',size.w,v=>editSize({...size,w:v}),{type:'number',min:1,max:g.cols});this.field(sizeFields,'default_button_height',size.h,v=>editSize({...size,h:v}),{type:'number',min:1});
      if(selected){const p=rect(selected.position,g);const desc=node('small');desc.textContent=this.t('selected_button_size')+': '+(selected.name||selected.id)+' · '+p.w+' × '+p.h+' ('+this.t(inheritsButtonSize(cfg,selected)?'inherit':'custom')+')';selectedPanel.append(desc);}
      if(this._sizeError){const error=node('small','fb-error');error.textContent=this._sizeError;legacy.append(error);}
      this.field(legacy,'row_aspect_ratio',cfg.row_aspect_ratio||0,v=>this.layoutEdit(()=>{if(v>0)cfg.row_aspect_ratio=v;else delete cfg.row_aspect_ratio;}),{type:'number',min:0,max:10});for(const [key,def,min,max] of (cfg.row_aspect_ratio>0?[['gap',2,0,40]]:[['gap',2,0,40],['row_height',64,24,240]]))this.field(legacy,key,cfg[key]??def,v=>this.layoutEdit(()=>{cfg[key]=int(v,def,min,max);}),{type:'number',min,max});
      this.resizeGrid(legacy,g,newG=>{if(cfg.default_button_size){const q=resizeRect({x:1,y:1,...defaultButtonSize(cfg)},g,newG);cfg.default_button_size={w:q.w,h:q.h};}cfg.buttons=resizeItems(items,g,newG);for(const q of [...cfg.buttons,...(cfg.templates||[])])if(q.alarms)q.alarms=resizeAlarmPositions(q.alarms,g,newG,'card');if(cfg.alarms)cfg.alarms=resizeAlarmPositions(cfg.alarms,g,newG,'card');cfg.grid=newG;},fn=>this.layoutEdit(fn),true);
      if(selected)this.posFields(selectedPanel,selected,g,fn=>this.layoutEdit(fn),next=>editSize(next,selected.id,'custom'));
    }
    }
    const controls=node('div','fb-row fb-layout-commit');selectedPanel.append(controls);
    this.action(controls,'cancel',()=>{this._layoutDraft=null;this._layoutDirty=false;this._sizeError='';this.render();},!this._layoutDirty);
    const apply=this.action(controls,'apply_layout_template',()=>{if(!this._layoutDirty)return;const next=structuredClone(cfg);this._layoutDirty=false;this.change(()=>{this.config=next;});},!this._layoutDirty);apply.classList.add('fb-primary');if(selected)this.action(selectedPanel,'edit_button',()=>this.openVisualButton(selected.id)).classList.add('fb-edit-selected');
    const globalAlarmSection=this.section(root,'global_alarms');this.alarmFields(globalAlarmSection,this.config,outerG,true);
  }
});

installMethods(FlexButtonEditor,{
 commitInnerPosition(item,next,g,wrap,box){const before=structuredClone(this.config);this.undoStack.push(before);if(this.undoStack.length>50)this.undoStack.shift();this.redoStack=[];item.position={...next};const button=this.selected();const cfg=structuredClone(this.preview._sourceConfig||this.preview.config),target=cfg.buttons.find(b=>b.id===button.id),element=target?.elements?.find(e=>e.id===item.id);if(!element){this.render();this.emit();return;}element.position={...next};this.preview.setConfig(cfg);if(this._hass)this.preview.hass=this._hass;const projected=layout(button.elements||[],g);for(const n of wrap.querySelectorAll('.fb-box')){const p=projected.positions.get(n.dataset.elementId);if(p)n.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;}for(const n of wrap.querySelectorAll('.fb-cell')){const [y,x]=n.style.gridArea.split('/').map(Number),count=projected.occupied.get(x+':'+y)?.length||0;n.classList.toggle('used',count>0);n.classList.toggle('collision',count>1);}const root=this.shadowRoot.querySelector('.fb-panel');for(const n of root.querySelectorAll('.fb-quick-fields input')){const key=n.closest('label')?.dataset.editorKey?.split(':')[1];if(this.selectedElement===item.id&&key in next)n.value=next[key];}const undo=root.querySelector('[data-editor-key="action:undo"]'),redo=root.querySelector('[data-editor-key="action:redo"]');if(undo)undo.disabled=false;if(redo)redo.disabled=true;this.syncInnerOverlay?.();this.emit();}
});

/* FlexButtonEditor – lists. */
installMethods(FlexButtonEditor, {
  sortHandle(parent,container,items,item,disabled){
    const handle=node('button','fb-sort-handle');handle.type='button';handle.textContent='⠿';handle.disabled=disabled||items.length<2;handle.title=this.t('sort_order_hint');handle.setAttribute('aria-label',this.t('reorder')+': '+(item.name||this.t(item.type||'button')));parent.append(handle);
    const commit=to=>{const from=items.indexOf(item);if(from<0||to<0||to>=items.length||to===from)return;this.change(()=>{reorderList(items,from,to);if(items.every(x=>x.trigger&&x.target))items.forEach((a,i)=>a.priority=items.length-i);});};
    handle.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();commit(items.indexOf(item)+(e.key==='ArrowUp'?-1:1));});
    let gesture=null;
    const cleanup=()=>{gesture=null;for(const row of container.children)row.classList.remove('fb-sort-target','fb-sorting');};
    handle.addEventListener('pointerdown',e=>{if(handle.disabled||e.button!==0)return;e.preventDefault();gesture={id:e.pointerId,start:e.clientY,target:items.indexOf(item)};try{handle.setPointerCapture(e.pointerId);}catch(_){};parent.closest('[data-sort-id]')?.classList.add('fb-sorting');});
    handle.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const rows=[...container.children].filter(n=>n.dataset.sortId);let nearest=Infinity;for(const [i,row] of rows.entries()){const r=row.getBoundingClientRect(),distance=Math.abs(e.clientY-(r.top+r.height/2));row.classList.remove('fb-sort-target');if(distance<nearest){nearest=distance;gesture.target=i;}}rows[gesture.target]?.classList.add('fb-sort-target');});
    handle.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;cleanup();if(Math.abs(e.clientY-g.start)>6)commit(g.target);});
    handle.addEventListener('pointercancel',cleanup);handle.addEventListener('lostpointercapture',cleanup);
  },
  renderNavigation(root,b,list,inner){
const enter=id=>this.openVisualButton(id);
    if(!inner){
      const section=this.section(root,'buttons');section.classList.add('fb-button-manager');
      const count=node('small','fb-count');count.textContent=String(list.length);section.append(count);
      const rows=node('div','fb-button-list');section.append(rows);
      for(const [index,item] of list.entries()){
        const row=node('div','fb-button-list-row');row.dataset.sortId=item.id;rows.append(row);this.sortHandle(row,rows,list,item,false);const choose=node('button','fb-button-edit');choose.type='button';choose.setAttribute('aria-label',this.t('edit_button')+': '+(item.name||item.id));const icon=node('ha-icon');icon.setAttribute('icon',resolveButton(item,this.config.templates).icon||'mdi:home');const label=node('span');label.textContent=item.name||item.id;choose.append(icon,label);row.append(choose);choose.addEventListener('click',()=>enter(item.id));
        const actions=node('div','fb-button-row-actions');row.append(actions);
        const iconAction=(key,mdi,fn,disabled=false)=>{const x=node('button','fb-icon-action');x.type='button';x.disabled=disabled;x.title=this.t(key);x.setAttribute('aria-label',this.t(key)+': '+(item.name||item.id));const i=node('ha-icon');i.setAttribute('icon',mdi);x.append(i);x.addEventListener('click',fn);actions.append(x);};
        iconAction('duplicate','mdi:content-copy',()=>{const result=placeImportedButton(this.config,duplicateButton(item,list,this.config.templates));if(!result){this._addError=this.t('grid_full');this.render();return;}this._addError='';this.change(()=>{list.push(result.item);this.config.grid={...this.config.grid,...result.grid};this.selectedButton=result.item.id;this.scope='inner';this.editorTab='elements';this.selectedElement=null;});},!!item.half_slot);
        iconAction('delete','mdi:delete-outline',()=>{if(window.confirm(this.t('delete_button_confirm')))this.change(()=>{this.config.buttons=list.filter(a=>a!==item);if(this.selectedButton===item.id)this.selectedButton=null;});},list.length<=1);
      }
      const add=node('div','fb-add-button');section.append(add);const label=node('label');label.textContent=this.t('button_preset');const preset=node('select');preset.setAttribute('aria-label',this.t('button_preset'));for(const kind of ['empty','room','light','heating','security','energy','media']){const opt=node('option');opt.value=kind;opt.textContent=this.t(kind);preset.append(opt);}label.append(preset);add.append(label);
      const create=this.action(add,'add_button',()=>{const result=newButtonPlacement(this.config,preset.value,this.t(preset.value==='empty'?'button':preset.value));if(!result){this._addError=this.t('grid_full');this.render();return;}this._addError='';this.change(()=>{list.push(result.item);this.config.grid={...this.config.grid,...result.grid};this.selectedButton=result.item.id;this.editingTemplate=null;this.selectedElement=null;this.scope='inner';this.editorTab='elements';});});create.classList.add('fb-primary');if(this._addError){const error=node('p','fb-error');error.textContent=this._addError;add.append(error);}
    }else{
      const nav=node('div','fb-editor-nav');root.append(nav);const back=this.action(nav,'back_to_buttons',()=>{this.scope='outer';this.editingTemplate=null;this.selectedElement=null;this.render();});back.classList.add('fb-back');const heading=node('strong');heading.textContent=(this.editingTemplate?this.t('edit_template')+' · ':'')+(b?.name||this.t('button'));nav.append(heading);
    }
  },
  renderAreaProposal(parent,b,effective,ig,activeShape,els){
    const areaGroup=node('div','fb-area-proposal');parent.append(areaGroup);
    const name=node('small');name.textContent=this.t('area')+': '+(this._hass?.areas?.[effective.area]?.name||effective.area||this.t('no_area'));areaGroup.append(name);
    const proposal=areaProposal(this._hass,effective,ig,activeShape,[]);
    const hint=node('small');hint.textContent=proposal.elements.length?proposal.elements.map(e=>this.t(e.type)).join(' · '):this.t('area_proposal_hint');areaGroup.append(hint);
    this.action(areaGroup,'suggest_from_area',()=>{
      const result=areaProposal(this._hass,effective,ig,activeShape,[]);if(!result.elements.length)return;
      if(els.length&&!window.confirm(this.t('replace_area_confirm')))return;
      this.change(()=>{b.elements=result.elements;this.selectedElement=result.elements[0].id;this._opened.add('elements');});
    },!proposal.elements.length).classList.add('fb-primary');
    if(proposal.skipped.length){const warning=node('small','fb-error');warning.textContent=this.t('inner_grid_full')+' '+proposal.skipped.map(t=>this.t(t)).join(', ');areaGroup.append(warning);}
  },
  renderElements(root,b,effective,ig,inheritedElements,els,activeShape,selectionKey='selectedElement'){
      const elements=this.section(root,'elements');if(!els.length)this.renderAreaProposal(elements,b,effective,ig,activeShape,els);if(inheritedElements){const msg=node('p');msg.textContent=this.t('inherited_elements_notice');elements.append(msg);this.action(elements,'override_elements',()=>this.change(()=>{b.elements=structuredClone(effective.elements||[]);}));}const elrow=node('div','fb-element-add');elements.append(elrow);const search=node('input');search.type='search';search.placeholder=this.t('search_elements');search.setAttribute('aria-label',this.t('search_elements'));const type=node('select');type.setAttribute('aria-label',this.t('element_type'));const fill=()=>{const previous=type.value;type.replaceChildren();for(const [category,types] of [['smart_home',['light','temperature','climate','humidity','co2','openings','window','door','lock','switch','cover','battery','offline','vacuum','media','nowplaying','presence','power']],['appearance',['name','text','icon','line','image','spacer']],['values_controls',['sensor','progress','ring','brightness','color','hue','saturation','color_temperature','dial','vertical_slider','sparkline','mode_selector','countdown','aggregate']]]){const matches=types.filter(t=>this.t(t).toLowerCase().includes(search.value.toLowerCase()));if(!matches.length)continue;const group=node('optgroup');group.label=this.t(category);for(const t of matches){const o=node('option');o.value=t;o.textContent=this.t(t);group.append(o);}type.append(group);}if([...type.options].some(o=>o.value===previous))type.value=previous;};fill();elrow.append(type);
      const elementError=node('small','fb-error');elementError.hidden=true;const addElement=this.action(elrow,'add_element',()=>{if(!type.value)return;const source=b.elements||effective.elements||[];const item=newElementPlacement(source,ig,type.value,activeShape);if(!item){elementError.textContent=this.t('inner_grid_full');elementError.hidden=false;return;}this.change(()=>{b.elements=[...structuredClone(source),item];this[selectionKey]=item.id;this.scope='inner';this.editorTab='elements';this._opened.add('element_settings');});},inheritedElements||(effective.elements||[]).length>=50);addElement.classList.add('fb-primary');addElement.setAttribute('aria-label',this.t('add_element'));addElement.title=this.t('add_element');addElement.textContent='+';elrow.prepend(addElement);
      const elementRows=node('div','fb-element-list');elements.append(elementRows);const orderHint=node('small');orderHint.textContent=this.t('sort_order_hint');elements.append(orderHint);
      let selectedRow=null;
      for(const item of els){
        const er=node('div','fb-element-list-row');er.dataset.sortId=item.id;elementRows.append(er);const line=node('div','fb-element-list-header');er.append(line);this.sortHandle(line,elementRows,els,item,inheritedElements);
        const choose=node('button','fb-element-edit');choose.type='button';choose.setAttribute('aria-expanded',String(item.id===this[selectionKey]));choose.setAttribute('aria-label',this.t('edit_element')+': '+(item.name||this.t(item.type)));const label=node('span');label.textContent=item.name||this.t(item.type);const arrow=node('ha-icon');arrow.setAttribute('icon',item.id===this[selectionKey]?'mdi:chevron-up':'mdi:chevron-down');choose.append(label,arrow);line.append(choose);
        choose.addEventListener('click',()=>{this[selectionKey]=this[selectionKey]===item.id?null:item.id;this.scope='inner';this.editorTab='elements';this.render();});
        const del=node('button','fb-icon-action fb-element-delete');del.type='button';del.textContent='×';del.title=this.t('delete');del.setAttribute('aria-label',this.t('delete')+': '+(item.name||this.t(item.type)));del.disabled=inheritedElements;line.append(del);del.addEventListener('click',()=>this.change(()=>{b.elements=els.filter(e=>e!==item);if(this[selectionKey]===item.id)this[selectionKey]=null;}));
        if(item.id===this[selectionKey])selectedRow=er;
      }
      const item=els.find(e=>e.id===this[selectionKey]);if(item&&!inheritedElements&&selectedRow){
        this.renderElementSettings(selectedRow,item,effective);
      }elements.append(elrow,elementError);
  }
});

/* FlexButtonEditor – element-settings. */
installMethods(FlexButtonEditor, {
  renderElementSettings(selectedRow,item,effective){
        const edit=this.section(selectedRow,'element_settings');edit.open=true;edit.classList.add('fb-context-editor');const type=item.type;
        const staticType=['name','text','line','spacer'].includes(type),control=LIGHT_CONTROL_TYPES.includes(type),graph=['progress','ring'].includes(type),image=type==='image',line=type==='line',spacer=type==='spacer',textual=!control&&!image&&!line&&!spacer,entityBased=!staticType,counts=['window','door','openings','lock','switch','power','presence','battery','offline'].includes(type),numericType=['sensor','temperature','humidity','co2','light','brightness','cover','progress','ring'].includes(type);
        const title=node('div','fb-element-title');const ic=node('ha-icon');ic.setAttribute('icon',item.icon||DEFAULT_ICONS[type]||'mdi:pencil');title.append(ic);const label=node('strong');label.textContent=item.name||this.t(type);title.append(label);edit.append(title);
        const group=(key,hint,open=false)=>{const d=node('details','fb-element-group');d.dataset.elementGroup=key;const s=node('summary');s.textContent=this.t(key);const small=node('small');small.textContent=this.t(hint);s.append(small);d.append(s);d.open=open||!!this._elementGroups?.has(item.id+':'+key);d.addEventListener('toggle',()=>{if(!d.isConnected)return;if(!this._elementGroups)this._elementGroups=new Set();const k=item.id+':'+key;if(d.open)this._elementGroups.add(k);else this._elementGroups.delete(k);});edit.append(d);return d;};
        const field=(p,k,def='',opts={},prop=k)=>this.field(p,k,item[prop]??def,v=>this.change(()=>{item[prop]=v;}),opts);
        const general=group('general','element_general_hint',true);
        if(!spacer)field(general,'name');
        const source=item.source||(item.entity||item.entities?.length?'manual':'auto');
        if(entityBased){const ownArea=source==='auto'&&item.area!==undefined&&item.area!==null;const buttonLightOverride=type==='power'&&(!!effective.light_entity||asList(effective.light_entities).length>0);this.field(general,'source',ownArea?'auto_other_area':source,v=>this.change(()=>{item.source=v==='manual'?'manual':'auto';if(v==='auto')delete item.area;if(v==='auto_other_area'&&item.area==null)item.area=effective.area||'';}),{options:buttonLightOverride&&!ownArea?['auto','manual']:['auto','auto_other_area','manual']});if(source==='manual'){
          // One selection list replaces the duplicate single-entity and multi-entity inputs.
          this.multiField(general,'entities',[...new Set([...asList(item.entity),...asList(item.entities)])],v=>this.change(()=>{item.entities=v;delete item.entity;}));
        }else if(ownArea&&!buttonLightOverride){field(general,'area');}else{const hint=node('small');hint.textContent=this.t(buttonLightOverride?'button_light_override_hint':'auto_room_hint');general.append(hint);}}
        if(type==='icon'&&source==='auto'){this.field(general,'auto_domain',asList(item.auto_domain).join(', '),v=>this.change(()=>{item.auto_domain=v.split(',').map(x=>x.trim()).filter(Boolean);}));this.field(general,'auto_device_class',asList(item.auto_device_class).join(', '),v=>this.change(()=>{item.auto_device_class=v.split(',').map(x=>x.trim()).filter(Boolean);}));const hint=node('small');hint.textContent=this.t('auto_icon_hint');general.append(hint);const matches=node('small');matches.textContent=this.t('entities')+': '+(this._hass?entitiesFor(this._hass,effective,item).length:0);general.append(matches);}
        if(type==='text'||type==='name'||type==='icon'){field(general,'text');const hint=node('small');hint.textContent=this.t('entity_text_hint');general.append(hint);}
        if(['dial','vertical_slider','sparkline','countdown','aggregate'].includes(type)){for(const k of ['min','max','step'])field(general,k,k==='min'?0:k==='max'?100:1,{type:'number'});if(type==='sparkline'){field(general,'history_hours',24,{type:'number',min:1,max:168});field(general,'fill',false,{type:'checkbox'});field(general,'show_min_max',false,{type:'checkbox'});this.recordFields(general,item,'thresholds',{value:0,color:'#e9a23b'},(row,t)=>{this.field(row,'value',t.value,v=>this.change(()=>{t.value=v;}),{type:'number'});this.field(row,'color',t.color,v=>this.change(()=>{t.color=v;}));});}if(type==='aggregate')field(general,'aggregate','average',{options:['sum','average','min','max','count']});}
        if(image)field(general,'image_url','',{},'image');
        if(textual&&!graph&&type!=='name'&&type!=='text'){
          field(general,'display','both',{options:['both','both_plain','icon','text','text_plain']});
          if(item.display!=='icon'){
            const modes=[...(numericType?['average']:[]),'value',...(counts?['count','active_count','inactive_count']:[]),'name','custom','other_entity',...(type==='vacuum'?['battery','fan']:[])];
            if(item.text_mode&&!modes.includes(item.text_mode))modes.push(item.text_mode);
            field(general,'text_mode',item.text_mode||(counts?'count':numericType?'average':'value'),{options:modes});
            if(item.text_mode==='custom'&&type!=='icon')field(general,'text');
            if(item.text_mode==='other_entity')field(general,'text_entity');
          }
        }
        

        if(type==='battery')field(general,'battery_limit',10,{type:'number',min:0,max:100},'limit');
        if(graph){for(const k of ['min','max'])field(general,k,k==='min'?0:100,{type:'number'});field(general,'show_value',true,{type:'checkbox'});}
        if(!spacer){
          const design=group('design','element_design_hint');
          if(textual&&!graph&&type!=='power'&&item.display!=='text'&&item.display!=='text_plain'){field(design,'icon');if(entityBased)field(design,'icon_from_entity',false,{type:'checkbox'});}
          if(!image)field(design,'color');
          if(textual){field(design,'align','center',{options:['flex-start','center','flex-end']});const typography=node('div','fb-typography');design.append(typography);field(typography,'font_size',12,{type:'number',min:8,max:90});this.field(typography,'bold',item.bold??Number(item.font_weight)>=600,v=>this.change(()=>{item.bold=v;delete item.font_weight;}),{type:'checkbox'});}
          field(design,'background');if(item.background||item.radius)field(design,'element_radius',0,{type:'number',min:0,max:100},'radius');if(textual&&!['text','text_plain'].includes(item.display))field(design,'icon_size',20,{type:'number',min:8,max:90});field(design,'animation','none',{options:['none','pulse','blink','spin','transition']});
          if(line||type==='progress')field(design,'direction',line?'horizontal':'forward',{options:line?['horizontal','vertical']:['forward','reverse']});
          if(line||type==='ring')field(design,'thickness',line?1:12,{type:'number',min:1,max:line?20:45});
          if(graph)field(design,'graph_color');
          if(image){field(design,'fit','contain',{options:['contain','cover','fill']});field(design,'opacity',1,{type:'number',min:0,max:1});}
        }
        if(!spacer&&!control&&!line){const actions=group('actions','element_actions_hint');if(type!=='power')this.actionFields(actions,item,effective);if(type==='power'){field(actions,'confirm_mode',item.confirm?'dialog':'none',{options:['none','dialog','code','hold','slide']});if(item.confirm_mode==='code')field(actions,'confirm_code');if(item.confirm_mode==='hold')field(actions,'confirm_seconds',3,{type:'number',min:1,max:30});}}
        if(!spacer){const sub=group('submenu','element_submenu_hint');if(entityBased){field(sub,'groups_expanded',false,{type:'checkbox'});field(sub,'sort','manual',{options:['manual','alpha','state','recent','level']});this.field(sub,'override_dialog_timeout',item.dialog_timeout!==undefined&&item.dialog_timeout!==null,v=>this.change(()=>{if(v)item.dialog_timeout=effective.dialog_timeout??this.config.dialog_timeout??0;else delete item.dialog_timeout;}),{type:'checkbox'});if(item.dialog_timeout!==undefined&&item.dialog_timeout!==null)field(sub,'dialog_timeout',0,{type:'number',min:0,max:300});if(['light',...LIGHT_CONTROL_TYPES].includes(type))for(const t of LIGHT_CONTROL_TYPES)field(sub,'show_'+t,true,{type:'checkbox'});}this.submenuFields(sub,item);}
        if(!spacer){const rules=group('rules','element_rules_hint');this.visibilityFields(rules,item);this.ruleFields(rules,item,true);}
        if(!spacer){
          const advanced=group('advanced','element_advanced_hint');field(advanced,'min_viewport_width',0,{type:'number',min:0,max:10000});
          if(entityBased){if(source==='auto')this.multiField(advanced,'include',asList(item.include),v=>this.change(()=>{item.include=v;}));if(source==='auto'||asList(item.exclude).length)this.multiField(advanced,'exclude',asList(item.exclude),v=>this.change(()=>{item.exclude=v;}));}
          if((textual||graph)&&(!item.text_mode||['value','average','name'].includes(item.text_mode))&&item.display!=='icon'){if(item.text_mode!=='name'){field(advanced,'attribute');field(advanced,'unit');}const candidates=this._hass?entitiesFor(this._hass,effective,item):[];const inherited=item.entity||asList(item.entities)[0]||(candidates.length===1?candidates[0]:'');this.field(advanced,'value_entity',item.value_entity||inherited,v=>this.change(()=>{if(!v||v===inherited)delete item.value_entity;else item.value_entity=v;}),{options:['',...new Set([...asList(inherited),...candidates,...asList(item.value_entity)])]});}
        }
  }
});

/* FlexButtonEditor – button-settings. */
installMethods(FlexButtonEditor, {
  designFields(parent,owner,base={}){
    const d={...base,...owner.design},row=node('div','fb-design-fields');parent.append(row);
    const set=(key,v)=>this.change(()=>{owner.design={...owner.design,[key]:v};});
    this.field(row,'design_style',d.style||'default',v=>set('style',v),{options:DESIGN_STYLES});
    this.field(row,'design_theme',d.theme||'default',v=>set('theme',v),{options:DESIGN_THEMES});
    if(d.style==='glass')this.field(row,'design_blur',d.blur??12,v=>set('blur',int(v,12,0,30)),{type:'number',min:0,max:30});
    if(['shadow','accent'].includes(d.style))this.field(row,'design_shadow',d.shadow??10,v=>set('shadow',int(v,10,0,30)),{type:'number',min:0,max:30});
    if(d.style==='gradient'){this.field(row,'gradient_start',d.start||'#7851b8',v=>set('start',v));this.field(row,'gradient_end',d.end||'#2167a9',v=>set('end',v));this.field(row,'gradient_angle',d.angle??135,v=>set('angle',int(v,135,0,360)),{type:'number',min:0,max:360});}
    if(d.style==='accent'||d.style==='glass')this.field(row,'design_accent',d.accent||'',v=>set('accent',v));
  },
  renderCardSettings(root){
const global=this.section(root,'card_settings');if(!compactEnabled(this.config))this.field(global,'responsive',!!this.config.responsive,v=>this.change(()=>{this.config.responsive=v;}),{type:'checkbox'});this.field(global,'hide_mode',this.config.hide_mode||'preserve',v=>this.change(()=>{this.config.hide_mode=v;}),{options:['preserve','reflow']});if(!compactEnabled(this.config)&&this.config.responsive)this.field(global,'min_column_width',this.config.min_column_width||110,v=>this.change(()=>{this.config.min_column_width=int(v,110,40,400);}),{type:'number',min:40,max:400});this.field(global,'decimals',this.config.decimals??1,v=>this.change(()=>{this.config.decimals=int(v,1,0,6);}),{type:'number',min:0,max:6});this.field(global,'background',this.config.background||'',v=>this.change(()=>{this.config.background=v;}));this.field(global,'default_scaling',this.config.scaling||'proportional',v=>this.change(()=>{this.config.scaling=v;}),{options:['proportional','fixed']});this.field(global,'dialog_timeout',this.config.dialog_timeout??0,v=>this.change(()=>{this.config.dialog_timeout=v;}),{type:'number',min:0,max:300});this.resizeGrid(global,grid(this.config.inner_grid),newG=>{const old=grid(this.config.inner_grid);for(const b of [...this.config.buttons,...(this.config.templates||[])])if(!b.grid){if(b.elements)b.elements=resizeItems(b.elements,old,newG);if(b.alarms)b.alarms=resizeAlarmPositions(b.alarms,old,newG,'button');if(b.main?.position)b.main.position=resizeRect(rect(b.main.position,old),old,newG);}this.config.inner_grid=newG;});
    const feedback=this.section(global,'haptic_feedback');const h=this.config.haptic_feedback||{};const set=(key,v)=>this.change(()=>{this.config.haptic_feedback={...this.config.haptic_feedback,[key]:v};});this.field(feedback,'enabled',!!h.enabled,v=>set('enabled',v),{type:'checkbox'});if(h.enabled){this.field(feedback,'haptic_intensity',h.intensity||'light',v=>set('intensity',v),{options:['light','medium','strong']});for(const key of ['tap','double_tap','hold','control'])this.field(feedback,key,h[key]!==false,v=>set(key,v),{type:'checkbox'});}
    const perf=this.section(global,'performance');this.field(perf,'low_performance_mode',this.config.low_performance_mode===true,v=>this.change(()=>{this.config.low_performance_mode=v;}),{type:'checkbox'});
    const styling=this.section(global,'design_presets');this.designFields(styling,this.config);this.field(styling,'dialog_inherit_design',this.config.dialog_inherit_design!==false,v=>this.change(()=>{this.config.dialog_inherit_design=v;}),{type:'checkbox'});const sample=node('div','fb-dialog-preview');sample.style.cssText='padding:12px;border:1px solid var(--divider-color,#8886);border-radius:16px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222)';sample.inert=true;const title=node('strong');title.textContent=this.t('card_popup')+'  ×';const line=node('p');line.textContent=this.t('light')+' · '+this.t('brightness');const slider=node('input');slider.type='range';slider.value='65';slider.disabled=true;sample.append(title,line,slider);applyDialogDesign(sample,this.config);styling.append(sample);return global;
  },
  renderSelectedButton(root,b,panel,global){
const effective=resolveButton(b,this.config.templates);
      const general=this.section(root,'general');for(const k of ['name','icon','area'])this.field(general,k,effective[k],v=>this.change(()=>{b[k]=v;}));
      this.renderPageManager(root,b,effective);
      const lights=this.section(root,'light_settings');
      const slider=effective.light_slider||{};const setSlider=(k,v)=>this.change(()=>{b.light_slider={...slider,[k]:v};});this.field(lights,'full_light_slider',slider.enabled===true,v=>setSlider('enabled',v),{type:'checkbox'});if(slider.enabled){this.field(lights,'direction',slider.direction||'bottom-top',v=>setSlider('direction',v),{options:['bottom-top','top-bottom','left-right','right-left']});for(const [k,def] of [['slider_gradient',true],['slider_track',true],['slider_tap_toggle',false]])this.field(lights,k,slider[k]??def,v=>setSlider(k,v),{type:'checkbox'});}
      const configured=effective.light_entity?asList(effective.light_entity):asList(effective.light_entities);
      const legacy=[...asList(effective.main?.entity),...asList(effective.main?.entities),...asList(effective.background?.entity),...asList(effective.background?.entities)];
      this.multiField(lights,'light_entities',configured.length?configured:[...new Set(legacy.filter(id=>id.startsWith('light.')))],v=>this.change(()=>{b.light_entities=v;b.light_entity='';for(const key of ['main','background'])b[key]={...b[key],entity:'',entities:[]};}));
      // Keep generic entity for actions and non-light buttons; do not reinterpret it as a light.
      if(effective.entity&&!String(effective.entity).startsWith('light.'))this.field(general,'entity',effective.entity,v=>this.change(()=>{b.entity=v;}));
      for(const [key,title] of [['follow_brightness','follow_brightness'],['follow_color','follow_color']]){
        const heading=node('strong','fb-light-heading');heading.textContent=this.t(title);lights.append(heading);const row=node('div','fb-light-pair');lights.append(row);
        for(const [target,label] of [['main','icon'],['background','background']])this.field(row,label,target==='main'?effective.main?.[key]!==false:effective.background?.[key]===true,v=>this.change(()=>{b[target]={...b[target],[key]:v};}),{type:'checkbox'});
      }
      this.field(lights,'light_on_animation',effective.main?.animation||'none',v=>this.change(()=>{b.main={...b.main,animation:v};}),{options:['none','pulse','blink','spin','transition']});
      const advanced=this.section(root,'button_advanced');const design=this.section(root,'design');const honey=this.config.outer_layout==='honeycomb';this.field(design,'border',effective.border??this.config.border??'',v=>this.change(()=>{b.border=v;}));if(['rounded_rectangle','rounded_square'].includes(effectiveButtonShape(this.config,effective))&&!honey)this.field(design,'radius',effective.radius??this.config.radius??16,v=>this.change(()=>{b.radius=v;}),{type:'number',min:0,max:100});
      for(const [target,prefix,def] of [['main','main',1],['background','background',.05]]){
        this.field(target==='main'?general:design,prefix+'_color',effective[target]?.color||'',v=>this.change(()=>{b[target]={...b[target],color:v};}));
        this.field(target==='main'?general:design,prefix+'_opacity_percent',Math.round((effective[target]?.opacity??def)*100),v=>this.change(()=>{b[target]={...b[target],opacity:clamp(v,0,100)/100};}),{type:'number',min:0,max:100});
      }
      const rules=this.section(root,'rules');this.visibilityFields(rules,b);this.ruleFields(rules,b,true);this.variantFields(rules,b);const ig=grid(effective.grid||this.config.inner_grid),inheritedElements=!!b.template_id&&!b.elements,els=inheritedElements?effective.elements||[]:b.elements||[];


      const activeShape=effectiveButtonShape(this.config,effective);this.renderElements(root,b,effective,ig,inheritedElements,els,activeShape);
      const actions=this.section(root,'actions');this.actionFields(actions,b);const alarms=this.section(root,'alarms');if(b.template_id&&!b.alarms){const msg=node('p');msg.textContent=this.t('inherited_alarms_notice')+' ('+(effective.alarms||[]).length+')';alarms.append(msg);this.action(alarms,'override_alarms',()=>this.change(()=>{b.alarms=structuredClone(effective.alarms||[]);}));}else this.alarmFields(alarms,b,ig);if(els.length)this.renderAreaProposal(advanced,b,effective,ig,activeShape,els);const gridSettings=node('div');gridSettings.dataset.innerGridSettings='true';const gridTitle=node('strong');gridTitle.textContent=this.t('inner_grid');gridSettings.append(gridTitle);root.append(gridSettings);this.resizeGrid(gridSettings,ig,newG=>{b.elements=resizeItems(els,ig,newG);if(effective.alarms)b.alarms=resizeAlarmPositions(effective.alarms,ig,newG,'button');if(effective.main?.position)b.main={...b.main,position:resizeRect(rect(effective.main.position,ig),ig,newG)};b.grid=newG;});this.renderButtonPreview(root,b,effective,ig,inheritedElements,els,activeShape,global);root.querySelector('details[data-section="preview"]')?.append(gridSettings);
  }
});

/* FlexButtonEditor – preview. */
installMethods(FlexButtonEditor, {
  renderButtonPreview(root,b,effective,ig,inheritedElements,els,activeShape,global){
const preview=this.section(root,'preview');this.field(preview,'inner_preview_mode',this._innerPreviewMode||'single',v=>{this._innerPreviewMode=v;this.render();},{options:['single','entire_card']});this.field(preview,'preview_grid',this.previewGrid,v=>{this.previewGrid=v;this.render();},{type:'checkbox'});const showElements=this._previewElements!==false,showAlarms=this._previewAlarms===true,showHidden=this._previewHidden===true,focus=this._previewSolo===true;this.field(preview,'preview_elements',showElements,v=>{this._previewElements=v;this.render();},{type:'checkbox'});this.field(preview,'preview_alarms',showAlarms,v=>{this._previewAlarms=v;this.render();},{type:'checkbox'});this.field(preview,'preview_hidden',showHidden,v=>{this._previewHidden=v;this.render();},{type:'checkbox'});this.field(preview,'preview_solo',focus,v=>{this._previewSolo=v;this.render();},{type:'checkbox'});const used=[...els],alarmEntries=(effective.alarms||[]).filter(a=>a.target!=='card'&&/icon|text/.test(a.show||'card')).map(a=>{const id=stableId(used,'preview-alarm-'),entry={id,_alarm:true,alarmId:a.id,name:this.t('alarms')+': '+(a.text||a.entity||a.id),position:alarmPosition(a,ig),z:alarmLayer(a),apply:p=>{if(!b.alarms)b.alarms=structuredClone(effective.alarms||[]);const target=b.alarms.find(x=>x.id===a.id);if(target)target.position=p;},setLayer:z=>{if(!b.alarms)b.alarms=structuredClone(effective.alarms||[]);const target=b.alarms.find(x=>x.id===a.id);if(target)target.z=z;}};used.push(entry);return entry;});const selectedAlarm=alarmEntries.find(a=>a.id===this.selectedElement),focusId=focus&&!selectedAlarm&&els.some(e=>e.id===this.selectedElement)?this.selectedElement:null;const full=this._innerPreviewMode==='entire_card'&&!this.editingTemplate;const stage=node('div','fb-preview-stage');preview.append(stage);this.preview=node('flexbutton-card','fb-preview');this.preview.inert=true;stage.append(this.preview);const singleConfig={editor_preview:true,decimals:this.config.decimals,radius:this.config.radius,border:this.config.border,editor_half_preview:!!b.half_slot,editor_show_elements:showElements,editor_show_alarms:showAlarms,editor_show_hidden:showHidden||!!focusId,editor_focus_id:focusId,editor_focus_alarm:focus&&selectedAlarm?selectedAlarm.alarmId:null,editor_grid_overlay:this.previewGrid,grid:{cols:1,rows:2},row_height:b.half_slot&&!/:(left|right):/.test(b.half_slot)?55:110,...(!b.half_slot&&this.config.outer_layout==='honeycomb'?{outer_layout:'honeycomb',honeycomb_columns:1,honeycomb_gap:0,honeycomb_shape:activeShape}:{}),buttons:[{...effective,scaling:effectiveScaling(this.config,effective),honeycomb_position:{x:1,y:1},honeycomb_size:100,honeycomb_shape:activeShape,visibility:'always',shape:activeShape,grid:ig,position:{x:1,y:1,w:1,h:2}}]};this.preview.setConfig(full?{...structuredClone(this.config),editor_preview:true,editor_selected_button:b.id,editor_show_elements:showElements,editor_show_alarms:showAlarms,editor_show_hidden:showHidden||!!focusId,editor_focus_id:focusId,editor_focus_alarm:focus&&selectedAlarm?selectedAlarm.alarmId:null,editor_grid_overlay:this.previewGrid,buttons:this.config.buttons.map(q=>q.id===b.id?{...q,visibility:'always'}:q)}:singleConfig);this._previewView=()=>this.preview?.views.find(v=>v.b.id===b.id);if(this._hass)this.preview.hass=this._hass;
      if(this.scope==='inner'){
        const pair=node('div','fb-check-pair');preview.append(pair);this.field(pair,'main_position',!!effective.main?.position,v=>this.change(()=>{b.main={...b.main,position:v?rect({x:1,y:1,w:ig.cols,h:ig.rows},ig):null};if(v)this.selectedElement=stableId(els,'main-icon-');else if(this.selectedElement===stableId(els,'main-icon-'))this.selectedElement=null;}),{type:'checkbox'});const mainId=stableId(els,'main-icon-'),mainEntry=showElements&&effective.main?.position?{id:mainId,name:this.t('main_icon'),_main:true,position:effective.main.position,apply:p=>{b.main={...b.main,position:p};}}:null;
        this.field(pair,'show_standard_slots',!!this.showStandardSlots,v=>{this.showStandardSlots=v;this.render();},{type:'checkbox'});const hint=node('small','fb-position-hint');hint.textContent=this.t('direct_position_hint');preview.append(hint);
        if(this.previewGrid){
          const overlay=this.raster(preview,els,ig,activeShape,this.selectedElement,id=>{this.selectedElement=id;if(els.some(e=>e.id===id))this._opened.add('elements');this.render();},inheritedElements,mainEntry,effective,stage,showAlarms?alarmEntries:[],showElements,focus,showHidden);
          if(this.showStandardSlots){for(const [i,p] of standardSlots(ig,activeShape).entries()){const slot=node('div','fb-standard-slot');slot.textContent=String(i+1);slot.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;overlay.append(slot);}}const inner=this._previewView()?.inner;
          if(inner){const sync=()=>{const current=this._previewView()?.inner;if(!stage.isConnected||!current)return;const r=current.getBoundingClientRect(),s=stage.getBoundingClientRect();Object.assign(overlay.style,{left:(r.left-s.left)+'px',top:(r.top-s.top)+'px',width:r.width+'px',height:r.height+'px'});};this.syncInnerOverlay=sync;sync();if(typeof ResizeObserver==='function'){this._previewObserver=new ResizeObserver(()=>requestAnimationFrame(sync));this._previewObserver.observe(inner);this._previewObserver.observe(stage);}}
        }
        const controls=node('div','fb-quick-position');preview.append(controls);const label=node('label');label.textContent=this.t('position_element');const choose=node('select');choose.setAttribute('aria-label',this.t('position_element'));const placeholder=node('option');placeholder.value='';placeholder.textContent=this.t('select_element');choose.append(placeholder);for(const [i,e] of [...(showElements?els:[]),...(mainEntry?[mainEntry]:[]),...(showAlarms?alarmEntries:[])].entries()){const o=node('option');o.value=e.id;o.textContent=e.name||this.t(e.type)+' · '+(i+1);choose.append(o);}choose.value=this.selectedElement||'';label.append(choose);controls.append(label);choose.addEventListener('change',()=>{this.selectedElement=choose.value||null;if(els.some(e=>e.id===this.selectedElement))this._opened.add('elements');this.render();});
        const entry=this.selectedElement===mainId?mainEntry:alarmEntries.find(e=>showAlarms&&e.id===this.selectedElement)||(showElements?els.find(e=>e.id===this.selectedElement):null);
        if(entry&&(!inheritedElements||entry._main||entry._alarm)){
          const p=entry._main||entry._alarm?rect(entry.position,ig):layout(els,ig).positions.get(entry.id)||rect(entry.position,ig);
          {const fields=node('div','fb-quick-fields');controls.append(fields);
          for(const k of ['x','y','w','h'])this.field(fields,k,p[k],v=>this.change(()=>{const current=entry._main||entry._alarm?rect(entry.position,ig):layout(els,ig).positions.get(entry.id)||rect(entry.position,ig);const next=rect({...current,[k]:v},ig);if(entry._main||entry._alarm)entry.apply(next);else entry.position=next;}),{type:'number',min:1,max:k==='x'||k==='w'?ig.cols:ig.rows});
          if(!entry._main&&!entry._alarm){const options=node('details','fb-position-options');const summary=node('summary');summary.textContent=this.t('position_options');options.append(summary);controls.append(options);this.field(options,'position_mode',entry.position?.mode||'fixed',v=>this.change(()=>{entry.position={...p,...(v==='auto'?{mode:'auto'}:{})};}),{options:['fixed','auto']});if(entry.position?.mode==='auto'){const note=node('small');note.textContent=this.t('auto_position_hint');controls.append(note);}}}
        }
      }
      }
});

/* Preserve editor position across rebuilds, including HA dialog scroll roots. */
installMethods(FlexButtonEditor, {
  viewContext(){
    return this.scope==='outer'?'outer':(this.editingTemplate?'template:':'button:')+(this.editingTemplate||this.selectedButton||'');
  },
  viewParent(n){return n.assignedSlot||n.parentElement||n.getRootNode()?.host||null;},
  viewNodeKey(n,root){
    const path=[];
    const token=e=>[e.localName,e.dataset?.editorKey||'',e.dataset?.section||'',e.dataset?.elementGroup||'',e.dataset?.sortId||'',e.dataset?.innerGridSettings||'',e.dataset?.buttonId||'',e.dataset?.elementId||''].join('|');
    while(n&&n!==root){
      const p=n.parentElement;if(!p)return null;
      const key=token(n),siblings=[...p.children].filter(e=>token(e)===key);
      path.unshift([key,siblings.indexOf(n)]);n=p;
    }
    return n===root?JSON.stringify(path):null;
  },
  withEditorAnchor(element,fn){
    const previous=this._editorAnchor;this._editorAnchor=element;
    try{return fn();}finally{this._editorAnchor=previous;}
  },
  captureOpenSections(){
    for(const d of this.shadowRoot.querySelectorAll('.fb-panel details[data-section]:not([hidden])')){
      if(d.closest('[hidden]'))continue;
      if(d.open)this._opened.add(d.dataset.section);else this._opened.delete(d.dataset.section);
    }
  },
  captureEditorView(){
    const root=this.shadowRoot.querySelector('.fb-panel');
    if(!root||!this.isConnected||this._renderedViewContext!==this.viewContext())return null;
    const doc=this.ownerDocument,win=doc.defaultView;if(!win)return null;
    const candidate=this._editorAnchor||this.shadowRoot.activeElement||this._lastEditorAnchor;
    const anchor=candidate&&root.contains(candidate)?candidate:null;
    const anchorKey=anchor?this.viewNodeKey(anchor,root):null;
    const scrolls=[],seen=new Set();
    const add=n=>{
      if(!n||seen.has(n))return;seen.add(n);
      const style=win.getComputedStyle(n),isDocument=n===doc.scrollingElement;
      if(isDocument||n.scrollTop||n.scrollLeft||/auto|scroll|overlay/.test(style.overflowY+' '+style.overflowX)){
        const bounds=isDocument?{top:0,bottom:win.innerHeight}:n.getBoundingClientRect();
        scrolls.push({node:n,top:n.scrollTop,left:n.scrollLeft,isDocument,
          internal:root.contains(n)?this.viewNodeKey(n,root):null,
          viewportTop:bounds.top+(isDocument?0:n.clientTop),viewportBottom:bounds.bottom});
      }
    };
    for(let n=anchor?this.viewParent(anchor):this;n;n=this.viewParent(n))add(n);
    add(doc.scrollingElement);
    const rect=anchor?.getBoundingClientRect();
    const visible=rect&&rect.height>0&&rect.bottom>0&&rect.top<win.innerHeight&&
      scrolls.every(s=>rect.bottom>s.viewportTop&&rect.top<s.viewportBottom);
    const anchorScroll=visible?scrolls.find(s=>s.node.scrollHeight>s.node.clientHeight+1||s.isDocument):null;
    const nested=new Map();
    for(const d of root.querySelectorAll('details')){
      if(d.dataset.section==='element_settings'||d.closest('[hidden]'))continue;
      const key=this.viewNodeKey(d,root);if(key)nested.set(key,d.open);
    }
    return {win,context:this.viewContext(),scrolls,anchorKey,anchorScroll,
      anchorOffset:anchorScroll?rect.top-anchorScroll.viewportTop:null,nested};
  },
  restoreEditorView(state,root){
    if(!state||state.context!==this.viewContext())return;
    const {win}=state;
    const byKey=new Map();
    for(const n of root.querySelectorAll('*')){
      if(n.localName!=='details'&&!n.matches('input,select,textarea,button,[data-element-id],[data-button-id],ha-entity-picker,ha-area-picker,ha-icon-picker,ha-selector')&&!state.scrolls.some(s=>s.internal))continue;
      const key=this.viewNodeKey(n,root);if(key)byKey.set(key,n);
    }
    for(const [key,open] of state.nested){const d=byKey.get(key);if(d?.localName==='details')d.open=open;}
    const anchor=state.anchorKey?byKey.get(state.anchorKey):null;
    const resolved=s=>s.internal?byKey.get(s.internal):s.node;
    const setScroll=(n,top,left)=>{
      if(!n?.isConnected)return;
      if(Math.abs(n.scrollTop-top)<.5&&Math.abs(n.scrollLeft-left)<.5)return;
      try{n.scrollTo({top,left,behavior:'instant'});}catch(_){n.scrollTop=top;n.scrollLeft=left;}
    };
    const restore=()=>{
      for(const s of [...state.scrolls].reverse())setScroll(resolved(s),s.top,s.left);
      const s=state.anchorScroll,n=s&&resolved(s);
      if(anchor?.isConnected&&anchor.getClientRects().length&&n?.isConnected){
        const top=s.isDocument?0:n.getBoundingClientRect().top+n.clientTop;
        const delta=anchor.getBoundingClientRect().top-top-state.anchorOffset;
        if(Math.abs(delta)>1)setScroll(n,n.scrollTop+delta,n.scrollLeft);
      }
    };
    restore();
    // Allow one layout-settling correction, but not after new user input.
    const controller=new AbortController();this._editorScrollRestore=controller;
    for(const event of ['pointerdown','touchstart','wheel','keydown'])win.addEventListener(event,()=>controller.abort(),{capture:true,passive:true,signal:controller.signal});
    let frames=0;
    const finish=()=>{controller.abort();if(this._editorScrollRestore===controller)this._editorScrollRestore=null;};
    const settle=()=>{if(controller.signal.aborted||!this.isConnected||!root.isConnected||this._renderedViewContext!==state.context){finish();return;}restore();if(++frames<2)win.requestAnimationFrame(settle);else finish();};
    win.requestAnimationFrame(settle);
  }
});

/* FlexButtonEditor – render. */
installMethods(FlexButtonEditor, {
  render(){if(!this.config)return;this._editorScrollRestore?.abort();this.captureOpenSections();const viewState=this.captureEditorView();this._honeyObserver?.disconnect();this._layoutObserver?.disconnect();this._previewObserver?.disconnect();this._previewObserver=null;this._rasterMarkers=[];this.layoutPreview=null;this.preview=null;const previousRoot=this.shadowRoot.querySelector('.fb-panel');const root=node('div','editor fb-panel');if(!this._editorStyleNode){this._editorStyleNode=node('style');this._editorStyleNode.textContent=css+EDITOR_CSS;this.shadowRoot.append(this._editorStyleNode);}this.shadowRoot.append(root);root.addEventListener('pointerdown',e=>{this._lastEditorAnchor=e.composedPath().find(n=>n instanceof Element&&n.matches('input,select,textarea,button,[data-element-id],[data-button-id],ha-entity-picker,ha-area-picker,ha-icon-picker,ha-selector'))||null;},{capture:true});const header=node('div','fb-editor-heading'),title=node('strong');title.textContent='FlexButton';header.append(title);const hist=node('div','fb-history');header.append(hist);root.append(header);for(const [key,undo,stack,mdi] of [['undo',true,this.undoStack,'mdi:undo'],['redo',false,this.redoStack,'mdi:redo']]){const btn=this.action(hist,key,()=>this.history(undo),!stack.length);btn.setAttribute('aria-label',this.t(key));btn.title=this.t(key);const icon=node('ha-icon');icon.setAttribute('icon',mdi);btn.replaceChildren(icon);}
    const b=this.selected(),list=this.config.buttons,inner=this.scope==='inner';if(inner)this.editorTab='elements';const innerKey=inner?(this.editingTemplate?'template:':'button:')+(b?.id||''):null;if(innerKey!==this._innerOpenKey){if(inner){if(!this._innerOpenKey)this._outerOpened=new Set(this._opened);this._opened=new Set(['preview']);}else if(this._outerOpened){this._opened=this._outerOpened;this._outerOpened=null;}this._innerOpenKey=innerKey;}
    this.renderNavigation(root,b,list,inner);
    if(!inner){
      const outerG=outerGrid(this.config.grid);
      this.renderOuterLayout(root,null,list,b,outerG);
      this.renderCardSettings(root);
      this.templatePanel(root,b);this.transferPanel(root,b);
      const order=['overall_layout','visual_editor','buttons','card_settings','global_alarms','templates','transfer'];
      for(const key of order){const section=root.querySelector(':scope > details[data-section="'+key+'"]');if(section)root.append(section);}
    }else if(b){
      this.renderSelectedButton(root,b,null,null);
      if(this.editingTemplate||b.template_id)this.templatePanel(root,b);
      if(this.editingTemplate)this.transferPanel(root,b);
      const order=['preview','general','light_settings','elements','design','actions','rules','alarms','button_advanced','templates','transfer'];
      for(const key of order){const section=root.querySelector(':scope > details[data-section="'+key+'"]');if(section)root.append(section);}
    }
    this.renderAdvancedPanels(root,b,inner);this.installEditorContextMenu(root,b,inner);
    const support=node('div','fb-support');const heart=node('ha-icon');heart.setAttribute('icon','mdi:heart-outline');support.append(heart);
    const copy=node('div','fb-support-copy'),heading=node('strong'),description=node('small');heading.textContent=this.t('support_heading');description.textContent=this.t('support_description');copy.append(heading,description);support.append(copy);
    const links=node('div','fb-support-links');for(const [key,url,mdi] of [['donate','https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4','mdi:coffee-outline'],['support_github','https://github.com/albummi/flexbutton-card','mdi:github']]){const a=node('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const i=node('ha-icon');i.setAttribute('icon',mdi);a.append(i,document.createTextNode(this.t(key)));links.append(a);}support.append(links);root.append(support);
    if(previousRoot){previousRoot.remove();}this._fullRenderCount=(this._fullRenderCount||0)+1;this._renderedViewContext=this.viewContext();this.restoreEditorView(viewState,root);
  }
});

installMethods(FlexButtonEditor,{
 renderAdvancedPanels(root,b,inner){
  if(!inner)this.profileFields(this.section(root,'responsive_profiles'));

  const panel=this.section(root,'diagnostics');const cfg=this.config,card=this.layoutPreview||this.preview;const show=()=>{const values=node('div');const data={build:customElements.get('flexbutton-card')?.flexbuttonBuild||'—',buttons:cfg.buttons.length,elements:cfg.buttons.reduce((n,x)=>n+(x.elements||[]).length,0),entities:card?.watch?.length??0,render_time:card?._lastRenderMs==null?'—':card._lastRenderMs.toFixed(2)+' ms',collisions:(card?.views||[]).reduce((sum,v)=>sum+(layout(v.b.elements||[],v.ig).collisions?.length||0),0),unavailable:(card?.watch||[]).filter(id=>!validState(this._hass?.states?.[id])).join(', ')||'—'};for(const [k,v] of Object.entries(data)){const row=node('div');row.textContent=this.t(k)+': '+v;values.append(row);}panel.querySelector('.fb-diagnostic-values')?.remove();values.className='fb-diagnostic-values';panel.append(values);};this.action(panel,'refresh',show);if(panel.open)show();panel.addEventListener('toggle',()=>{if(panel.open)show();});
 }
});

installMethods(FlexButtonEditor,{

});

installMethods(FlexButtonEditor,{
 recordFields(panel,owner,key,starter,draw){
  this.action(panel,'add',()=>this.change(()=>{const list=owner[key]||[],entry=structuredClone(starter);if(entry.id)entry.id=stableId(list,key==='elements'?'element':'query');owner[key]=[...list,entry];}));
  for(const [i,record] of (owner[key]||[]).entries()){const row=node('details');row.open=false;const summary=node('summary');summary.textContent=record.name||(record.type?this.t(record.type)+' '+(i+1):this.t(key)+' '+(i+1));row.append(summary);panel.append(row);draw(row,record);this.action(row,'delete',()=>this.change(()=>{owner[key].splice(i,1);}));}
 },
 profileFields(panel){
  this.recordFields(panel,this.config,'responsive_profiles',{name:'',min_width:0,max_width:600,orientation:'any',priority:0},(row,p)=>{
   const field=(k,def,opts)=>this.field(row,k,p[k]??def,v=>this.change(()=>{p[k]=v;}),opts);
   field('name','');for(const k of ['min_width','max_width','priority','compact_columns','gap'])field(k,k==='max_width'?600:0,{type:'number',min:0});field('orientation','any',{options:['any','portrait','landscape']});field('layout_preset','rectangular',{options:EDITOR_PRESETS});
   const preview=node('div');preview.style.cssText='max-width:100%;overflow:auto';row.append(preview);this.action(row,'device_preview',()=>{preview.replaceChildren();const card=document.createElement('flexbutton-card'),w=Math.max(240,Math.min(1200,Number(p.max_width)||600)),cfg=advancedConfig({...this.config,responsive_profiles:[p]},this._hass,w,p.orientation==='landscape'?w*.6:w*1.5);delete cfg.responsive_profiles;card.style.display='block';card.style.width=w+'px';card.setConfig({...cfg,editor_preview:true});if(this._hass)card.hass=this._hass;preview.append(card);});
   for(const b of this.config.buttons){const sub=node('details'),title=node('summary');title.textContent=b.name||b.id;sub.append(title);row.append(sub);const get=()=>p.buttons?.[b.id]||{},set=(k,v)=>this.change(()=>{p.buttons=p.buttons||{};p.buttons[b.id]={...get(),[k]:v};});this.field(sub,'hidden',!!get().hidden,v=>set('hidden',v),{type:'checkbox'});for(const k of ['x','y','w','h'])this.field(sub,k,get().position?.[k]??b.position?.[k]??1,v=>set('position',{...b.position,...get().position,[k]:v,mode:'fixed'}),{type:'number',min:1});for(const element of b.elements||[]){const es=node('details'),et=node('summary');et.textContent=element.name||element.id;es.append(et);sub.append(es);const override=()=>get().elements?.[element.id]||{},apply=(k,v)=>set('elements',{...get().elements,[element.id]:{...override(),[k]:v}});this.field(es,'hidden',!!override().hidden,v=>apply('hidden',v),{type:'checkbox'});this.field(es,'font_size',override().font_size??element.font_size??12,v=>apply('font_size',v),{type:'number',min:8,max:90});}}
  });
 },
 variantFields(panel,b){
  this.recordFields(panel,b,'state_layouts',{entity:b.entity||'',state:'on',priority:0},(row,v)=>{
   const set=(k,x)=>this.change(()=>{v[k]=x;});this.field(row,'entity',v.entity||'',x=>set('entity',x));this.field(row,'state',Array.isArray(v.state)?v.state.join(', '):v.state||'',x=>set('state',x.split(',').map(s=>s.trim()).filter(Boolean)));this.field(row,'priority',v.priority||0,x=>set('priority',x),{type:'number'});for(const k of ['name','icon'])this.field(row,k,v[k]??b[k]??'',x=>set(k,x));this.action(row,'copy_elements',()=>set('elements',structuredClone(b.elements||[])));this.variantElementFields(row,v,b);this.actionFields(row,v);
  });
 },
 variantElementFields(row,owner,b){
  if(!owner.elements){this.action(row,'add',()=>this.change(()=>{owner.elements=[];}));return;}
  this.recordFields(row,owner,'elements',{id:'element',type:'text',min_viewport_width:0,position:{mode:'auto',w:5,h:2}},(sub,element)=>{const set=(k,v)=>this.change(()=>{element[k]=v;});this.field(sub,'type',element.type||'text',v=>set('type',v),{options:TYPES});for(const k of ['name','entity','text','icon','color','background'])this.field(sub,k,element[k]||'',v=>set(k,v));for(const k of ['x','y','w','h'])this.field(sub,k,element.position?.[k]||1,v=>set('position',{...element.position,[k]:v,mode:'fixed'}),{type:'number',min:1});this.field(sub,'min_viewport_width',element.min_viewport_width??0,v=>set('min_viewport_width',Math.max(0,Number(v)||0)),{type:'number',min:0,max:10000});this.actionFields(sub,element,b);});
 }
});

installMethods(FlexButtonEditor,{
 installEditorContextMenu(root,b,inner){
  const show=target=>{const id=target.dataset.buttonId||target.dataset.elementId,items=inner?b?.elements:this.config.buttons,item=items?.find(x=>x.id===id);if(!item)return;
   const heldPointer=this._contextHeldPointer;this.closeEditorContext();this._contextHeldPointer=heldPointer;const menu=node('div','fb-context-menu');menu.setAttribute('role','menu');menu.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(calc(100vw - 40px),320px);max-height:75vh;overflow:auto;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:5px;padding:8px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:12px;z-index:10000';applyDialogDesign(menu,this.config);this.shadowRoot.append(menu);this._contextMenu=menu;const viewport=window.visualViewport;if(viewport){menu.style.top=(viewport.offsetTop+viewport.height*.46)+'px';menu.style.left=(viewport.offsetLeft+viewport.width/2)+'px';}menu.addEventListener('pointerdown',()=>clearTimeout(this._contextCloseTimer));menu.addEventListener('pointerup',()=>this.scheduleContextClose());const close=node('button','fb-context-close');close.type='button';close.textContent='×';close.setAttribute('aria-label',this.t('cancel'));close.addEventListener('click',()=>this.closeEditorContext());const head=node('div','fb-context-heading');const title=node('strong');title.textContent=item.name||this.t(item.type||'button');head.append(title,close);menu.append(head);
   const action=(key,fn)=>this.action(menu,key,()=>{this.closeEditorContext();fn();});
   action('edit',()=>{if(inner){this.selectedElement=id;this._opened.add('elements');this.render();}else this.openVisualButton(id);});
   action('copy',()=>{this._editorClipboard=structuredClone(item);});
   action('paste',()=>{if(!this._editorClipboard)return;this.change(()=>{if(inner&&items.length<50)items.push({...structuredClone(this._editorClipboard),id:stableId(items,'element'),position:{mode:'auto',w:5,h:2}});else if(!inner)items.push(duplicateButton(this._editorClipboard,items,this.config.templates));});});
   action('copy_style',()=>{this._editorStyle=Object.fromEntries(['design','color','background','radius','font_size','bold','shape','scaling'].filter(k=>item[k]!==undefined).map(k=>[k,structuredClone(item[k])]));});
   action('paste_style',()=>{if(this._editorStyle)this.change(()=>Object.assign(item,structuredClone(this._editorStyle)));});
   action('duplicate',()=>this.change(()=>{if(inner&&items.length<50)items.push({...structuredClone(item),id:stableId(items,'element'),position:{...item.position,mode:'auto'}});else if(!inner)items.push(duplicateButton(item,items,this.config.templates));}));
   action('reset_selected_position',()=>this.change(()=>{if(inner)item.position={...item.position,mode:'auto'};else{for(const key of ['modern_position','free_position','honeycomb_free_position','center_free_position','honeycomb_position','honeycomb_snap_slot','half_slot','octagon_slot'])delete item[key];if(item.position)item.position={...item.position,mode:'auto'};}}));
   action('delete',()=>{if(!window.confirm(this.t('delete')))return;this.change(()=>{if(inner)b.elements=items.filter(x=>x.id!==id);else if(items.length>1)this.config.buttons=items.filter(x=>x.id!==id);});});
  };
  const target=ev=>ev.composedPath().find(n=>n instanceof Element&&n.matches('[data-button-id],[data-element-id]')&&(n.dataset.buttonId||n.dataset.elementId));
  let timer=null,origin=null,held=false,pointer=null;
  const stop=()=>{clearTimeout(timer);timer=null;};
  root.addEventListener('contextmenu',ev=>{const t=target(ev);if(t){ev.preventDefault();ev.stopImmediatePropagation();stop();held=true;this._contextHeldPointer=pointer;show(t);if(pointer===null)this.scheduleContextClose();}},true);
  root.addEventListener('pointerdown',ev=>{if(ev.composedPath().some(n=>n instanceof Element&&n.classList.contains('fb-context-menu'))){clearTimeout(this._contextCloseTimer);return;}this.closeEditorContext();held=false;this._contextHeldPointer=null;stop();const t=target(ev);if(!t||ev.pointerType!=='touch')return;origin=[ev.clientX,ev.clientY];pointer=ev.pointerId;timer=setTimeout(()=>{if(t.isConnected){held=true;this._contextHeldPointer=pointer;show(t);}timer=null;},550);},{capture:true});
  root.addEventListener('pointermove',ev=>{if(origin&&Math.hypot(ev.clientX-origin[0],ev.clientY-origin[1])>10)stop();if(held&&ev.pointerId===pointer){ev.stopImmediatePropagation();ev.preventDefault();}},{capture:true});
  const release=ev=>{stop();if(ev.pointerId===pointer){pointer=null;if(held){ev.preventDefault();ev.stopImmediatePropagation();this.scheduleContextClose();}}};root.addEventListener('pointerup',release,true);root.addEventListener('pointercancel',release,true);
  root.addEventListener('click',ev=>{if(held&&target(ev)){held=false;ev.preventDefault();ev.stopImmediatePropagation();}},true);
  root.addEventListener('keydown',ev=>{if(ev.key==='Escape')this.closeEditorContext();});
 },
 closeEditorContext(){clearTimeout(this._contextCloseTimer);this._contextMenu?.remove();this._contextMenu=null;this._contextHeldPointer=null;},
 scheduleContextClose(){clearTimeout(this._contextCloseTimer);const menu=this._contextMenu;if(menu)this._contextCloseTimer=setTimeout(()=>{if(this._contextMenu===menu)this.closeEditorContext();},4000);},

});

installMethods(FlexButtonEditor,{
 refreshEditorChange(before){
  const root=this.shadowRoot.querySelector('.fb-panel'),anchor=this._editorAnchor;
  if(!root||!anchor||!root.contains(anchor)||this._renderedViewContext!==this.viewContext())return false;
  // Only scalar presentation changes leave the existing field schema and
  // its event closures valid. Structural edits use the full safe renderer.
  const allowed=new Set(['color','background','font_size','font_weight','bold','icon_size','text_shadow','opacity','radius','border','text','name','icon','align','graph_color','frame_color','frame_width','frame_duration','frame_length','frame_glow','frame_animated','min_viewport_width','animation','page_interval','page_indicator','page_navigation','decimals','dialog_timeout','low_performance_mode']);
  const changes=[];const diff=(a,b,path=[])=>{if(a===b)return true;if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){const keys=new Set([...Object.keys(a),...Object.keys(b)]);for(const k of keys)if(!diff(a[k],b[k],[...path,k]))return false;return true;}if(!allowed.has(path.at(-1))||a&&typeof a==='object'||b&&typeof b==='object')return false;changes.push(path);return true;};
  if(!diff(before,this.config)||!changes.length)return false;
  // Retain forms only when the mutation is confined to the currently
  // selected element; other controls may display inherited values.
  const buttonIndex=this.config.buttons.findIndex(b=>b.id===this.selectedButton),button=this.config.buttons[buttonIndex],elementIndex=button?.elements?.findIndex(e=>e.id===this.selectedElement);
  if(this.scope!=='inner'||elementIndex==null||elementIndex<0||!this.preview||!changes.every(p=>p[0]==='buttons'&&Number(p[1])===buttonIndex&&p[2]==='elements'&&Number(p[3])===elementIndex&&p.length===5&&['color','font_size','icon_size','text_shadow','bold','text','align','graph_color','min_viewport_width','animation','opacity'].includes(p[4])))return false;
  const cfg=structuredClone(this.preview._sourceConfig||this.preview.config),target=cfg.buttons.find(b=>b.id===button.id);if(!target)return false;
  const element=target.elements?.find(e=>e.id===this.selectedElement);if(!element)return false;
  Object.assign(element,structuredClone(button.elements[elementIndex]));this.preview.setConfig(cfg);if(this._hass)this.preview.hass=this._hass;this.syncInnerOverlay?.();
  // Other forms are left mounted. Their callbacks still refer to the same
  // live element object, rather than a detached cloned configuration.
  const undo=root.querySelector('[data-editor-key="action:undo"]'),redo=root.querySelector('[data-editor-key="action:redo"]');if(undo)undo.disabled=!this.undoStack.length;if(redo)redo.disabled=!this.redoStack.length;
  this.refreshRasterVisibility();this._incrementalRenderCount=(this._incrementalRenderCount||0)+1;return true;
 }
});



installMethods(FlexButtonEditor,{
 renderPageManager(root,b,effective){
  const panel=this.section(root,'page_cycle'),pc=b.page_cycle||{},set=(key,v)=>this.change(()=>{b.page_cycle={...b.page_cycle,[key]:v};});
  this.field(panel,'enabled',!!pc.enabled,v=>set('enabled',v),{type:'checkbox'});
  this.field(panel,'page_interval',pc.interval??5,v=>set('interval',int(v,5,1,3600)),{type:'number',min:1,max:3600});
  this.field(panel,'page_indicator',pc.indicator!==false,v=>set('indicator',v),{type:'checkbox'});this.field(panel,'page_navigation',pc.navigation!==false,v=>set('navigation',v),{type:'checkbox'});
  const pages=b.pages||[],list=node('div','fb-element-list');panel.append(list);
  if(this._pageOwner!==b.id){this._pageOwner=b.id;this._pageEditorIndex=null;this._pageSelectedElement=null;}
  for(const [i,page] of pages.entries()){
   const row=node('div','fb-element-list-row');row.dataset.sortId='page-'+i;list.append(row);const line=node('div','fb-element-list-header');row.append(line);this.sortHandle(line,list,pages,page,false);
   const choose=node('button','fb-element-edit');choose.type='button';choose.textContent=(i+1)+'. '+(page.name||this.t('page_settings'));line.append(choose);choose.addEventListener('click',()=>{this._pageEditorIndex=this._pageEditorIndex===i?null:i;this._pageSelectedElement=null;this.render();});
   this.action(line,'delete',()=>this.change(()=>{pages.splice(i,1);this._pageEditorIndex=null;}));
   if(this._pageEditorIndex===i){
    const detail=node('div','fb-page-detail');row.append(detail);this.field(detail,'name',page.name||'',v=>this.change(()=>{page.name=v;}));this.field(detail,'icon',page.icon||'',v=>this.change(()=>{page.icon=v;}));
    if(!Array.isArray(page.elements)){this.action(detail,'copy_elements',()=>this.change(()=>{page.elements=structuredClone(effective.elements||[]);}));continue;}
    const resolved={...effective,...page,id:b.id},ig=grid(resolved.grid||this.config.inner_grid),shape=effectiveButtonShape(this.config,resolved);
    const preview=node('flexbutton-card','fb-page-preview');preview.inert=true;detail.append(preview);preview.setConfig({editor_preview:true,grid:{cols:1,rows:2},row_height:110,buttons:[{...resolved,pages:[],state_layouts:[],position:{x:1,y:1,w:1,h:2}}]});if(this._hass)preview.hass=this._hass;
    this.renderElements(detail,page,resolved,ig,false,page.elements,shape,'_pageSelectedElement');
   }
  }
  this.action(panel,'add_page',()=>this.change(()=>{b.pages=[...pages,{name:this.t('page_settings')+' '+(pages.length+1),icon:effective.icon,elements:structuredClone(effective.elements||[])}];this._pageEditorIndex=pages.length;this._pageSelectedElement=null;}));
 }
});

// Detect a second, different resource build without replacing registered elements.
const buildId='2f075a87';
const registered=customElements.get('flexbutton-card');
if(registered&&registered.flexbuttonBuild!==buildId&&!document.querySelector('[data-flexbutton-reload]')){
  const lang=(document.documentElement.lang||navigator.language||'en').split('-')[0];
  const words=I18N[lang]||I18N.en;
  const notice=document.createElement('div');notice.dataset.flexbuttonReload='true';notice.setAttribute('role','status');notice.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;z-index:2147483647;padding:12px;border-radius:12px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);box-shadow:0 2px 12px #0004;display:flex;gap:12px;align-items:center;font:14px system-ui';notice.append(document.createTextNode(words.reload_notice));const reload=document.createElement('button');reload.textContent=words.reload_now;reload.onclick=()=>location.reload();notice.append(reload);document.body.append(notice);
}
FlexButtonCard.flexbuttonBuild=buildId;
if(!customElements.get('flexbutton-card'))customElements.define('flexbutton-card',FlexButtonCard);
if(!customElements.get('flexbutton-card-editor'))customElements.define('flexbutton-card-editor',FlexButtonEditor);
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==='flexbutton-card'))window.customCards.push({type:'flexbutton-card',name:'FlexButton',description:'Configurable button grid – development prototype',preview:true});

})();

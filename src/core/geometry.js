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

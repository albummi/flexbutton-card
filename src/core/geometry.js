/* FlexButton core: geometry. */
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
function centerRect(p,g,axis){
  const current=rect(p,g);return rect({...current,...(axis==='x'||axis==='both'?{x:Math.floor((g.cols-current.w)/2)+1}:{}),...(axis==='y'||axis==='both'?{y:Math.floor((g.rows-current.h)/2)+1}:{})},g);
}


// Optional compact outer layout. Old explicit grid YAML stays on the old
// renderer until the user deliberately chooses the new size controls.
function compactEnabled(c){return !!c.button_size&&typeof c.button_size==='object'&&(c.layout_preset!=='free'||c.free_canvas===true);}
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
    if(value!=='auto')return int(value,3,1,20);
    const wanted=sizePixels(c.button_size?.width,width,140);
    return Math.max(1,Math.min(20,Math.floor((width-wanted)/Math.max(1,.75*wanted+Math.sqrt(3)/2*gap))+1));
  }
  const value=preset==='mosaic'||preset==='free'?'auto':c.compact_columns??'auto';
  return value==='auto'?0:int(value,0,1,20);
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
function compactGeometry(c,items,width,hidden=new Set()){
  width=Math.max(1,Number(width)||1);
  const honey=c.outer_layout==='honeycomb',configuredGap=int(honey?c.honeycomb_gap??c.gap:c.gap,2,0,40);
  const columns=compactColumnCount(c,width,configuredGap);
  const gap=columns>1?Math.min(configuredGap,width/(2*(columns-1))):configuredGap;
  const visible=items.filter(b=>c.hide_mode!=='reflow'||!hidden.has(b.id));
  if(c.layout_preset==='honeycomb_big_center')return manualGeometry(c,visible,width,centerHoneycomb(c,visible,width,gap));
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
  if(c.layout_preset==='free'&&c.free_canvas)return 'free_position';
  if(c.layout_preset==='honeycomb_big_center')return 'center_free_position';
  if(c.outer_layout==='honeycomb')return 'honeycomb_free_position';
  return null;
}
function manualGeometry(c,items,width,geo){
  const key=manualPositionKey(c);if(!key)return geo;
  for(const b of items){
    const p=b[key],box=geo.boxes.get(b.id);if(!box||!p||numeric(p.x)===null||numeric(p.y)===null)continue;
    box.left=clamp(p.x*width,0,Math.max(0,width-box.width));box.top=clamp(p.y*width,0,Math.max(2000,width*20));
  }
  geo.height=Math.max(0,...[...geo.boxes.values()].map(b=>b.top+b.height));return geo;
}
// Concentric flat-top hexagon rings: a large center, then six and twelve
// smaller neighbors. Conservative circumcircle separation between rings
// ensures clearance even for explicit size overrides.
function centerHoneycomb(c,items,width,gap){
  if(!items.length)return {boxes:new Map(),height:0,gap,columns:0};
  const base=compactDimensions(c,items[0],width,gap).width;
  const requested=items.map((b,i)=>b.button_size?compactDimensions(c,b,width,gap).width:base*(i===0?1:i<=6?.65:i<=18?.42:.28));
  const calculate=scale=>{
    const out=[{cx:0,cy:0,w:requested[0]*scale}],normal=Math.sqrt(3)/2;
    let previousRadius=0,previousMax=requested[0]*scale/2;
    for(let start=1,ring=1;start<items.length;ring++){
      const count=ring*6,end=Math.min(items.length,start+count),max=Math.max(...requested.slice(start,end))*scale/2;
      const radius=Math.max(previousRadius+(ring===1?normal*(previousMax+max):previousMax+max)+gap,(max*2+gap)/(2*Math.sin(Math.PI/count)));
      for(let i=start;i<end;i++){const angle=Math.PI/2+(i-start)*2*Math.PI/count;out.push({cx:radius*Math.cos(angle),cy:radius*Math.sin(angle),w:requested[i]*scale});}
      previousRadius=radius;previousMax=max;start=end;
    }
    const half=Math.max(...out.map(p=>Math.abs(p.cx)+p.w/2));return {out,half};
  };
  let scale=1,geo=calculate(scale);
  if(geo.half*2>width){let lo=0,hi=1;for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(calculate(mid).half*2<=width)lo=mid;else hi=mid;}geo=calculate(lo);}
  const minY=Math.min(...geo.out.map(p=>p.cy-p.w*Math.sqrt(3)/4)),boxes=new Map();let height=0;
  for(const [i,p] of geo.out.entries()){const h=p.w*Math.sqrt(3)/2,box={left:width/2+p.cx-p.w/2,top:p.cy-h/2-minY,width:p.w,height:h};boxes.set(items[i].id,box);height=Math.max(height,box.top+h);}
  return {boxes,height,gap,columns:0};
}

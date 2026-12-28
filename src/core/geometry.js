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
function compactEnabled(c){return !!c.button_size&&typeof c.button_size==='object'&&c.layout_preset!=='free';}
function sizeValue(v){
  if(v==null||String(v).trim()===''||v==='auto')return '';
  const m=String(v).trim().match(/^(\d+(?:\.\d+)?)\s*(px|%)?$/i);
  if(!m)return null;
  const n=Number(m[1]),unit=(m[2]||'px').toLowerCase();
  if(!Number.isFinite(n)||n<=0||n>(unit==='%'?100:2000))return null;
  return n+unit;
}
function sizePixels(v,width,fallback){const s=sizeValue(v);return s?parseFloat(s)*(s.endsWith('%')?width/100:1):fallback;}
function compactDimensions(c,b,width,gap){
  const preset=c.layout_preset||'rectangular',honey=c.outer_layout==='honeycomb';
  const columns=preset==='vertical'?1:preset==='horizontal'?Math.max(1,c.buttons.length):preset==='three_columns'?3:preset==='two_columns'?2:Math.max(1,Math.min(4,Math.floor((width+gap)/(110+gap))));
  const autoW=honey?Math.max(1,Math.min(140,width)):Math.max(1,(width-(columns-1)*gap)/columns);
  const own=b.button_size||{},base=c.button_size||{},wSpec=own.width??base.width,hSpec=own.height??base.height;
  const shape=effectiveButtonShape(c,b),ratio=honey||shape==='honeycomb_cell'?2/Math.sqrt(3):['circle','square','rounded_square'].includes(shape)?1:0;
  let w=sizePixels(wSpec,width,autoW),h=sizePixels(hSpec,width,ratio?w/ratio:Math.max(48,w*.65));
  // A true circle/square/regular hexagon uses the requested bounding size.
  if(ratio){if(!sizeValue(wSpec)&&sizeValue(hSpec))w=h*ratio;else if(sizeValue(hSpec))w=Math.min(w,h*ratio);h=w/ratio;}
  if(preset==='mosaic'&&!b.button_size&&!sizeValue(base.width)&&!sizeValue(base.height)&&b.size_mode==='custom'){w*=2;h*=2;}
  if(ratio&&w>width){w=width;h=w/ratio;}else w=Math.min(w,width);
  return {width:Math.max(1,w),height:Math.max(1,h)};
}
function compactGeometry(c,items,width,hidden=new Set()){
  width=Math.max(1,Number(width)||1);
  const honey=c.outer_layout==='honeycomb',gap=int(honey?c.honeycomb_gap??c.gap:c.gap,honey?2:8,0,40);
  const boxes=new Map(),placed=[];let height=0;
  const normals=[[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]];
  const put=(id,p)=>{boxes.set(id,p);placed.push(p);height=Math.max(height,p.top+p.height);};
  for(const b of items){
    if(c.hide_mode==='reflow'&&hidden.has(b.id))continue;
    const d=compactDimensions(c,b,width,gap),w=d.width,h=d.height;
    if(honey){
      // A regular hexagon has the same apothem on all three side normals.
      // Candidate centers are intersections of contact lines and the bounds.
      const r=h/2,lines=[[1,0,w/2],[1,0,width-w/2],[0,1,r]];
      for(const q of placed)for(const [nx,ny] of normals){
        const center=nx*(q.left+q.width/2)+ny*(q.top+q.height/2),dist=r+q.height/2+gap;
        lines.push([nx,ny,center+dist],[nx,ny,center-dist]);
      }
      let best=null;
      for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
        const [a,b0,k]=lines[i],[d0,e,l]=lines[j],det=a*e-b0*d0;if(Math.abs(det)<1e-8)continue;
        const x=(k*e-b0*l)/det,y=(a*l-k*d0)/det;
        if(x<w/2-1e-5||x>width-w/2+1e-5||y<r-1e-5||best&&(y>best.y+1e-5||Math.abs(y-best.y)<1e-5&&x>=best.x))continue;
        if(placed.some(q=>normals.every(([nx,ny])=>Math.abs(nx*(x-q.left-q.width/2)+ny*(y-q.top-q.height/2))<r+q.height/2+gap-1e-5)))continue;
        best={x,y};
      }
      put(b.id,{left:best?Math.max(0,best.x-w/2):0,top:best?Math.max(0,best.y-r):height+gap,width:w,height:h});
    }else{
      const xs=[0,...placed.map(q=>q.left+q.width+gap)].sort((a,b)=>a-b),ys=[0,...placed.map(q=>q.top+q.height+gap)].sort((a,b)=>a-b);
      let best=null;
      for(const y of ys){for(const x of xs){if(x+w>width+1e-5||(c.layout_preset==='vertical'&&x!==0))continue;
        if(placed.some(q=>x<q.left+q.width+gap-1e-5&&x+w+gap>q.left+1e-5&&y<q.top+q.height+gap-1e-5&&y+h+gap>q.top+1e-5))continue;
        best={left:x,top:y,width:w,height:h};break;}if(best)break;}
      put(b.id,best||{left:0,top:height+gap,width:w,height:h});
    }
  }
  return {boxes,height,gap};
}

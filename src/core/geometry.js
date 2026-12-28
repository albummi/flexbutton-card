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

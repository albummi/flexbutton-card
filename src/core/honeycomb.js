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

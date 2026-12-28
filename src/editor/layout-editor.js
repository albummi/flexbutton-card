/* FlexButtonEditor – layout-editor. */
installMethods(FlexButtonEditor, {
  refreshRasterVisibility(){if(!this._hass)return;for(const {box,item,button} of this._rasterMarkers||[]){const h=this._hass,b=button||resolveButton(item,this.config.templates),e=button?item:b;const states=button?entitiesFor(h,b,e).map(id=>h.states[id]):(asList(b.entity).length?asList(b.entity):buttonLightIds(h,b)).map(id=>h.states[id]);const hidden=!displayVisible(h,e,states);box.classList.toggle('fb-live-hidden',hidden);box.setAttribute('aria-label',box.dataset.label+(hidden?' – '+this.t('live_hidden'):''));}},
  honeycombEditor(panel,list,selected){
    const c=this._layoutDraft||this.config,cols=honeycombColumns(c),slots=honeycombSlots(list,cols),hint=node('small');hint.textContent=this.t('honeycomb_hint');panel.append(hint);
    const stage=node('div','fb-honey-editor fb-unified-layout');panel.append(stage);this.mountLayoutPreview(stage,c);
    const last=Math.max(1,...[...slots.values()].map(p=>p.y));const cellsMap=new Map();for(let y=1;y<=Math.min(20,last+1);y++)for(let x=1;x<=cols;x++)cellsMap.set(x+':'+y,{x,y});
    const nodes=new Map();
    const move=(id,target)=>{const changes=honeycombMove(list,cols,id,target);if(changes)this.layoutEdit(()=>{for(const b of list)if(changes.has(b.id))b.honeycomb_position=changes.get(b.id);this.selectedButton=id;});};
    for(const [key,p] of cellsMap){
      const item=list.find(b=>{const s=slots.get(b.id);return s&&s.x===p.x&&s.y===p.y;});
      const button=node('button','fb-honey-cell');button.type='button';button.dataset.slot=key;button.dataset.buttonId=item?.id||'';button.classList.toggle('filled',!!item);button.classList.toggle('selected',!!item&&item.id===selected?.id);
      button.textContent=item?.name||'+';const resizeHandle=node('span','fb-honey-resize');resizeHandle.setAttribute('aria-hidden','true');if(item)button.append(resizeHandle);button.setAttribute('aria-label',(item?.name||this.t('empty'))+' · '+p.x+', '+p.y);
      stage.append(button);nodes.set(key,button);
      let gesture=null;
      button.addEventListener('pointerdown',ev=>{if(!item||ev.button!==0)return;gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,moved:false,resize:ev.target===resizeHandle,percent:honeycombSize(c,item),width:button.getBoundingClientRect().width};try{button.setPointerCapture(ev.pointerId);}catch(_){}});
      button.addEventListener('pointermove',ev=>{if(!gesture||gesture.id!==ev.pointerId)return;const x=ev.clientX-gesture.x,y=ev.clientY-gesture.y;if(Math.hypot(x,y)>6)gesture.moved=true;if(gesture.moved&&gesture.resize){gesture.next=int(gesture.percent+x/Math.max(1,gesture.width)*200,gesture.percent,50,100);const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile)tile.style.transform='scale('+gesture.next/gesture.percent+')';return;}if(gesture.moved){button.style.transform='translate('+x+'px,'+y+'px)';button.style.zIndex='5';const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile){tile.style.transform=button.style.transform;tile.style.zIndex='5';}}});
      button.addEventListener('pointerup',ev=>{if(!gesture||gesture.id!==ev.pointerId)return;const g=gesture;gesture=null;button.style.transform='';button.style.zIndex='';const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile){tile.style.transform='';tile.style.zIndex='';}if(!g.moved)return;button._suppressClick=true;if(g.resize){if(g.next!==undefined)this.layoutEdit(()=>{item.honeycomb_size=g.next;this.selectedButton=item.id;});return;}const r=button.getBoundingClientRect(),tx=r.left+r.width/2+ev.clientX-g.x,ty=r.top+r.height/2+ev.clientY-g.y;let best=null,dist=Infinity;for(const [k,n] of nodes){const b=n.getBoundingClientRect(),d=Math.hypot(tx-b.left-b.width/2,ty-b.top-b.height/2);if(d<dist){dist=d;best=k;}}if(best&&dist<Math.max(r.width,r.height)*.8)move(item.id,cellsMap.get(best));});
      const cancel=()=>{gesture=null;button.style.transform='';button.style.zIndex='';const tile=this.layoutPreview?.views.find(v=>v.b.id===item?.id)?.tile;if(tile){tile.style.transform='';tile.style.zIndex='';}};button.addEventListener('pointercancel',cancel);button.addEventListener('lostpointercapture',cancel);
      button.addEventListener('click',()=>{if(button._suppressClick){button._suppressClick=false;return;}if(item){this.selectedButton=item.id;this.render();}else if(selected)move(selected.id,p);});
    }
    const sync=()=>{if(!stage.isConnected)return;const geo=honeycombGeometry(stage.clientWidth||300,cols,c.honeycomb_gap??2,cellsMap);stage.style.height=geo.height+'px';for(const [k,box] of geo.boxes){const n=nodes.get(k);Object.assign(n.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});}};
    sync();if(typeof ResizeObserver==='function'){this._honeyObserver=new ResizeObserver(()=>requestAnimationFrame(sync));this._honeyObserver.observe(stage);}
    if(selected&&slots.has(selected.id)){const p=slots.get(selected.id),fields=node('div','fb-fields');panel.append(fields);this.field(fields,'position_mode',selected.honeycomb_position?.mode==='auto'||!selected.honeycomb_position?'auto':'fixed',v=>this.layoutEdit(()=>{selected.honeycomb_position={...p,...(v==='auto'?{mode:'auto'}:{})};}),{options:['auto','fixed']});for(const k of ['x','y'])this.field(fields,k,p[k],v=>move(selected.id,{...p,[k]:v}),{type:'number',min:1,max:k==='x'?cols:20});}
  },
  raster(root,items,g,shape,selected,select,readOnly=false,mainItem=null,button=null,overlayStage=null){
    const outer=this.scope==='outer'&&!overlayStage,wrap=node('div','fb-grid');wrap.style.gridTemplate='repeat('+g.rows+',minmax(0,1fr)) / repeat('+g.cols+',minmax(0,1fr))';if(overlayStage){wrap.classList.add('fb-direct-grid');overlayStage.append(wrap);}else if(outer){const stage=node('div','fb-unified-layout fb-rect-editor');root.append(stage);this.mountLayoutPreview(stage,this._layoutDraft||this.config);stage.append(wrap);wrap.classList.add('fb-unified-grid');const sync=()=>{if(!stage.isConnected)return;const cfg=this._layoutDraft||this.config,gap=int(cfg.gap,8,0,40),rh=cfg.row_aspect_ratio>0?(stage.clientWidth-(g.cols-1)*gap)/g.cols/Number(cfg.row_aspect_ratio):int(cfg.row_height,64,24,240);wrap.style.gap=gap+'px';wrap.style.height=Math.max(1,g.rows*rh+(g.rows-1)*gap)+'px';};sync();this._layoutObserver?.disconnect();if(typeof ResizeObserver==='function'){this._layoutObserver=new ResizeObserver(()=>requestAnimationFrame(sync));this._layoutObserver.observe(stage);}}else root.append(wrap);
    const legend=node('div','fb-legend');root.append(legend);
    const paint=(list)=>{
      const l=layout(list,g);wrap.replaceChildren();if(mainItem)l.positions.set(mainItem.id,rect(mainItem.position,g));const visibleList=mainItem?[...list,mainItem]:list;
      for(let y=1;y<=g.rows;y++)for(let x=1;x<=g.cols;x++){const ids=l.occupied.get(x+':'+y)||[];const c=node('div','fb-cell');if(ids.length)c.classList.add('used');if(ids.length>1)c.classList.add('collision');if(cellOutside(shape,{x,y},g))c.classList.add('outside');c.style.gridArea=y+' / '+x;c.title=ids.map(id=>list.find(i=>i.id===id)?.name||list.find(i=>i.id===id)?.type||id).join(', ');wrap.append(c);}
      let outside=0;for(const item of visibleList){const p=l.positions.get(item.id);if(!p)continue;if(cells(p).some(k=>{const [x,y]=k.split(':').map(Number);return cellOutside(shape,{x,y},g);}))outside++;
        const box=node('div','fb-box');const itemReadOnly=readOnly&&!item._main;if(item._main)box.classList.add('fb-main-box');if(item.visibility==='hidden')box.classList.add('fb-config-hidden');if(item.position?.mode==='auto')box.classList.add('fb-auto');box.setAttribute('role','button');box.tabIndex=0;box.dataset.elementId=item.id;if(this.scope==='outer'&&!overlayStage){box.classList.add('fb-outer-box');const cfg=this._layoutDraft||this.config,shape=effectiveButtonShape(cfg,resolveButton(item,cfg.templates));box.dataset.shape=shape;}box.textContent=item.name||this.t(item.type||'button')+(list.filter(e=>e.type===item.type).length>1?' '+(list.filter(e=>e.type===item.type).indexOf(item)+1):'');box.title=box.textContent+' ('+p.x+', '+p.y+')';box.dataset.label=box.textContent;box.setAttribute('aria-label',box.dataset.label);box.style.zIndex=String(item.id===selected?250:item._main?1:Math.max(2,int(item.z,1,-100,100)+102));if(item.id===selected)box.classList.add('selected');if(!item._main)this._rasterMarkers.push({box,item,button});box.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;
        box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(item.id);}});
        const handle=node('span','fb-handle');handle.setAttribute('aria-hidden','true');if(!itemReadOnly&&(!overlayStage||selected===item.id))box.append(handle);wrap.append(box);
        box.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;ev.preventDefault();if(itemReadOnly){select(item.id);return;}const bounds=wrap.getBoundingClientRect(),startX=ev.clientX,startY=ev.clientY,resize=ev.target===handle;let next=p,moved=false;const pointer=ev.pointerId;try{box.setPointerCapture(pointer);}catch(_){}
          const move=e=>{if(e.pointerId!==pointer)return;const dx=Math.round((e.clientX-startX)*g.cols/bounds.width),dy=Math.round((e.clientY-startY)*g.rows/bounds.height);next=resize?rect({...p,w:clamp(p.w+dx,1,g.cols-p.x+1),h:clamp(p.h+dy,1,g.rows-p.y+1)},g):rect({...p,x:p.x+dx,y:p.y+dy},g);moved=['x','y','w','h'].some(k=>next[k]!==p[k]);box.style.gridArea=next.y+' / '+next.x+' / span '+next.h+' / span '+next.w;const projected=layout(list.map(a=>a.id===item.id?{...a,position:next}:a),g);if(outer){const v=this.layoutPreview?.views.find(v=>v.b.id===item.id);if(v)placeNode(v.tile,next);}if(overlayStage){const view=this.preview?.views[0];if(item._main&&view)placeNode(view.main,next);else if(view){for(const v of view.iv){const q=projected.positions.get(v.e.id);if(q)placeNode(v.n,q);}for(const n of wrap.querySelectorAll('.fb-box')){const q=projected.positions.get(n.dataset.elementId);if(q)n.style.gridArea=q.y+' / '+q.x+' / span '+q.h+' / span '+q.w;}}}for(const c of wrap.querySelectorAll('.fb-cell')){const [y,x]=c.style.gridArea.split('/').map(Number);const n=projected.occupied.get(x+':'+y)?.length||0;c.classList.toggle('used',n>0);c.classList.toggle('collision',n>1);}};
          const clean=()=>{box.removeEventListener('pointermove',move);box.removeEventListener('pointerup',up);box.removeEventListener('pointercancel',cancel);box.removeEventListener('lostpointercapture',cancel);};const up=e=>{if(e.pointerId!==pointer)return;clean();if(moved)(outer?this.layoutEdit.bind(this):this.change.bind(this))(()=>{if(item._main)item.apply(next);else{if(outer&&(p.w!==next.w||p.h!==next.h))item.size_mode='custom';item.position=next;}if(this.scope==='inner')this.selectedElement=item.id;else this.selectedButton=item.id;});else select(item.id);};const cancel=e=>{if(e.pointerId!==pointer)return;clean();this.render();};box.addEventListener('pointermove',move);box.addEventListener('pointerup',up);box.addEventListener('pointercancel',cancel);box.addEventListener('lostpointercapture',cancel);
        });
      }
      legend.textContent=this.t('occupied')+': '+l.occupied.size+' / '+(g.cols*g.rows)+' · '+this.t('overlap')+': '+l.collisions.length+' · '+this.t('outside')+': '+outside+' · '+this.t('unplaced')+': '+l.unplaced.length;legend.classList.toggle('fb-error',!!(l.collisions.length||outside||l.unplaced.length));
    };paint(items);this.refreshRasterVisibility();return wrap;
  },
  mountLayoutPreview(stage,cfg){
    const live=node('flexbutton-card','fb-layout-preview');live.inert=true;stage.prepend(live);this.layoutPreview=live;
    live.setConfig({...structuredClone(cfg),editor_preview:true,responsive:false,hide_mode:'preserve',buttons:cfg.buttons.map(b=>({...b,visibility:'always'}))});if(this._hass)live.hass=this._hass;
  },
  layoutEdit(fn){
    if(!this._layoutDraft)return;fn();this._layoutDirty=true;this.render();
  },
  layoutPresetPanel(panel){
    const presets=node('div','fb-layout-presets');panel.append(presets);
    const label=node('label');label.textContent=this.t('layout_template');const select=node('select');select.setAttribute('aria-label',this.t('layout_template'));
    for(const kind of OUTER_PRESETS){const opt=node('option');opt.value=kind;opt.textContent=this.t(kind);select.append(opt);}
    select.value=layoutPresetName(this._layoutDraft||this.config);label.append(select);presets.append(label);
    select.addEventListener('change',()=>{const previous=this._layoutDraft||this.config,draft=layoutDraft(previous,select.value);if(!draft)return;if(select.value==='free'){const live=this.layoutPreview,w=live?.wrap?.clientWidth||0;if(w&&live?.views)for(const b of draft.buttons){if(b.free_position)continue;const tile=live.views.find(v=>v.b.id===b.id)?.tile;if(!tile)continue;const r=tile.getBoundingClientRect(),origin=live.wrap.getBoundingClientRect();b.free_position={x:Math.max(0,r.left-origin.left)/w,y:Math.max(0,r.top-origin.top)/w};}}this._layoutDraft=draft;this._layoutDirty=true;this.render();});
    const hint=node('small');hint.textContent=this.t(this._layoutDirty?'layout_preview_pending':'layout_preview_current');presets.append(hint);
  },
  compactEditor(panel,cfg,selected){
    const stage=node('div','fb-unified-layout fb-compact-editor');panel.append(stage);this.mountLayoutPreview(stage,cfg);
    const live=this.layoutPreview,items=cfg.buttons,nodes=new Map(),manualKey=manualPositionKey(cfg);
    const snap=!!manualKey&&this._snapEnabled!==false,step=this._snapGrid??5,regularHoney=cfg.outer_layout==='honeycomb'&&cfg.layout_preset!=='honeycomb_big_center';
    const ghosts=node('div','fb-snap-slots'),guideX=node('div','fb-snap-guide fb-snap-x'),guideY=node('div','fb-snap-guide fb-snap-y');
    guideX.hidden=guideY.hidden=true;stage.append(ghosts,guideX,guideY);
    let slots=[];
    const width=()=>stage.clientWidth||320;
    const moveTo=(item,p,destination,swap=false)=>{
      const w=width(),all=live._packedGeometry?.boxes;if(!all)return;
      if(swap){const target=destination.slot||destination,cx=target.left+target.width/2,cy=target.top+target.height/2;
        const occupied=items.find(b=>b!==item&&all.has(b.id)&&Math.hypot(all.get(b.id).left+all.get(b.id).width/2-cx,all.get(b.id).top+all.get(b.id).height/2-cy)<.5);
        if(occupied){const q=all.get(occupied.id);occupied[manualKey]={x:clamp(p.left+(p.width-q.width)/2,0,Math.max(0,w-q.width))/w,y:Math.max(0,p.top+(p.height-q.height)/2)/w};}
      }
      item[manualKey]={x:clamp(destination.left,0,Math.max(0,w-p.width))/w,y:Math.max(0,destination.top)/w};
    };
    const align=(item,p,dx,dy)=>{
      const raw={...p,left:clamp(p.left+dx,0,Math.max(0,width()-p.width)),top:Math.max(0,p.top+dy)};
      if(!snap)return raw;
      if(regularHoney){const boxes=live._packedGeometry.boxes,gap=live._packedGeometry.gap;const allowed=slots.filter(slot=>honeySlotDestination(p,slot,boxes,item.id,width(),gap));const slot=nearestSnapSlot(raw,allowed,width());if(slot)return slot;return {...p,guideX:null,guideY:null};}
      const others=[...live._packedGeometry.boxes].filter(([id])=>id!==item.id).map(([,p])=>p);
      return snapPosition(raw,others,width(),regularHoney?0:step,8);
    };
    const showGuides=p=>{guideX.hidden=p.guideX==null;guideY.hidden=p.guideY==null;if(!guideX.hidden)guideX.style.left=p.guideX+'px';if(!guideY.hidden)guideY.style.top=p.guideY+'px';};

    for(const item of items){
      const box=node('button','fb-compact-box');box.type='button';box.dataset.buttonId=item.id;box.setAttribute('aria-label',(item.name||item.id));box.classList.toggle('selected',item.id===selected?.id);
      if(cfg.outer_layout==='honeycomb')box.style.clipPath='polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)';
      const handle=node('span','fb-compact-resize');handle.setAttribute('aria-hidden','true');box.append(handle);stage.append(box);nodes.set(item.id,box);
      let gesture=null;
      const clean=()=>{guideX.hidden=guideY.hidden=true;box.style.transform='';box.style.zIndex='';const tile=live.views.find(v=>v.b.id===item.id)?.tile;if(tile){tile.style.transform='';tile.style.zIndex='';}gesture=null;};
      box.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();const p=live._packedGeometry?.boxes.get(item.id);if(!p)return;gesture={pointer:e.pointerId,x:e.clientX,y:e.clientY,p,resize:e.target===handle,moved:false};try{box.setPointerCapture(e.pointerId);}catch(_){}});
      box.addEventListener('pointermove',e=>{if(!gesture||gesture.pointer!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>6)gesture.moved=true;if(!gesture.moved)return;const tile=live.views.find(v=>v.b.id===item.id)?.tile;if(gesture.resize){const w=Math.max(16,Math.min(stage.clientWidth||320,gesture.p.width+dx)),h=Math.max(16,Math.min(2000,gesture.p.height+dy));gesture.size={width:Math.round(w)+'px',height:Math.round(h)+'px'};const d=compactDimensions(cfg,{...resolveButton(item,cfg.templates),button_size:gesture.size},stage.clientWidth||320,0);box.style.transformOrigin='top left';box.style.transform='scale('+d.width/gesture.p.width+','+d.height/gesture.p.height+')';if(tile){tile.style.transformOrigin='top left';tile.style.transform=box.style.transform;}}else{if(manualKey){gesture.destination=align(item,gesture.p,dx,dy);showGuides(gesture.destination);}const x=gesture.destination?gesture.destination.left-gesture.p.left:dx,y=gesture.destination?gesture.destination.top-gesture.p.top:dy;box.style.transform='translate('+x+'px,'+y+'px)';if(tile)tile.style.transform=box.style.transform;}box.style.zIndex='5';if(tile)tile.style.zIndex='5';});
      box.addEventListener('pointerup',e=>{if(!gesture||gesture.pointer!==e.pointerId)return;const g=gesture;clean();if(!g.moved){this.selectedButton=item.id;this.render();return;}this.layoutEdit(()=>{if(g.resize&&g.size)item.button_size=g.size;else if(!g.resize&&manualKey){const destination=align(item,g.p,e.clientX-g.x,e.clientY-g.y);moveTo(item,g.p,destination,!!destination.slot);}else if(!g.resize){const x=g.p.left+g.p.width/2+e.clientX-g.x,y=g.p.top+g.p.height/2+e.clientY-g.y;let closest=item.id,dist=Infinity;for(const [id,p] of live._packedGeometry.boxes){const d=Math.hypot(x-p.left-p.width/2,y-p.top-p.height/2);if(d<dist){dist=d;closest=id;}}reorderList(items,items.indexOf(item),items.findIndex(b=>b.id===closest));}this.selectedButton=item.id;});});
      box.addEventListener('pointercancel',()=>{clean();this.render();});box.addEventListener('lostpointercapture',()=>{if(gesture){clean();this.render();}});
      box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.selectedButton=item.id;this.render();}else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const from=items.indexOf(item),to=from+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1);this.layoutEdit(()=>{if(manualKey){const p=live._packedGeometry?.boxes.get(item.id),w=stage.clientWidth||320,step=e.shiftKey?10:1;if(p)item[manualKey]={x:clamp(p.left+(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0),0,Math.max(0,w-p.width))/w,y:Math.max(0,p.top+(e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0))/w};}else reorderList(items,from,to);this.selectedButton=item.id;});}});
    }
    const sync=()=>{if(!stage.isConnected)return;const width=stage.clientWidth;if(!width)return;if(live._width!==width){live._width=width;live.reflow();}const geo=live._packedGeometry;if(!geo)return;slots=snap&&regularHoney?honeycombSnapSlots(cfg,items.map(b=>resolveButton(b,cfg.templates)),width):[];ghosts.replaceChildren();let extent=geo.height;for(const p of slots){const occupied=[...geo.boxes.values()].some(q=>sameSlot(q,p)||hexOverlap(p,q,0));if(occupied)continue;const q=geo.boxes.get(selected?.id);if(!q||!honeySlotDestination(q,p,geo.boxes,selected.id,width,geo.gap))continue;const ghost=node('button','fb-snap-slot');ghost.type='button';ghost.setAttribute('aria-label',this.t('snap_empty_slot'));ghost.disabled=!selected;Object.assign(ghost.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px'});ghost.addEventListener('click',()=>{const q=geo.boxes.get(selected?.id);if(!q)return;const destination=honeySlotDestination(q,p,geo.boxes,selected.id,width,geo.gap);if(destination)this.layoutEdit(()=>moveTo(selected,q,destination,true));});ghosts.append(ghost);extent=Math.max(extent,p.top+p.height);}stage.style.height=extent+'px';for(const [id,p] of geo.boxes){const n=nodes.get(id);if(n)Object.assign(n.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px'});}};
    sync();if(typeof ResizeObserver==='function'){this._layoutObserver=new ResizeObserver(()=>requestAnimationFrame(sync));this._layoutObserver.observe(stage);}
  },
  compactSizeFields(panel,cfg,selected){
    const sizePanel=node('div','fb-compact-size');panel.append(sizePanel);const heading=node('strong');heading.textContent=this.t('standard_button_size');sizePanel.append(heading);
    const enabled=compactEnabled(cfg),activate=()=>{if(!cfg.button_size)cfg.button_size={};if(cfg.layout_preset==='free')cfg.free_canvas=true;};
    const setSize=(target,key,value,input)=>{const parsed=sizeValue(value);if(parsed===null){input.setCustomValidity(this.t('invalid_size'));input.reportValidity();return;}this.layoutEdit(()=>{activate();const owner=target||cfg;owner.button_size={...owner.button_size,[key]:parsed};if(target&&!parsed){delete owner.button_size[key];if(!Object.keys(owner.button_size).length)delete owner.button_size;}});};
    const pair=(owner,keys)=>{const row=node('div','fb-fields');sizePanel.append(row);for(const [i,key] of ['width','height'].entries()){const input=this.field(row,keys[i],owner?.button_size?.[key]||'',value=>setSize(owner===cfg?null:owner,key,value,input),{type:'text'});input.placeholder=this.t(owner===cfg?'auto':'inherit');input.addEventListener('input',()=>input.setCustomValidity(''));}};
    const preset=layoutPresetName(cfg),honey=cfg.outer_layout==='honeycomb';
    if(enabled&&['rectangular','honeycomb'].includes(preset)){
      const key=honey?'compact_honeycomb_columns':'compact_columns',current=cfg[key]??(honey?cfg.honeycomb_columns??3:'auto');
      this.field(sizePanel,'buttons_per_row',String(current),v=>this.layoutEdit(()=>{cfg[key]=v==='auto'?'auto':int(v,3,1,20);}),{options:['auto',...Array.from({length:20},(_,i)=>String(i+1))]});
    }else if(enabled&&['two_columns','three_columns','horizontal','vertical'].includes(preset)){
      const count=compactColumnCount(cfg,320,8),note=node('small');note.textContent=this.t('buttons_per_row')+': '+count+' · '+this.t('columns_from_preset');sizePanel.append(note);
    }
    const manualKey=manualPositionKey(cfg);if(enabled&&manualKey){this.field(sizePanel,'snap_enabled',this._snapEnabled!==false,v=>{this._snapEnabled=v;this.render();},{type:'checkbox'});if(this._snapEnabled!==false&&preset!=='honeycomb')this.field(sizePanel,'snap_grid',String(this._snapGrid??5),v=>{this._snapGrid=Number(v);this.render();},{options:['0','5','10','20']});if(selected)this.action(sizePanel,'reset_selected_position',()=>this.layoutEdit(()=>{resetManualPosition(cfg,selected.id,this.layoutPreview?._width||320);}),!selected[manualKey]);const note=node('small');note.textContent=this.t('manual_placement_hint');sizePanel.append(note);this.action(sizePanel,'reset_manual_positions',()=>this.layoutEdit(()=>{for(const b of cfg.buttons)delete b[manualKey];}),!cfg.buttons.some(b=>b[manualKey]));if(selected&&preset==='honeycomb_big_center')this.action(sizePanel,'set_big_center',()=>this.layoutEdit(()=>{reorderList(cfg.buttons,cfg.buttons.indexOf(selected),0);for(const b of cfg.buttons)delete b[manualKey];}),cfg.buttons[0]===selected);}
    pair(cfg,['compact_width','compact_height']);const hint=node('small');hint.textContent=this.t('compact_size_hint');sizePanel.append(hint);
    if(!enabled)this.action(sizePanel,'enable_compact_layout',()=>this.layoutEdit(activate));
    if(selected&&enabled){const label=node('strong');label.textContent=this.t('selected_button_size')+': '+(selected.name||selected.id);sizePanel.append(label);pair(selected,['compact_local_width','compact_local_height']);this.action(sizePanel,'inherit_button_size',()=>this.layoutEdit(()=>{delete selected.button_size;}),!selected.button_size);}
    if(enabled)this.field(sizePanel,'gap',cfg.outer_layout==='honeycomb'?cfg.honeycomb_gap??cfg.gap??2:cfg.gap??2,v=>this.layoutEdit(()=>{cfg[cfg.outer_layout==='honeycomb'?'honeycomb_gap':'gap']=int(v,2,0,40);}),{type:'number',min:0,max:40});
  },
  renderOuterLayout(root,panel,list,b,outerG){
    if(this.scope!=='outer')return;
    if(!this._layoutDraft)this._layoutDraft=structuredClone(this.config);
    const cfg=this._layoutDraft,items=cfg.buttons,selected=items.find(x=>x.id===this.selectedButton)||items[0],g=grid(cfg.grid);
    this.layoutPresetPanel(panel);
    const honey=cfg.outer_layout==='honeycomb',shapeKey=honey?'honeycomb_shape':'shape',forms=honey?['hexagon','rounded_hexagon','honeycomb_cell']:SHAPES;
    // Keep the interactive preview above all geometry controls. In particular,
    // a sticky footer must not cover the pointer target on a narrow phone.
    if(compactEnabled(cfg))this.compactEditor(panel,cfg,selected);else if(honey)this.honeycombEditor(panel,items,selected);else this.raster(panel,items,g,'rectangle',selected?.id,id=>{this.selectedButton=id;this.render();});
    const resetRow=node('div','fb-row');panel.append(resetRow);this.action(resetRow,'reset_standard_layout',()=>this.layoutEdit(()=>{resetStandardLayout(cfg);}));
    this.field(panel,'default_button_shape',honey?effectiveButtonShape(cfg,{}):cfg.shape||'rounded_rectangle',v=>this.layoutEdit(()=>{cfg[shapeKey]=v;}),{options:forms});
    const shapeNote=node('small');shapeNote.textContent=this.t('default_shape_scope_hint');panel.append(shapeNote);
    this.action(panel,'reset_button_shapes',()=>this.layoutEdit(()=>{for(const b of items)b[shapeKey]='inherit';}));
    this.compactSizeFields(panel,cfg,selected);
    if(!compactEnabled(cfg)){const legacy=this.section(panel,'legacy_grid_settings');
    if(honey){
      this.field(legacy,'honeycomb_columns',honeycombColumns(cfg),v=>this.layoutEdit(()=>{cfg.honeycomb_columns=int(v,3,1,20);}),{type:'number',min:1,max:20});
      this.field(legacy,'honeycomb_gap',cfg.honeycomb_gap??2,v=>this.layoutEdit(()=>{cfg.honeycomb_gap=int(v,2,0,40);}),{type:'number',min:0,max:40});
      this.field(legacy,'default_honeycomb_size',honeycombSize(cfg),v=>this.layoutEdit(()=>{cfg.honeycomb_size=int(v,100,50,100);}),{type:'number',min:50,max:100});
      if(selected){this.field(legacy,'button_honeycomb_size',honeycombSize(cfg,selected),v=>this.layoutEdit(()=>{selected.honeycomb_size=int(v,100,50,100);}),{type:'number',min:50,max:100});this.action(legacy,'inherit_button_size',()=>this.layoutEdit(()=>{delete selected.honeycomb_size;}),selected.honeycomb_size==null);}
      const hint=node('small');hint.textContent=this.t('honeycomb_size_hint');legacy.append(hint);
    }else{
      const size=defaultButtonSize(cfg),sizeFields=node('div','fb-fields');legacy.append(sizeFields);const editSize=(next,id=null,mode='inherit')=>{const changed=sizeLayout(cfg,next,id,mode);if(!changed){this._sizeError=this.t('grid_full');this.render();return;}this._sizeError='';this.layoutEdit(()=>{this._layoutDraft=changed;});};
      this.field(sizeFields,'default_button_width',size.w,v=>editSize({...size,w:v}),{type:'number',min:1,max:g.cols});this.field(sizeFields,'default_button_height',size.h,v=>editSize({...size,h:v}),{type:'number',min:1,max:20});
      if(selected){const p=rect(selected.position,g);const desc=node('small');desc.textContent=this.t('selected_button_size')+': '+(selected.name||selected.id)+' · '+p.w+' × '+p.h+' ('+this.t(inheritsButtonSize(cfg,selected)?'inherit':'custom')+')';legacy.append(desc);this.action(legacy,'inherit_button_size',()=>editSize(size,selected.id),inheritsButtonSize(cfg,selected));}
      if(this._sizeError){const error=node('small','fb-error');error.textContent=this._sizeError;legacy.append(error);}
      this.field(legacy,'row_aspect_ratio',cfg.row_aspect_ratio||0,v=>this.layoutEdit(()=>{if(v>0)cfg.row_aspect_ratio=v;else delete cfg.row_aspect_ratio;}),{type:'number',min:0,max:10});for(const [key,def,min,max] of (cfg.row_aspect_ratio>0?[['gap',2,0,40]]:[['gap',2,0,40],['row_height',64,24,240]]))this.field(legacy,key,cfg[key]??def,v=>this.layoutEdit(()=>{cfg[key]=int(v,def,min,max);}),{type:'number',min,max});
      this.resizeGrid(legacy,g,newG=>{if(cfg.default_button_size){const q=resizeRect({x:1,y:1,...defaultButtonSize(cfg)},g,newG);cfg.default_button_size={w:q.w,h:q.h};}cfg.buttons=resizeItems(items,g,newG);for(const q of [...cfg.buttons,...(cfg.templates||[])])if(q.alarms)q.alarms=resizeAlarmPositions(q.alarms,g,newG,'card');if(cfg.alarms)cfg.alarms=resizeAlarmPositions(cfg.alarms,g,newG,'card');cfg.grid=newG;},fn=>this.layoutEdit(fn));
      if(selected)this.posFields(legacy,selected,g,fn=>this.layoutEdit(fn),next=>editSize(next,selected.id,'custom'));
    }
    }
    const controls=node('div','fb-row fb-layout-commit');panel.insertBefore(controls,panel.querySelector('.fb-unified-layout')?.nextSibling||null);
    this.action(controls,'cancel',()=>{this._layoutDraft=null;this._layoutDirty=false;this._sizeError='';this.render();},!this._layoutDirty);
    const apply=this.action(controls,'apply_layout_template',()=>{if(!this._layoutDirty)return;const next=structuredClone(cfg);this._layoutDirty=false;this.change(()=>{this.config=next;});},!this._layoutDirty);apply.classList.add('fb-primary');
    const globalAlarmSection=this.section(root,'global_alarms');this.alarmFields(globalAlarmSection,this.config,outerG,true);
  }
});

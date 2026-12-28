/* FlexButtonEditor – layout-editor. */
installMethods(FlexButtonEditor, {
  refreshRasterVisibility(){if(!this._hass)return;for(const {box,item,button} of this._rasterMarkers||[]){const h=this._hass,b=button||resolveButton(item,this.config.templates),e=button?item:b;const states=button?entitiesFor(h,b,e).map(id=>h.states[id]):(asList(b.entity).length?asList(b.entity):buttonLightIds(h,b)).map(id=>h.states[id]);const hidden=!displayVisible(h,e,states);box.classList.toggle('fb-live-hidden',hidden);box.setAttribute('aria-label',box.dataset.label+(hidden?' – '+this.t('live_hidden'):''));}},
  honeycombEditor(panel,list,selected){
    const c=this.config,cols=honeycombColumns(c),slots=honeycombSlots(list,cols),hint=node('small');hint.textContent=this.t('honeycomb_hint');panel.append(hint);
    const stage=node('div','fb-honey-editor');panel.append(stage);
    const last=Math.max(1,...[...slots.values()].map(p=>p.y));const cellsMap=new Map();for(let y=1;y<=Math.min(20,last+1);y++)for(let x=1;x<=cols;x++)cellsMap.set(x+':'+y,{x,y});
    const nodes=new Map();
    const move=(id,target)=>{const changes=honeycombMove(list,cols,id,target);if(changes)this.change(()=>{for(const b of list)if(changes.has(b.id))b.honeycomb_position=changes.get(b.id);this.selectedButton=id;});};
    for(const [key,p] of cellsMap){
      const item=list.find(b=>{const s=slots.get(b.id);return s&&s.x===p.x&&s.y===p.y;});
      const button=node('button','fb-honey-cell');button.type='button';button.dataset.slot=key;button.dataset.buttonId=item?.id||'';button.classList.toggle('filled',!!item);button.classList.toggle('selected',!!item&&item.id===selected?.id);
      button.textContent=item?.name||'+';button.setAttribute('aria-label',(item?.name||this.t('empty'))+' · '+p.x+', '+p.y);
      stage.append(button);nodes.set(key,button);
      let gesture=null;
      button.addEventListener('pointerdown',ev=>{if(!item||ev.button!==0)return;gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,moved:false};try{button.setPointerCapture(ev.pointerId);}catch(_){}});
      button.addEventListener('pointermove',ev=>{if(!gesture||gesture.id!==ev.pointerId)return;const x=ev.clientX-gesture.x,y=ev.clientY-gesture.y;if(Math.hypot(x,y)>6)gesture.moved=true;if(gesture.moved){button.style.transform='translate('+x+'px,'+y+'px)';button.style.zIndex='5';}});
      button.addEventListener('pointerup',ev=>{if(!gesture||gesture.id!==ev.pointerId)return;const g=gesture;gesture=null;button.style.transform='';button.style.zIndex='';if(!g.moved)return;button._suppressClick=true;const r=button.getBoundingClientRect(),tx=r.left+r.width/2+ev.clientX-g.x,ty=r.top+r.height/2+ev.clientY-g.y;let best=null,dist=Infinity;for(const [k,n] of nodes){const b=n.getBoundingClientRect(),d=Math.hypot(tx-b.left-b.width/2,ty-b.top-b.height/2);if(d<dist){dist=d;best=k;}}if(best&&dist<Math.max(r.width,r.height)*.8)move(item.id,cellsMap.get(best));});
      const cancel=()=>{gesture=null;button.style.transform='';button.style.zIndex='';};button.addEventListener('pointercancel',cancel);button.addEventListener('lostpointercapture',cancel);
      button.addEventListener('click',()=>{if(button._suppressClick){button._suppressClick=false;return;}if(item){this.selectedButton=item.id;this.render();}else if(selected)move(selected.id,p);});
    }
    const sync=()=>{if(!stage.isConnected)return;const geo=honeycombGeometry(stage.clientWidth||300,cols,c.honeycomb_gap??2,cellsMap);stage.style.height=geo.height+'px';for(const [k,box] of geo.boxes){const n=nodes.get(k);Object.assign(n.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});}};
    sync();if(typeof ResizeObserver==='function'){this._honeyObserver=new ResizeObserver(sync);this._honeyObserver.observe(stage);}
    if(selected&&slots.has(selected.id)){const p=slots.get(selected.id),fields=node('div','fb-fields');panel.append(fields);this.field(fields,'position_mode',selected.honeycomb_position?.mode==='auto'||!selected.honeycomb_position?'auto':'fixed',v=>this.change(()=>{selected.honeycomb_position={...p,...(v==='auto'?{mode:'auto'}:{})};}),{options:['auto','fixed']});for(const k of ['x','y'])this.field(fields,k,p[k],v=>move(selected.id,{...p,[k]:v}),{type:'number',min:1,max:k==='x'?cols:20});}
  },
  raster(root,items,g,shape,selected,select,readOnly=false,mainItem=null,button=null,overlayStage=null){
    const wrap=node('div','fb-grid');wrap.style.gridTemplate='repeat('+g.rows+',minmax(0,1fr)) / repeat('+g.cols+',minmax(0,1fr))';if(overlayStage){wrap.classList.add('fb-direct-grid');overlayStage.append(wrap);}else root.append(wrap);
    const legend=node('div','fb-legend');root.append(legend);
    const paint=(list)=>{
      const l=layout(list,g);wrap.replaceChildren();if(mainItem)l.positions.set(mainItem.id,rect(mainItem.position,g));const visibleList=mainItem?[...list,mainItem]:list;
      for(let y=1;y<=g.rows;y++)for(let x=1;x<=g.cols;x++){const ids=l.occupied.get(x+':'+y)||[];const c=node('div','fb-cell');if(ids.length)c.classList.add('used');if(ids.length>1)c.classList.add('collision');if(cellOutside(shape,{x,y},g))c.classList.add('outside');c.style.gridArea=y+' / '+x;c.title=ids.map(id=>list.find(i=>i.id===id)?.name||list.find(i=>i.id===id)?.type||id).join(', ');wrap.append(c);}
      let outside=0;for(const item of visibleList){const p=l.positions.get(item.id);if(!p)continue;if(cells(p).some(k=>{const [x,y]=k.split(':').map(Number);return cellOutside(shape,{x,y},g);}))outside++;
        const box=node('div','fb-box');const itemReadOnly=readOnly&&!item._main;if(item._main)box.classList.add('fb-main-box');if(item.visibility==='hidden')box.classList.add('fb-config-hidden');if(item.position?.mode==='auto')box.classList.add('fb-auto');box.setAttribute('role','button');box.tabIndex=0;box.dataset.elementId=item.id;if(this.scope==='outer'&&!overlayStage){box.classList.add('fb-outer-box');const shape=resolveButton(item,this.config.templates).shape||this.config.shape||'rounded_rectangle';box.dataset.shape=shape;}box.textContent=item.name||this.t(item.type||'button')+(list.filter(e=>e.type===item.type).length>1?' '+(list.filter(e=>e.type===item.type).indexOf(item)+1):'');box.title=box.textContent+' ('+p.x+', '+p.y+')';box.dataset.label=box.textContent;box.setAttribute('aria-label',box.dataset.label);box.style.zIndex=String(item.id===selected?250:item._main?1:Math.max(2,int(item.z,1,-100,100)+102));if(item.id===selected)box.classList.add('selected');if(!item._main)this._rasterMarkers.push({box,item,button});box.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;
        box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(item.id);}});
        const handle=node('span','fb-handle');handle.setAttribute('aria-hidden','true');if(!itemReadOnly&&(!overlayStage||selected===item.id))box.append(handle);wrap.append(box);
        box.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;ev.preventDefault();if(itemReadOnly){select(item.id);return;}const bounds=wrap.getBoundingClientRect(),startX=ev.clientX,startY=ev.clientY,resize=ev.target===handle;let next=p,moved=false;const pointer=ev.pointerId;try{box.setPointerCapture(pointer);}catch(_){}
          const move=e=>{if(e.pointerId!==pointer)return;const dx=Math.round((e.clientX-startX)*g.cols/bounds.width),dy=Math.round((e.clientY-startY)*g.rows/bounds.height);next=resize?rect({...p,w:clamp(p.w+dx,1,g.cols-p.x+1),h:clamp(p.h+dy,1,g.rows-p.y+1)},g):rect({...p,x:p.x+dx,y:p.y+dy},g);moved=['x','y','w','h'].some(k=>next[k]!==p[k]);box.style.gridArea=next.y+' / '+next.x+' / span '+next.h+' / span '+next.w;const projected=layout(list.map(a=>a.id===item.id?{...a,position:next}:a),g);if(overlayStage){const view=this.preview?.views[0];if(item._main&&view)placeNode(view.main,next);else if(view){for(const v of view.iv){const q=projected.positions.get(v.e.id);if(q)placeNode(v.n,q);}for(const n of wrap.querySelectorAll('.fb-box')){const q=projected.positions.get(n.dataset.elementId);if(q)n.style.gridArea=q.y+' / '+q.x+' / span '+q.h+' / span '+q.w;}}}for(const c of wrap.querySelectorAll('.fb-cell')){const [y,x]=c.style.gridArea.split('/').map(Number);const n=projected.occupied.get(x+':'+y)?.length||0;c.classList.toggle('used',n>0);c.classList.toggle('collision',n>1);}};
          const clean=()=>{box.removeEventListener('pointermove',move);box.removeEventListener('pointerup',up);box.removeEventListener('pointercancel',cancel);box.removeEventListener('lostpointercapture',cancel);};const up=e=>{if(e.pointerId!==pointer)return;clean();if(moved)this.change(()=>{if(item._main)item.apply(next);else item.position=next;if(this.scope==='inner')this.selectedElement=item.id;else this.selectedButton=item.id;});else select(item.id);};const cancel=e=>{if(e.pointerId!==pointer)return;clean();this.render();};box.addEventListener('pointermove',move);box.addEventListener('pointerup',up);box.addEventListener('pointercancel',cancel);box.addEventListener('lostpointercapture',cancel);
        });
      }
      legend.textContent=this.t('occupied')+': '+l.occupied.size+' / '+(g.cols*g.rows)+' · '+this.t('overlap')+': '+l.collisions.length+' · '+this.t('outside')+': '+outside+' · '+this.t('unplaced')+': '+l.unplaced.length;legend.classList.toggle('fb-error',!!(l.collisions.length||outside||l.unplaced.length));
    };paint(items);this.refreshRasterVisibility();return wrap;
  },
  layoutPresetPanel(panel){
    const presets=node('div','fb-layout-presets');panel.append(presets);
    const label=node('label');label.textContent=this.t('layout_template');const select=node('select');select.setAttribute('aria-label',this.t('layout_template'));
    for(const kind of OUTER_PRESETS){const opt=node('option');opt.value=kind;opt.textContent=this.t(kind);select.append(opt);}
    const applied=layoutPresetName(this.config);select.value=this._pendingLayout||applied;label.append(select);presets.append(label);
    const hint=node('small');presets.append(hint);const stage=node('div','fb-layout-preview-stage');presets.append(stage);
    const controls=node('div','fb-row');presets.append(controls);let draft=null;
    const apply=this.action(controls,'apply_layout_template',()=>{if(!draft||!this._pendingLayout)return;const next=draft;this._pendingLayout=null;this.change(()=>{this.config=next;});},true);
    const cancel=this.action(controls,'cancel',()=>{this._pendingLayout=null;select.value=applied;sync();},true);
    const sync=()=>{
      draft=this._pendingLayout?layoutDraft(this.config,this._pendingLayout):null;const shown=draft||this.config;
      hint.textContent=this.t(this._pendingLayout?'layout_preview_pending':'layout_preview_current');
      stage.replaceChildren();this.layoutPreview=node('flexbutton-card','fb-layout-preview');this.layoutPreview.inert=true;stage.append(this.layoutPreview);
      this.layoutPreview.setConfig({...structuredClone(shown),editor_preview:true,responsive:false});
      if(this._hass)this.layoutPreview.hass=this._hass;
      apply.disabled=!draft||!this._pendingLayout;cancel.disabled=!this._pendingLayout;
    };
    select.addEventListener('change',()=>{this._pendingLayout=select.value;sync();});sync();
    const instructions=node('small');instructions.textContent=this.t('main_layout_hint');presets.append(instructions);
  },
  renderOuterLayout(root,panel,list,b,outerG){
if(this.scope==='outer')this.layoutPresetPanel(panel);
    if(this.scope==='outer'){if(this.config.outer_layout==='honeycomb'){this.field(panel,'honeycomb_columns',honeycombColumns(this.config),v=>this.change(()=>{this.config.honeycomb_columns=int(v,3,1,20);}),{type:'number',min:1,max:20});this.field(panel,'honeycomb_gap',this.config.honeycomb_gap??2,v=>this.change(()=>{this.config.honeycomb_gap=int(v,2,0,40);}),{type:'number',min:0,max:40});this.field(panel,'honeycomb_shape',this.config.honeycomb_shape||'hexagon',v=>this.change(()=>{this.config.honeycomb_shape=v;}),{options:['hexagon','rounded_hexagon','honeycomb_cell']});this.honeycombEditor(panel,list,b);}else{for(const [key,def,min,max] of [['gap',8,0,40],['row_height',64,24,240]])this.field(panel,key,this.config[key]??def,v=>this.change(()=>{this.config[key]=int(v,def,min,max);}),{type:'number',min,max});this.resizeGrid(panel,outerG,newG=>{this.config.buttons=resizeItems(list,outerG,newG);for(const b of [...this.config.buttons,...(this.config.templates||[])])if(b.alarms)b.alarms=resizeAlarmPositions(b.alarms,outerG,newG,'card');if(this.config.alarms)this.config.alarms=resizeAlarmPositions(this.config.alarms,outerG,newG,'card');this.config.grid=newG;});this.raster(panel,list,outerG,'rectangle',b?.id,id=>{this.selectedButton=id;this.render();});if(b)this.posFields(panel,b,outerG);}const globalAlarmSection=this.section(root,'global_alarms');this.alarmFields(globalAlarmSection,this.config,outerG,true);}
  }
});

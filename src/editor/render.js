/* FlexButtonEditor – render. */
installMethods(FlexButtonEditor, {
  render(){if(!this.config)return;this._editorScrollRestore?.abort();this.captureOpenSections();const viewState=this.captureEditorView();this._dynamicObserver?.disconnect();this._honeyObserver?.disconnect();this._layoutObserver?.disconnect();this._previewObserver?.disconnect();this._previewObserver=null;this._rasterMarkers=[];this.layoutPreview=null;this.preview=null;const previousRoot=this.shadowRoot.querySelector('.fb-panel');const root=node('div','editor fb-panel');if(!this._editorStyleNode){this._editorStyleNode=node('style');this._editorStyleNode.textContent=css+EDITOR_CSS;this.shadowRoot.append(this._editorStyleNode);}this.shadowRoot.append(root);root.addEventListener('pointerdown',e=>{this._lastEditorAnchor=e.composedPath().find(n=>n instanceof Element&&n.matches('input,select,textarea,button,[data-element-id],[data-button-id],ha-entity-picker,ha-area-picker,ha-icon-picker,ha-selector'))||null;},{capture:true});const header=node('div','fb-editor-heading'),title=node('strong');title.textContent='FlexButton';header.append(title);const hist=node('div','fb-history');header.append(hist);root.append(header);for(const [key,undo,stack,mdi] of [['undo',true,this.undoStack,'mdi:undo'],['redo',false,this.redoStack,'mdi:redo']]){const btn=this.action(hist,key,()=>this.history(undo),!stack.length);btn.setAttribute('aria-label',this.t(key));btn.title=this.t(key);const icon=node('ha-icon');icon.setAttribute('icon',mdi);btn.replaceChildren(icon);}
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
    this.renderAdvancedPanels(root,b,inner);this.installEditorContextMenu(root,b,inner);this.mountDynamicTargets(root,inner);
    const support=node('div','fb-support');const heart=node('ha-icon');heart.setAttribute('icon','mdi:heart-outline');support.append(heart);
    const copy=node('div','fb-support-copy'),heading=node('strong'),description=node('small');heading.textContent=this.t('support_heading');description.textContent=this.t('support_description');copy.append(heading,description);support.append(copy);
    const links=node('div','fb-support-links');for(const [key,url,mdi] of [['donate','https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4','mdi:coffee-outline'],['support_github','https://github.com/albummi/flexbutton-card','mdi:github']]){const a=node('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const i=node('ha-icon');i.setAttribute('icon',mdi);a.append(i,document.createTextNode(this.t(key)));links.append(a);}support.append(links);root.append(support);
    if(previousRoot){previousRoot.remove();}this._fullRenderCount=(this._fullRenderCount||0)+1;this._renderedViewContext=this.viewContext();this.restoreEditorView(viewState,root);
  }
});

installMethods(FlexButtonEditor,{
 renderAdvancedPanels(root,b,inner){
  if(!inner){this.profileFields(this.section(root,'responsive_profiles'));this.queryFields(this.section(root,'dynamic_buttons'),this.config,'dynamic_buttons');}
  else if(b){this.queryFields(this.section(root,'dynamic_elements'),b,'dynamic_elements');}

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
 queryFields(panel,owner,key){
  const hint=node('small');hint.textContent=this.t('dynamic_query_hint');panel.append(hint);
  this.recordFields(panel,owner,key,{id:'query',name:'',domain:['light'],sort:'alpha'},(row,q)=>{
   row.dataset.dynamicQuery=q.id;const set=(k,v)=>this.change(()=>{q[k]=v;});
   this.field(row,'name',q.name||'',v=>set('name',v));const filters=node('div','fb-dynamic-fields');row.append(filters);const heading=node('strong');heading.textContent=this.t('dynamic_filters');filters.append(heading);
   const h=this._hass||{},states=h.states||{},domains=[...new Set(Object.keys(states).map(id=>id.split('.')[0]))].sort();
   const multi=(key,values)=>{const label=node('label');label.textContent=this.t(key);const list=node('select');list.multiple=true;list.size=Math.min(5,Math.max(2,values.length));list.setAttribute('aria-label',this.t(key));const current=asList(q[key]);for(const [id,name] of [...new Map([...values,...current.map(x=>[x,x])])]){const opt=node('option');opt.value=id;opt.textContent=values.find(x=>x[0]===id)?.[1]||name;opt.selected=current.includes(id);list.append(opt);}list.addEventListener('change',()=>set(key,[...list.selectedOptions].map(x=>x.value)));label.append(list);filters.append(label);};
   multi('domain',domains.map(x=>[x,x]));multi('area',Object.entries(h.areas||{}).map(([id,a])=>[id,a.name||id]));const labels=new Set([...Object.values(h.entities||{}),...Object.values(h.devices||{})].flatMap(x=>x.labels||[]));multi('label',[...labels].map(id=>[id,h.labels?.[id]?.name||id]));multi('state',[...new Set(Object.entries(states).filter(([id])=>!asList(q.domain).length||asList(q.domain).includes(id.split('.')[0])).map(([,s])=>s.state))].sort().map(x=>[x,x]));
   this.field(filters,'exclude_unavailable',!!q.exclude_unavailable,v=>set('exclude_unavailable',v),{type:'checkbox'});
   const appearance=node('div','fb-dynamic-fields'),title=node('strong');title.textContent=this.t('dynamic_appearance');appearance.append(title);row.append(appearance);
   this.field(appearance,'sort',q.sort||'alpha',v=>set('sort',v),{options:['alpha','active','state','value']});this.field(appearance,'group_by',q.group_by||'none',v=>set('group_by',v),{options:['none','area','domain']});
   this.field(appearance,'type',q.template?.type||'sensor',v=>set('template',{...q.template,type:v}),{options:TYPES});this.field(appearance,'icon',q.template?.icon||'',v=>set('template',{...q.template,icon:v}));
   const matches=queryDynamicEntities(this._hass,q),count=node('strong');count.textContent=this.t('entities')+': '+matches.length;row.append(count);const results=node('details'),sum=node('summary');sum.textContent=this.t('dynamic_results');results.append(sum);for(const x of matches.slice(0,100)){const line=node('div','fb-dynamic-result');line.textContent=x.name+' · '+x.s.state;results.append(line);}row.append(results);
   if(this._dynamicFocus===q.id){row.open=true;requestAnimationFrame(()=>{if(row.isConnected){row.closest('details[data-section]')?.setAttribute('open','');row.scrollIntoView({block:'nearest'});} });this._dynamicFocus=null;}
  });
 },
 variantFields(panel,b){
  this.recordFields(panel,b,'state_layouts',{entity:b.entity||'',state:'on',priority:0},(row,v)=>{
   const set=(k,x)=>this.change(()=>{v[k]=x;});this.field(row,'entity',v.entity||'',x=>set('entity',x));this.field(row,'state',Array.isArray(v.state)?v.state.join(', '):v.state||'',x=>set('state',x.split(',').map(s=>s.trim()).filter(Boolean)));this.field(row,'priority',v.priority||0,x=>set('priority',x),{type:'number'});for(const k of ['name','icon'])this.field(row,k,v[k]??b[k]??'',x=>set(k,x));this.action(row,'copy_elements',()=>set('elements',structuredClone(b.elements||[])));this.variantElementFields(row,v,b);this.actionFields(row,v);
  });
 },
 variantElementFields(row,owner,b){
  if(!owner.elements){this.action(row,'add',()=>this.change(()=>{owner.elements=[];}));return;}
  this.recordFields(row,owner,'elements',{id:'element',type:'text',position:{mode:'auto',w:5,h:2}},(sub,element)=>{const set=(k,v)=>this.change(()=>{element[k]=v;});this.field(sub,'type',element.type||'text',v=>set('type',v),{options:TYPES});for(const k of ['name','entity','text','icon','color','background'])this.field(sub,k,element[k]||'',v=>set(k,v));for(const k of ['x','y','w','h'])this.field(sub,k,element.position?.[k]||1,v=>set('position',{...element.position,[k]:v,mode:'fixed'}),{type:'number',min:1});this.actionFields(sub,element);});
 }
});

installMethods(FlexButtonEditor,{
 installEditorContextMenu(root,b,inner){
  const show=target=>{const id=target.dataset.buttonId||target.dataset.elementId,items=inner?b?.elements:this.config.buttons,item=items?.find(x=>x.id===id);if(!item)return;
   this.closeEditorContext();const menu=node('div','fb-context-menu');menu.setAttribute('role','menu');menu.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);width:min(90vw,420px);display:flex;flex-wrap:wrap;gap:8px;padding:12px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:12px;z-index:10000';root.append(menu);this._contextMenu=menu;const close=node('button','fb-context-close');close.type='button';close.textContent='×';close.setAttribute('aria-label',this.t('cancel'));close.addEventListener('click',()=>this.closeEditorContext());menu.append(close);
   const action=(key,fn)=>this.action(menu,key,()=>{this.closeEditorContext();fn();});
   action('copy',()=>{this._editorClipboard=structuredClone(item);});
   action('paste',()=>{if(!this._editorClipboard)return;this.change(()=>{if(inner&&items.length<50)items.push({...structuredClone(this._editorClipboard),id:stableId(items,'element'),position:{mode:'auto',w:5,h:2}});else if(!inner)items.push(duplicateButton(this._editorClipboard,items,this.config.templates));});});
   action('copy_style',()=>{this._editorStyle=Object.fromEntries(['design','color','background','radius','font_size','bold','shape','scaling'].filter(k=>item[k]!==undefined).map(k=>[k,structuredClone(item[k])]));});
   action('paste_style',()=>{if(this._editorStyle)this.change(()=>Object.assign(item,structuredClone(this._editorStyle)));});
   action('duplicate',()=>this.change(()=>{if(inner&&items.length<50)items.push({...structuredClone(item),id:stableId(items,'element'),position:{...item.position,mode:'auto'}});else if(!inner)items.push(duplicateButton(item,items,this.config.templates));}));
   action('reset_selected_position',()=>this.change(()=>{if(inner)item.position={...item.position,mode:'auto'};else{resetOuterOverrides(item);item.position={mode:'auto',w:1,h:1};}}));
   action('delete',()=>{if(!window.confirm(this.t('delete')))return;this.change(()=>{if(inner)b.elements=items.filter(x=>x.id!==id);else if(items.length>1)this.config.buttons=items.filter(x=>x.id!==id);});});action('cancel',()=>{});
  };
  const target=ev=>ev.composedPath().find(n=>n instanceof Element&&n.matches('[data-button-id],[data-element-id]')&&(n.dataset.buttonId||n.dataset.elementId));
  let timer=null,origin=null,held=false,pointer=null;
  const stop=()=>{clearTimeout(timer);timer=null;};
  root.addEventListener('contextmenu',ev=>{const t=target(ev);if(t){ev.preventDefault();ev.stopImmediatePropagation();stop();held=true;show(t);if(pointer===null)this.scheduleContextClose();}},true);
  root.addEventListener('pointerdown',ev=>{if(ev.composedPath().some(n=>n instanceof Element&&n.classList.contains('fb-context-menu'))){clearTimeout(this._contextCloseTimer);return;}this.closeEditorContext();held=false;stop();const t=target(ev);if(!t||ev.pointerType!=='touch')return;origin=[ev.clientX,ev.clientY];pointer=ev.pointerId;timer=setTimeout(()=>{if(t.isConnected){held=true;show(t);}timer=null;},550);ev.stopImmediatePropagation();},{capture:true});
  root.addEventListener('pointermove',ev=>{if(origin&&Math.hypot(ev.clientX-origin[0],ev.clientY-origin[1])>10)stop();if(held&&ev.pointerId===pointer){ev.stopImmediatePropagation();ev.preventDefault();}},{capture:true});
  const release=ev=>{stop();if(ev.pointerId===pointer){pointer=null;if(held){ev.preventDefault();ev.stopImmediatePropagation();this.scheduleContextClose();}}};root.addEventListener('pointerup',release,true);root.addEventListener('pointercancel',release,true);
  root.addEventListener('click',ev=>{if(held&&target(ev)){held=false;ev.preventDefault();ev.stopImmediatePropagation();}},true);
  root.addEventListener('keydown',ev=>{if(ev.key==='Escape')this.closeEditorContext();});
 },
 closeEditorContext(){clearTimeout(this._contextCloseTimer);this._contextMenu?.remove();this._contextMenu=null;},
 scheduleContextClose(){clearTimeout(this._contextCloseTimer);const menu=this._contextMenu;if(menu)this._contextCloseTimer=setTimeout(()=>{if(this._contextMenu===menu)this.closeEditorContext();},4000);},
 mountDynamicTargets(root,inner){
  if(inner)return;const stage=root.querySelector('.fb-unified-layout');if(!stage)return;const live=this.layoutPreview;if(!live)return;const layer=node('div','fb-dynamic-target-layer');stage.append(layer);let last=null;
  const sync=()=>{if(!stage.isConnected)return;const base=stage.getBoundingClientRect();const views=(live.views||[]).filter(v=>v.b.id.startsWith('dynamic:')&&!v.tile.hidden);const key=JSON.stringify(views.map(v=>{const r=v.tile.getBoundingClientRect();return [v.b.id,r.left-base.left,r.top-base.top,r.width,r.height];}));if(layer._key===key)return;layer._key=key;layer.replaceChildren();for(const v of views){const r=v.tile.getBoundingClientRect(),button=node('button','fb-dynamic-target');button.type='button';button.title=this.t('dynamic_edit_hint');button.setAttribute('aria-label',v.b.name||v.b.entity);button.dataset.dynamicId=v.b.id;Object.assign(button.style,{left:r.left-base.left+'px',top:r.top-base.top+'px',width:r.width+'px',height:r.height+'px'});const label=node('span');label.textContent='↻';button.append(label);button.addEventListener('click',()=>{const now=performance.now();if(last?.id===v.b.id&&now-last.at<500){last=null;this.openDynamicQuery(v.b.id);}else{last={id:v.b.id,at:now};button.classList.add('selected');}});button.addEventListener('dblclick',e=>{e.preventDefault();this.openDynamicQuery(v.b.id);});layer.append(button);}};
  requestAnimationFrame(sync);if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>requestAnimationFrame(sync));observer.observe(stage);this._dynamicObserver?.disconnect();this._dynamicObserver=observer;}
 },
 openDynamicQuery(id){const q=(this.config.dynamic_buttons||[]).find(q=>id.startsWith('dynamic:'+q.id+':'));if(!q)return;this._dynamicFocus=q.id;this._opened.add('dynamic_buttons');this.render();}

});

installMethods(FlexButtonEditor,{
 refreshEditorChange(before){
  const root=this.shadowRoot.querySelector('.fb-panel'),anchor=this._editorAnchor;
  if(!root||!anchor||!root.contains(anchor)||this._renderedViewContext!==this.viewContext())return false;
  // Only scalar presentation changes leave the existing field schema and
  // its event closures valid. Structural edits use the full safe renderer.
  const allowed=new Set(['color','background','font_size','font_weight','bold','icon_size','text_shadow','opacity','radius','border','text','name','icon','align','graph_color','frame_color','frame_width','frame_duration','frame_length','frame_glow','frame_animated','page_interval','page_indicator','page_navigation','decimals','dialog_timeout','low_performance_mode']);
  const changes=[];const diff=(a,b,path=[])=>{if(a===b)return true;if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){const keys=new Set([...Object.keys(a),...Object.keys(b)]);for(const k of keys)if(!diff(a[k],b[k],[...path,k]))return false;return true;}if(!allowed.has(path.at(-1))||a&&typeof a==='object'||b&&typeof b==='object')return false;changes.push(path);return true;};
  if(!diff(before,this.config)||!changes.length)return false;
  // Retain forms only when the mutation is confined to the currently
  // selected element; other controls may display inherited values.
  const buttonIndex=this.config.buttons.findIndex(b=>b.id===this.selectedButton),button=this.config.buttons[buttonIndex],elementIndex=button?.elements?.findIndex(e=>e.id===this.selectedElement);
  if(this.scope!=='inner'||elementIndex==null||elementIndex<0||!this.preview||!changes.every(p=>p[0]==='buttons'&&Number(p[1])===buttonIndex&&p[2]==='elements'&&Number(p[3])===elementIndex&&p.length===5&&['color','font_size','icon_size','text_shadow','bold','text','align','graph_color'].includes(p[4])))return false;
  const cfg=structuredClone(this.preview._sourceConfig||this.preview.config),target=cfg.buttons.find(b=>b.id===button.id);if(!target)return false;
  const element=target.elements?.find(e=>e.id===this.selectedElement);if(!element)return false;
  Object.assign(element,structuredClone(button.elements[elementIndex]));this.preview.setConfig(cfg);if(this._hass)this.preview.hass=this._hass;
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

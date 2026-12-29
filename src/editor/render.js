/* FlexButtonEditor – render. */
installMethods(FlexButtonEditor, {
  render(){if(!this.config)return;this._editorScrollRestore?.abort();this.captureOpenSections();const viewState=this.captureEditorView();this._honeyObserver?.disconnect();this._layoutObserver?.disconnect();this._previewObserver?.disconnect();this._previewObserver=null;this._rasterMarkers=[];this.layoutPreview=null;this.preview=null;this.shadowRoot.replaceChildren();const st=node('style');st.textContent=css+EDITOR_CSS;const root=node('div','editor fb-panel');this.shadowRoot.append(st,root);root.addEventListener('pointerdown',e=>{this._lastEditorAnchor=e.composedPath().find(n=>n instanceof Element&&n.matches('input,select,textarea,button,[data-element-id],[data-button-id],ha-entity-picker,ha-area-picker,ha-icon-picker,ha-selector'))||null;},{capture:true});const header=node('div','fb-editor-heading'),title=node('strong');title.textContent='FlexButton';header.append(title);const hist=node('div','fb-history');header.append(hist);root.append(header);for(const [key,undo,stack,mdi] of [['undo',true,this.undoStack,'mdi:undo'],['redo',false,this.redoStack,'mdi:redo']]){const btn=this.action(hist,key,()=>this.history(undo),!stack.length);btn.setAttribute('aria-label',this.t(key));btn.title=this.t(key);const icon=node('ha-icon');icon.setAttribute('icon',mdi);btn.replaceChildren(icon);}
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
    this.renderAdvancedPanels(root,b,inner);
    const support=node('div','fb-support');const heart=node('ha-icon');heart.setAttribute('icon','mdi:heart-outline');support.append(heart);
    const copy=node('div','fb-support-copy'),heading=node('strong'),description=node('small');heading.textContent=this.t('support_heading');description.textContent=this.t('support_description');copy.append(heading,description);support.append(copy);
    const links=node('div','fb-support-links');for(const [key,url,mdi] of [['donate','https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4','mdi:coffee-outline'],['support_github','https://github.com/albummi/flexbutton-card','mdi:github']]){const a=node('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const i=node('ha-icon');i.setAttribute('icon',mdi);a.append(i,document.createTextNode(this.t(key)));links.append(a);}support.append(links);root.append(support);
    this._renderedViewContext=this.viewContext();this.restoreEditorView(viewState,root);
  }
});

installMethods(FlexButtonEditor,{
 renderAdvancedPanels(root,b,inner){
  const editJSON=(panel,key,owner)=>{const label=node('label');label.textContent=this.t(key);const input=node('textarea');input.rows=5;input.value=JSON.stringify(owner[key]||[],null,2);label.append(input);panel.append(label);this.action(panel,'apply',()=>{try{const v=JSON.parse(input.value);if(!Array.isArray(v))throw Error();this.change(()=>{owner[key]=v;});}catch(_){input.setCustomValidity(this.t('invalid_import'));input.reportValidity();}});input.addEventListener('input',()=>input.setCustomValidity(''));};
  if(!inner){const p=this.section(root,'responsive_profiles');editJSON(p,'responsive_profiles',this.config);const q=this.section(root,'dynamic_buttons');editJSON(q,'dynamic_buttons',this.config);}
  else if(b){const p=this.section(root,'state_layouts');editJSON(p,'state_layouts',b);const q=this.section(root,'dynamic_elements');editJSON(q,'dynamic_elements',b);}
  const batch=this.section(root,'batch_tools');this.batchTools(batch,b,inner);
  const panel=this.section(root,'diagnostics');const cfg=this.config,card=this.layoutPreview||this.preview;const show=()=>{const values=node('div');const data={build:customElements.get('flexbutton-card')?.flexbuttonBuild||'—',buttons:cfg.buttons.length,elements:cfg.buttons.reduce((n,x)=>n+(x.elements||[]).length,0),entities:card?.watch?.length??0,render_time:card?._lastRenderMs==null?'—':card._lastRenderMs.toFixed(2)+' ms',collisions:(card?.views||[]).reduce((sum,v)=>sum+(layout(v.b.elements||[],v.ig).collisions?.length||0),0),unavailable:(card?.watch||[]).filter(id=>!validState(this._hass?.states?.[id])).join(', ')||'—'};for(const [k,v] of Object.entries(data)){const row=node('div');row.textContent=this.t(k)+': '+v;values.append(row);}panel.querySelector('.fb-diagnostic-values')?.remove();values.className='fb-diagnostic-values';panel.append(values);};this.action(panel,'refresh',show);if(panel.open)show();panel.addEventListener('toggle',()=>{if(panel.open)show();});
 }
});

installMethods(FlexButtonEditor,{
 batchTools(panel,b,inner){
  const items=inner?(b?.elements||[]):this.config.buttons,selected=this._batchSelected||(this._batchSelected=new Set());const wrap=node('div');panel.append(wrap);
  for(const item of items){const label=node('label'),check=node('input');check.type='checkbox';check.checked=selected.has(item.id);check.addEventListener('change',()=>check.checked?selected.add(item.id):selected.delete(item.id));label.append(check,document.createTextNode(item.name||item.id));wrap.append(label);}
  const chosen=()=>items.filter(x=>selected.has(x.id));
  const mutate=fn=>this.change(()=>{const a=chosen();if(a.length)fn(a);});
  for(const [key,axis,delta] of [['move_left','x',-1],['move_right','x',1],['move_up','y',-1],['move_down','y',1]])this.action(panel,key,()=>mutate(a=>{for(const x of a)x.position={...x.position,mode:'fixed',[axis]:Math.max(1,(Number(x.position?.[axis])||1)+delta)};}));
  this.action(panel,'same_size',()=>mutate(a=>{const p=a[0].position||{};for(const x of a)x.position={...x.position,w:p.w||1,h:p.h||1};}));
  for(const [key,axis] of [['align_horizontal','y'],['align_vertical','x']])this.action(panel,key,()=>mutate(a=>{const value=Number(a[0].position?.[axis])||1;for(const x of a)x.position={...x.position,mode:'fixed',[axis]:value};}));
  for(const [key,axis,size] of [['distribute_horizontal','x','w'],['distribute_vertical','y','h']])this.action(panel,key,()=>mutate(a=>{if(a.length<3)return;const ordered=[...a].sort((x,y)=>(Number(x.position?.[axis])||1)-(Number(y.position?.[axis])||1)),first=Number(ordered[0].position?.[axis])||1,last=Number(ordered.at(-1).position?.[axis])||1,total=ordered.slice(0,-1).reduce((n,x)=>n+(Number(x.position?.[size])||1),0),gap=Math.max(0,(last-first-total)/(ordered.length-1));let pos=first;for(const x of ordered){x.position={...x.position,mode:'fixed',[axis]:Math.round(pos)};pos+=(Number(x.position[size])||1)+gap;}}));
  this.action(panel,'copy_style',()=>mutate(a=>{const first=a[0];for(const x of a.slice(1))for(const k of ['design','color','background','radius','font_size','bold','shape','scaling'])if(first[k]!==undefined)x[k]=structuredClone(first[k]);}));
  this.action(panel,'duplicate',()=>mutate(a=>{for(const x of a){if(!inner)items.push(duplicateButton(x,items,this.config.templates));else if(items.length<50)items.push({...structuredClone(x),id:stableId(items,'element'),position:{...x.position,mode:'auto'}});}}));
  this.action(panel,'delete',()=>{if(!selected.size||!window.confirm(this.t('delete')))return;mutate(a=>{const ids=new Set(a.map(x=>x.id));if(inner)b.elements=items.filter(x=>!ids.has(x.id));else if(items.length>ids.size)this.config.buttons=items.filter(x=>!ids.has(x.id));});});
 }
});

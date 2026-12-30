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

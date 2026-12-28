/* FlexButtonEditor – fields. */
installMethods(FlexButtonEditor, {
  action(parent,key,fn,disabled=false){const e=node('button');e.dataset.editorKey='action:'+key;e.type='button';e.textContent=this.t(key);e.disabled=disabled;e.addEventListener('click',ev=>this.withEditorAnchor(e,()=>fn(ev)));parent.append(e);return e;},
  field(parent,key,value,fn,opts={}){
    const l=node('label');l.dataset.editorKey='field:'+key;l.textContent=this.t(key);const nativeType=!opts.options&&!opts.type?(['entity','value_entity','text_entity','background_entity','main_entity','light_entity','action_entity'].includes(key)?'ha-entity-picker':key==='area'?'ha-area-picker':key==='icon'?'ha-icon-picker':null):null;const native=nativeType&&customElements.get(nativeType);const e=node(native?nativeType:opts.options?'select':'input');e.setAttribute('aria-label',this.t(key));if(native){e.hass=this._hass;e.value=value??'';e.label=this.t(key);e.addEventListener('value-changed',ev=>{ev.stopPropagation();this.withEditorAnchor(e,()=>fn(ev.detail?.value??''));});l.append(e);parent.append(l);return e;}if(opts.options){for(const v of opts.options){const o=node('option');o.value=v;o.textContent=this.t(v);e.append(o);}}else{e.type=opts.type||'text';if(opts.min!==undefined)e.min=opts.min;if(opts.max!==undefined)e.max=opts.max;if(opts.type==='number'&&opts.max===1)e.step='0.05';}
    if(e.type==='checkbox')e.checked=!!value;else e.value=value??'';
    e.addEventListener('change',()=>this.withEditorAnchor(e,()=>fn(e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value)));l.append(e);parent.append(l);return e;
  },
  multiField(parent,key,values,fn){if(customElements.get('ha-selector')&&this._hass){const l=node('label');l.dataset.editorKey='field:'+key;l.textContent=this.t(key);const e=node('ha-selector');e.hass=this._hass;e.selector={entity:{multiple:true}};e.value=values;e.addEventListener('value-changed',ev=>{ev.stopPropagation();this.withEditorAnchor(e,()=>fn(asList(ev.detail?.value)));});l.append(e);parent.append(l);}else this.field(parent,key,values.join(', '),v=>fn(v.split(',').map(s=>s.trim()).filter(Boolean)));},
  section(root,key){const d=node('details');d.dataset.section=key;d.open=this._opened.has(key);const s=node('summary');s.textContent=this.t(key);d.append(s);d.addEventListener('toggle',()=>{if(!d.isConnected)return;if(d.open)this._opened.add(key);else this._opened.delete(key);});root.append(d);return d;},
  posFields(parent,item,g,commit=fn=>this.change(fn),resize=null){
    const p=rect(item.position,g),row=node('div','fb-fields');parent.append(row);
    this.field(row,'position_mode',item.position?.mode||'fixed',v=>commit(()=>{item.position={...p,...(v==='auto'?{mode:'auto'}:{})};}),{options:['fixed','auto']});
    for(const k of ['x','y','w','h'])this.field(row,k,p[k],v=>{if(resize&&['w','h'].includes(k)){resize({...p,[k]:v});return;}commit(()=>{item.position={...rect({...p,[k]:v},g),...(item.position?.mode==='auto'?{mode:'auto'}:{})};});},{type:'number',min:1,max:k==='x'||k==='w'?g.cols:k==='h'&&resize?20:g.rows});
    if(this.scope==='inner')for(const axis of ['x','y','both'])this.action(row,'center_'+axis,()=>commit(()=>{item.position=centerRect(p,g,axis);}));if(this.scope==='inner')this.field(row,'layer',item.z??1,v=>commit(()=>{item.z=int(v,1,-100,100);}),{type:'number',min:-100,max:100});
  },
  resizeGrid(parent,g,fn,commit=cb=>this.change(cb)){const row=node('div','fb-fields');parent.append(row);for(const k of ['cols','rows'])this.field(row,k,g[k],v=>commit(()=>fn(grid({...g,[k]:v}))),{type:'number',min:1,max:20});}
});

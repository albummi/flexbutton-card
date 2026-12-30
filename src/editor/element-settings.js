/* FlexButtonEditor – element-settings. */
installMethods(FlexButtonEditor, {
  renderElementSettings(selectedRow,item,effective){
        const edit=this.section(selectedRow,'element_settings');edit.open=true;edit.classList.add('fb-context-editor');const type=item.type;
        const staticType=['name','text','line','spacer'].includes(type),control=LIGHT_CONTROL_TYPES.includes(type),graph=['progress','ring'].includes(type),image=type==='image',line=type==='line',spacer=type==='spacer',textual=!control&&!image&&!line&&!spacer,entityBased=!staticType,counts=['window','door','openings','lock','switch','power','presence','battery','offline'].includes(type),numericType=['sensor','temperature','humidity','co2','light','brightness','cover','progress','ring'].includes(type);
        const title=node('div','fb-element-title');const ic=node('ha-icon');ic.setAttribute('icon',item.icon||DEFAULT_ICONS[type]||'mdi:pencil');title.append(ic);const label=node('strong');label.textContent=item.name||this.t(type);title.append(label);edit.append(title);
        const group=(key,hint,open=false)=>{const d=node('details','fb-element-group');d.dataset.elementGroup=key;const s=node('summary');s.textContent=this.t(key);const small=node('small');small.textContent=this.t(hint);s.append(small);d.append(s);d.open=open||!!this._elementGroups?.has(item.id+':'+key);d.addEventListener('toggle',()=>{if(!d.isConnected)return;if(!this._elementGroups)this._elementGroups=new Set();const k=item.id+':'+key;if(d.open)this._elementGroups.add(k);else this._elementGroups.delete(k);});edit.append(d);return d;};
        const field=(p,k,def='',opts={},prop=k)=>this.field(p,k,item[prop]??def,v=>this.change(()=>{item[prop]=v;}),opts);
        const general=group('general','element_general_hint',true);
        if(!spacer)field(general,'name');
        const source=item.source||(item.entity||item.entities?.length?'manual':'auto');
        if(entityBased){const ownArea=source==='auto'&&item.area!==undefined&&item.area!==null;const buttonLightOverride=type==='power'&&(!!effective.light_entity||asList(effective.light_entities).length>0);this.field(general,'source',ownArea?'auto_other_area':source,v=>this.change(()=>{item.source=v==='manual'?'manual':'auto';if(v==='auto')delete item.area;if(v==='auto_other_area'&&item.area==null)item.area=effective.area||'';}),{options:buttonLightOverride&&!ownArea?['auto','manual']:['auto','auto_other_area','manual']});if(source==='manual'){
          // One selection list replaces the duplicate single-entity and multi-entity inputs.
          this.multiField(general,'entities',[...new Set([...asList(item.entity),...asList(item.entities)])],v=>this.change(()=>{item.entities=v;delete item.entity;}));
        }else if(ownArea&&!buttonLightOverride){field(general,'area');}else{const hint=node('small');hint.textContent=this.t(buttonLightOverride?'button_light_override_hint':'auto_room_hint');general.append(hint);}}
        if(type==='icon'&&source==='auto'){this.field(general,'auto_domain',asList(item.auto_domain).join(', '),v=>this.change(()=>{item.auto_domain=v.split(',').map(x=>x.trim()).filter(Boolean);}));this.field(general,'auto_device_class',asList(item.auto_device_class).join(', '),v=>this.change(()=>{item.auto_device_class=v.split(',').map(x=>x.trim()).filter(Boolean);}));const hint=node('small');hint.textContent=this.t('auto_icon_hint');general.append(hint);const matches=node('small');matches.textContent=this.t('entities')+': '+(this._hass?entitiesFor(this._hass,effective,item).length:0);general.append(matches);}
        if(type==='text'||type==='name'||type==='icon'){field(general,'text');const hint=node('small');hint.textContent=this.t('entity_text_hint');general.append(hint);}
        if(['dial','vertical_slider','sparkline','countdown','aggregate'].includes(type)){for(const k of ['min','max','step'])field(general,k,k==='min'?0:k==='max'?100:1,{type:'number'});if(type==='sparkline'){field(general,'history_hours',24,{type:'number',min:1,max:168});field(general,'fill',false,{type:'checkbox'});field(general,'show_min_max',false,{type:'checkbox'});this.recordFields(general,item,'thresholds',{value:0,color:'#e9a23b'},(row,t)=>{this.field(row,'value',t.value,v=>this.change(()=>{t.value=v;}),{type:'number'});this.field(row,'color',t.color,v=>this.change(()=>{t.color=v;}));});}if(type==='aggregate')field(general,'aggregate','average',{options:['sum','average','min','max','count']});}
        if(image)field(general,'image_url','',{},'image');
        if(textual&&!graph&&type!=='name'&&type!=='text'){
          field(general,'display','both',{options:['both','both_plain','icon','text','text_plain']});
          if(item.display!=='icon'){
            const modes=[...(numericType?['average']:[]),'value',...(counts?['count','active_count','inactive_count']:[]),'name','custom','other_entity',...(type==='vacuum'?['battery','fan']:[])];
            if(item.text_mode&&!modes.includes(item.text_mode))modes.push(item.text_mode);
            field(general,'text_mode',item.text_mode||(counts?'count':numericType?'average':'value'),{options:modes});
            if(item.text_mode==='custom'&&type!=='icon')field(general,'text');
            if(item.text_mode==='other_entity')field(general,'text_entity');
          }
        }
        

        if(type==='battery')field(general,'battery_limit',10,{type:'number',min:0,max:100},'limit');
        if(graph){for(const k of ['min','max'])field(general,k,k==='min'?0:100,{type:'number'});field(general,'show_value',true,{type:'checkbox'});}
        if(!spacer){
          const design=group('design','element_design_hint');
          if(textual&&!graph&&type!=='power'&&item.display!=='text'&&item.display!=='text_plain'){field(design,'icon');if(entityBased)field(design,'icon_from_entity',false,{type:'checkbox'});}
          if(!image)field(design,'color');
          if(textual){field(design,'align','center',{options:['flex-start','center','flex-end']});const typography=node('div','fb-typography');design.append(typography);field(typography,'font_size',12,{type:'number',min:8,max:90});this.field(typography,'bold',item.bold??Number(item.font_weight)>=600,v=>this.change(()=>{item.bold=v;delete item.font_weight;}),{type:'checkbox'});}
          field(design,'background');if(item.background||item.radius)field(design,'element_radius',0,{type:'number',min:0,max:100},'radius');if(textual&&!['text','text_plain'].includes(item.display))field(design,'icon_size',20,{type:'number',min:8,max:90});field(design,'animation','none',{options:['none','pulse','blink','spin','transition']});
          if(line||type==='progress')field(design,'direction',line?'horizontal':'forward',{options:line?['horizontal','vertical']:['forward','reverse']});
          if(line||type==='ring')field(design,'thickness',line?1:12,{type:'number',min:1,max:line?20:45});
          if(graph)field(design,'graph_color');
          if(image){field(design,'fit','contain',{options:['contain','cover','fill']});field(design,'opacity',1,{type:'number',min:0,max:1});}
        }
        if(!spacer&&!control&&!line){const actions=group('actions','element_actions_hint');if(type!=='power')this.actionFields(actions,item,effective);if(type==='power'){field(actions,'confirm_mode',item.confirm?'dialog':'none',{options:['none','dialog','code','hold','slide']});if(item.confirm_mode==='code')field(actions,'confirm_code');if(item.confirm_mode==='hold')field(actions,'confirm_seconds',3,{type:'number',min:1,max:30});}}
        if(!spacer){const sub=group('submenu','element_submenu_hint');if(entityBased){field(sub,'groups_expanded',false,{type:'checkbox'});field(sub,'sort','manual',{options:['manual','alpha','state','recent','level']});this.field(sub,'override_dialog_timeout',item.dialog_timeout!==undefined&&item.dialog_timeout!==null,v=>this.change(()=>{if(v)item.dialog_timeout=effective.dialog_timeout??this.config.dialog_timeout??0;else delete item.dialog_timeout;}),{type:'checkbox'});if(item.dialog_timeout!==undefined&&item.dialog_timeout!==null)field(sub,'dialog_timeout',0,{type:'number',min:0,max:300});if(['light',...LIGHT_CONTROL_TYPES].includes(type))for(const t of LIGHT_CONTROL_TYPES)field(sub,'show_'+t,true,{type:'checkbox'});}this.submenuFields(sub,item);}
        if(!spacer){const rules=group('rules','element_rules_hint');this.visibilityFields(rules,item);this.ruleFields(rules,item,true);}
        if(!spacer){
          const advanced=group('advanced','element_advanced_hint');field(advanced,'min_viewport_width',0,{type:'number',min:0,max:10000});
          if(entityBased){if(source==='auto')this.multiField(advanced,'include',asList(item.include),v=>this.change(()=>{item.include=v;}));if(source==='auto'||asList(item.exclude).length)this.multiField(advanced,'exclude',asList(item.exclude),v=>this.change(()=>{item.exclude=v;}));}
          if((textual||graph)&&(!item.text_mode||['value','average','name'].includes(item.text_mode))&&item.display!=='icon'){if(item.text_mode!=='name'){field(advanced,'attribute');field(advanced,'unit');}const candidates=this._hass?entitiesFor(this._hass,effective,item):[];const inherited=item.entity||asList(item.entities)[0]||(candidates.length===1?candidates[0]:'');this.field(advanced,'value_entity',item.value_entity||inherited,v=>this.change(()=>{if(!v||v===inherited)delete item.value_entity;else item.value_entity=v;}),{options:['',...new Set([...asList(inherited),...candidates,...asList(item.value_entity)])]});}
        }
  }
});

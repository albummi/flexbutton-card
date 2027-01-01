/* FlexButtonEditor – button-settings. */
installMethods(FlexButtonEditor, {
  designFields(parent,owner,base={}){
    const d={...base,...owner.design},row=node('div','fb-design-fields');parent.append(row);
    const set=(key,v)=>this.change(()=>{owner.design={...owner.design,[key]:v};});
    this.field(row,'design_style',d.style||'default',v=>set('style',v),{options:DESIGN_STYLES});
    this.field(row,'design_theme',d.theme||'default',v=>set('theme',v),{options:DESIGN_THEMES});
    if(d.style==='glass')this.field(row,'design_blur',d.blur??12,v=>set('blur',int(v,12,0,30)),{type:'number',min:0,max:30});
    if(['shadow','accent'].includes(d.style))this.field(row,'design_shadow',d.shadow??10,v=>set('shadow',int(v,10,0,30)),{type:'number',min:0,max:30});
    if(d.style==='gradient'){this.field(row,'gradient_start',d.start||'#7851b8',v=>set('start',v));this.field(row,'gradient_end',d.end||'#2167a9',v=>set('end',v));this.field(row,'gradient_angle',d.angle??135,v=>set('angle',int(v,135,0,360)),{type:'number',min:0,max:360});}
    if(d.style==='accent'||d.style==='glass')this.field(row,'design_accent',d.accent||'',v=>set('accent',v));
  },
  renderCardSettings(root){
const global=this.section(root,'card_settings');if(!compactEnabled(this.config))this.field(global,'responsive',!!this.config.responsive,v=>this.change(()=>{this.config.responsive=v;}),{type:'checkbox'});this.field(global,'hide_mode',this.config.hide_mode||'preserve',v=>this.change(()=>{this.config.hide_mode=v;}),{options:['preserve','reflow']});if(!compactEnabled(this.config)&&this.config.responsive)this.field(global,'min_column_width',this.config.min_column_width||110,v=>this.change(()=>{this.config.min_column_width=int(v,110,40,400);}),{type:'number',min:40,max:400});this.field(global,'decimals',this.config.decimals??1,v=>this.change(()=>{this.config.decimals=int(v,1,0,6);}),{type:'number',min:0,max:6});this.field(global,'background',this.config.background||'',v=>this.change(()=>{this.config.background=v;}));this.field(global,'default_scaling',this.config.scaling||'proportional',v=>this.change(()=>{this.config.scaling=v;}),{options:['proportional','fixed']});this.field(global,'dialog_timeout',this.config.dialog_timeout??0,v=>this.change(()=>{this.config.dialog_timeout=v;}),{type:'number',min:0,max:300});this.resizeGrid(global,grid(this.config.inner_grid),newG=>{const old=grid(this.config.inner_grid);for(const b of [...this.config.buttons,...(this.config.templates||[])])if(!b.grid){if(b.elements)b.elements=resizeItems(b.elements,old,newG);if(b.alarms)b.alarms=resizeAlarmPositions(b.alarms,old,newG,'button');if(b.main?.position)b.main.position=resizeRect(rect(b.main.position,old),old,newG);}this.config.inner_grid=newG;});
    const feedback=this.section(global,'haptic_feedback');const h=this.config.haptic_feedback||{};const set=(key,v)=>this.change(()=>{this.config.haptic_feedback={...this.config.haptic_feedback,[key]:v};});this.field(feedback,'enabled',!!h.enabled,v=>set('enabled',v),{type:'checkbox'});if(h.enabled){this.field(feedback,'haptic_intensity',h.intensity||'light',v=>set('intensity',v),{options:['light','medium','strong']});for(const key of ['tap','double_tap','hold','control'])this.field(feedback,key,h[key]!==false,v=>set(key,v),{type:'checkbox'});}
    const perf=this.section(global,'performance');this.field(perf,'low_performance_mode',this.config.low_performance_mode===true,v=>this.change(()=>{this.config.low_performance_mode=v;}),{type:'checkbox'});
    const styling=this.section(global,'design_presets');this.designFields(styling,this.config);this.field(styling,'dialog_inherit_design',this.config.dialog_inherit_design!==false,v=>this.change(()=>{this.config.dialog_inherit_design=v;}),{type:'checkbox'});const sample=node('div','fb-dialog-preview');sample.style.cssText='padding:12px;border:1px solid var(--divider-color,#8886);border-radius:16px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222)';sample.inert=true;const title=node('strong');title.textContent=this.t('card_popup')+'  ×';const line=node('p');line.textContent=this.t('light')+' · '+this.t('brightness');const slider=node('input');slider.type='range';slider.value='65';slider.disabled=true;sample.append(title,line,slider);applyDialogDesign(sample,this.config);styling.append(sample);return global;
  },
  renderSelectedButton(root,b,panel,global){
const effective=resolveButton(b,this.config.templates);
      const general=this.section(root,'general');for(const k of ['name','icon','area'])this.field(general,k,effective[k],v=>this.change(()=>{b[k]=v;}));
      this.renderPageManager(root,b,effective);
      const lights=this.section(root,'light_settings');
      const configured=effective.light_entity?asList(effective.light_entity):asList(effective.light_entities);
      const legacy=[...asList(effective.main?.entity),...asList(effective.main?.entities),...asList(effective.background?.entity),...asList(effective.background?.entities)];
      this.multiField(lights,'light_entities',configured.length?configured:[...new Set(legacy.filter(id=>id.startsWith('light.')))],v=>this.change(()=>{b.light_entities=v;b.light_entity='';for(const key of ['main','background'])b[key]={...b[key],entity:'',entities:[]};}));
      // Keep generic entity for actions and non-light buttons; do not reinterpret it as a light.
      if(effective.entity&&!String(effective.entity).startsWith('light.'))this.field(general,'entity',effective.entity,v=>this.change(()=>{b.entity=v;}));
      for(const [key,title] of [['follow_brightness','follow_brightness'],['follow_color','follow_color']]){
        const heading=node('strong','fb-light-heading');heading.textContent=this.t(title);lights.append(heading);const row=node('div','fb-light-pair');lights.append(row);
        for(const [target,label] of [['main','icon'],['background','background']])this.field(row,label,target==='main'?effective.main?.[key]!==false:effective.background?.[key]===true,v=>this.change(()=>{b[target]={...b[target],[key]:v};}),{type:'checkbox'});
      }
      this.field(lights,'light_on_animation',effective.main?.animation||'none',v=>this.change(()=>{b.main={...b.main,animation:v};}),{options:['none','pulse','blink','spin','transition']});
      const advanced=this.section(root,'button_advanced');const design=this.section(root,'design');const honey=this.config.outer_layout==='honeycomb';this.field(design,'border',effective.border??this.config.border??'',v=>this.change(()=>{b.border=v;}));if(['rounded_rectangle','rounded_square'].includes(effectiveButtonShape(this.config,effective))&&!honey)this.field(design,'radius',effective.radius??this.config.radius??16,v=>this.change(()=>{b.radius=v;}),{type:'number',min:0,max:100});
      for(const [target,prefix,def] of [['main','main',1],['background','background',.05]]){
        this.field(target==='main'?general:design,prefix+'_color',effective[target]?.color||'',v=>this.change(()=>{b[target]={...b[target],color:v};}));
        this.field(target==='main'?general:design,prefix+'_opacity_percent',Math.round((effective[target]?.opacity??def)*100),v=>this.change(()=>{b[target]={...b[target],opacity:clamp(v,0,100)/100};}),{type:'number',min:0,max:100});
      }
      const rules=this.section(root,'rules');this.visibilityFields(rules,b);this.ruleFields(rules,b,true);this.variantFields(rules,b);const ig=grid(effective.grid||this.config.inner_grid),inheritedElements=!!b.template_id&&!b.elements,els=inheritedElements?effective.elements||[]:b.elements||[];


      const activeShape=effectiveButtonShape(this.config,effective);this.renderElements(root,b,effective,ig,inheritedElements,els,activeShape);
      const actions=this.section(root,'actions');this.actionFields(actions,b);const alarms=this.section(root,'alarms');if(b.template_id&&!b.alarms){const msg=node('p');msg.textContent=this.t('inherited_alarms_notice')+' ('+(effective.alarms||[]).length+')';alarms.append(msg);this.action(alarms,'override_alarms',()=>this.change(()=>{b.alarms=structuredClone(effective.alarms||[]);}));}else this.alarmFields(alarms,b,ig);if(els.length)this.renderAreaProposal(advanced,b,effective,ig,activeShape,els);const gridSettings=node('div');gridSettings.dataset.innerGridSettings='true';const gridTitle=node('strong');gridTitle.textContent=this.t('inner_grid');gridSettings.append(gridTitle);root.append(gridSettings);this.resizeGrid(gridSettings,ig,newG=>{b.elements=resizeItems(els,ig,newG);if(effective.alarms)b.alarms=resizeAlarmPositions(effective.alarms,ig,newG,'button');if(effective.main?.position)b.main={...b.main,position:resizeRect(rect(effective.main.position,ig),ig,newG)};b.grid=newG;});this.renderButtonPreview(root,b,effective,ig,inheritedElements,els,activeShape,global);root.querySelector('details[data-section="preview"]')?.append(gridSettings);
  }
});

/* FlexButtonCard – actions. */
installMethods(FlexButtonCard, {
  haptic(kind='tap'){const h=this.config?.haptic_feedback;if(!h?.enabled||this.config.editor_preview||h[kind]===false||!this.isConnected)return;try{const level=h.intensity==='strong'?'heavy':h.intensity==='medium'?'medium':'light';this.dispatchEvent(new CustomEvent('haptic',{detail:level,bubbles:true,composed:true}));if(typeof navigator.vibrate==='function')navigator.vibrate(level==='heavy'?35:level==='medium'?20:10);}catch(_){}},
  more(id){if(id)this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));},
  run(a,b,e){
    if(!a||a.action==='none'||!this._hass||this.config?.editor_preview||!this.isConnected)return;const h=this._hass,id=a.entity||a.entity_id||(e?this.ids(b,e)[0]:b.entity||b.light_entity||asList(b.light_entities)[0]||this.ids(b,{type:'light'})[0]);
    switch(a.action){case 'more-info':this.more(id);break;case 'toggle':if(switchable(h,id))h.callService('homeassistant','toggle',{entity_id:id});break;
    case 'navigate':if(typeof a.navigation_path==='string'&&/^(\/(?!\/)|#)/.test(a.navigation_path)){history.pushState(null,'',a.navigation_path);window.dispatchEvent(new CustomEvent('location-changed'));}break;
    case 'url':if(typeof a.url_path==='string'&&/^https?:\/\//i.test(a.url_path))window.open(a.url_path,'_blank','noopener,noreferrer');break;
    case 'perform-action':case 'call-service':{const s=String(a.perform_action||a.service||'').split('.');if(s.length===2&&s.every(x=>/^[a-z0-9_]+$/.test(x))){const data={...(a.service_data||a.data||{})};if(id&&!data.entity_id&&!a.target)data.entity_id=id;h.callService(s[0],s[1],data,a.target);}break;}
    case 'fire-dom-event':this.dispatchEvent(new CustomEvent('ll-custom',{detail:a,bubbles:true,composed:true}));break;
    case 'dialog':case '__dlg':this.openDialog(b,e);break;}
  },
  bind(n,b,e){const a={};for(const kind of ['tap','double_tap','hold']){const result=resolveAction(b,e,kind);if(result&&result.action.action!=='none')a[kind]=()=>{if(n.isConnected){this.haptic(kind);this.run(result.action,b,result.element);}};}
    n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',e?.name||b.name||this.t(e?.type||'button'));gesture(n,a);},
  preparePower(b,e){
    if(this.config?.editor_preview||!this.isConnected||!this._hass)return null;
    const plan=powerPlan(this._hass,this.ids(b,e));if(!plan.targets.length)return null;
    const originalConfig=this.config;
    const run=()=>{if(!this.isConnected||this.config!==originalConfig||this.config.editor_preview)return;const current=new Set(this.ids(b,e));const targets=plan.targets.filter(id=>current.has(id)&&switchable(this._hass,id));if(targets.length){this.haptic('tap');this._hass.callService('homeassistant',plan.action,{entity_id:targets});}};
    return {run,message:this.t(plan.action==='turn_off'?'confirm_off':'confirm_on')};
  },
  groupPower(b,e){
    const prepared=this.preparePower(b,e);if(!prepared)return;
    const mode=confirmationMode(e);
    if(mode==='none')prepared.run();
    else if(mode==='slide')this.slideConfirmation(prepared);
    else this.confirmAction(prepared.message,prepared.run,mode==='code'?e.confirm_code:null);
  },
  bindPowerHold(p,b,e){
    let pointer=null,start=0,frame=0,prepared=null,origin=null;
    const duration=int(e.confirm_seconds,3,1,30)*1000;
    const reset=()=>{cancelAnimationFrame(frame);frame=0;pointer=null;prepared=null;p.style.removeProperty('--fb-confirm-progress');};
    const tick=now=>{if(pointer===null||!p.isConnected||p.disabled||document.hidden){reset();return;}
      const progress=clamp((now-start)/duration,0,1);p.style.setProperty('--fb-confirm-progress',(progress*100)+'%');
      if(progress>=1){const next=prepared;reset();next?.run();}else frame=requestAnimationFrame(tick);};
    p.addEventListener('pointerdown',ev=>{if(ev.button!==0||pointer!==null||p.disabled)return;ev.stopPropagation();prepared=this.preparePower(b,e);if(!prepared)return;pointer=ev.pointerId;origin=[ev.clientX,ev.clientY];start=performance.now();try{p.setPointerCapture(pointer);}catch(_){}frame=requestAnimationFrame(tick);});
    p.addEventListener('pointermove',ev=>{if(pointer===ev.pointerId&&Math.hypot(ev.clientX-origin[0],ev.clientY-origin[1])>20)reset();});
    for(const name of ['pointerup','pointercancel','lostpointercapture','blur'])p.addEventListener(name,reset);
    p.addEventListener('contextmenu',ev=>ev.preventDefault());
    p.addEventListener('click',ev=>{ev.stopPropagation();if(ev.detail===0)this.groupPower(b,e);});
  },
  slideConfirmation({message,run}){
    this._dialogTimeout=this.config.dialog_timeout;
    const d=this.createDialog(message),track=node('div','fb-slide'),label=node('span'),grip=node('button','fb-slide-grip');label.textContent=this.t('slide_to_confirm');grip.type='button';grip.textContent='→';grip.setAttribute('aria-label',this.t('slide_to_confirm'));track.append(label,grip);d.append(track);this.dialogButton(d,this.t('cancel'),()=>d.close());
    let pointer=null,origin=0,travel=1,progress=0,done=false;
    const finish=()=>{if(done||!d.open)return;done=true;d.close();run();};
    const draw=()=>grip.style.transform='translateX('+(progress*travel)+'px)';
    grip.addEventListener('pointerdown',ev=>{if(ev.button!==0||pointer!==null)return;ev.preventDefault();pointer=ev.pointerId;origin=ev.clientX;travel=Math.max(1,track.clientWidth-grip.offsetWidth-8);progress=0;try{grip.setPointerCapture(pointer);}catch(_){}});
    grip.addEventListener('pointermove',ev=>{if(ev.pointerId!==pointer)return;progress=clamp((ev.clientX-origin)/travel,0,1);draw();});
    const end=(ev,commit)=>{if(pointer===null||ev.pointerId!==pointer)return;pointer=null;if(commit&&progress>=.9)finish();else{progress=0;draw();}};
    grip.addEventListener('pointerup',ev=>end(ev,true));for(const name of ['pointercancel','lostpointercapture'])grip.addEventListener(name,ev=>end(ev,false));
    grip.addEventListener('click',ev=>{if(ev.detail===0&&d.open){d.close();this.confirmAction(message,run);}});
  }
});

/* FlexButtonCard – actions. */
installMethods(FlexButtonCard, {
  haptic(kind='tap'){const h=this.config?.haptic_feedback;if(!h?.enabled||this.config.editor_preview||h[kind]===false||!this.isConnected)return;try{const level=h.intensity==='strong'?'heavy':h.intensity==='medium'?'medium':'light';this.dispatchEvent(new CustomEvent('haptic',{detail:level,bubbles:true,composed:true}));if(typeof navigator.vibrate==='function')navigator.vibrate(level==='heavy'?35:level==='medium'?20:10);}catch(_){}},
  more(id){if(id)this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));},
  run(a,b,e){
    if(!a||a.action==='none'||!this._hass||this.config?.editor_preview||!this.isConnected)return;const h=this._hass,id=actionEntity(h,b,e,a);
    switch(a.action){case 'more-info':this.more(id);break;case 'toggle':if(switchable(h,id))h.callService('homeassistant','toggle',{entity_id:id});break;
    case 'navigate':if(typeof a.navigation_path==='string'&&/^(\/(?!\/)|#)/.test(a.navigation_path)){history.pushState(null,'',a.navigation_path);window.dispatchEvent(new CustomEvent('location-changed'));}break;
    case 'url':if(typeof a.url_path==='string'&&/^https?:\/\//i.test(a.url_path))window.open(a.url_path,'_blank','noopener,noreferrer');break;
    case 'perform-action':case 'call-service':{const s=String(a.perform_action||a.service||'').split('.');if(s.length===2&&s.every(x=>/^[a-z0-9_]+$/.test(x))){const data={...(a.service_data||a.data||{})};if(id&&!data.entity_id&&!a.target)data.entity_id=id;h.callService(s[0],s[1],data,a.target);}break;}
    case 'fire-dom-event':this.dispatchEvent(new CustomEvent('ll-custom',{detail:a,bubbles:true,composed:true}));break;
    case 'card':this.openCardPopup(a);break;
    case 'dialog':case '__dlg':this.openDialog(b,e);break;}
  },
  bind(n,b,e){const a={};for(const kind of ['tap','double_tap','hold']){const result=resolveAction(b,e,kind);if(result&&result.action.action!=='none')a[kind]=()=>{if(n.isConnected){this.haptic(kind);this.run(result.action,b,result.element);}};}
    n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',e?.name||b.name||this.t(e?.type||'button'));const slider=!e&&b.light_slider?.enabled?this.bindMainLightSlider(n,b,a):null;gesture(n,a,slider);},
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

/* Card popup: lazy creation, live hass and deterministic teardown. */
let activeFlexCardPopup=null;
installMethods(FlexButtonCard,{
 async openCardPopup(a){
  if(activeFlexCardPopup||!this.isConnected||this.config?.editor_preview||typeof a.card?.type!=='string')return;
  const opt=a.popup||{},dialog=node('dialog'),content=node('div'),header=node('div'),title=node('strong'),previous=document.activeElement;
  const widths={small:360,medium:560,large:900,fullscreen:1600};
  dialog.setAttribute('aria-label',opt.title||a.card.title||this.t('card_popup'));
  Object.assign(dialog.style,{padding:'12px',border:'0',borderRadius:'16px',background:'var(--card-background-color,#fff)',color:'var(--primary-text-color,#222)',width:opt.size==='fullscreen'?'calc(100vw - 24px)':'min(calc(100vw - 32px), '+(widths[opt.size]||560)+'px)',maxHeight:'calc(100dvh - 32px)',boxSizing:'border-box',overflow:'auto'});
  const px=(v,def)=>Number.isFinite(Number(v))&&Number(v)>0?Number(v)+'px':def;Object.assign(dialog.style,{width:px(opt.width,dialog.style.width),height:px(opt.height,opt.size==='fullscreen'?'calc(100dvh - 24px)':'auto'),maxWidth:opt.max_width>0?'min(calc(100vw - 24px), '+Number(opt.max_width)+'px)':'calc(100vw - 24px)',maxHeight:opt.max_height>0?'min(calc(100dvh - 24px), '+Number(opt.max_height)+'px)':'calc(100dvh - 24px)',padding:Math.max(0,Math.min(64,Number(opt.padding??12)))+'px',borderRadius:Math.max(0,Math.min(64,Number(opt.radius??16)))+'px',background:opt.transparent?'transparent':dialog.style.background});dialog.className='fb-card-popup';const style=node('style');style.textContent='.fb-card-popup::backdrop{background:'+(opt.dim_background===false?'transparent':'rgba(0,0,0,.55)')+';backdrop-filter:blur('+Math.max(0,Math.min(30,Number(opt.blur)||0))+'px)}';dialog.append(style);
  Object.assign(header.style,{display:'flex',justifyContent:'space-between',alignItems:'center'});title.textContent=opt.show_title?(opt.title||a.card.title||'Card popup'):'';header.append(title);
  if(opt.show_close_button!==false||(opt.close_on_outside===false&&opt.close_on_escape===false)){const close=node('button');close.type='button';close.textContent='×';close.setAttribute('aria-label',this.t('cancel'));Object.assign(close.style,{minWidth:'44px',minHeight:'44px',fontSize:'24px',border:'0',background:'transparent',color:'inherit'});close.addEventListener('click',()=>dialog.close());header.append(close);}
  if(header.children.length>1||opt.show_title)dialog.append(header);dialog.append(content);content.textContent='…';
  this._cardPopup=dialog;activeFlexCardPopup=this;
  dialog.addEventListener('close',()=>{if(this._cardPopup===dialog){this._popupCard=null;this._cardPopup=null;}if(activeFlexCardPopup===this)activeFlexCardPopup=null;dialog.remove();previous?.focus?.();},{once:true});
  dialog.addEventListener('cancel',e=>{if(opt.close_on_escape===false)e.preventDefault();});
  dialog.addEventListener('click',e=>{if(opt.close_on_outside===false||e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
  try{applyDialogDesign(dialog,this.config,{transparent:!!opt.transparent});this.shadowRoot.append(dialog);dialog.showModal();if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&['fade','scale'].includes(opt.animation))dialog.animate([{opacity:0,transform:opt.animation==='scale'?'scale(.96)':'none'},{opacity:1,transform:'none'}],{duration:160});const card=await createFlexEmbeddedCard(a.card);if(this._cardPopup!==dialog||!dialog.open)return;card.style.display='block';content.replaceChildren(card);this._popupCard=card;card.hass=this._hass;await card.updateComplete;}catch(err){if(this._cardPopup!==dialog)return;if(!dialog.open){this.closeCardPopup();return;}this._popupCard=null;content.textContent=this.t('card_popup_error')+': '+String(err?.message||err);}
 },
 closeCardPopup(){const d=this._cardPopup;if(d?.open)d.close();else if(d){d.remove();this._cardPopup=null;this._popupCard=null;if(activeFlexCardPopup===this)activeFlexCardPopup=null;}}
});

// HA helpers may return a Promise, especially for lazily imported custom cards.
async function createFlexEmbeddedCard(config){
 if(typeof config?.type!=='string'||!config.type.trim())throw Error('Missing card type');
 const value=structuredClone(config);
 if(typeof window.loadCardHelpers==='function'){
   const helpers=await window.loadCardHelpers();
   if(typeof helpers?.createCardElement==='function'){
     const card=await helpers.createCardElement(value);
     if(card instanceof HTMLElement)return card;
   }
 }
 const tag=value.type.startsWith('custom:')?value.type.slice(7):'hui-'+value.type+'-card';
 if(!customElements.get(tag))throw Error('Card unavailable: '+value.type);
 const card=document.createElement(tag);if(typeof card.setConfig!=='function')throw Error('Invalid card: '+value.type);
 card.setConfig(value);return card;
}

/* FlexButtonCard – light-controls. */
installMethods(FlexButtonCard, {
  lightControl(parent,b,e,type){
    const input=node('input');input.type=type==='color'?'color':'range';if(type==='brightness'||type==='saturation'){input.min='0';input.max='100';}if(type==='hue'){input.min='0';input.max='359';}if(type==='color_temperature'){input.min='2000';input.max='6500';input.step='1';}
    input.setAttribute('aria-label',this.t(type));for(const event of ['pointerdown','pointerup','click','keydown','pointermove'])input.addEventListener(event,x=>x.stopPropagation());
    input.addEventListener('pointerdown',()=>{input._editing=true;});for(const ev of ['pointerup','pointercancel','blur'])input.addEventListener(ev,()=>{input._editing=false;});
    const set=()=>{if(this.config?.editor_preview||!this.isConnected||!input.isConnected||input.disabled)return;const ids=this.ids(b,e).filter(id=>id.startsWith('light.')&&compatibleLight(this._hass.states[id],type));if(!ids.length)return;const data={entity_id:ids};
      if(type==='brightness')data.brightness_pct=clamp(Number(input.value),0,100);
      else if(type==='color_temperature'){const range=lightTemperatureRange(ids.map(id=>this._hass.states[id]));if(!range)return;data.color_temp_kelvin=Math.round(clamp(Number(input.value),range.min,range.max));}
      else if(type==='hue'||type==='saturation'){const value=Number(input.value);if(!Number.isFinite(value))return;const groups=new Map();for(const id of ids){const hs=lightHS(this._hass.states[id]?.attributes)||[0,100];const next=type==='hue'?[clamp(value,0,359),hs[1]]:[hs[0],clamp(value,0,100)];const key=JSON.stringify(next);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(id);}for(const [key,targets] of groups)this._hass.callService('light','turn_on',{entity_id:targets,hs_color:JSON.parse(key)});return;}
      else{if(!/^#[0-9a-f]{6}$/i.test(input.value))return;data.rgb_color=[1,3,5].map(i=>parseInt(input.value.slice(i,i+2),16));}
      this._hass.callService('light','turn_on',data);};
    input.addEventListener('change',set);parent.append(input);return input;},
  updateControl(input,states,type){
    const compatible=states.filter(s=>compatibleLight(s,type));input.disabled=!compatible.length;if(!compatible.length)return;if(input._editing)return;
    if(type==='brightness')input.value=String(Math.round(compatible.reduce((v,s)=>v+(s.state==='off'?0:(numeric(s.attributes?.brightness)??255)/255*100),0)/compatible.length));
    else if(type==='color_temperature'){const range=lightTemperatureRange(compatible);input.disabled=!range;if(range){input.min=String(range.min);input.max=String(range.max);input.value=String(range.value);input.title=range.value+' K';}}
    else if(type==='hue'||type==='saturation'){const hs=averageHS(compatible);if(hs){input.value=String(hs[type==='hue'?0:1]);input.title=input.value+(type==='hue'?'°':'%');}else input.title='—';}
    else{const rgbColors=compatible.map(s=>rgb(s.attributes||{})).filter(Boolean);if(rgbColors.length)input.value='#'+[0,1,2].map(i=>Math.round(rgbColors.reduce((v,c)=>v+c[i],0)/rgbColors.length).toString(16).padStart(2,'0')).join('');}}
});

installMethods(FlexButtonCard,{
 bindMainLightSlider(tile,b,actions){
  const cfg=b.light_slider||{},direction=cfg.direction||'bottom-top',horizontal=['left-right','right-left'].includes(direction),preview=this.config.editor_preview;
  const fill=node('div','fb-main-slider-fill');fill.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:0;opacity:.65;border-radius:inherit';tile.insertBefore(fill,tile.querySelector('.main'));if(!preview)tile.style.touchAction=horizontal?'pan-y':'pan-x';
  const targets=()=>{const h=this._hass;if(!h)return [];const explicit=[...asList(b.light_entity),...asList(b.light_entities)].filter(id=>typeof id==='string'&&id.startsWith('light.')),own=asList(b.entity).filter(id=>typeof id==='string'&&id.startsWith('light.'));return [...new Set(explicit.length?explicit:own.length?own:buttonLightIds(h,b))].filter(id=>compatibleLight(h.states[id],'brightness'));};
  let active=false,drag=false,origin=null,level=0;
  const draw=value=>{level=clamp(value,0,100);const color=b.main?.follow_color===false?(b.main?.color||'var(--primary-color,#438ad9)'):lightAppearance(targets().map(id=>this._hass.states[id]),{follow_brightness:false,color:b.main?.color||'var(--primary-color,#438ad9)'}).color;
    const axis={'bottom-top':'to top','top-bottom':'to bottom','left-right':'to right','right-left':'to left'}[direction]||'to top';
    const track=cfg.slider_track===false?'transparent':'var(--divider-color,#8883)';
    fill.style.background='linear-gradient('+axis+', '+color+' 0%, '+color+' '+level+'%, '+track+' '+level+'%)';
    if(cfg.slider_gradient!==false)fill.style.background='linear-gradient('+axis+', '+color+' 0%, color-mix(in srgb, '+color+' 55%, transparent) '+level+'%, '+track+' '+level+'%)';
    tile.dataset.sliderBrightness=String(Math.round(level));};
  const fromPointer=e=>{const r=tile.getBoundingClientRect();const v=horizontal?(e.clientX-r.left)/Math.max(1,r.width):(e.clientY-r.top)/Math.max(1,r.height);return clamp((['bottom-top','right-left'].includes(direction)?1-v:v)*100,0,100);};
  const send=()=>{const ids=targets();if(preview||!ids.length||!tile.isConnected)return;this._hass.callService('light',Math.round(level)<=0?'turn_off':'turn_on',Math.round(level)<=0?{entity_id:ids}:{entity_id:ids,brightness_pct:Math.round(level)});};
  tile._fbUpdateMainSlider=()=>{if(active)return;const ids=targets();fill.hidden=!ids.length&&!preview;draw(ids.length?ids.reduce((sum,id)=>{const s=this._hass.states[id];return sum+(s.state==='on'?(numeric(s.attributes?.brightness)??255)/255*100:0);},0)/ids.length:preview?65:0);};
  if(preview){tile._fbUpdateMainSlider();return null;}
  if(cfg.slider_tap_toggle)actions.tap=()=>{const ids=targets();if(ids.length)this._hass.callService('light',ids.some(id=>this._hass.states[id]?.state==='on')?'turn_off':'turn_on',{entity_id:ids});};
  tile._fbUpdateMainSlider();
  return {start:e=>{active=targets().length>0;drag=false;origin=[e.clientX,e.clientY];},move:e=>{if(!active)return;const dx=Math.abs(e.clientX-origin[0]),dy=Math.abs(e.clientY-origin[1]);if(!drag&&(horizontal?dx<dy:dy<dx)){active=false;return;}if(!drag){drag=true;try{tile.setPointerCapture(e.pointerId);}catch(_){}}draw(fromPointer(e));},end:(e,held)=>{const commit=active&&drag;active=false;drag=false;if(commit){draw(fromPointer(e));send();}return commit;},cancel:()=>{active=false;drag=false;tile._fbUpdateMainSlider();}};
 }
});

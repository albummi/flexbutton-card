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

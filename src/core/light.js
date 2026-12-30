/* FlexButton core: light. */
function rgb(a){
  if(Array.isArray(a.rgb_color)&&a.rgb_color.length>=3&&a.rgb_color.slice(0,3).every(Number.isFinite))return a.rgb_color.slice(0,3).map(v=>clamp(v,0,255));
  if(Array.isArray(a.hs_color)&&a.hs_color.length>=2&&a.hs_color.slice(0,2).every(Number.isFinite)){
    const h=((a.hs_color[0]%360)+360)%360,s=clamp(a.hs_color[1]/100,0,1);return [5,3,1].map(n=>Math.round(255*(1-s*Math.max(0,Math.min((n+h/60)%6,4-(n+h/60)%6,1)))));
  }
  const k=a.color_temp_kelvin||(a.color_temp>0?1e6/a.color_temp:0);
  if(k>0){const t=clamp(k,1000,40000)/100;return [t<=66?255:329.698727446*(t-60)**(-.1332047592),t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*(t-60)**(-.0755148492),t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307].map(v=>Math.round(clamp(v,0,255)));}
  return null;
}
function lightAppearance(states, cfg={}){
  const valid=states.filter(s=>s&&['on','off'].includes(s.state)); const on=valid.filter(s=>s.state==='on');
  const base=cfg.color||'var(--secondary-text-color)'; const opacity=clamp(Number.isFinite(cfg.opacity)?cfg.opacity:1,0,1);
  const level=valid.length?valid.reduce((sum,s)=>sum+(s.state==='on'?clamp((Number.isFinite(s.attributes?.brightness)?s.attributes.brightness:255)/255,0,1):0),0)/valid.length:null;
  const colors=on.map(s=>rgb(s.attributes||{})).filter(Boolean);const mix=colors.length?[0,1,2].map(i=>Math.round(colors.reduce((v,c)=>v+c[i],0)/colors.length)):null;
  return {color:cfg.follow_color!==false&&mix?`rgb(${mix.join(',')})`:base,opacity:cfg.follow_brightness!==false&&level!==null?opacity*(.15+.85*level):opacity};
}

/* Raster- und Editor-Helfer. */
function compatibleLight(s,type){
  if(!validState(s)||!['on','off'].includes(s.state))return false;
  const modes=asList(s.attributes?.supported_color_modes);
  if(type==='brightness')return modes.some(m=>['brightness','color_temp','hs','xy','rgb','rgbw','rgbww','white'].includes(m));
  if(type==='color_temperature')return modes.includes('color_temp');
  return modes.some(m=>['hs','xy','rgb','rgbw','rgbww'].includes(m));
}
function lightTemperatureRange(states){
  const compatible=states.filter(s=>compatibleLight(s,'color_temperature'));
  if(!compatible.length)return null;
  const min=Math.max(...compatible.map(s=>numeric(s.attributes?.min_color_temp_kelvin)??(numeric(s.attributes?.max_mireds)>0?Math.ceil(1e6/s.attributes.max_mireds):2000)));
  const max=Math.min(...compatible.map(s=>numeric(s.attributes?.max_color_temp_kelvin)??(numeric(s.attributes?.min_mireds)>0?Math.floor(1e6/s.attributes.min_mireds):6500)));
  if(min>max)return null;
  const values=compatible.map(s=>numeric(s.attributes?.color_temp_kelvin)??(numeric(s.attributes?.color_temp)>0?1e6/s.attributes.color_temp:null)).filter(v=>v!==null);
  return {min,max,value:Math.round(clamp(values.length?values.reduce((a,b)=>a+b,0)/values.length:(min+max)/2,min,max))};
}
function mainLightIds(h,b){
  const cfg=b.main||{};const own=cfg.entity?[cfg.entity]:asList(cfg.entities);
  return own.length?[...new Set(own)]:buttonLightIds(h,b);
}
function lightHS(a){
  if(Array.isArray(a?.hs_color)&&a.hs_color.length>=2&&a.hs_color.slice(0,2).every(Number.isFinite))return [((a.hs_color[0]%360)+360)%360,clamp(a.hs_color[1],0,100)];
  const color=rgb(a||{});if(!color)return null;
  const [r,g,b]=color.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  let h=0;if(d)h=max===r?60*((g-b)/d):max===g?60*((b-r)/d+2):60*((r-g)/d+4);
  return [((h%360)+360)%360,max?100*d/max:0];
}
function averageHS(states){
  const values=states.filter(validState).map(s=>lightHS(s.attributes)).filter(Boolean);if(!values.length)return null;
  const x=values.reduce((v,a)=>v+Math.cos(a[0]*Math.PI/180),0),y=values.reduce((v,a)=>v+Math.sin(a[0]*Math.PI/180),0);
  return [Math.round((Math.atan2(y,x)*180/Math.PI+360)%360)%360,Math.round(values.reduce((v,a)=>v+a[1],0)/values.length)];
}
const LIGHT_CONTROL_TYPES=['brightness','color','hue','saturation','color_temperature'];
function lightDialogTypes(e){return LIGHT_CONTROL_TYPES.filter(t=>e?.['show_'+t]!==false);}

/* Allocate a new outer button without changing existing sizes or coordinates. */

// Only the main icon retains configured opacity when all its lights are off.
function mainIconAppearance(states,cfg={}){const appearance=lightAppearance(states,cfg);if(!states.some(s=>s?.state==='on'))appearance.opacity=clamp(Number.isFinite(cfg.opacity)?cfg.opacity:1,0,1);return appearance;}

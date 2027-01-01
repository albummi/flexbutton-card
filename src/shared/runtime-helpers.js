const DEFAULT_ICONS={climate:'mdi:thermostat',vacuum:'mdi:robot-vacuum',openings:'mdi:door-closed',nowplaying:'mdi:music-note',light:'mdi:lightbulb',temperature:'mdi:thermometer',humidity:'mdi:water-percent',co2:'mdi:molecule-co2',window:'mdi:window-closed',door:'mdi:door-closed',lock:'mdi:lock',switch:'mdi:toggle-switch',cover:'mdi:blinds',battery:'mdi:battery',offline:'mdi:wifi-off',media:'mdi:music',presence:'mdi:account',power:'mdi:power',icon:'mdi:gesture-tap',sensor:'mdi:gauge'};
function setAnimation(n,mode,active){for(const k of ['pulse','blink','spin','transition'])n.classList.toggle('fb-state-'+k,active&&mode===k);}
function placeNode(n,p){n.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;if(n.classList.contains('tile'))n.style.setProperty('--fb-height','calc('+p.h+' * var(--fb-row,64px) + '+(p.h-1)+' * var(--fb-gap,8px))');}
function gesture(n,actions,slider=null){
  let hold=null,click=null,held=false,start=null;
  n.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopPropagation();start=[e.clientX,e.clientY];held=false;slider?.start(e);clearTimeout(hold);if(actions.hold)hold=setTimeout(()=>{held=true;slider?.cancel();actions.hold();},500);});
  n.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10){clearTimeout(hold);held=true;slider?.move(e);} });
  n.addEventListener('pointerup',e=>{e.stopPropagation();clearTimeout(hold);if(!start){return;}start=null;if(slider?.end(e,held))return;if(held)return;if(actions.double_tap){if(click){clearTimeout(click);click=null;actions.double_tap();}else click=setTimeout(()=>{click=null;actions.tap?.();},250);}else actions.tap?.();});
  for(const name of ['pointercancel','pointerleave'])n.addEventListener(name,()=>{clearTimeout(hold);held=true;start=null;slider?.cancel();});
  n.addEventListener('keydown',e=>{if(e.target!==n)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();actions.tap?.();}});
  n.addEventListener('contextmenu',e=>{if(actions.hold)e.preventDefault();});
}

/* Install method families without changing the public class or its descriptors. */
function installMethods(klass,methods){
  for(const [key,descriptor] of Object.entries(Object.getOwnPropertyDescriptors(methods))){
    if(Object.prototype.hasOwnProperty.call(klass.prototype,key))throw Error('Duplicate method: '+key);
    Object.defineProperty(klass.prototype,key,{...descriptor,enumerable:false});
  }
}

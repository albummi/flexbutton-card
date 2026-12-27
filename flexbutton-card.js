/* FlexButton 0.0.1-dev – development prototype, not a release. */
(()=>{
/* FlexButton – inspired by custom:button-card (RomRider) and RoomPilot (albummi). */
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const int = (v, d, lo, hi) => Number.isFinite(Number(v)) && v !== null && v !== '' ? clamp(Math.round(Number(v)), lo, hi) : d;
const grid = (v = {}) => ({cols:int(v.cols,10,1,20), rows:int(v.rows,10,1,20)});
function rect(v={}, g=grid()) {
  const w=int(v.w,1,1,g.cols), h=int(v.h,1,1,g.rows);
  return {x:int(v.x,1,1,g.cols-w+1),y:int(v.y,1,1,g.rows-h+1),w,h};
}
function cells(p) { const result=[]; for(let y=p.y;y<p.y+p.h;y++) for(let x=p.x;x<p.x+p.w;x++) result.push(`${x}:${y}`); return result; }
function layout(items, g) {
  const occupied=new Map(), positions=new Map(), unplaced=[];
  function reserve(item,p){positions.set(item.id,p);for(const key of cells(p)){const a=occupied.get(key)||[];a.push(item.id);occupied.set(key,a);}}
  for(const item of items) if(item.position?.mode!=='auto') reserve(item,rect(item.position,g));
  for(const item of items) if(item.position?.mode==='auto'){
    const {w,h}=rect(item.position,g); let found=false;
    for(let y=1;y<=g.rows-h+1&&!found;y++) for(let x=1;x<=g.cols-w+1&&!found;x++){
      const p={x,y,w,h};if(cells(p).every(k=>!occupied.has(k))){reserve(item,p);found=true;}
    } if(!found) unplaced.push(item.id);
  }
  return {positions,occupied,unplaced,collisions:[...occupied].filter(([,v])=>v.length>1)};
}
function resizeRect(p,oldG,newG){
  const x=Math.floor((p.x-1)*newG.cols/oldG.cols)+1, y=Math.floor((p.y-1)*newG.rows/oldG.rows)+1;
  const right=Math.round((p.x+p.w-1)*newG.cols/oldG.cols), bottom=Math.round((p.y+p.h-1)*newG.rows/oldG.rows);
  return rect({...p,x,y,w:Math.max(1,right-x+1),h:Math.max(1,bottom-y+1)},newG);
}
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

const I18N = {"de":{"prototype":"Entwicklungsprototyp","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Lichthelligkeit übernehmen","follow_color":"Lichtfarbe übernehmen","donate":"FlexButton unterstützen","unplaced":"Nicht genug Rasterplatz"},"en":{"prototype":"Development prototype","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Follow light brightness","follow_color":"Follow light color","donate":"Support FlexButton","unplaced":"Not enough grid space"},"es":{"prototype":"Prototipo de desarrollo","button":"Botón","name":"Nombre","icon":"Icono","follow_brightness":"Seguir brillo de luz","follow_color":"Seguir color de luz","donate":"Apoyar FlexButton","unplaced":"Espacio insuficiente"},"it":{"prototype":"Prototipo di sviluppo","button":"Pulsante","name":"Nome","icon":"Icona","follow_brightness":"Segui luminosità","follow_color":"Segui colore luce","donate":"Sostieni FlexButton","unplaced":"Spazio insufficiente"}};
const tr=(h,k)=>I18N[(h?.language||'en').slice(0,2)]?.[k]||I18N.en[k]||k;
const node=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
const css=`:host{display:block}.grid{display:grid;gap:8px;grid-auto-rows:64px}.tile{position:relative;display:grid;isolation:isolate;overflow:hidden;background:var(--ha-card-background,var(--card-background-color,#fff));color:var(--primary-text-color);border:1px solid var(--divider-color,#8883);border-radius:16px;box-sizing:border-box;container-type:size}.square,.rectangle{border-radius:0}.circle{border-radius:50%}.hexagon{clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);border-radius:0}.rounded_hexagon{clip-path:polygon(28% 0,72% 0,78% 3%,98% 43%,100% 50%,98% 57%,78% 97%,72% 100%,28% 100%,22% 97%,2% 57%,0 50%,2% 43%,22% 3%)}.main{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;transition:opacity .2s,color .2s}.main ha-icon{--mdc-icon-size:58cqmin}.inner{display:grid;position:absolute;inset:6px;pointer-events:none}.item{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;font-size:clamp(10px,8cqmin,20px);font-weight:500;pointer-events:none}.item ha-icon{--mdc-icon-size:clamp(12px,12cqmin,30px)}.warn{color:var(--error-color,#b00020);font-size:12px}.editor{display:grid;gap:12px}.editor button{font:inherit;padding:8px;border:1px solid var(--divider-color,#8885);background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:8px}.editor label{display:grid;gap:4px}.editor a{color:var(--primary-color,#1680bc)}@media(prefers-reduced-motion:reduce){.main{transition:none}}`;
class FlexButtonCard extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.views=[];}
  setConfig(config){if(!Array.isArray(config.buttons)||!config.buttons.length||config.buttons.length>20)throw Error('buttons: 1–20');this.config=config;this.build();if(this._hass)this.update();}
  set hass(h){const old=this._hass;this._hass=h;if(!old||this.watch?.some(id=>old.states[id]!==h.states[id]))this.update();}
  get hass(){return this._hass;}
  build(){this.shadowRoot.replaceChildren();const st=node('style');st.textContent=css;const wrap=node('div','grid');this.shadowRoot.append(st,wrap);const g=grid(this.config.grid);wrap.style.gridTemplateColumns=`repeat(${g.cols},minmax(0,1fr))`;const buttons=this.config.buttons.map((b,i)=>({...b,id:b.id||`b${i}`}));const l=layout(buttons,g);this.views=[];this.watch=[];
    for(const b of buttons){const p=l.positions.get(b.id);if(!p)continue;const tile=node('div','tile');const shape=['square','rounded_square','hexagon','rounded_hexagon','circle','rectangle','rounded_rectangle'].includes(b.shape)?b.shape:'rounded_rectangle';tile.classList.add(shape);tile.style.gridArea=`${p.y} / ${p.x} / span ${p.h} / span ${p.w}`;const main=node('div','main'),icon=node('ha-icon');icon.setAttribute('icon',b.icon||'mdi:home');main.append(icon);const inner=node('div','inner');const ig=grid(b.grid||this.config.inner_grid);inner.style.gridTemplate=`repeat(${ig.rows},minmax(0,1fr)) / repeat(${ig.cols},minmax(0,1fr))`;tile.append(main,inner);wrap.append(tile);const els=(b.elements||[]).slice(0,50).map((e,i)=>({...e,id:e.id||`e${i}`}));const ll=layout(els,ig);const iv=[];for(const e of els){const ep=ll.positions.get(e.id);if(!ep||e.type==='spacer')continue;const n=node('div','item');n.style.gridArea=`${ep.y} / ${ep.x} / span ${ep.h} / span ${ep.w}`;n.style.zIndex=String(int(e.z,1,-100,100));inner.append(n);iv.push({e,n});if(e.entity)this.watch.push(e.entity);}const lights=Array.isArray(b.light_entities)?b.light_entities:[];this.watch.push(...lights,...(b.light_entity?[b.light_entity]:[]));this.views.push({b,main,iv,lights});if(ll.unplaced.length){const warning=node('div','warn');warning.textContent=tr(this._hass,'unplaced');tile.append(warning);}}
    if(l.unplaced.length){const w=node('div','warn');w.textContent=tr(this._hass,'unplaced');this.shadowRoot.append(w);}}
  update(){if(!this._hass||!this.config)return;for(const {b,main,iv,lights} of this.views){const source=b.light_entity?[b.light_entity]:lights;const a=lightAppearance(source.map(id=>this._hass.states[id]),b.main||{});main.style.color=a.color;main.style.opacity=a.opacity;for(const {e,n} of iv){const s=this._hass.states[e.entity];const value=s?.attributes?.[e.attribute]??s?.state;let text=e.type==='name'?b.name||'':e.type==='text'?e.text||'':value===undefined||['unknown','unavailable'].includes(value)?'—':`${value}${e.unit||s?.attributes?.unit_of_measurement?' '+(e.unit||s.attributes.unit_of_measurement):''}`;if(n.textContent!==text)n.textContent=text;}}}
  static getStubConfig(){return {grid:{cols:2,rows:2},buttons:[{id:'room',name:'Room',icon:'mdi:sofa',position:{x:1,y:1,w:2,h:2},elements:[{id:'name',type:'name',position:{x:1,y:9,w:10,h:2}}]}]};}
  static getConfigElement(){return document.createElement('flexbutton-card-editor');}
  getCardSize(){return 3;}
}
class FlexButtonEditor extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});}
  setConfig(c){this.config=structuredClone(c);this.render();}
  set hass(h){const old=this._hass?.language;this._hass=h;if(old!==h?.language)this.render();}
  emit(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:structuredClone(this.config)},bubbles:true,composed:true}));}
  render(){if(!this.config)return;this.shadowRoot.replaceChildren();const st=node('style');st.textContent=css;const root=node('div','editor');this.shadowRoot.append(st,root);const title=node('strong');title.textContent=tr(this._hass,'prototype');root.append(title);for(const b of this.config.buttons||[]){const d=node('details');const s=node('summary');s.textContent=b.name||tr(this._hass,'button');d.append(s);for(const [key,label] of [['name','name'],['icon','icon']]){const l=node('label');l.textContent=tr(this._hass,label);const input=node('input');input.value=b[key]||'';input.addEventListener('change',()=>{b[key]=input.value;this.emit();s.textContent=b.name||tr(this._hass,'button');});l.append(input);d.append(l);}for(const key of ['follow_brightness','follow_color']){const l=node('label');const input=node('input');input.type='checkbox';input.checked=b.main?.[key]!==false;input.addEventListener('change',()=>{b.main={...b.main,[key]:input.checked};this.emit();});l.append(input,document.createTextNode(tr(this._hass,key)));d.append(l);}root.append(d);}const a=node('a');a.href='https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4';a.target='_blank';a.rel='noopener noreferrer';a.textContent=tr(this._hass,'donate');root.append(a);}
}
if(!customElements.get('flexbutton-card'))customElements.define('flexbutton-card',FlexButtonCard);
if(!customElements.get('flexbutton-card-editor'))customElements.define('flexbutton-card-editor',FlexButtonEditor);
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==='flexbutton-card'))window.customCards.push({type:'flexbutton-card',name:'FlexButton',description:'Configurable button grid – development prototype',preview:true});

})();

/* FlexButton 0.0.2-dev – development prototype, not a release. */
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

/* Raster- und Editor-Helfer. */
function stableId(items,prefix='item'){
  const ids=new Set(items.map(x=>x.id));let n=1;while(ids.has(prefix+n))n++;return prefix+n;
}
function ensureIds(items,prefix){
  const used=new Set();return items.map((item,i)=>{let id=typeof item.id==='string'&&item.id?item.id:prefix+(i+1);while(used.has(id))id+='-';used.add(id);return {...item,id};});
}
function resizeItems(items,oldG,newG){
  return items.map(item=>({...item,position:{...resizeRect(rect(item.position,oldG),oldG,newG),...(item.position?.mode==='auto'?{mode:'auto'}:{})}}));
}
function shapeContains(shape,x,y){
  if(shape==='circle')return (x-.5)**2+(y-.5)**2<=.25+1e-8;
  if(shape==='hexagon'||shape==='rounded_hexagon')return x>=Math.abs(y-.5)*.5&&x<=1-Math.abs(y-.5)*.5;
  return true;
}
function cellOutside(shape,p,g){
  return !shapeContains(shape,(p.x-.5)/g.cols,(p.y-.5)/g.rows);
}
function normalizeEditorConfig(c){
  const result=structuredClone(c);result.buttons=ensureIds(result.buttons||[],'button').map(b=>({...b,elements:ensureIds(b.elements||[],'element')}));return result;
}

const I18N = {"de":{"prototype":"Entwicklungsprototyp","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Lichthelligkeit übernehmen","follow_color":"Lichtfarbe übernehmen","donate":"FlexButton unterstützen","unplaced":"Nicht genug Rasterplatz","undo":"Rückgängig","redo":"Wiederholen","add":"Hinzufügen","duplicate":"Duplizieren","delete":"Löschen","outer_grid":"Kartenraster","inner_grid":"Button-Raster","layout":"Reihenfolge & Position","general":"Allgemein","elements":"Elemente","element_settings":"Element-Einstellungen","preview":"Vorschau","cols":"Spalten","rows":"Zeilen","x":"Spalte","y":"Zeile","w":"Breite","h":"Höhe","layer":"Ebene","position_mode":"Positionierung","fixed":"Fest","auto":"Automatisch","occupied":"Belegt","overlap":"Überlappungen","outside":"Außerhalb der Form","shape":"Form","light_entities":"Lichtentitäten (Komma-getrennt)","text":"Text","entity":"Entität","attribute":"Attribut","unit":"Einheit","up":"Hoch","down":"Runter","square":"Quadrat","rounded_square":"Abgerundetes Quadrat","hexagon":"Hexagon","rounded_hexagon":"Abgerundetes Hexagon","circle":"Kreis","rectangle":"Rechteck","rounded_rectangle":"Abgerundetes Rechteck","sensor":"Sensor","light":"Licht","temperature":"Temperatur","humidity":"Luftfeuchte","co2":"CO₂","window":"Fenster","door":"Tür","lock":"Schloss","switch":"Schalter","cover":"Rollo","battery":"Batterie","offline":"Offline","media":"Medien","presence":"Anwesenheit","power":"Ein/Aus","line":"Linie","progress":"Fortschritt","ring":"Ring","image":"Bild","spacer":"Abstandshalter","brightness":"Helligkeit","color":"Farbe"},"en":{"prototype":"Development prototype","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Follow light brightness","follow_color":"Follow light color","donate":"Support FlexButton","unplaced":"Not enough grid space","undo":"Undo","redo":"Redo","add":"Add","duplicate":"Duplicate","delete":"Delete","outer_grid":"Outer grid","inner_grid":"Inner grid","layout":"Layout & position","general":"General","elements":"Elements","element_settings":"Element settings","preview":"Preview","cols":"Columns","rows":"Rows","x":"Column","y":"Row","w":"Width","h":"Height","layer":"Layer","position_mode":"Placement","fixed":"Fixed","auto":"Automatic","occupied":"Occupied","overlap":"Overlaps","outside":"Outside shape","shape":"Shape","light_entities":"Light entities (comma separated)","text":"Text","entity":"Entity","attribute":"Attribute","unit":"Unit","up":"Up","down":"Down","square":"Square","rounded_square":"Rounded square","hexagon":"Hexagon","rounded_hexagon":"Rounded hexagon","circle":"Circle","rectangle":"Rectangle","rounded_rectangle":"Rounded rectangle","sensor":"Sensor","light":"Light","temperature":"Temperature","humidity":"Humidity","co2":"CO₂","window":"Window","door":"Door","lock":"Lock","switch":"Switch","cover":"Cover","battery":"Battery","offline":"Offline","media":"Media","presence":"Presence","power":"On/Off","line":"Line","progress":"Progress","ring":"Ring","image":"Image","spacer":"Spacer","brightness":"Brightness","color":"Color"},"es":{"prototype":"Prototipo de desarrollo","button":"Botón","name":"Nombre","icon":"Icono","follow_brightness":"Seguir brillo de luz","follow_color":"Seguir color de luz","donate":"Apoyar FlexButton","unplaced":"Espacio insuficiente","undo":"Deshacer","redo":"Rehacer","add":"Añadir","duplicate":"Duplicar","delete":"Eliminar","outer_grid":"Cuadrícula exterior","inner_grid":"Cuadrícula interior","layout":"Diseño y posición","general":"General","elements":"Elementos","element_settings":"Ajustes del elemento","preview":"Vista previa","cols":"Columnas","rows":"Filas","x":"Columna","y":"Fila","w":"Anchura","h":"Altura","layer":"Capa","position_mode":"Posición","fixed":"Fija","auto":"Automática","occupied":"Ocupadas","overlap":"Solapamientos","outside":"Fuera de la forma","shape":"Forma","light_entities":"Luces (separadas por comas)","text":"Texto","entity":"Entidad","attribute":"Atributo","unit":"Unidad","up":"Subir","down":"Bajar","square":"Cuadrado","rounded_square":"Cuadrado redondeado","hexagon":"Hexágono","rounded_hexagon":"Hexágono redondeado","circle":"Círculo","rectangle":"Rectángulo","rounded_rectangle":"Rectángulo redondeado","sensor":"Sensor","light":"Luz","temperature":"Temperatura","humidity":"Humedad","co2":"CO₂","window":"Ventana","door":"Puerta","lock":"Cerradura","switch":"Interruptor","cover":"Persiana","battery":"Batería","offline":"Sin conexión","media":"Multimedia","presence":"Presencia","power":"Encendido/apagado","line":"Línea","progress":"Progreso","ring":"Anillo","image":"Imagen","spacer":"Espaciador","brightness":"Brillo","color":"Color"},"it":{"prototype":"Prototipo di sviluppo","button":"Pulsante","name":"Nome","icon":"Icona","follow_brightness":"Segui luminosità","follow_color":"Segui colore luce","donate":"Sostieni FlexButton","unplaced":"Spazio insufficiente","undo":"Annulla","redo":"Ripeti","add":"Aggiungi","duplicate":"Duplica","delete":"Elimina","outer_grid":"Griglia esterna","inner_grid":"Griglia interna","layout":"Disposizione e posizione","general":"Generale","elements":"Elementi","element_settings":"Impostazioni elemento","preview":"Anteprima","cols":"Colonne","rows":"Righe","x":"Colonna","y":"Riga","w":"Larghezza","h":"Altezza","layer":"Livello","position_mode":"Posizione","fixed":"Fissa","auto":"Automatica","occupied":"Occupate","overlap":"Sovrapposizioni","outside":"Fuori dalla forma","shape":"Forma","light_entities":"Luci (separate da virgole)","text":"Testo","entity":"Entità","attribute":"Attributo","unit":"Unità","up":"Su","down":"Giù","square":"Quadrato","rounded_square":"Quadrato arrotondato","hexagon":"Esagono","rounded_hexagon":"Esagono arrotondato","circle":"Cerchio","rectangle":"Rettangolo","rounded_rectangle":"Rettangolo arrotondato","sensor":"Sensore","light":"Luce","temperature":"Temperatura","humidity":"Umidità","co2":"CO₂","window":"Finestra","door":"Porta","lock":"Serratura","switch":"Interruttore","cover":"Tapparella","battery":"Batteria","offline":"Offline","media":"Media","presence":"Presenza","power":"On/Off","line":"Linea","progress":"Progresso","ring":"Anello","image":"Immagine","spacer":"Spaziatore","brightness":"Luminosità","color":"Colore"}};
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

const EDITOR_CSS = '.fb-panel{display:grid;gap:8px}.fb-panel details{border:1px solid var(--divider-color,#8885);border-radius:8px;padding:8px}.fb-panel summary{cursor:pointer;font-weight:600}.fb-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.fb-row select{flex:1;min-width:80px}.fb-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:8px}.fb-panel input,.fb-panel select,.fb-panel textarea{font:inherit;min-width:0;color:var(--primary-text-color);background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#8885);border-radius:6px;padding:6px;box-sizing:border-box}.fb-panel textarea{width:100%;min-height:110px}.fb-grid{display:grid;position:relative;min-height:170px;aspect-ratio:1.35;touch-action:none;border:1px solid var(--divider-color,#8888);overflow:hidden}.fb-cell{box-sizing:border-box;border:1px solid #8883;min-width:0;pointer-events:none}.fb-cell.used{background:#438ad933}.fb-cell.collision{background:repeating-linear-gradient(45deg,#d34c4c88 0 3px,#d34c4c22 3px 6px)}.fb-cell.outside{background:repeating-linear-gradient(135deg,#8885 0 3px,transparent 3px 6px)}.fb-box{position:relative;z-index:2;min-width:0;min-height:0;border:1px solid #438ad9;background:#438ad92a;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:11px;cursor:grab;touch-action:none;padding:2px;box-sizing:border-box;text-align:center}.fb-box.selected{z-index:4;border:2px solid var(--primary-color,#438ad9)}.fb-handle{position:absolute;bottom:0;right:0;width:18px;height:18px;background:var(--primary-color,#438ad9);cursor:nwse-resize;touch-action:none}.fb-legend{font-size:12px;color:var(--secondary-text-color);line-height:1.5}.fb-error{color:var(--error-color,#b00020)}.fb-preview{max-width:100%;pointer-events:none}.fb-panel button:disabled{opacity:.5}.fb-panel .fb-box:focus-visible{outline:2px solid var(--primary-color)}';
const SHAPES=['square','rounded_square','hexagon','rounded_hexagon','circle','rectangle','rounded_rectangle'];
const TYPES=['name','text','sensor','light','temperature','humidity','co2','window','door','lock','switch','cover','battery','offline','media','presence','power','icon','line','progress','ring','image','spacer','brightness','color'];
class FlexButtonEditor extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.selectedButton=null;this.selectedElement=null;this.scope='outer';this.undoStack=[];this.redoStack=[];this._opened=new Set(['layout']);}
  setConfig(c){if(this.config&&JSON.stringify(c)===JSON.stringify(this.config))return;this.config=normalizeEditorConfig(c);this.undoStack=[];this.redoStack=[];this.render();}
  set hass(h){const old=this._hass?.language;this._hass=h;if(old!==h?.language)this.render();else if(this.preview)this.preview.hass=h;}
  t(key){return tr(this._hass,key);}
  emit(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:structuredClone(this.config)},bubbles:true,composed:true}));}
  change(fn){this.undoStack.push(structuredClone(this.config));if(this.undoStack.length>50)this.undoStack.shift();this.redoStack=[];fn();this.render();this.emit();}
  history(undo){const from=undo?this.undoStack:this.redoStack,to=undo?this.redoStack:this.undoStack;if(!from.length)return;to.push(structuredClone(this.config));this.config=from.pop();this.render();this.emit();}
  action(parent,key,fn,disabled=false){const e=node('button');e.type='button';e.textContent=this.t(key);e.disabled=disabled;e.addEventListener('click',fn);parent.append(e);return e;}
  field(parent,key,value,fn,opts={}){
    const l=node('label');l.textContent=this.t(key);const e=node(opts.options?'select':'input');if(opts.options){for(const v of opts.options){const o=node('option');o.value=v;o.textContent=this.t(v);e.append(o);}}else{e.type=opts.type||'text';if(opts.min!==undefined)e.min=opts.min;if(opts.max!==undefined)e.max=opts.max;}
    if(e.type==='checkbox')e.checked=!!value;else e.value=value??'';
    e.addEventListener('change',()=>fn(e.type==='checkbox'?e.checked:e.type==='number'?Number(e.value):e.value));l.append(e);parent.append(l);return e;
  }
  section(root,key){const d=node('details');d.open=this._opened.has(key);const s=node('summary');s.textContent=this.t(key);d.append(s);d.addEventListener('toggle',()=>{if(d.open)this._opened.add(key);else this._opened.delete(key);});root.append(d);return d;}
  selected(){const a=this.config.buttons;let b=a.find(b=>b.id===this.selectedButton);if(!b){b=a[0];this.selectedButton=b?.id||null;}return b;}
  posFields(parent,item,g){
    const p=rect(item.position,g),row=node('div','fb-fields');parent.append(row);
    this.field(row,'position_mode',item.position?.mode||'fixed',v=>this.change(()=>{item.position={...p,...(v==='auto'?{mode:'auto'}:{})};}),{options:['fixed','auto']});
    for(const k of ['x','y','w','h'])this.field(row,k,p[k],v=>this.change(()=>{item.position={...rect({...p,[k]:v},g),...(item.position?.mode==='auto'?{mode:'auto'}:{})};}),{type:'number',min:1,max:k==='x'||k==='w'?g.cols:g.rows});
    if(this.scope==='inner')this.field(row,'layer',item.z??1,v=>this.change(()=>{item.z=int(v,1,-100,100);}),{type:'number',min:-100,max:100});
  }
  resizeGrid(parent,g,fn){const row=node('div','fb-fields');parent.append(row);for(const k of ['cols','rows'])this.field(row,k,g[k],v=>this.change(()=>fn(grid({...g,[k]:v}))),{type:'number',min:1,max:20});}
  raster(root,items,g,shape,selected,select){
    const wrap=node('div','fb-grid');wrap.style.gridTemplate='repeat('+g.rows+',minmax(0,1fr)) / repeat('+g.cols+',minmax(0,1fr))';root.append(wrap);
    const legend=node('div','fb-legend');root.append(legend);
    const paint=(list)=>{
      const l=layout(list,g);wrap.replaceChildren();
      for(let y=1;y<=g.rows;y++)for(let x=1;x<=g.cols;x++){const ids=l.occupied.get(x+':'+y)||[];const c=node('div','fb-cell');if(ids.length)c.classList.add('used');if(ids.length>1)c.classList.add('collision');if(cellOutside(shape,{x,y},g))c.classList.add('outside');c.style.gridArea=y+' / '+x;c.title=ids.map(id=>list.find(i=>i.id===id)?.name||list.find(i=>i.id===id)?.type||id).join(', ');wrap.append(c);}
      let outside=0;for(const item of list){const p=l.positions.get(item.id);if(!p)continue;if(cells(p).some(k=>{const [x,y]=k.split(':').map(Number);return cellOutside(shape,{x,y},g);}))outside++;
        const box=node('div','fb-box');box.setAttribute('role','button');box.tabIndex=0;box.textContent=item.name||this.t(item.type||'button');box.title=box.textContent+' ('+p.x+', '+p.y+')';if(item.id===selected)box.classList.add('selected');box.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;
        box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(item.id);}});
        const handle=node('span','fb-handle');handle.setAttribute('aria-hidden','true');box.append(handle);wrap.append(box);
        box.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;ev.preventDefault();const bounds=wrap.getBoundingClientRect(),startX=ev.clientX,startY=ev.clientY,resize=ev.target===handle;let next=p,moved=false;box.setPointerCapture(ev.pointerId);
          const move=e=>{const dx=Math.round((e.clientX-startX)*g.cols/bounds.width),dy=Math.round((e.clientY-startY)*g.rows/bounds.height);if(dx||dy)moved=true;next=resize?rect({...p,w:clamp(p.w+dx,1,g.cols-p.x+1),h:clamp(p.h+dy,1,g.rows-p.y+1)},g):rect({...p,x:p.x+dx,y:p.y+dy},g);box.style.gridArea=next.y+' / '+next.x+' / span '+next.h+' / span '+next.w;const projected=layout(list.map(a=>a.id===item.id?{...a,position:next}:a),g);for(const c of wrap.querySelectorAll('.fb-cell')){const [y,x]=c.style.gridArea.split('/').map(Number);const n=projected.occupied.get(x+':'+y)?.length||0;c.classList.toggle('used',n>0);c.classList.toggle('collision',n>1);}};
          const clean=()=>{box.removeEventListener('pointermove',move);box.removeEventListener('pointerup',up);box.removeEventListener('pointercancel',cancel);};const up=()=>{clean();if(moved)this.change(()=>{item.position=next;if(this.scope==='inner')this.selectedElement=item.id;else this.selectedButton=item.id;});else select(item.id);};const cancel=()=>{clean();this.render();};box.addEventListener('pointermove',move);box.addEventListener('pointerup',up);box.addEventListener('pointercancel',cancel);
        });
      }
      legend.textContent=this.t('occupied')+': '+l.occupied.size+' / '+(g.cols*g.rows)+' · '+this.t('overlap')+': '+l.collisions.length+' · '+this.t('outside')+': '+outside+' · '+this.t('unplaced')+': '+l.unplaced.length;legend.classList.toggle('fb-error',!!(l.collisions.length||outside||l.unplaced.length));
    };paint(items);
  }
  render(){if(!this.config)return;this.shadowRoot.replaceChildren();const st=node('style');st.textContent=css+EDITOR_CSS;const root=node('div','editor fb-panel');this.shadowRoot.append(st,root);const title=node('strong');title.textContent=this.t('prototype');root.append(title);
    const hist=node('div','fb-row');root.append(hist);this.action(hist,'undo',()=>this.history(true),!this.undoStack.length);this.action(hist,'redo',()=>this.history(false),!this.redoStack.length);
    const b=this.selected();const list=this.config.buttons;const row=node('div','fb-row');root.append(row);const sel=node('select');sel.setAttribute('aria-label',this.t('button'));for(const a of list){const o=node('option');o.value=a.id;o.textContent=a.name||a.id;sel.append(o);}sel.value=b?.id||'';sel.addEventListener('change',()=>{this.selectedButton=sel.value;this.selectedElement=null;this.render();});row.append(sel);
    this.action(row,'add',()=>this.change(()=>{const id=stableId(list,'button');list.push({id,name:this.t('button'),icon:'mdi:home',position:{mode:'auto',w:1,h:1},elements:[]});this.selectedButton=id;}),list.length>=20);
    this.action(row,'duplicate',()=>this.change(()=>{const copy=structuredClone(b);copy.id=stableId(list,'button');copy.position={...copy.position,mode:'auto'};list.push(copy);this.selectedButton=copy.id;}),!b||list.length>=20);
    this.action(row,'delete',()=>this.change(()=>{this.config.buttons=list.filter(a=>a!==b);this.selectedButton=null;}),list.length<=1);
    const mode=node('div','fb-row');root.append(mode);this.action(mode,'outer_grid',()=>{this.scope='outer';this.render();});this.action(mode,'inner_grid',()=>{this.scope='inner';this.render();},!b);
    const panel=this.section(root,'layout');const outerG=grid(this.config.grid);
    if(this.scope==='outer'){this.resizeGrid(panel,outerG,newG=>{this.config.buttons=resizeItems(list,outerG,newG);this.config.grid=newG;});this.raster(panel,list,outerG,'rectangle',b?.id,id=>{this.selectedButton=id;this.render();});if(b)this.posFields(panel,b,outerG);}
    if(b){const general=this.section(root,'general');for(const k of ['name','icon'])this.field(general,k,b[k],v=>this.change(()=>{b[k]=v;}));this.field(general,'shape',b.shape||'rounded_rectangle',v=>this.change(()=>{b.shape=v;}),{options:SHAPES});this.field(general,'light_entities',(b.light_entities||[]).join(', '),v=>this.change(()=>{b.light_entities=v.split(',').map(s=>s.trim()).filter(Boolean); }));for(const k of ['follow_brightness','follow_color'])this.field(general,k,b.main?.[k]!==false,v=>this.change(()=>{b.main={...b.main,[k]:v};}),{type:'checkbox'});
      const ig=grid(b.grid||this.config.inner_grid),els=b.elements||[];
      if(this.scope==='inner'){this.resizeGrid(panel,ig,newG=>{b.elements=resizeItems(els,ig,newG);b.grid=newG;});this.raster(panel,els,ig,b.shape||'rounded_rectangle',this.selectedElement,id=>{this.selectedElement=id;this.render();});}
      const elements=this.section(root,'elements');const elrow=node('div','fb-row');elements.append(elrow);const type=node('select');for(const t of TYPES){const o=node('option');o.value=t;o.textContent=this.t(t);type.append(o);}elrow.append(type);
      this.action(elrow,'add',()=>this.change(()=>{const id=stableId(els,'element');b.elements=[...els,{id,type:type.value,position:{mode:'auto',w:2,h:1}}];this.selectedElement=id;this.scope='inner';}),els.length>=50);
      for(const item of els){const er=node('div','fb-row');elements.append(er);const choose=node('button');choose.type='button';choose.textContent=(item.id===this.selectedElement?'● ':'')+(item.name||this.t(item.type));choose.addEventListener('click',()=>{this.selectedElement=item.id;this.scope='inner';this.render();});er.append(choose);const i=els.indexOf(item);this.action(er,'up',()=>this.change(()=>{[els[i-1],els[i]]=[els[i],els[i-1]];}),i===0);this.action(er,'down',()=>this.change(()=>{[els[i+1],els[i]]=[els[i],els[i+1]];}),i===els.length-1);this.action(er,'delete',()=>this.change(()=>{b.elements=els.filter(e=>e!==item);if(this.selectedElement===item.id)this.selectedElement=null;}));}
      const item=els.find(e=>e.id===this.selectedElement);if(item){const edit=this.section(root,'element_settings');this._opened.add('element_settings');edit.open=true;for(const k of ['name','text','entity','attribute','unit'])this.field(edit,k,item[k]||'',v=>this.change(()=>{if(v)item[k]=v;else delete item[k];}));this.posFields(edit,item,ig);}
      const preview=this.section(root,'preview');this.preview=node('flexbutton-card','fb-preview');preview.append(this.preview);this.preview.setConfig({grid:{cols:1,rows:2},buttons:[{...b,position:{x:1,y:1,w:1,h:2}}]});if(this._hass)this.preview.hass=this._hass;
    }
    const a=node('a');a.href='https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4';a.target='_blank';a.rel='noopener noreferrer';a.textContent=this.t('donate');root.append(a);
  }
}
if(!customElements.get('flexbutton-card'))customElements.define('flexbutton-card',FlexButtonCard);
if(!customElements.get('flexbutton-card-editor'))customElements.define('flexbutton-card-editor',FlexButtonEditor);
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==='flexbutton-card'))window.customCards.push({type:'flexbutton-card',name:'FlexButton',description:'Configurable button grid – development prototype',preview:true});

})();

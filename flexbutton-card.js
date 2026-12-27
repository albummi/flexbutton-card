/* FlexButton 0.0.3-dev – development prototype, not a release. */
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

/* State and entity evaluation. No device actions in pure helpers. */
const asList=v=>Array.isArray(v)?v:typeof v==='string'&&v?[v]:[];
const validState=s=>s&&!['unknown','unavailable'].includes(s.state);
const numeric=v=>v!==null&&v!==undefined&&v!==''&&typeof v!=='boolean'&&Number.isFinite(Number(v))?Number(v):null;
const truthStates=['on','true','open','home','playing','unlocked','detected','active'];
const falseStates=['off','false','closed','not_home','locked','clear','idle','inactive'];
const kindMatch=(id,s,type)=>{
  const d=id.split('.')[0],c=s?.attributes?.device_class;
  switch(type){case 'light':case 'brightness':case 'color':case 'power':return d==='light';
  case 'temperature':return c==='temperature'||(d==='climate'&&s.attributes.current_temperature!==undefined);
  case 'humidity':return c==='humidity'||(d==='climate'&&s.attributes.current_humidity!==undefined);
  case 'co2':return c==='carbon_dioxide';case 'window':return d==='binary_sensor'&&c==='window';
  case 'door':return d==='binary_sensor'&&['door','opening','garage_door'].includes(c);
  case 'lock':case 'switch':case 'cover':return d===type;case 'battery':return c==='battery';
  case 'media':return d==='media_player';case 'presence':return d==='person'||(d==='binary_sensor'&&['presence','occupancy'].includes(c));case 'offline':return true;default:return false;}
};
const AREA_CACHE=new WeakMap();
function areaEntities(h,area){
  if(!area||!h?.entities)return [];
  let entry=AREA_CACHE.get(h.entities);if(!entry||entry.devices!==h.devices){const map=new Map();for(const [id,e] of Object.entries(h.entities)){if(e.hidden||e.hidden_by)continue;const a=e.area_id||h.devices?.[e.device_id]?.area_id;if(a){if(!map.has(a))map.set(a,[]);map.get(a).push(id);}}entry={devices:h.devices,map};AREA_CACHE.set(h.entities,entry);}return entry.map.get(area)||[];
}
function entitiesFor(h,b,e){
  const own=[...asList(e.entities),...asList(e.entity)],mode=e.source||(own.length?'manual':'auto');const exclude=new Set(asList(e.exclude));const area=e.area||b.area;
  const auto=areaEntities(h,area).filter(id=>kindMatch(id,h.states[id],e.type));
  const ids=mode==='manual'?own:[...asList(e.include),...auto];return [...new Set(ids)].filter(id=>!exclude.has(id)&&typeof id==='string'&&id.includes('.'));
}
function stateValue(s,e){
  if(!validState(s))return null;if(e.attribute)return s.attributes?.[e.attribute]??null;
  if(e.type==='temperature'&&s.attributes?.current_temperature!==undefined)return s.attributes.current_temperature;
  if(e.type==='humidity'&&s.attributes?.current_humidity!==undefined)return s.attributes.current_humidity;
  if(['brightness','light'].includes(e.type)&&s.state==='on')return Math.round((numeric(s.attributes?.brightness)??255)*100/255);
  if(['brightness','light'].includes(e.type)&&s.state==='off')return 0;
  if(e.type==='cover'&&s.attributes?.current_position!==undefined)return s.attributes.current_position;
  return s.state;
}
function isActive(s,e){
  if(e.type==='offline')return s?.state==='unavailable';if(e.type==='battery')return s?.state==='unavailable'||(validState(s)&&(s.state==='on'||(numeric(s.state)!==null&&numeric(s.state)<(numeric(e.limit)??10))));
  if(!validState(s))return false;
  return truthStates.includes(s.state)||['heat','cool','paused','opening','closing','cleaning','returning'].includes(s.state);
}
function summaryValue(states,e){
  const values=states.map(s=>stateValue(s,e)).filter(v=>v!==null&&v!==undefined);
  const numbers=values.map(numeric).filter(v=>v!==null);
  const active=states.filter(s=>isActive(s,e)).length;
  if(e.text_mode==='count')return active+'/'+states.length;
  if(e.text_mode==='active_count')return String(active);
  if(e.text_mode==='inactive_count')return String(states.length-active);
  if(e.text_mode==='custom')return e.text||'';
  if(e.text_mode==='name')return states[0]?.attributes?.friendly_name||'—';
  if(['window','door','lock','switch','power','presence','battery','offline'].includes(e.type)&&e.text_mode!=='value')return active+'/'+states.length;
  if(e.text_mode==='average'||(!e.text_mode&&numbers.length&&numbers.length===values.length)){return numbers.length?String(Number((numbers.reduce((a,b)=>a+b,0)/numbers.length).toFixed(int(e.decimals,1,0,6)))):'—';}
  return values.length?String(values[0]):'—';
}
function conditionActive(s,c={}){
  if(!validState(s))return false;let raw=c.attribute?s.attributes?.[c.attribute]:s.state;
  if(c.attribute==='volume_level'&&numeric(raw)!==null)raw=numeric(raw)*100;
  const n=numeric(raw),v=numeric(c.value),a=numeric(c.from),b=numeric(c.to);
  switch(c.trigger||'true'){case 'above':return n!==null&&v!==null&&n>v;case 'below':return n!==null&&v!==null&&n<v;case 'outside':return n!==null&&a!==null&&b!==null&&(n<Math.min(a,b)||n>Math.max(a,b));case 'false':return falseStates.includes(String(raw));case 'equals':return String(raw)===String(c.value);default:return truthStates.includes(String(raw));}
}
function displayVisible(h,c,states){switch(c.visibility){case 'hidden':return false;case 'active':return states.some(s=>isActive(s,c));case 'condition':return conditionActive(h.states[c.condition?.entity],c.condition);default:return true;}}
function alarmText(h,a){const s=h.states[a.entity];const value=a.attribute?s?.attributes?.[a.attribute]:s?.state;return String(a.text||'{name}: {value}').replace(/\{([^{}]+)\}/g,(all,k)=>{if(k==='value')return String(value??'—');if(k==='limit')return String(a.value??'—');if(k==='name')return s?.attributes?.friendly_name||a.entity||'—';const [id,attr]=k.split('|');const target=h.states[id];return String((attr?target?.attributes?.[attr]:target?.state)??'—');});}
function activeAlarms(h,alarms){return (alarms||[]).filter(a=>conditionActive(h.states[a.entity],a)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));}

const I18N = {"de":{"prototype":"Entwicklungsprototyp","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Lichthelligkeit übernehmen","follow_color":"Lichtfarbe übernehmen","donate":"FlexButton unterstützen","unplaced":"Nicht genug Rasterplatz","undo":"Rückgängig","redo":"Wiederholen","add":"Hinzufügen","duplicate":"Duplizieren","delete":"Löschen","outer_grid":"Kartenraster","inner_grid":"Button-Raster","layout":"Reihenfolge & Position","general":"Allgemein","elements":"Elemente","element_settings":"Element-Einstellungen","preview":"Vorschau","cols":"Spalten","rows":"Zeilen","x":"Spalte","y":"Zeile","w":"Breite","h":"Höhe","layer":"Ebene","position_mode":"Positionierung","fixed":"Fest","auto":"Automatisch","occupied":"Belegt","overlap":"Überlappungen","outside":"Außerhalb","shape":"Form","light_entities":"Lichtentitäten (Komma-getrennt)","text":"Text","entity":"Entität","attribute":"Attribut","unit":"Einheit","up":"Hoch","down":"Runter","square":"Quadrat","rounded_square":"Abgerundetes Quadrat","hexagon":"Hexagon","rounded_hexagon":"Abgerundetes Hexagon","circle":"Kreis","rectangle":"Rechteck","rounded_rectangle":"Abgerundetes Rechteck","sensor":"Sensor","light":"Licht","temperature":"Temperatur","humidity":"Luftfeuchte","co2":"CO₂","window":"Fenster","door":"Tür","lock":"Schloss","switch":"Schalter","cover":"Rollo","battery":"Batterie","offline":"Offline","media":"Medien","presence":"Anwesenheit","power":"Ein/Aus","line":"Linie","progress":"Fortschritt","ring":"Ring","image":"Bild","spacer":"Abstandshalter","brightness":"Helligkeit","color":"Farbe","area":"Bereich","entities":"Entitäten","source":"Quelle","manual":"Manuell","include":"Include","exclude":"Exclude","visibility":"Sichtbarkeit","always":"Immer","active":"Wenn aktiv","hidden":"Ausgeblendet","display":"Anzeige","both":"Icon und Text","text_plain":"Text ohne Hintergrund","text_mode":"Textmodus","average":"Durchschnitt","value":"Wert","count":"Anzahl","active_count":"Anzahl aktiv","inactive_count":"Anzahl inaktiv","custom":"Manuell","confirm":"Gruppenaktion bestätigen","confirm_on":"Ausgewählte Geräte einschalten?","confirm_off":"Ausgewählte Geräte ausschalten?","close":"Schließen","min":"Minimum","max":"Maximum","actions":"Aktionen","tap":"Tippen","double_tap":"Doppeltippen","hold":"Halten","inherit":"Übernehmen","none":"Keine","more-info":"Mehr Infos","toggle":"Umschalten","navigate":"Navigation","dialog":"Dialog","url":"URL","navigation_path":"Navigationspfad","url_path":"URL","alarms":"Alarme","trigger":"Trigger","target":"Ziel","main":"Main-Icon","card":"Karte","element":"Element","element_id":"Element-ID","show":"Darstellung","icon_big":"Großes Icon","card_icon":"Fläche + Icon","card_text":"Fläche + Text","card_text_icon":"Fläche + Text + Icon","text_icon":"Text + Icon","effect":"Effekt","static":"Statisch","pulse":"Pulsieren","above":"Oberhalb","below":"Unterhalb","true":"Wahr","false":"Falsch","from":"Von","to":"Bis","priority":"Priorität"},"en":{"prototype":"Development prototype","button":"Button","name":"Name","icon":"Icon","follow_brightness":"Follow light brightness","follow_color":"Follow light color","donate":"Support FlexButton","unplaced":"Not enough grid space","undo":"Undo","redo":"Redo","add":"Add","duplicate":"Duplicate","delete":"Delete","outer_grid":"Outer grid","inner_grid":"Inner grid","layout":"Layout & position","general":"General","elements":"Elements","element_settings":"Element settings","preview":"Preview","cols":"Columns","rows":"Rows","x":"Column","y":"Row","w":"Width","h":"Height","layer":"Layer","position_mode":"Placement","fixed":"Fixed","auto":"Automatic","occupied":"Occupied","overlap":"Overlaps","outside":"Outside","shape":"Shape","light_entities":"Light entities (comma separated)","text":"Text","entity":"Entity","attribute":"Attribute","unit":"Unit","up":"Up","down":"Down","square":"Square","rounded_square":"Rounded square","hexagon":"Hexagon","rounded_hexagon":"Rounded hexagon","circle":"Circle","rectangle":"Rectangle","rounded_rectangle":"Rounded rectangle","sensor":"Sensor","light":"Light","temperature":"Temperature","humidity":"Humidity","co2":"CO₂","window":"Window","door":"Door","lock":"Lock","switch":"Switch","cover":"Cover","battery":"Battery","offline":"Offline","media":"Media","presence":"Presence","power":"On/Off","line":"Line","progress":"Progress","ring":"Ring","image":"Image","spacer":"Spacer","brightness":"Brightness","color":"Color","area":"Area","entities":"Entities","source":"Source","manual":"Manual","include":"Include","exclude":"Exclude","visibility":"Visibility","always":"Always","active":"When active","hidden":"Hidden","display":"Display","both":"Icon and text","text_plain":"Plain text","text_mode":"Text mode","average":"Average","value":"Value","count":"Count","active_count":"Active count","inactive_count":"Inactive count","custom":"Custom","confirm":"Confirm group action","confirm_on":"Turn selected devices on?","confirm_off":"Turn selected devices off?","close":"Close","min":"Minimum","max":"Maximum","actions":"Actions","tap":"Tap","double_tap":"Double tap","hold":"Hold","inherit":"Inherit","none":"None","more-info":"More info","toggle":"Toggle","navigate":"Navigate","dialog":"Dialog","url":"URL","navigation_path":"Navigation path","url_path":"URL","alarms":"Alarms","trigger":"Trigger","target":"Target","main":"Main icon","card":"Card","element":"Element","element_id":"Element ID","show":"Show","icon_big":"Large icon","card_icon":"Surface + icon","card_text":"Surface + text","card_text_icon":"Surface + text + icon","text_icon":"Text + icon","effect":"Effect","static":"Static","pulse":"Pulse","above":"Above","below":"Below","true":"True","false":"False","from":"From","to":"To","priority":"Priority"},"es":{"prototype":"Prototipo de desarrollo","button":"Botón","name":"Nombre","icon":"Icono","follow_brightness":"Seguir brillo de luz","follow_color":"Seguir color de luz","donate":"Apoyar FlexButton","unplaced":"Espacio insuficiente","undo":"Deshacer","redo":"Rehacer","add":"Añadir","duplicate":"Duplicar","delete":"Eliminar","outer_grid":"Cuadrícula exterior","inner_grid":"Cuadrícula interior","layout":"Diseño y posición","general":"General","elements":"Elementos","element_settings":"Ajustes del elemento","preview":"Vista previa","cols":"Columnas","rows":"Filas","x":"Columna","y":"Fila","w":"Anchura","h":"Altura","layer":"Capa","position_mode":"Posición","fixed":"Fija","auto":"Automática","occupied":"Ocupadas","overlap":"Solapamientos","outside":"Fuera","shape":"Forma","light_entities":"Luces (separadas por comas)","text":"Texto","entity":"Entidad","attribute":"Atributo","unit":"Unidad","up":"Subir","down":"Bajar","square":"Cuadrado","rounded_square":"Cuadrado redondeado","hexagon":"Hexágono","rounded_hexagon":"Hexágono redondeado","circle":"Círculo","rectangle":"Rectángulo","rounded_rectangle":"Rectángulo redondeado","sensor":"Sensor","light":"Luz","temperature":"Temperatura","humidity":"Humedad","co2":"CO₂","window":"Ventana","door":"Puerta","lock":"Cerradura","switch":"Interruptor","cover":"Persiana","battery":"Batería","offline":"Sin conexión","media":"Multimedia","presence":"Presencia","power":"Encendido/apagado","line":"Línea","progress":"Progreso","ring":"Anillo","image":"Imagen","spacer":"Espaciador","brightness":"Brillo","color":"Color","area":"Área","entities":"Entidades","source":"Fuente","manual":"Manual","include":"Incluir","exclude":"Excluir","visibility":"Visibilidad","always":"Siempre","active":"Cuando activo","hidden":"Oculto","display":"Visualización","both":"Icono y texto","text_plain":"Texto sin fondo","text_mode":"Modo de texto","average":"Promedio","value":"Valor","count":"Recuento","active_count":"Activos","inactive_count":"Inactivos","custom":"Personalizado","confirm":"Confirmar acción de grupo","confirm_on":"¿Encender dispositivos?","confirm_off":"¿Apagar dispositivos?","close":"Cerrar","min":"Mínimo","max":"Máximo","actions":"Acciones","tap":"Toque","double_tap":"Doble toque","hold":"Mantener","inherit":"Heredar","none":"Ninguna","more-info":"Más información","toggle":"Alternar","navigate":"Navegar","dialog":"Diálogo","url":"URL","navigation_path":"Ruta de navegación","url_path":"URL","alarms":"Alarmas","trigger":"Disparador","target":"Objetivo","main":"Icono principal","card":"Tarjeta","element":"Elemento","element_id":"ID de elemento","show":"Mostrar","icon_big":"Icono grande","card_icon":"Superficie + icono","card_text":"Superficie + texto","card_text_icon":"Superficie + texto + icono","text_icon":"Texto + icono","effect":"Efecto","static":"Estático","pulse":"Pulso","above":"Superior","below":"Inferior","true":"Verdadero","false":"Falso","from":"Desde","to":"Hasta","priority":"Prioridad"},"it":{"prototype":"Prototipo di sviluppo","button":"Pulsante","name":"Nome","icon":"Icona","follow_brightness":"Segui luminosità","follow_color":"Segui colore luce","donate":"Sostieni FlexButton","unplaced":"Spazio insufficiente","undo":"Annulla","redo":"Ripeti","add":"Aggiungi","duplicate":"Duplica","delete":"Elimina","outer_grid":"Griglia esterna","inner_grid":"Griglia interna","layout":"Disposizione e posizione","general":"Generale","elements":"Elementi","element_settings":"Impostazioni elemento","preview":"Anteprima","cols":"Colonne","rows":"Righe","x":"Colonna","y":"Riga","w":"Larghezza","h":"Altezza","layer":"Livello","position_mode":"Posizione","fixed":"Fissa","auto":"Automatica","occupied":"Occupate","overlap":"Sovrapposizioni","outside":"Fuori","shape":"Forma","light_entities":"Luci (separate da virgole)","text":"Testo","entity":"Entità","attribute":"Attributo","unit":"Unità","up":"Su","down":"Giù","square":"Quadrato","rounded_square":"Quadrato arrotondato","hexagon":"Esagono","rounded_hexagon":"Esagono arrotondato","circle":"Cerchio","rectangle":"Rettangolo","rounded_rectangle":"Rettangolo arrotondato","sensor":"Sensore","light":"Luce","temperature":"Temperatura","humidity":"Umidità","co2":"CO₂","window":"Finestra","door":"Porta","lock":"Serratura","switch":"Interruttore","cover":"Tapparella","battery":"Batteria","offline":"Offline","media":"Media","presence":"Presenza","power":"On/Off","line":"Linea","progress":"Progresso","ring":"Anello","image":"Immagine","spacer":"Spaziatore","brightness":"Luminosità","color":"Colore","area":"Area","entities":"Entità","source":"Fonte","manual":"Manuale","include":"Includi","exclude":"Escludi","visibility":"Visibilità","always":"Sempre","active":"Quando attivo","hidden":"Nascosto","display":"Visualizzazione","both":"Icona e testo","text_plain":"Testo senza sfondo","text_mode":"Modalità testo","average":"Media","value":"Valore","count":"Conteggio","active_count":"Attivi","inactive_count":"Inattivi","custom":"Personalizzato","confirm":"Conferma azione di gruppo","confirm_on":"Accendere i dispositivi?","confirm_off":"Spegnere i dispositivi?","close":"Chiudi","min":"Minimo","max":"Massimo","actions":"Azioni","tap":"Tocco","double_tap":"Doppio tocco","hold":"Pressione","inherit":"Eredita","none":"Nessuna","more-info":"Più informazioni","toggle":"Commutare","navigate":"Naviga","dialog":"Dialogo","url":"URL","navigation_path":"Percorso di navigazione","url_path":"URL","alarms":"Allarmi","trigger":"Trigger","target":"Destinazione","main":"Icona principale","card":"Scheda","element":"Elemento","element_id":"ID elemento","show":"Mostra","icon_big":"Icona grande","card_icon":"Superficie + icona","card_text":"Superficie + testo","card_text_icon":"Superficie + testo + icona","text_icon":"Testo + icona","effect":"Effetto","static":"Statico","pulse":"Impulso","above":"Sopra","below":"Sotto","true":"Vero","false":"Falso","from":"Da","to":"A","priority":"Priorità"}};
const tr=(h,k)=>I18N[(h?.language||'en').slice(0,2)]?.[k]||I18N.en[k]||k;
const node=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
const css=`:host{display:block}.grid{display:grid;gap:8px;grid-auto-rows:64px}.tile{position:relative;display:grid;isolation:isolate;overflow:hidden;background:var(--ha-card-background,var(--card-background-color,#fff));color:var(--primary-text-color);border:1px solid var(--divider-color,#8883);border-radius:16px;box-sizing:border-box;container-type:size}.square,.rectangle{border-radius:0}.circle{border-radius:50%}.hexagon{clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);border-radius:0}.rounded_hexagon{clip-path:polygon(28% 0,72% 0,78% 3%,98% 43%,100% 50%,98% 57%,78% 97%,72% 100%,28% 100%,22% 97%,2% 57%,0 50%,2% 43%,22% 3%)}.main{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;transition:opacity .2s,color .2s}.main ha-icon{--mdc-icon-size:58cqmin}.inner{display:grid;position:absolute;inset:6px;pointer-events:none}.item{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;font-size:clamp(10px,8cqmin,20px);font-weight:500;pointer-events:none}.item ha-icon{--mdc-icon-size:clamp(12px,12cqmin,30px)}.warn{color:var(--error-color,#b00020);font-size:12px}.editor{display:grid;gap:12px}.editor button{font:inherit;padding:8px;border:1px solid var(--divider-color,#8885);background:var(--card-background-color,#fff);color:var(--primary-text-color);border-radius:8px}.editor label{display:grid;gap:4px}.editor a{color:var(--primary-color,#1680bc)}@media(prefers-reduced-motion:reduce){.main{transition:none}}`;

const RUNTIME_CSS='.tile{cursor:pointer}.tile:focus-visible,.item:focus-visible{outline:2px solid var(--primary-color)}.item.interactive{pointer-events:auto;cursor:pointer;gap:3px}.item .fb-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.item button{color:inherit;background:transparent;border:none;padding:2px;cursor:pointer;font:inherit}.item input{min-width:0;max-width:100%;width:100%;pointer-events:auto}.item .bar{position:relative;width:100%;height:65%;border-radius:8px;overflow:hidden;background:#8883;display:grid;place-items:center}.item .bar-fill{position:absolute;inset:0;transform-origin:left center;background:var(--primary-color,#438ad9);opacity:.5}.item .bar span{z-index:1}.item .ring{border-radius:50%;aspect-ratio:1;max-width:100%;max-height:100%;height:100%;display:grid;place-items:center}.item .ring span{border-radius:50%;background:var(--card-background-color,#fff);width:75%;height:75%;display:grid;place-items:center}.item img{max-width:100%;max-height:100%;object-fit:contain}.item hr{border:0;background:currentColor;width:100%;height:1px}.alarm-active{box-shadow:inset 0 0 0 2px var(--alarm-color,#e34c4c)}.alarm-pulse{animation:fb-alarm 1.2s ease-in-out infinite}@keyframes fb-alarm{0%,100%{opacity:1}50%{opacity:.45}}.alarm-message{pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--alarm-color,#e34c4c);font-weight:600;z-index:101}.fb-dialog{border:1px solid var(--divider-color,#8886);background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:16px;max-width:min(440px,90vw);width:90vw;max-height:80vh;overflow:auto;box-sizing:border-box}.fb-dialog::backdrop{background:#0007}.fb-dialog .fb-row{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--divider-color,#8883)}.fb-dialog button{background:transparent;color:inherit;border:1px solid var(--divider-color,#8885);border-radius:8px;padding:8px;cursor:pointer}.fb-dialog input{max-width:100%;min-width:0}.fb-dialog .fb-grow{flex:1}.tile[hidden],.item[hidden],.alarm-message[hidden],.item [hidden]{display:none!important}.tile.square,.tile.rounded_square,.tile.circle{aspect-ratio:1;align-self:center;justify-self:center;width:100%;max-height:100%}.tile.rounded_square{border-radius:16px}.tile.circle{border-radius:50%}@media(prefers-reduced-motion:reduce){.alarm-pulse{animation:none}}';
const DEFAULT_ICONS={light:'mdi:lightbulb',temperature:'mdi:thermometer',humidity:'mdi:water-percent',co2:'mdi:molecule-co2',window:'mdi:window-closed',door:'mdi:door-closed',lock:'mdi:lock',switch:'mdi:toggle-switch',cover:'mdi:blinds',battery:'mdi:battery',offline:'mdi:wifi-off',media:'mdi:music',presence:'mdi:account',power:'mdi:power',icon:'mdi:gesture-tap',sensor:'mdi:gauge'};
function placeNode(n,p){n.style.gridArea=p.y+' / '+p.x+' / span '+p.h+' / span '+p.w;}
function gesture(n,actions){
  let hold=null,click=null,held=false,start=null;
  n.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopPropagation();start=[e.clientX,e.clientY];held=false;clearTimeout(hold);if(actions.hold)hold=setTimeout(()=>{held=true;actions.hold();},500);});
  n.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10){clearTimeout(hold);held=true;}});
  n.addEventListener('pointerup',e=>{e.stopPropagation();clearTimeout(hold);start=null;if(held)return;if(actions.double_tap){if(click){clearTimeout(click);click=null;actions.double_tap();}else click=setTimeout(()=>{click=null;actions.tap?.();},250);}else actions.tap?.();});
  for(const name of ['pointercancel','pointerleave'])n.addEventListener(name,()=>{clearTimeout(hold);held=true;start=null;});
  n.addEventListener('keydown',e=>{if(e.target!==n)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();actions.tap?.();}});
  n.addEventListener('contextmenu',e=>{if(actions.hold)e.preventDefault();});
}
class FlexButtonCard extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.views=[];this.watch=[];}
  setConfig(config){if(!Array.isArray(config.buttons)||!config.buttons.length||config.buttons.length>20)throw Error('buttons: 1–20');this.config=normalizeEditorConfig(config);this.build();if(this._hass)this.update();}
  set hass(h){const old=this._hass;this._hass=h;if(!old||old.entities!==h.entities||old.devices!==h.devices||old.language!==h.language||this.watch.some(id=>old.states[id]!==h.states[id]))this.update();}
  get hass(){return this._hass;}
  t(k){return tr(this._hass,k);}
  ids(b,e){return entitiesFor(this._hass,b,e);}
  more(id){if(id)this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));}
  run(a,b,e){
    if(!a||a.action==='none'||!this._hass)return;const h=this._hass,id=a.entity||a.entity_id||(e?this.ids(b,e)[0]:b.entity||b.light_entity||asList(b.light_entities)[0]);
    switch(a.action){case 'more-info':this.more(id);break;case 'toggle':if(validState(h.states[id]))h.callService('homeassistant','toggle',{entity_id:id});break;
    case 'navigate':if(typeof a.navigation_path==='string'&&/^(\/(?!\/)|#)/.test(a.navigation_path)){history.pushState(null,'',a.navigation_path);window.dispatchEvent(new CustomEvent('location-changed'));}break;
    case 'url':if(typeof a.url_path==='string'&&/^https?:\/\//i.test(a.url_path))window.open(a.url_path,'_blank','noopener,noreferrer');break;
    case 'perform-action':case 'call-service':{const s=String(a.perform_action||a.service||'').split('.');if(s.length===2&&s.every(x=>/^[a-z0-9_]+$/.test(x))){const data={...(a.service_data||a.data||{})};if(id&&!data.entity_id&&!a.target)data.entity_id=id;h.callService(s[0],s[1],data,a.target);}break;}
    case 'fire-dom-event':this.dispatchEvent(new CustomEvent('ll-custom',{detail:a,bubbles:true,composed:true}));break;
    case 'dialog':case '__dlg':this.openDialog(b,e);break;}
  }
  bind(n,b,e){const a={};for(const kind of ['tap','double_tap','hold']){const k=kind+'_action';let cfg=e?.[k]??b[k];if(!cfg&&kind==='tap')cfg=e&&['window','door','lock','switch','cover','battery','offline','power','presence','light'].includes(e.type)?{action:'dialog'}:{action:'more-info'};if(cfg&&cfg.action!=='none')a[kind]=()=>this.run(cfg,b,e);}
    n.tabIndex=0;n.setAttribute('role','button');gesture(n,a);}
  groupPower(b,e){const ids=this.ids(b,e).filter(id=>['on','off'].includes(this._hass.states[id]?.state));if(!ids.length)return;const off=ids.some(id=>this._hass.states[id].state==='on');if(e.confirm&&!window.confirm(this.t(off?'confirm_off':'confirm_on')))return;this._hass.callService('homeassistant',off?'turn_off':'turn_on',{entity_id:ids});}
  lightControl(parent,b,e,type){const input=node('input');input.type=type==='brightness'?'range':'color';if(type==='brightness'){input.min='0';input.max='100';}input.setAttribute('aria-label',this.t(type));for(const event of ['pointerdown','pointerup','click','keydown','pointermove'])input.addEventListener(event,x=>x.stopPropagation());
    const set=()=>{const ids=this.ids(b,e).filter(id=>validState(this._hass.states[id])&&(type==='brightness'?this._hass.states[id].attributes?.supported_color_modes?.some(m=>m!=='onoff'):this._hass.states[id].attributes?.supported_color_modes?.some(m=>['hs','xy','rgb','rgbw','rgbww'].includes(m))));if(!ids.length)return;const data={entity_id:ids};if(type==='brightness')data.brightness_pct=Number(input.value);else data.rgb_color=[1,3,5].map(i=>parseInt(input.value.slice(i,i+2),16));this._hass.callService('light','turn_on',data);};input.addEventListener('change',set);parent.append(input);return input;}
  updateControl(input,states,type){const compatible=states.filter(s=>validState(s)&&s.attributes?.supported_color_modes?.some(m=>type==='brightness'?m!=='onoff':['hs','xy','rgb','rgbw','rgbww'].includes(m)));input.disabled=!compatible.length;if(!compatible.length)return;if(type==='brightness')input.value=String(Math.round(compatible.reduce((v,s)=>v+(s.state==='off'?0:(numeric(s.attributes?.brightness)??255)/255*100),0)/compatible.length));else{const rgbColors=compatible.map(s=>rgb(s.attributes||{})).filter(Boolean);if(rgbColors.length)input.value='#'+[0,1,2].map(i=>Math.round(rgbColors.reduce((v,c)=>v+c[i],0)/rgbColors.length).toString(16).padStart(2,'0')).join('');}}
  openDialog(b,e){if(!this._hass)return;this.dialog?.remove();const d=node('dialog','fb-dialog');this.dialog=d;const close=node('button');close.textContent=this.t('close');close.addEventListener('click',()=>d.close());d.append(close);const title=node('h3');title.textContent=b.name||this.t(e?.type||'button');d.append(title);const item=e||{type:'light',entities:b.light_entities,entity:b.light_entity};const ids=this.ids(b,item);for(const id of ids){const s=this._hass.states[id];const r=node('div','fb-row'),name=node('button','fb-grow');name.textContent=s?.attributes?.friendly_name||id;name.addEventListener('click',()=>this.more(id));r.append(name);const label=node('span');label.textContent=s?.state||'—';r.append(label);if(validState(s)&&['on','off'].includes(s.state)&&['light','switch','fan','input_boolean'].includes(id.split('.')[0])){const sw=node('button');sw.textContent=this.t('power');sw.addEventListener('click',()=>this._hass.callService('homeassistant','toggle',{entity_id:id}));r.append(sw);}d.append(r);}
    if(item.type==='light'||item.type==='brightness'||item.type==='color'){for(const t of ['brightness','color']){const control=this.lightControl(d,b,item,t);this.updateControl(control,ids.map(id=>this._hass.states[id]),t);}}
    d.addEventListener('close',()=>{d.remove();if(this.dialog===d)this.dialog=null;},{once:true});this.shadowRoot.append(d);d.showModal();}
  build(){this.shadowRoot.replaceChildren();const st=node('style');st.textContent=css+RUNTIME_CSS;const wrap=node('div','grid');this.wrap=wrap;this.shadowRoot.append(st,wrap);const g=grid(this.config.grid);wrap.style.gridTemplateColumns='repeat('+g.cols+',minmax(0,1fr))';wrap.style.gap=int(this.config.gap,8,0,40)+'px';const buttons=this.config.buttons;const l=layout(buttons,g);this.views=[];this.watch=[];
    for(const b of buttons){const p=l.positions.get(b.id);if(!p)continue;const tile=node('div','tile');tile.classList.add(SHAPES.includes(b.shape)?b.shape:'rounded_rectangle');placeNode(tile,p);const main=node('div','main'),icon=node('ha-icon');icon.setAttribute('icon',b.icon||'mdi:home');main.append(icon);const inner=node('div','inner');const ig=grid(b.grid||this.config.inner_grid);inner.style.gridTemplate='repeat('+ig.rows+',minmax(0,1fr)) / repeat('+ig.cols+',minmax(0,1fr))';tile.append(main,inner);wrap.append(tile);this.bind(tile,b);const els=(b.elements||[]).slice(0,50);const ll=layout(els,ig);const iv=[];
      for(const e of els){const ep=ll.positions.get(e.id);if(!ep||e.type==='spacer')continue;const n=node('div','item');placeNode(n,ep);n.style.zIndex=String(int(e.z,1,-100,100));inner.append(n);const v={e,n};
        if(['brightness','color'].includes(e.type)){n.classList.add('interactive');v.input=this.lightControl(n,b,e,e.type);}
        else if(e.type==='power'){n.classList.add('interactive');const p=node('button'),ic=node('ha-icon');ic.setAttribute('icon','mdi:power');p.append(ic);p.setAttribute('aria-label',this.t('power'));const txt=node('button');n.append(p,txt);for(const c of [p,txt])for(const ev of ['pointerdown','pointerup'])c.addEventListener(ev,a=>a.stopPropagation());p.addEventListener('click',()=>this.groupPower(b,e));txt.addEventListener('click',()=>this.openDialog(b,e));v.text=txt;}
        else if(e.type==='line'){n.append(node('hr'));}
        else if(e.type==='image'){v.image=node('img');v.image.alt=e.name||'';n.append(v.image);}
        else if(['progress','ring'].includes(e.type)){v.graph=node('div',e.type==='ring'?'ring':'bar');if(e.type==='progress'){v.fill=node('div','bar-fill');v.graph.append(v.fill);}v.text=node('span');v.graph.append(v.text);n.append(v.graph);}
        else{if(e.icon||DEFAULT_ICONS[e.type]){v.icon=node('ha-icon');v.icon.setAttribute('icon',e.icon||DEFAULT_ICONS[e.type]);n.append(v.icon);}v.text=node('span','fb-text');n.append(v.text);}
        if(!['brightness','color','power','line'].includes(e.type)){n.classList.add('interactive');this.bind(n,b,e);}iv.push(v);}
      const alarm=node('div','alarm-message');inner.append(alarm);alarm.hidden=true;this.views.push({b,tile,main,icon,inner,iv,alarm,ig});
      if(ll.unplaced.length){const warning=node('div','warn');warning.textContent=this.t('unplaced');tile.append(warning);}}
    if(l.unplaced.length){const w=node('div','warn');w.textContent=this.t('unplaced');this.shadowRoot.append(w);}}
  update(){if(!this._hass||!this.config)return;const h=this._hass,watched=new Set();const watch=ids=>{ids.forEach(id=>watched.add(id));return ids.map(id=>h.states[id]);};const allAlarms=[];const trackCondition=c=>{if(c?.entity)watched.add(c.entity);};
    for(const {b,tile,main,icon,iv,alarm,ig} of this.views){const source=b.light_entity?[b.light_entity]:asList(b.light_entities).length?b.light_entities:this.ids(b,{type:'light'});const lights=watch(source);const a=lightAppearance(lights,b.main||{});main.style.color=a.color;main.style.opacity=a.opacity;trackCondition(b.condition);tile.style.visibility=displayVisible(h,b,lights)?'visible':'hidden';
      for(const n of [tile,main,...iv.map(v=>v.n)]){n.classList.remove('alarm-active','alarm-pulse');n.style.removeProperty('--alarm-color');}
      for(const v of iv){const {e,n}=v;const ids=this.ids(b,e),states=watch(ids);trackCondition(e.condition);n.hidden=!displayVisible(h,e,states);let value=e.type==='name'?b.name||'':e.type==='text'?e.text||'':summaryValue(states,e);
        let unit=e.unit??(e.type==='light'||e.type==='brightness'?'%':states.find(validState)?.attributes?.unit_of_measurement||'');if(['window','door','lock','switch','power','presence','battery','offline','text','name'].includes(e.type))unit=e.unit||'';
        if(v.input){if(this.shadowRoot.activeElement!==v.input)this.updateControl(v.input,states,e.type);}
        if(v.text){if(e.type==='media'&&states[0]?.state==='playing')value=states[0].attributes?.media_title||value;v.text.textContent=value==='—'||!unit?value:value+' '+unit;v.text.hidden=e.display==='icon';}
        if(v.icon){v.icon.hidden=['text','text_plain'].includes(e.display);v.icon.style.color=e.color|| (states.some(s=>isActive(s,e))?'var(--primary-color)':'var(--secondary-text-color)');}
        if(v.graph){const val=numeric(value),lo=numeric(e.min)??0,hi=numeric(e.max)??100;const f=val!==null&&hi>lo?clamp((val-lo)/(hi-lo),0,1):0;if(v.fill)v.fill.style.transform='scaleX('+f+')';else v.graph.style.background='conic-gradient(var(--primary-color,#438ad9) '+(f*360)+'deg,#8883 0)';}
        if(v.image){const url=e.image||states[0]?.attributes?.entity_picture||'';if(/^(https?:\/\/|\/(?!\/))/i.test(url)){if(v.image.getAttribute('src')!==url)v.image.setAttribute('src',url);}else v.image.removeAttribute('src');}
      }
      const alarms=(b.alarms||[]).slice(0,10);for(const alarmConfig of alarms){trackCondition(alarmConfig);for(const m of String(alarmConfig.text||'').matchAll(/\{([a-z0-9_]+\.[a-z0-9_]+)(?:\|[^}]+)?\}/gi))watched.add(m[1]);}const active=activeAlarms(h,alarms);const seen=new Set();alarm.hidden=true;alarm.textContent='';
      for(const al of active){const target=al.target||'button';if(target==='card'){allAlarms.push(al);continue;}const dest=target==='main'?main:target==='element'?iv.find(v=>v.e.id===al.element_id)?.n:tile;const mode=al.show||'card';if(dest&&!seen.has(dest)&&mode.includes('card')){seen.add(dest);dest.style.setProperty('--alarm-color',al.color||'var(--error-color,#e34c4c)');dest.classList.add('alarm-active');if(al.effect==='pulse')dest.classList.add('alarm-pulse');}
        if(alarm.hidden&&(mode.includes('text')||mode.includes('icon'))){alarm.hidden=false;placeNode(alarm,rect(al.position||{x:1,y:1,w:ig.cols,h:2},ig));alarm.style.setProperty('--alarm-color',al.color||'var(--error-color,#e34c4c)');if(mode.includes('icon')){const i=node('ha-icon');i.setAttribute('icon',al.icon||'mdi:alert');alarm.append(i);}if(mode.includes('text'))alarm.append(document.createTextNode(alarmText(h,al)));}}
    }
    const cardAlarm=allAlarms.sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0))[0];this.wrap.classList.toggle('alarm-active',!!cardAlarm);this.wrap.classList.toggle('alarm-pulse',cardAlarm?.effect==='pulse');if(cardAlarm)this.wrap.style.setProperty('--alarm-color',cardAlarm.color||'var(--error-color,#e34c4c)');this.watch=[...watched];
  }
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
  actionFields(parent,c){for(const k of ['tap','double_tap','hold']){const field=k+'_action';this.field(parent,k,c[field]?.action||'inherit',v=>this.change(()=>{if(v==='inherit')delete c[field];else c[field]={...c[field],action:v};}),{options:['inherit','none','more-info','toggle','navigate','dialog','url']});if(['navigate','url'].includes(c[field]?.action)){const path=c[field].action==='navigate'?'navigation_path':'url_path';this.field(parent,path,c[field][path]||'',v=>this.change(()=>{c[field][path]=v;}));}}}
  alarmFields(parent,b,g){const alarms=b.alarms||[];this.action(parent,'add',()=>this.change(()=>{b.alarms=[...alarms,{id:stableId(alarms,'alarm'),entity:'',trigger:'above',value:0,priority:0,target:'button',show:'card_text_icon',effect:'pulse'}];}),alarms.length>=10);
    for(const a of alarms){const d=node('details');parent.append(d);const s=node('summary');s.textContent=a.entity||this.t('alarms');d.append(s);for(const k of ['entity','attribute','text','color','icon'])this.field(d,k,a[k]||'',v=>this.change(()=>{a[k]=v;}));for(const k of ['value','from','to','priority'])this.field(d,k,a[k]??0,v=>this.change(()=>{a[k]=v;}),{type:'number'});
      for(const [k,options,def] of [['trigger',['above','below','outside','true','false'],'above'],['target',['main','button','card','element'],'button'],['show',['icon','icon_big','card','card_icon','card_text','card_text_icon','text','text_icon'],'card'],['effect',['static','pulse'],'pulse']])this.field(d,k,a[k]||def,v=>this.change(()=>{a[k]=v;}),{options});
      if(a.target==='element')this.field(d,'element_id',a.element_id||'',v=>this.change(()=>{a.element_id=v;}));
      this.posFields(d,a,g);this.action(d,'delete',()=>this.change(()=>{b.alarms=alarms.filter(x=>x!==a);}));}}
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
    if(b){const general=this.section(root,'general');for(const k of ['name','icon','area','entity'])this.field(general,k,b[k],v=>this.change(()=>{b[k]=v;}));this.field(general,'shape',b.shape||'rounded_rectangle',v=>this.change(()=>{b.shape=v;}),{options:SHAPES});this.field(general,'light_entities',(b.light_entities||[]).join(', '),v=>this.change(()=>{b.light_entities=v.split(',').map(s=>s.trim()).filter(Boolean); }));for(const k of ['follow_brightness','follow_color'])this.field(general,k,b.main?.[k]!==false,v=>this.change(()=>{b.main={...b.main,[k]:v};}),{type:'checkbox'});
      const ig=grid(b.grid||this.config.inner_grid),els=b.elements||[];
      if(this.scope==='inner'){this.resizeGrid(panel,ig,newG=>{b.elements=resizeItems(els,ig,newG);b.grid=newG;});this.raster(panel,els,ig,b.shape||'rounded_rectangle',this.selectedElement,id=>{this.selectedElement=id;this.render();});}
      const elements=this.section(root,'elements');const elrow=node('div','fb-row');elements.append(elrow);const type=node('select');for(const t of TYPES){const o=node('option');o.value=t;o.textContent=this.t(t);type.append(o);}elrow.append(type);
      this.action(elrow,'add',()=>this.change(()=>{const id=stableId(els,'element');b.elements=[...els,{id,type:type.value,position:{mode:'auto',w:2,h:1}}];this.selectedElement=id;this.scope='inner';}),els.length>=50);
      for(const item of els){const er=node('div','fb-row');elements.append(er);const choose=node('button');choose.type='button';choose.textContent=(item.id===this.selectedElement?'● ':'')+(item.name||this.t(item.type));choose.addEventListener('click',()=>{this.selectedElement=item.id;this.scope='inner';this.render();});er.append(choose);const i=els.indexOf(item);this.action(er,'up',()=>this.change(()=>{[els[i-1],els[i]]=[els[i],els[i-1]];}),i===0);this.action(er,'down',()=>this.change(()=>{[els[i+1],els[i]]=[els[i],els[i+1]];}),i===els.length-1);this.action(er,'delete',()=>this.change(()=>{b.elements=els.filter(e=>e!==item);if(this.selectedElement===item.id)this.selectedElement=null;}));}
      const item=els.find(e=>e.id===this.selectedElement);if(item){const edit=this.section(root,'element_settings');this._opened.add('element_settings');edit.open=true;for(const k of ['name','text','entity','attribute','unit'])this.field(edit,k,item[k]||'',v=>this.change(()=>{if(v)item[k]=v;else delete item[k];}));this.field(edit,'entities',(item.entities||[]).join(', '),v=>this.change(()=>{item.entities=v.split(',').map(s=>s.trim()).filter(Boolean);}));
        this.field(edit,'source',item.source||(item.entity||item.entities?.length?'manual':'auto'),v=>this.change(()=>{item.source=v;}),{options:['auto','manual']});
        for(const k of ['include','exclude'])this.field(edit,k,(item[k]||[]).join(', '),v=>this.change(()=>{item[k]=v.split(',').map(s=>s.trim()).filter(Boolean);}));
        this.field(edit,'visibility',item.visibility||'always',v=>this.change(()=>{item.visibility=v;}),{options:['always','active','hidden']});
        this.field(edit,'display',item.display||'both',v=>this.change(()=>{item.display=v;}),{options:['both','icon','text','text_plain']});
        this.field(edit,'text_mode',item.text_mode||'average',v=>this.change(()=>{item.text_mode=v;}),{options:['average','value','count','active_count','inactive_count','name','custom']});
        for(const k of ['icon','color','image'])this.field(edit,k,item[k]||'',v=>this.change(()=>{item[k]=v;}));
        if(item.type==='power')this.field(edit,'confirm',!!item.confirm,v=>this.change(()=>{item.confirm=v;}),{type:'checkbox'});
        if(['ring','progress'].includes(item.type))for(const k of ['min','max'])this.field(edit,k,item[k]??(k==='min'?0:100),v=>this.change(()=>{item[k]=v;}),{type:'number'});
        this.actionFields(edit,item);this.posFields(edit,item,ig);}
      const actions=this.section(root,'actions');this.actionFields(actions,b);const alarms=this.section(root,'alarms');this.alarmFields(alarms,b,ig);const preview=this.section(root,'preview');this.preview=node('flexbutton-card','fb-preview');preview.append(this.preview);this.preview.setConfig({grid:{cols:1,rows:2},buttons:[{...b,position:{x:1,y:1,w:1,h:2}}]});if(this._hass)this.preview.hass=this._hass;
    }
    const a=node('a');a.href='https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4';a.target='_blank';a.rel='noopener noreferrer';a.textContent=this.t('donate');root.append(a);
  }
}
if(!customElements.get('flexbutton-card'))customElements.define('flexbutton-card',FlexButtonCard);
if(!customElements.get('flexbutton-card-editor'))customElements.define('flexbutton-card-editor',FlexButtonEditor);
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==='flexbutton-card'))window.customCards.push({type:'flexbutton-card',name:'FlexButton',description:'Configurable button grid – development prototype',preview:true});

})();

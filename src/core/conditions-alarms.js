/* FlexButton core: conditions-alarms. */
function conditionActive(s,c={}){
  if(!validState(s))return false;let raw=c.attribute?s.attributes?.[c.attribute]:s.state;
  if(c.time_since===true)raw=elapsedMinutes(s,c.attribute||'last_changed');
  else if(c.attribute==='volume_level'&&numeric(raw)!==null)raw=numeric(raw)*100;
  if(raw===undefined||raw===null)return false;const n=numeric(raw),v=numeric(c.value),a=numeric(c.from),b=numeric(c.to);
  switch(c.trigger||'true'){case 'above':return n!==null&&v!==null&&n>v;case 'below':return n!==null&&v!==null&&n<v;case 'at_least':return n!==null&&v!==null&&n>=v;case 'at_most':return n!==null&&v!==null&&n<=v;case 'inside':return n!==null&&a!==null&&b!==null&&n>=Math.min(a,b)&&n<=Math.max(a,b);case 'outside':return n!==null&&a!==null&&b!==null&&(n<Math.min(a,b)||n>Math.max(a,b));case 'false':return falseStates.includes(String(raw).toLowerCase());case 'equals':return String(raw)===String(c.value);default:return truthStates.includes(String(raw).toLowerCase());}
}
// An explicit entity always wins. Without one, a rule uses the element's own
// valid values: numeric averages or any matching binary state.
function ownCondition(h,c,states=[],element={}){
  if(!c)return false;if(Array.isArray(c.all)&&!c.all.every(q=>ownCondition(h,q,states,element)))return false;if(c.entity)return conditionActive(h.states[c.entity],c);
  if(c.time_since===true)return states.some(s=>conditionActive(s,c));
  if(['above','below','at_least','at_most','inside','outside'].includes(c.trigger)){
    const vals=states.filter(validState).map(s=>numeric(stateValue(s,{...element,attribute:c.attribute||element.attribute}))).filter(v=>v!==null);
    if(!vals.length)return false;
    const value=vals.reduce((a,b)=>a+b,0)/vals.length*(c.attribute==='volume_level'?100:1);
    const copy={...c};delete copy.attribute;return conditionActive({state:String(value)},copy);
  }
  return states.some(s=>conditionActive(s,c));
}
function displayVisible(h,c,states){switch(c.visibility){case 'hidden':return false;case 'active':return states.some(s=>isActive(s,c));case 'condition':return ownCondition(h,c.condition,states,c);default:return true;}}
function alarmText(h,a){
  const s=h.states[a.entity];
  const format=(st)=>{if(!st)return '—';try{if(typeof h.formatEntityState==='function')return h.formatEntityState(st);}catch(_){}return st.state;};
  let value=a.attribute?s?.attributes?.[a.attribute]:format(s);
  if(a.attribute==='volume_level'&&numeric(value)!==null)value=Math.round(numeric(value)*1000)/10;
  else if(a.attribute&&typeof value==='number')value=Math.round(value*10)/10;
  if(a.text_mode==='value'){
    const raw=a.time_since===true?elapsedMinutes(s,a.attribute||'last_changed'):a.attribute?s?.attributes?.[a.attribute]:s?.state;
    if(!validState(s)||raw===null||raw===undefined||raw==='')return '—';
    const n=numeric(raw),unit=a.unit??(a.time_since===true?'min':a.attribute==='volume_level'?'%':a.attribute?'':s.attributes?.unit_of_measurement||'');
    const number=n===null?String(raw):new Intl.NumberFormat(h.locale?.language||h.language||'en',{maximumFractionDigits:a.decimals===undefined?10:int(a.decimals,1,0,6),...(a.decimals===undefined?{}:{minimumFractionDigits:int(a.decimals,1,0,6)})}).format(a.attribute==='volume_level'&&!a.time_since?n*100:n);
    return number+(unit?' '+unit:'');
  }
  const limit=a.trigger==='outside'?[a.from??'',a.to??''].join('–'):a.value??'—';
  return String(a.text||'{name}: {value}').replace(/\{([^{}]+)\}/g,(all,k)=>{if(k==='value')return String(value??'—');if(k==='limit')return String(limit);if(k==='name')return s?.attributes?.friendly_name||a.entity||'—';const [id,attr]=k.split('|');const target=h.states[id];return String((attr?target?.attributes?.[attr]:format(target))??'—');});
}
function activeAlarms(h,alarms){return (alarms||[]).filter(a=>conditionActive(h.states[a.entity],a)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));}

/* Config schema and reusable templates. Local fields override the shared template.
   Local element/alarms arrays are complete overrides, never implicitly merged. */
function matchingStyle(h,rules,states=[],element={}){
  const selected=(rules||[]).filter(r=>r&&ownCondition(h,r,states,element)).sort((a,b)=>(numeric(b.priority)??0)-(numeric(a.priority)??0));
  const style={};for(const r of selected)for(const k of ['icon','color','background','text','animation','image','opacity'])if(style[k]===undefined&&r[k]!==undefined&&r[k]!=='')style[k]=r[k];
  return style;
}
function alarmPosition(a,g){return rect(a.position||{x:1,y:1,w:g.cols,h:Math.min(2,g.rows)},g);}
function alarmLayer(a){return int(a.z,101,-100,110);}
function alarmPlan(alarms,targetKey,gridSize,previewAll=false){
  const surface=new Map(),messages=[],occupied=new Map();
  for(const a of alarms){const target=targetKey(a),show=a.show||'card';if((show.includes('card')||show.includes('frame')||a.effect==='frame')&&!surface.has(target))surface.set(target,a);
    if(!show.includes('icon')&&!show.includes('text'))continue;
    const pos=alarmPosition(a,gridSize);const features=[];
    for(const f of ['icon','text'])if(show.includes(f)&&(previewAll||cells(pos).every(k=>!occupied.get(k)?.has(f))))features.push(f);
    if(!features.length)continue;
    for(const k of cells(pos)){if(!occupied.has(k))occupied.set(k,new Set());for(const f of features)occupied.get(k).add(f);}
    messages.push({alarm:a,position:pos,features});
  }return {surface,messages};
}

/* Grid changes must not reinterpret card-level alarm coordinates as button-level coordinates. */
function resizeAlarmPositions(alarms,oldG,newG,scope){
  return (alarms||[]).map(a=>(a.target==='card')===(scope==='card')?{...a,position:{...resizeRect(rect(a.position,oldG),oldG,newG),...(a.position?.mode==='auto'?{mode:'auto'}:{})}}:a);
}
function alarmDependencies(a){
  const ids=new Set(asList(a.entity));for(const m of String(a.text||'').matchAll(/\{([a-z0-9_]+\.[a-z0-9_]+)(?:\|[^}]+)?\}/gi))ids.add(m[1]);return [...ids];
}

function elapsedMinutes(s,field='last_changed',now=Date.now()){
  const raw=s?.attributes?.[field]??(field==='last_changed'||field==='last_updated'?s?.[field]:undefined);
  if(raw==null||raw==='')return null;
  let time=typeof raw==='number'?raw:Date.parse(raw);
  if(typeof raw==='number'&&raw<1e12)time*=1000;
  return Number.isFinite(time)?Math.max(0,Math.floor((now-time)/60000)):null;
}
function elapsedLabel(minutes,language='en'){
  if(minutes===null)return '—';
  const unit=minutes<60?'minute':'hour',value=minutes<60?minutes:Math.floor(minutes/60);
  try{return new Intl.NumberFormat(language,{style:'unit',unit,unitDisplay:'long'}).format(value);}catch(_){return value+' '+unit+(value===1?'':'s');}
}
// Declarative entity placeholders only. No JS, HTML evaluation or service calls.
function entityText(h,value,track=()=>{},now=Date.now()){
  return String(value??'').replace(/\{([a-z0-9_]+\.[a-z0-9_]+)(?:\|([^{}]+))?\}/gi,(_,id,field)=>{
    track(id);const s=h.states[id];if(!s)return '—';
    if(field?.startsWith('elapsed:'))return elapsedLabel(elapsedMinutes(s,field.slice(8),now),h.locale?.language||h.language||'en');
    const v=field?s.attributes?.[field]:s.state;
    return v===null||v===undefined||v===''?'—':String(v);
  });
}
function clockDependent(config){
  if(!config||typeof config!=='object')return false;
  return config.time_since===true||Object.values(config).some(v=>typeof v==='string'?/\{[a-z0-9_]+\.[a-z0-9_]+\|elapsed:[^{}]+\}/i.test(v):v&&typeof v==='object'&&clockDependent(v));
}

// Follow the rendered CSS contour. Inset polygon edges by the stroke radius so
// the path is inside the clip rather than cutting off half the animated stroke.
function alarmFramePath(w,h,inset,clip='none',radius='0px'){
  const polygon=/^polygon\((.*)\)$/.exec(clip);
  if(polygon){
    const points=polygon[1].split(',').map(p=>p.trim().split(/\s+/)).map(([x,y])=>[parseFloat(x)*(x?.endsWith('%')?w/100:1),parseFloat(y)*(y?.endsWith('%')?h/100:1)]).filter(p=>p.every(Number.isFinite));
    if(points.length>=3){
      const area=points.reduce((s,p,i)=>{const q=points[(i+1)%points.length];return s+p[0]*q[1]-p[1]*q[0];},0),sign=area>=0?1:-1;
      const edges=points.map((p,i)=>{const q=points[(i+1)%points.length],dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy)||1;return {x:p[0]-dy/len*inset*sign,y:p[1]+dx/len*inset*sign,dx,dy};});
      const result=edges.map((b,i)=>{const a=edges[(i+edges.length-1)%edges.length],cross=a.dx*b.dy-a.dy*b.dx;if(Math.abs(cross)<1e-8)return [b.x,b.y];const t=((b.x-a.x)*b.dy-(b.y-a.y)*b.dx)/cross;return [a.x+t*a.dx,a.y+t*a.dy];});
      return 'M'+result.map(p=>p.map(x=>Math.round(x*100)/100).join(' ')).join('L')+'Z';
    }
  }
  const x=Math.min(inset,w/2),y=Math.min(inset,h/2),right=w-x,bottom=h-y;const r=String(radius).split(/\s+/),parse=(v,size)=>parseFloat(v)*(v?.endsWith('%')?size/100:1)||0,rx=Math.max(0,Math.min((right-x)/2,parse(r[0],w)-x)),ry=Math.max(0,Math.min((bottom-y)/2,parse(r[1]||r[0],h)-y));
  return 'M'+(x+rx)+' '+y+'H'+(right-rx)+'Q'+right+' '+y+' '+right+' '+(y+ry)+'V'+(bottom-ry)+'Q'+right+' '+bottom+' '+(right-rx)+' '+bottom+'H'+(x+rx)+'Q'+x+' '+bottom+' '+x+' '+(bottom-ry)+'V'+(y+ry)+'Q'+x+' '+y+' '+(x+rx)+' '+y+'Z';
}

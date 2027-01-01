const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({structuredClone});vm.runInContext(JSON.parse(fs.readFileSync('src/manifest.json','utf8')).core.map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\nObject.assign(globalThis,{grid,outerGrid,rect,layout,resizeRect,lightAppearance,mainIconAppearance,resizeItems,stableId,ensureIds,cellOutside,conditionActive,summaryValue,entitiesFor,activeAlarms,alarmText,resolveButton,starter,outerLayout,matchingStyle,exportObject,importObject,migrateRoomPilot,dialogEntries,alarmPlan,duplicateButton,resolveAction,actionEntity,shapeContains,hexPoints,resizeAlarmPositions,linkTemplate,restoreTemplateBackup,buttonLightIds,powerPlan,compatibleLight,lightTemperatureRange,dialogTree,dialogTreeKey,ownCondition,displayVisible,mainLightIds,centerRect,alarmDependencies,normalizeEditorConfig,vacuumSupports,vacuumStyle,confirmationMode,submenuEntries,submenuState,lightHS,averageHS,lightDialogTypes,newButtonPlacement,newElementPlacement,honeycombSlots,honeycombGeometry,honeycombMove,honeycombShape,outerPreset,standardSlots,freeStandardSlot,areaProposal,ROOM_AREA_ORDER,placeImportedButton,portableTemplate,layoutDraft,layoutPresetName,reorderList,effectiveButtonShape,valueGradient,viewportVisible,honeycombSize,scaledHoneycombBox,defaultButtonSize,inheritsButtonSize,sizeLayout,compactEnabled,sizeValue,compactDimensions,compactGeometry,compactColumnCount,manualPositionKey,centerHoneycomb,snapPosition,honeycombSnapSlots,nearestSnapSlot,resetManualPosition,resetStandardLayout,hexOverlap,honeySlotDestination,sameSlot,alarmPosition,alarmLayer,halfHoneycombSlots,halfVertices,polygonsOverlap,legacyRasterCount,EDITOR_PRESETS,elapsedMinutes,elapsedLabel,entityText,clockDependent,resetStandardButton,hasOuterOverrides,effectiveScaling,availableHalfSlots,setHalfSlot,setOctagonSlot,responsiveProfile,queryDynamicEntities,advancedConfig,GEOMETRY_STATS,GEOMETRY_CACHE});',c);
const g=c.grid({cols:3,rows:2});const l=c.layout([{id:'fixed',position:{x:2,y:1,w:2,h:1}},{id:'overlap',position:{x:2,y:1}},{id:'auto',position:{mode:'auto'}}],g);assert.equal(l.collisions.length,1);assert.equal(l.positions.get('auto').x,1);assert.equal(l.positions.get('auto').y,1);
const p=c.resizeRect({x:3,y:3,w:2,h:2},{cols:10,rows:10},{cols:20,rows:20});assert.equal(p.x,5);assert.equal(p.w,4);
const s=[{state:'on',attributes:{brightness:128,rgb_color:[255,0,0]}},{state:'off',attributes:{}}];assert.equal(c.lightAppearance(s).color,'rgb(255,0,0)');assert.ok(c.lightAppearance(s).opacity<.4);assert.equal(c.lightAppearance(s,{follow_brightness:false}).opacity,1);assert.equal(c.lightAppearance(s,{follow_color:false,color:'blue'}).color,'blue');assert.equal(c.lightAppearance([{state:'unavailable'}]).opacity,1);assert.equal(c.lightAppearance([{state:'off'}]).opacity,.15);
console.log('Core assertions passed');

assert.equal(c.stableId([{id:'e1'},{id:'e2'}],'e'),'e3');
assert.equal(new Set(c.ensureIds([{id:'x'},{id:'x'},{}],'e').map(a=>a.id)).size,3);
assert.equal(c.cellOutside('circle',{x:1,y:1},{cols:10,rows:10}),true);
assert.equal(c.cellOutside('circle',{x:5,y:5},{cols:10,rows:10}),false);
const converted=c.resizeItems([{id:'e',position:{mode:'auto',x:1,y:1,w:2,h:2}}],{cols:10,rows:10},{cols:20,rows:20});
assert.equal(converted[0].position.mode,'auto');assert.equal(converted[0].position.w,4);
console.log('Additional editor-core assertions passed');

const sample={states:{'sensor.a':{state:'22',attributes:{friendly_name:'A'}},'sensor.b':{state:'24',attributes:{}},'sensor.bad':{state:'unknown',attributes:{}},'binary_sensor.win':{state:'on',attributes:{device_class:'window'}}},entities:{'sensor.a':{area_id:'room'},'binary_sensor.win':{area_id:'room'}}};
assert.equal(c.summaryValue([sample.states['sensor.a'],sample.states['sensor.b'],sample.states['sensor.bad']],{type:'sensor'}),'23');
assert.equal(c.conditionActive(sample.states['sensor.bad'],{trigger:'below',value:1}),false);
assert.equal(c.conditionActive(sample.states['sensor.a'],{trigger:'above',value:20}),true);
assert.equal(c.entitiesFor(sample,{area:'room'},{type:'window'})[0],'binary_sensor.win');
assert.equal(c.activeAlarms(sample,[{entity:'sensor.a',trigger:'above',value:20,priority:1},{entity:'sensor.b',trigger:'above',value:20,priority:2}])[0].priority,2);
assert.equal(c.alarmText(sample,{entity:'sensor.a',text:'{name}: {value}'}),'A: 22');
console.log('State and alarm core assertions passed');

const template={id:'t',icon:'mdi:sofa',main:{opacity:.4},elements:[{id:'n',type:'name'}]};
assert.equal(c.resolveButton({id:'b',template_id:'t',name:'Living'},[template]).elements[0].id,'n');
assert.equal(c.resolveButton({id:'b',template_id:'t',main:{follow_color:false}},[template]).main.opacity,.4);
assert.equal(c.resolveButton({id:'b',template_id:'t',elements:[]},[template]).elements.length,0);
assert.ok(c.starter('room','Room').elements.length>4);
const large=Array.from({length:20},(_,i)=>({id:'b'+i,position:{x:1,y:1,w:2,h:2}}));
const packed=c.outerLayout(large,{cols:4,rows:4},1);
assert.equal(packed.size,20);
assert.equal(new Set([...packed.values()].map(x=>x.x+':'+x.y)).size,20);
assert.equal(c.outerLayout(large,{cols:4,rows:4},2,'reflow',new Set(['b0'])).size,19);
assert.equal(c.matchingStyle(sample,[{entity:'sensor.a',trigger:'above',value:20,priority:3,color:'red'},{entity:'sensor.a',trigger:'above',value:20,priority:1,color:'blue',text:'warm'}]).color,'red');
assert.equal(c.importObject(c.exportObject('button',{name:'X',elements:[]}),'button').name,'X');
assert.throws(()=>c.importObject('{"schema":1,"kind":"button","data":{"template_id":"missing"}}','button'));
const migrated=c.migrateRoomPilot({type:'custom:roompilot-card',area:'kitchen',temp_entity:'sensor.a',temp_text_mode:'title',future_setting:true});
assert.equal(migrated.elements.find(e=>e.id==='temp').text_mode,'name');
assert.ok(migrated.migration.unmapped.includes('future_setting'));
console.log('Template, migration, style and responsive layout checks passed');

const mp=c.migrateRoomPilot({type:'custom:roompilot-card',buttons:[{icon:'mdi:lightbulb',tap_action:{action:'toggle'}}],alarms:[{entity:'sensor.a',trigger:'above',value:20,text:'Hot'}]});
assert.equal(mp.elements.find(e=>e.id==='custom1').tap_action.action,'toggle');assert.equal(mp.alarms[0].entity,'sensor.a');
assert.equal(c.alarmText(sample,{entity:'sensor.a',trigger:'outside',from:10,to:30,text:'{limit}'}),'10–30');
const plan=c.alarmPlan([{priority:3,target:'button',show:'card_icon',position:{x:1,y:1,w:2,h:2}},{priority:2,target:'button',show:'card_text',position:{x:1,y:1,w:2,h:2}},{priority:1,target:'button',show:'icon',position:{x:1,y:1,w:2,h:2}}],a=>a.target,{cols:4,rows:4});
assert.equal(plan.surface.get('button').priority,3);assert.equal(plan.messages.length,2);
assert.equal(c.dialogEntries(sample,{area:'room'},{type:'window'})[0].id,'binary_sensor.win');
console.log('Dialog, alarm plan and migration checks passed');

assert.equal(c.shapeContains('hexagon',.1,.5),true);
assert.equal(c.shapeContains('hexagon',.1,.05),false);
assert.equal(c.shapeContains('rounded_hexagon',.25,0),false);
assert.ok(c.hexPoints(true).length>6);
const original={id:'a',elements:[{id:'one',type:'text'}],alarms:[{id:'warning',target:'element',element_id:'one'}]};
const duplicate=c.duplicateButton(original,[original]);assert.notEqual(duplicate.id,original.id);assert.notEqual(duplicate.elements[0].id,'one');assert.equal(duplicate.alarms[0].element_id,duplicate.elements[0].id);assert.equal(original.alarms[0].element_id,'one');
const parent={tap_action:{action:'toggle'},entity:'light.a'};const child={type:'sensor',entity:'sensor.b'};
assert.equal(c.resolveAction(parent,child,'tap').element,undefined);
assert.equal(c.resolveAction(parent,{...child,tap_action:{action:'none'}},'tap').action.action,'none');
assert.equal(c.resolveAction({}, {type:'light'},'double_tap').action.action,'toggle');
assert.equal(c.summaryValue([{state:'on'},{state:'unavailable'}],{type:'switch'}),'1/1');
console.log('Shape, duplication, inheritance and valid-state checks passed');

const alarmPositions=[{id:'inner',target:'button',position:{x:2,y:2,w:2,h:2}},{id:'outer',target:'card',position:{x:2,y:2,w:2,h:2}}];
const resizedInner=c.resizeAlarmPositions(alarmPositions,{cols:4,rows:4},{cols:8,rows:8},'button');assert.equal(resizedInner[0].position.w,4);assert.equal(resizedInner[1].position.w,2);
const resizedOuter=c.resizeAlarmPositions(alarmPositions,{cols:4,rows:4},{cols:8,rows:8},'card');assert.equal(resizedOuter[0].position.w,2);assert.equal(resizedOuter[1].position.w,4);
const linked=c.linkTemplate({...original,name:'Original',area:'room',entity:'light.local'},template,[]);
assert.equal(linked.entity,'light.local');assert.equal(c.resolveButton(linked,[template]).elements[0].id,'n');
assert.equal(c.restoreTemplateBackup(linked).elements[0].id,'one');
console.log('Scoped alarm resizing and recoverable template links passed');

const powerH={states:{'light.group':{state:'on',attributes:{entity_id:['light.a','light.b']}},'light.a':{state:'off',attributes:{supported_color_modes:['color_temp'],min_color_temp_kelvin:2700,max_color_temp_kelvin:5000,color_temp_kelvin:3000}},'light.b':{state:'on',attributes:{supported_color_modes:['color_temp'],min_color_temp_kelvin:2200,max_color_temp_kelvin:4000,color_temp_kelvin:3500}},'binary_sensor.door':{state:'on',attributes:{}},'switch.bad':{state:'unavailable',attributes:{}}},entities:{'light.group':{area_id:'r'},'light.a':{area_id:'r'},'light.b':{area_id:'r'}}};
assert.equal(c.entitiesFor(powerH,{area:'r'},{type:'power'})[0],'light.group');
assert.equal(c.entitiesFor(powerH,{area:'r',light_entity:'light.a'},{type:'power'})[0],'light.a');
assert.equal(c.entitiesFor(powerH,{area:'r',light_entities:['light.a','light.b']},{type:'brightness'}).length,2);
assert.equal(c.powerPlan(powerH,['light.a','light.b','binary_sensor.door','switch.bad','light.a']).targets.length,2);
assert.equal(c.powerPlan(powerH,['light.a','light.b']).action,'turn_off');
assert.equal(c.powerPlan(powerH,['light.a']).action,'turn_on');
assert.equal(c.compatibleLight(powerH.states['light.a'],'color'),false);
assert.equal(c.compatibleLight(powerH.states['light.a'],'color_temperature'),true);
const range=c.lightTemperatureRange([powerH.states['light.a'],powerH.states['light.b']]);assert.equal(range.min,2700);assert.equal(range.max,4000);assert.equal(range.value,3250);
console.log('Power target safety and color-temperature capability tests passed');

const nested={states:{'light.g':{state:'on',attributes:{entity_id:['light.a','light.nested','light.a']}},'light.a':{state:'on',attributes:{}},'light.nested':{state:'on',attributes:{entity_id:['light.g','light.b']}},'light.b':{state:'off',attributes:{}}}};
const hierarchy=c.dialogTree(nested,{}, {type:'light',entity:'light.g'});
assert.equal(hierarchy.length,1);assert.equal(hierarchy[0].children.length,2);
assert.equal(hierarchy[0].children[1].children.length,1);assert.equal(hierarchy[0].children[1].children[0].id,'light.b');
assert.equal(c.dialogTree(nested,{}, {type:'light',entity:'light.g',exclude:['light.a']})[0].children.length,1);
assert.equal(c.powerPlan(nested,['light.g']).targets[0],'light.g');
console.log('Group hierarchy, cycle protection and group service semantics passed');

assert.equal(c.powerPlan({states:{'group.room':{state:'on'}}},['group.room']).targets[0],'group.room');
assert.equal(c.summaryValue([{state:'  '},{state:'22'}],{type:'sensor',text_mode:'average'}),'22');
const chain={states:{}};for(let i=0;i<30;i++)chain.states['group.n'+i]={state:'on',attributes:{entity_id:i<29?['group.n'+(i+1)]:[]}};
assert.ok(c.dialogTreeKey(c.dialogTree(chain,{},{type:'power',entity:'group.n0'})).length<20000);
console.log('Nested group key size and toggle domain safety passed');

const room=c.starter('room','Living'),humidity=room.elements.find(x=>x.type==='humidity'),co2=room.elements.find(x=>x.type==='co2');
assert.equal(c.displayVisible({states:{}},humidity,[{state:'55'}]),false);
assert.equal(c.displayVisible({states:{}},humidity,[{state:'56'},{state:'unknown'}]),true);
assert.equal(c.matchingStyle({states:{}},humidity.rules,[{state:'70'}],humidity).animation,undefined);
assert.equal(c.matchingStyle({states:{}},humidity.rules,[{state:'72'},{state:'74'}],humidity).animation,'pulse');
assert.equal(c.displayVisible({states:{}},co2,[{state:'1000'}]),true);
assert.equal(c.ownCondition({states:{}},{trigger:'inside',from:10,to:30},[{state:'20'}]),true);
assert.equal(c.ownCondition({states:{}},{trigger:'above',value:20},[{state:'heat',attributes:{current_temperature:23}}],{type:'temperature'}),true);
assert.equal(c.ownCondition({states:{}},{trigger:'above',value:0},[{state:'unknown'}]),false);
assert.equal(c.matchingStyle({states:{'sensor.a':{state:'10'}}},[{entity:'sensor.a',trigger:'above',value:20,color:'red'}],[{state:'30'}]).color,undefined);
console.log('Historical room preset, conditional averages and inclusive ranges passed');

assert.equal(c.starter('empty','Empty').elements.length,0);
assert.equal(c.mainLightIds(powerH,{area:'r',light_entity:'light.a',main:{entity:'light.b'}})[0],'light.b');
assert.equal(c.mainLightIds(powerH,{area:'r',light_entity:'light.a'})[0],'light.a');
assert.equal(c.centerRect({x:1,y:1,w:2,h:2},{cols:10,rows:10},'both').x,5);
assert.equal(c.centerRect({x:1,y:1,w:2,h:2},{cols:10,rows:10},'x').y,1);
assert.equal(c.alarmDependencies({entity:'sensor.a',text:'{sensor.b|value} {sensor.a}'}).length,2);
assert.equal(c.normalizeEditorConfig({buttons:[{}],alarms:[{entity:'sensor.a',target:'button'}]}).alarms[0].target,'card');
console.log('Independent icon source, centering, empty preset and global alarms passed');

const vacuum={state:'cleaning',attributes:{battery_level:75,fan_speed:'quiet',supported_features:8192+4+32}};
assert.equal(c.vacuumSupports(vacuum,8192),true);
assert.equal(c.vacuumSupports(vacuum,16),false);
assert.equal(c.vacuumSupports({...vacuum,state:'unavailable'},8192),false);
assert.equal(c.summaryValue([vacuum],{type:'vacuum',text_mode:'battery'}),'75%');
assert.equal(c.summaryValue([vacuum],{type:'vacuum',text_mode:'fan'}),'quiet');
assert.equal(c.vacuumStyle({state:'error'})[0],'mdi:alert-circle');
console.log('Vacuum capability, battery and fan tests passed');

const importedCode=c.migrateRoomPilot({type:'custom:roompilot-card',power_confirm_mode:'code',power_confirm_code:'0123'}).elements.find(e=>e.type==='power');
assert.equal(importedCode.confirm,true);assert.equal(importedCode.confirm_mode,'code');assert.equal(importedCode.confirm_code,'0123');
assert.equal(c.migrateRoomPilot({type:'custom:roompilot-card',power_confirm_mode:'hold'}).elements.find(e=>e.type==='power').confirm,true);

assert.equal(c.confirmationMode({confirm:true}),'dialog');
assert.equal(c.confirmationMode({confirm:true,confirm_mode:'none'}),'none');
assert.equal(c.confirmationMode({confirm_mode:'code',confirm_code:'bad'}),'dialog');
assert.equal(c.confirmationMode({confirm_mode:'code',confirm_code:'0123'}),'code');
assert.equal(c.migrateRoomPilot({type:'custom:roompilot-card',power_confirm_mode:'hold',power_confirm_seconds:5}).elements.find(e=>e.type==='power').confirm_seconds,5);
assert.equal(c.migrateRoomPilot({type:'custom:roompilot-card',power_confirm_mode:'slide'}).elements.find(e=>e.type==='power').confirm_mode,'slide');
console.log('Power confirmation migration and safe fallback passed');

assert.equal(c.submenuEntries({submenu:Array.from({length:6},()=>({entity:'light.a'}))}).length,5);
const sub=c.submenuState({entity:'light.a',active_state:'off',label:'Lamp'},powerH);
assert.equal(sub.active,true);assert.equal(sub.label,'Lamp');
assert.equal(c.migrateRoomPilot({type:'custom:roompilot-card',light_submenu:[{entity:'switch.a',action:{action:'toggle'}}]}).elements.find(e=>e.type==='light').submenu[0].entity,'switch.a');
console.log('Custom submenu limits, state and migration passed');

assert.equal(Math.round(c.lightHS({rgb_color:[255,0,0]})[0]),0);
assert.equal(c.averageHS([{state:'on',attributes:{hs_color:[350,80]}},{state:'on',attributes:{hs_color:[10,60]}}])[0],0);
assert.equal(c.averageHS([{state:'on',attributes:{hs_color:[350,80]}},{state:'on',attributes:{hs_color:[10,60]}}])[1],70);
assert.equal(c.lightDialogTypes({show_hue:false}).includes('hue'),false);
const importedLight=c.migrateRoomPilot({type:'custom:roompilot-card',light_entity:'light.a',light_show_saturation:false,light_show_color:true}).elements.find(e=>e.type==='light');
assert.equal(importedLight.show_saturation,false);assert.equal(importedLight.show_hue,true);
assert.equal(c.entitiesFor(powerH,{area:'r',light_entities:['light.a','light.b']},{type:'saturation'}).length,2);
console.log('Hue, saturation and light dialog configuration passed');

const baseButtons={grid:{cols:4,rows:2},buttons:[{id:'first',position:{x:1,y:1,w:2,h:2}}]};
const added=c.newButtonPlacement(baseButtons,'room','Room');
assert.equal(added.item.position.w,2);assert.equal(added.grid.rows,2);
assert.equal(c.outerLayout([...baseButtons.buttons,added.item],added.grid,4).get(added.item.id).x,3);
assert.equal(c.newButtonPlacement({grid:{cols:2,rows:2},buttons:[{id:'full',position:{x:1,y:1,w:2,h:2}}]},'empty','Button').grid.rows,4);
assert.equal(baseButtons.buttons.length,1);
console.log('New button placement preserves existing layout and packs side by side');

const roomForAdd=c.starter('room','Room');
const newEl=c.newElementPlacement(roomForAdd.elements,roomForAdd.grid,'sensor');
assert.ok(newEl);
assert.ok(c.layout([...roomForAdd.elements,newEl],roomForAdd.grid).positions.has(newEl.id));
assert.equal(c.newElementPlacement([{id:'full',position:{x:1,y:1,w:2,h:2}}],{cols:2,rows:2},'sensor'),null);
console.log('Inner grid creation never silently adds an unplaced element');

const hcButtons=Array.from({length:7},(_,i)=>({id:'hex'+i,position:{x:1,y:i+1,w:2,h:2}}));
const hcSlots=c.honeycombSlots(hcButtons,3),hcGeo=c.honeycombGeometry(300,3,0,hcSlots);
const h0=hcGeo.boxes.get('hex0'),h1=hcGeo.boxes.get('hex1'),h3=hcGeo.boxes.get('hex3');
assert.ok(Math.abs(h1.left-.75*h0.width)<1e-6);
assert.ok(Math.abs(h1.top-h0.height/2)<1e-6);
assert.ok(Math.abs(h3.top-h0.height)<1e-6);
assert.ok(Math.abs(h0.height/h0.width-Math.sqrt(3)/2)<1e-6);
assert.ok(Math.abs(hcGeo.boxes.get('hex2').left+h0.width-300)<1e-6);
const hcSwap=c.honeycombMove(hcButtons,3,'hex0',{x:2,y:1});assert.equal(hcSwap.get('hex1').x,1);assert.equal(hcSwap.get('hex0').x,2);
assert.equal(hcButtons[0].position.w,2);assert.equal(hcButtons[0].honeycomb_position,undefined);
assert.equal(c.honeycombSlots(hcButtons,3,2,'reflow',new Set(['hex0'])).size,6);
assert.equal(c.honeycombShape('circle','rounded_hexagon'),'rounded_hexagon');
const narrow=c.honeycombGeometry(80,20,40,c.honeycombSlots(hcButtons,20));assert.ok(narrow.w>0);
console.log('Honeycomb spacing, geometry, placement, swap and responsive tests passed');

for(const shape of ['rectangle','rounded_rectangle','square','rounded_square','circle','oval','hexagon','rounded_hexagon','honeycomb_cell']){
  const g={cols:10,rows:10},slots=c.standardSlots(g,shape);
  assert.equal(slots.length,20,shape);
  const occupied=new Set();
  for(const p of slots){for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++){assert.ok(!occupied.has(x+':'+y),shape);occupied.add(x+':'+y);assert.equal(c.cellOutside(shape,{x,y},g),false,shape);}}
  const added=[];for(let i=0;i<20;i++){const e=c.newElementPlacement(added,g,'sensor',shape);assert.ok(e,shape);added.push(e);}
  assert.equal(c.layout(added,g).collisions.length,0);
}
const templateItems=Array.from({length:20},(_,i)=>({id:'b'+i,position:{x:1,y:1,w:1,h:1}}));
for(const kind of ['horizontal','vertical','two_columns','three_columns','mosaic']){
  const p=c.outerPreset(templateItems,kind,{cols:4,rows:2});assert.ok(p,kind);assert.equal(p.buttons.length,20);assert.equal(c.layout(p.buttons,p.grid).collisions.length,0);assert.ok(p.grid.rows<=20);assert.ok(p.grid.cols<=20);
}
const ah={states:{'light.l':{state:'off',attributes:{}},'climate.c':{state:'heat',attributes:{current_temperature:21}},'media_player.m':{state:'idle',attributes:{}},'sensor.h':{state:'44',attributes:{device_class:'humidity'}},'switch.x':{state:'on',attributes:{}}},entities:{}};
for(const id of Object.keys(ah.states))ah.entities[id]={area_id:id==='switch.x'?'other':'room'};
const ap=c.areaProposal(ah,{area:'room'},{cols:10,rows:10},'oval');
assert.ok(ap.elements.some(e=>e.type==='climate'));assert.ok(ap.elements.some(e=>e.type==='media'));assert.ok(!ap.elements.some(e=>e.type==='switch'));
assert.equal(ap.elements[0].type,'name');assert.equal(ap.elements[1].type,'power');
assert.ok(ap.elements.findIndex(e=>e.type==='nowplaying')<ap.elements.findIndex(e=>e.type==='light'));
assert.equal(c.layout(ap.elements,{cols:10,rows:10}).collisions.length,0);
assert.equal(c.areaProposal(ah,{area:'room'},{cols:10,rows:10},'oval',ap.elements).elements.length,0);
assert.equal(c.areaProposal(ah,{area:'missing'},{cols:10,rows:10},'oval').elements.length,0);
console.log('Shape-aware 20 standard positions, main templates and area proposal passed');

assert.equal(c.starter('room','Room').elements.map(e=>e.type).slice(0,4).join(','),'name,power,nowplaying,light');
const shapedPreset=c.newButtonPlacement({shape:'oval',grid:{cols:4,rows:2},buttons:[]},'room','Room').item;
assert.ok(shapedPreset.elements.every(e=>{const p=e.position;for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)if(c.cellOutside('oval',{x,y},shapedPreset.grid))return false;return true;}));

for(const shape of ['rectangle','rounded_rectangle','square','rounded_square','circle','oval','hexagon','rounded_hexagon','honeycomb_cell']){
  const g={cols:10,rows:10},slots=c.standardSlots(g,shape);
  const curved=['circle','oval','hexagon','rounded_hexagon','honeycomb_cell'].includes(shape);
  const rows=curved?[['circle','oval'].includes(shape)?2:1,3,5,6,7,9]:[1,3,5,7,9];
  const counts=curved?[2,4,4,4,4,2]:[4,4,4,4,4];
  assert.equal(slots.length,20,shape);
  assert.equal(rows.map(y=>slots.filter(p=>p.y===y).length).join(','),counts.join(','),shape+' row pattern');
  const occupied=new Set();
  for(const p of slots)for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++){assert.ok(!occupied.has(x+':'+y));occupied.add(x+':'+y);assert.equal(c.cellOutside(shape,{x,y},g),false);}
  for(const y of [5,6])for(const x of [5,6])assert.ok(occupied.has(x+':'+y),shape+' center must be occupied');
  for(const y of rows){
    const band=slots.filter(p=>p.y===y),h=band[0].h;
    for(let x=1;x<=10;x++){
      const safe=Array.from({length:h},(_,j)=>!c.cellOutside(shape,{x,y:y+j},g)).every(Boolean);
      if(safe)for(let j=0;j<h;j++)assert.ok(occupied.has(x+':'+(y+j)),shape+' unused safe band cell');
    }
    for(let i=0;i<band.length-1;i++)assert.equal(band[i].x+band[i].w,band[i+1].x,shape+' gap inside row');
  }
  // Existing custom coordinates stay intact, extra elements are allowed where space remains.
  const custom=[{id:'custom',position:{x:5,y:5,w:1,h:1}}],saved=JSON.stringify(custom);
  const extra=c.newElementPlacement(custom,g,'sensor',shape);
  assert.ok(extra);assert.equal(JSON.stringify(custom),saved);
  assert.equal(c.layout([...custom,extra],g).collisions.length,0);
}
assert.equal(c.honeycombShape('honeycomb_cell'),'honeycomb_cell');
assert.equal(c.honeycombShape('oval','honeycomb_cell'),'honeycomb_cell');
assert.equal(c.shapeContains('honeycomb_cell',0,0),false);
assert.equal(c.shapeContains('honeycomb_cell',.5,.5),true);
console.log('Full-surface, center-filled and contour-safe standard positions for all nine shapes passed');

const sourceTemplate={id:'template-t',name:'Template',position:{x:1,y:1,w:2,h:2},honeycomb_position:{x:2,y:4},elements:[{id:'one',type:'text',text:'shared'}]};
const sourceInstance={id:'instance',name:'Local',position:{x:2,y:1,w:1,h:1},honeycomb_position:{x:3,y:2},elements:[]};
const transferable=c.portableTemplate(sourceTemplate);
assert.equal(transferable.position,undefined);assert.equal(transferable.honeycomb_position,undefined);
const instance=c.linkTemplate(sourceInstance,sourceTemplate,[]);
assert.equal(instance.honeycomb_position.x,3);
assert.equal(c.resolveButton({...instance,honeycomb_position:undefined},[sourceTemplate]).honeycomb_position,undefined);
instance.honeycomb_position={x:1,y:3};
assert.equal(c.restoreTemplateBackup(instance).honeycomb_position.y,3);
assert.equal(c.duplicateButton(instance,[instance],[sourceTemplate]).honeycomb_position,undefined);
const importCfg={grid:{cols:2,rows:2},buttons:[{id:'existing',position:{x:1,y:1,w:2,h:2}}]};
const beforeImport=JSON.stringify(importCfg), imported=c.placeImportedButton(importCfg,{...sourceInstance,position:{w:2,h:2}});
assert.equal(imported.grid.rows,4);assert.equal(imported.item.honeycomb_position,undefined);
assert.equal(JSON.stringify(importCfg),beforeImport);
assert.ok(c.placeImportedButton({grid:{cols:1,rows:20},buttons:[{id:'full',position:{x:1,y:1,w:1,h:20}}]},sourceInstance).grid.rows>20);
assert.ok(c.placeImportedButton({outer_layout:'honeycomb',honeycomb_columns:2,grid:{cols:1,rows:20},buttons:[{id:'full',position:{x:1,y:1,w:1,h:20}}]},sourceInstance));
console.log('Portable templates and safe destination placement passed');

const independentGrid={outer_layout:'honeycomb',honeycomb_columns:2,grid:{cols:2,rows:2},buttons:[{id:'full',position:{x:1,y:1,w:2,h:2}}]};
for(const result of [c.newButtonPlacement(independentGrid,'empty','New'),c.placeImportedButton(independentGrid,{position:{w:2,h:2}}),c.placeImportedButton(independentGrid,c.duplicateButton(independentGrid.buttons[0],independentGrid.buttons))]){assert.ok(result);assert.equal(result.grid.rows,2);assert.equal(result.grid.cols,2);assert.ok(result.item.id!=='full');}
console.log('Honeycomb creation, duplication and import preserve rectangular grid');

assert.equal(JSON.stringify(c.entitiesFor(powerH,{area:'r'},{type:'light'})),JSON.stringify(['light.group']));
assert.equal(JSON.stringify(c.entitiesFor(powerH,{area:'r'},{type:'power',exclude:['light.group']})),JSON.stringify(['light.a','light.b']));
assert.equal(JSON.stringify(c.entitiesFor(powerH,{area:'r'},{type:'brightness'})),JSON.stringify(['light.group']));
assert.equal(JSON.stringify(c.entitiesFor(powerH,{area:'r'},{type:'light',include:['light.b']})),JSON.stringify(['light.b','light.group']));
assert.equal(JSON.stringify(c.entitiesFor(powerH,{area:'r',light_entities:['light.a','light.b']},{type:'power'})),JSON.stringify(['light.a','light.b']));
assert.equal(JSON.stringify(c.entitiesFor(powerH,{area:'r'},{type:'light',source:'manual',entities:['light.group','light.a']})),JSON.stringify(['light.group','light.a']));
console.log('RoomPilot automatic light group preference and explicit target preservation passed');

const previewSource={grid:{cols:4,rows:2},buttons:Array.from({length:5},(_,i)=>({id:'p'+i,position:{x:1,y:1,w:1,h:1}}))};
const untouched=JSON.stringify(previewSource),mosaicDraft=c.layoutDraft(previewSource,'mosaic');
assert.equal(JSON.stringify(previewSource),untouched);assert.equal(c.layoutPresetName(mosaicDraft),'bento');const bentoGeo=c.compactGeometry(mosaicDraft,mosaicDraft.buttons,640);assert.ok(bentoGeo.boxes.get('p0').width>bentoGeo.boxes.get('p1').width);
const legacyMosaic=c.outerPreset(previewSource.buttons,'mosaic',previewSource.grid);assert.equal(c.layoutPresetName({...legacyMosaic,layout_preset:undefined}),'mosaic');
assert.equal(c.layoutPresetName(c.layoutDraft(mosaicDraft,'honeycomb')),'honeycomb');
const orderItems=[{id:'one',position:{x:2,y:3,w:1,h:1}},{id:'two',position:{mode:'auto'}}];
assert.equal(c.reorderList(orderItems,0,1),true);assert.equal(orderItems[1].position.x,2);assert.equal(c.reorderList(orderItems,1,1),false);
console.log('Transactional layout preview, preset persistence and stable reorder passed');

assert.equal(c.effectiveButtonShape({outer_layout:'honeycomb',shape:'hexagon',honeycomb_shape:'rounded_hexagon'},{}),'rounded_hexagon');
assert.equal(c.effectiveButtonShape({outer_layout:'honeycomb',shape:'hexagon',honeycomb_shape:'rounded_hexagon'},{honeycomb_shape:'honeycomb_cell'}),'honeycomb_cell');
assert.equal(c.effectiveButtonShape({outer_layout:'rectangular',shape:'oval'},{shape:'circle'}),'circle');
assert.equal(c.effectiveButtonShape({outer_layout:'honeycomb',shape:'rounded_hexagon'},{}),'rounded_hexagon');
console.log('Effective shape default and override precedence passed');

assert.equal(c.viewportVisible({min_viewport_width:768},767),false);
assert.equal(c.viewportVisible({min_viewport_width:768},768),true);
assert.equal(c.viewportVisible({},390),true);
const colorCfg={attribute:'current_temperature',color_gradient:[{value:15,color:'#00ffff'},{value:40,color:'#ff6600'}]};
const gradientSample=temp=>[{state:'heat',attributes:{current_temperature:temp}}];
assert.equal(c.valueGradient(gradientSample(10),colorCfg),'#00ffff');
assert.equal(c.valueGradient(gradientSample(27.5),colorCfg),'rgb(128,179,128)');
assert.equal(c.valueGradient(gradientSample(40),colorCfg),'#ff6600');
assert.equal(c.valueGradient([],colorCfg),'');
console.log('Viewport thresholds and numeric gradient passed');

assert.equal(c.effectiveButtonShape({shape:'circle'},{shape:'square'}),'square');
assert.equal(c.effectiveButtonShape({shape:'circle'},{shape:'inherit'}),'circle');
assert.equal(c.effectiveButtonShape({outer_layout:'honeycomb',honeycomb_shape:'rounded_hexagon'},{shape:'hexagon'}),'rounded_hexagon');
assert.equal(c.effectiveButtonShape({outer_layout:'honeycomb',honeycomb_shape:'rounded_hexagon'},{honeycomb_shape:'hexagon'}),'hexagon');
assert.equal(c.effectiveButtonShape({outer_layout:'honeycomb'},{shape:'hexagon'}),'hexagon');
assert.equal(c.honeycombSize({honeycomb_size:80},{honeycomb_size:100}),100);
const scaled=c.scaledHoneycombBox({left:0,top:0,width:100,height:80},80);assert.equal(scaled.left,10);assert.equal(scaled.width,80);
console.log('Independent shapes and honeycomb scaling passed');

const sizes={grid:{cols:4,rows:2},buttons:[{id:'a',position:{x:1,y:1,w:2,h:1}},{id:'b',position:{x:3,y:1,w:2,h:1}},{id:'c',size_mode:'custom',position:{x:1,y:2,w:1,h:1}}]};
const beforeSizes=JSON.stringify(sizes),larger=c.sizeLayout(sizes,{w:2,h:2});
assert.ok(larger);assert.equal(JSON.stringify(sizes),beforeSizes);assert.equal(larger.buttons[0].position.h,2);assert.equal(larger.buttons[1].size_mode,'inherit');assert.equal(larger.buttons[2].position.w,1);assert.equal(larger.buttons[2].position.y,2);
assert.equal(c.layout(larger.buttons,larger.grid).collisions.length,0);
assert.equal(c.sizeLayout(larger,{w:1,h:1},'a','custom').buttons[0].size_mode,'custom');
const defaultNew=c.newButtonPlacement({default_button_size:{w:2,h:3},grid:{cols:4,rows:2},buttons:[]},'empty','New');
assert.equal(defaultNew.item.position.h,3);assert.equal(defaultNew.grid.rows,3);
console.log('Inherited size, nonoverlapping resize and new button defaults passed');

assert.equal(c.sizeValue('120'),'120px');assert.equal(c.sizeValue('25%'),'25%');assert.equal(c.sizeValue(''),'');assert.equal(c.sizeValue('-2px'),null);assert.equal(c.sizeValue('200%'),null);
const compactCfg={button_size:{width:'100px',height:'70px'},gap:8,buttons:[{id:'one'},{id:'two',button_size:{width:'60px'}},{id:'three'}]};
const compactPacked=c.compactGeometry(compactCfg,compactCfg.buttons,320);
assert.equal(compactPacked.boxes.get('two').left,108);assert.equal(compactPacked.boxes.get('three').left,176);
assert.equal(compactPacked.height,70);
const compactCircle=c.compactDimensions({...compactCfg,shape:'circle'},compactCfg.buttons[0],320,8);assert.equal(compactCircle.width,compactCircle.height);
const honeyCfg={...compactCfg,outer_layout:'honeycomb',honeycomb_gap:4,button_size:{width:'90px'},buttons:[{id:'a'},{id:'b',button_size:{width:'60px'}},{id:'c'},{id:'d'}]};
const hexPacked=c.compactGeometry(honeyCfg,honeyCfg.buttons,320);
const compactHexes=[...hexPacked.boxes.values()];assert.equal(compactHexes.length,4);for(let i=0;i<compactHexes.length;i++){const a=compactHexes[i];assert.ok(a.left>=0&&a.left+a.width<=320+1e-5);for(let j=i+1;j<compactHexes.length;j++){const b=compactHexes[j],dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2;assert.ok([[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]].some(([x,y])=>Math.abs(x*dx+y*dy)>=(a.height+b.height)/2+4-1e-5));}}
assert.equal(c.compactEnabled({button_size:{},layout_preset:'free'}),false);
console.log('Compact mixed-size rectangle and honeycomb clearance passed');

{
  const items=Array.from({length:7},(_,i)=>({id:'columns'+i}));
  const config={buttons:items,button_size:{width:'200px',height:'100px'},gap:8,layout_preset:'three_columns'};
  for(const width of [180,320,900]){
    const boxes=[...c.compactGeometry(config,items,width).boxes.values()];
    assert.equal(boxes[0].top,boxes[2].top);assert.ok(boxes[3].top>boxes[2].top);
    assert.ok(boxes[2].left+boxes[2].width<=width+1e-5);
    assert.ok(Math.abs(boxes[1].left-boxes[0].width-8)<1e-5);
    assert.equal(boxes[6].width,boxes[0].width);
    const two=[...c.compactGeometry({...config,layout_preset:'two_columns',compact_columns:4},items,width).boxes.values()];
    assert.equal(two[0].top,two[1].top);assert.ok(two[2].top>two[1].top);
  }
  const raster={...config,layout_preset:'rectangular',compact_columns:2,button_size:{width:'30px',height:'30px'}};
  const b=[...c.compactGeometry(raster,items,320).boxes.values()];assert.equal(b[1].top,0);assert.equal(b[2].top,38);
  const honey={...config,outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:3,honeycomb_gap:4,button_size:{width:'200px'}};
  const h=[...c.compactGeometry(honey,items,320).boxes.values()];
  assert.ok(Math.abs(h[1].left-h[0].width*.75-Math.sqrt(3)/2*4)<1e-4);
  assert.ok(Math.abs(h[1].top-(h[0].height+4)/2)<1e-4);
  assert.ok(Math.abs(h[3].top-h[0].height-4)<1e-4);
  assert.ok(Math.abs(h[2].top-h[0].top)<1e-5);
  assert.equal(h[6].width,h[0].width);
  for(const width of [180,320,900])for(const cols of [1,2,3,5,20]){
    const mixed=Array.from({length:20},(_,i)=>({id:'mix'+i,button_size:{width:(35+(i*71)%220)+'px'}}));
    const cfg={...honey,buttons:mixed,compact_honeycomb_columns:cols};
    const out=c.compactGeometry(cfg,mixed,width),p=[...out.boxes.values()];assert.equal(p.length,20);
    for(let i=0;i<p.length;i++){
      const a=p[i];assert.ok(a.width>0&&a.height>0&&a.left>=-1e-5&&a.left+a.width<=width+1e-5);
      for(let j=i+1;j<p.length;j++){const b=p[j],dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2;assert.ok([[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]].some(([x,y])=>Math.abs(x*dx+y*dy)>=(a.height+b.height)/2+out.gap-1e-5),JSON.stringify({width,cols,i,j,a,b}));}
    }
  }
  assert.equal(c.compactColumnCount({...honey,compact_honeycomb_columns:2},320,4),2);
  assert.equal(c.compactColumnCount({...raster,compact_columns:'auto'},320,4),0);
}
console.log('Fixed column precedence, staggered honeycomb and mixed-size clearance passed');

{
  const items=Array.from({length:20},(_,i)=>({id:'c'+i}));
  const cfg={layout_preset:'honeycomb_big_center',outer_layout:'honeycomb',button_size:{width:'200px'},buttons:items,gap:2};
  for(const width of [180,320,900])for(const count of [1,7,13,20]){
    const p=[...c.compactGeometry({...cfg,buttons:items.slice(0,count)},items.slice(0,count),width).boxes.values()];
    assert.equal(p.length,count);
    assert.ok(Math.abs(p[0].left+p[0].width/2-width/2)<1e-5);
    if(count>1)assert.ok(p[0].width>p[1].width);
    if(count>7)assert.ok(p[1].width>p[7].width);
    for(let i=0;i<p.length;i++){
      const a=p[i];assert.ok(a.left>=-1e-5&&a.left+a.width<=width+1e-5&&a.top>=-1e-5&&a.width>0);
      for(let j=i+1;j<p.length;j++){
        const b=p[j],dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2;
        assert.ok([[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]].some(([x,y])=>Math.abs(x*dx+y*dy)>=(a.height+b.height)/2+2-1e-5),JSON.stringify({width,count,i,j,a,b}));
      }
    }
  }
  assert.equal(c.layoutPresetName(c.layoutDraft(cfg,'honeycomb_big_center')),'honeycomb_big_center');
  const mosaic={...cfg,outer_layout:'rectangular',layout_preset:'mosaic',compact_columns:2,button_size:{width:'150px',height:'70px'}};
  const m=c.compactGeometry(mosaic,items,320);assert.ok(m.boxes.get('c0').width>m.boxes.get('c1').width*1.9);assert.ok(m.boxes.get('c0').height>m.boxes.get('c1').height*1.9);
  assert.ok(m.boxes.get('c5').width>m.boxes.get('c6').width*1.9);
  const free={...mosaic,layout_preset:'free',free_canvas:true,button_size:{width:'80px',height:'60px'},buttons:[{id:'a',free_position:{x:0,y:0}},{id:'b',free_position:{x:.2,y:.09375}}]};
  assert.ok(c.compactEnabled(free));const g=c.compactGeometry(free,free.buttons,320);assert.equal(g.boxes.get('b').left,64);assert.equal(g.boxes.get('b').top,30);assert.ok(g.boxes.get('b').left<g.boxes.get('a').width);
  assert.equal(c.compactGeometry(free,free.buttons,640).boxes.get('b').top,60);
  const honey={...cfg,layout_preset:'honeycomb',buttons:[{id:'a'},{id:'b',honeycomb_free_position:{x:.2,y:.5}}]};
  assert.equal(c.compactGeometry(honey,honey.buttons,320).boxes.get('b').top,160);
  assert.equal(c.compactGeometry({...honey,outer_layout:'rectangular',layout_preset:'rectangular'},honey.buttons,320).gap,2);
  assert.equal(c.compactGeometry({button_size:{},buttons:[]},[],320).gap,2);
  assert.equal(c.manualPositionKey({...free,layout_preset:'mosaic'}),null);
}
console.log('Big center rings, mosaic, fractional manual placement, overlap and default gap passed');

{
  const items=Array.from({length:19},(_,i)=>({id:'dense'+i})),cfg={layout_preset:'honeycomb_big_center',outer_layout:'honeycomb',button_size:{width:'180px'},buttons:items,gap:2};
  for(const width of [180,320,900]){
    const p=[...c.compactGeometry(cfg,items,width).boxes.values()];
    for(let i=1;i<p.length;i++){
      const a=p[i],clearance=q=>Math.max(...[[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]].map(([x,y])=>Math.abs(x*(a.left+a.width/2-q.left-q.width/2)+y*(a.top+a.height/2-q.top-q.height/2))))-(a.height+q.height)/2;
      assert.ok(Math.abs(Math.min(...p.slice(0,i).map(clearance))-2)<1e-4);
      if(i<=6)assert.ok(Math.abs(clearance(p[0])-2)<1e-4);
    }
  }
  const neighbor={left:100,top:100,width:60,height:60};
  const aligned=c.snapPosition({left:104,top:103,width:60,height:60},[neighbor],320,5);
  assert.equal(aligned.left,100);assert.equal(aligned.top,100);assert.equal(aligned.guideX,100);assert.equal(aligned.guideY,100);
  const gridSnap=c.snapPosition({left:23,top:28,width:60,height:60},[],320,10);
  assert.equal(gridSnap.left,20);assert.equal(gridSnap.top,30);
  const honey={...cfg,layout_preset:'honeycomb',compact_honeycomb_columns:3,button_size:{width:'60px'},buttons:items.slice(0,4)};
  const auto=c.compactGeometry(honey,honey.buttons,320),slots=c.honeycombSnapSlots(honey,honey.buttons,320);
  assert.ok(slots.length>honey.buttons.length);
  const empty=slots[slots.length-1],hit=c.nearestSnapSlot({...empty,left:empty.left+3,top:empty.top-3},slots,320);
  assert.equal(hit.left,empty.left);assert.equal(hit.top,empty.top);
  const a=auto.boxes.get('dense0'),b=auto.boxes.get('dense1');
  honey.buttons[0].honeycomb_free_position={x:b.left/320,y:b.top/320};
  honey.buttons[1].honeycomb_free_position={x:a.left/320,y:a.top/320};
  c.resetManualPosition(honey,'dense0',320);
  assert.equal(honey.buttons[0].honeycomb_free_position,undefined);
  assert.equal(honey.buttons[1].honeycomb_free_position,undefined);
}
console.log('Exact center-ring contact, edge/center snap, empty slots and individual reset passed');

{
  const c0={outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:4,button_size:{width:'80px'},honeycomb_gap:2,buttons:Array.from({length:11},(_,i)=>({id:'reset'+i,area:'room'+i,elements:[{id:'e',type:'text',text:'Keep me'}],tap_action:{action:'more-info'},...(i===2?{button_size:{width:'35px'},honeycomb_size:60,honeycomb_free_position:{x:.5,y:.08}}:{})}))};
  const data=c0.buttons.map(b=>JSON.stringify([b.area,b.elements,b.tap_action]));
  assert.ok(c.resetStandardLayout(c0));
  assert.equal(c0.compact_honeycomb_columns,4);assert.deepEqual(c0.button_size,{width:'80px'});assert.equal(c0.honeycomb_gap,2);
  assert.deepEqual(c0.buttons.map(b=>JSON.stringify([b.area,b.elements,b.tap_action])),data);
  assert.ok(c0.buttons.every(b=>!b.button_size&&!b.honeycomb_free_position&&!b.honeycomb_size));
  for(const width of [180,320,900]){
    const geo=c.compactGeometry(c0,c0.buttons,width),boxes=[...geo.boxes.values()];assert.ok(boxes.every(b=>b.width===boxes[0].width&&b.height===boxes[0].height));
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.ok(!c.hexOverlap(boxes[i],boxes[j],geo.gap));
    assert.ok(Math.abs(boxes[1].top-(boxes[0].height+geo.gap)/2)<1e-6);
    const slots=c.honeycombSnapSlots(c0,c0.buttons,width),a=boxes[0],slot=slots[slots.length-1];
    assert.ok(c.honeySlotDestination(a,slot,geo.boxes,'reset0',width,geo.gap));
    const obstruct={...boxes[1],left:boxes[1].left+3};
    const occupied=new Map([['reset0',a],['obstruct',obstruct]]);
    assert.equal(c.honeySlotDestination(a,boxes[1],occupied,'reset0',width,geo.gap),null);
  }
  const legacy={outer_layout:'honeycomb',honeycomb_columns:3,honeycomb_size:80,buttons:[{id:'a',honeycomb_size:50,honeycomb_position:{x:2,y:4}}]};
  c.resetStandardLayout(legacy);assert.equal(legacy.buttons[0].honeycomb_size,undefined);assert.deepEqual(JSON.parse(JSON.stringify(legacy.buttons[0].honeycomb_position)),{mode:'auto'});assert.equal(legacy.honeycomb_size,80);
}
console.log('Uniform standard reset, preserved device config and safe snap destinations passed');

assert.equal(c.alarmLayer({}),101);assert.equal(c.alarmLayer({z:0}),0);assert.equal(c.alarmLayer({z:-10}),-10);
{const alarms=[{id:'one',show:'text_icon'},{id:'two',show:'text_icon'}],g=c.grid({cols:10,rows:10});assert.equal(c.alarmPlan(alarms,()=> 'button',g).messages.length,1);assert.equal(c.alarmPlan(alarms,()=> 'button',g,true).messages.length,2);}

{
  assert.deepEqual(Array.from(c.EDITOR_PRESETS),['rectangular','honeycomb','honeycomb_big_center','diamond','bento','staggered','hub','orbit','arc','capsule','radial','octagon','chevron','free']);assert.equal(c.legacyRasterCount({layout_preset:'three_columns',buttons:[]}),3);
  const cfg={layout_preset:'honeycomb',outer_layout:'honeycomb',compact_honeycomb_columns:5,button_size:{width:'80px'},half_honeycomb_enabled:true,gap:2,buttons:Array.from({length:10},(_,i)=>({id:'h'+i}))};
  const base=c.compactGeometry(cfg,cfg.buttons,450);assert.equal(base.halfSlots.length,5);
  const slot=base.halfSlots[0];cfg.buttons.push({id:'half',half_slot:slot.key});
  const geo=c.compactGeometry(cfg,cfg.buttons,450),p=geo.boxes.get('half');assert.ok(p);assert.ok(Math.abs(p.height-(geo.boxes.get('h0').height-geo.gap)/2)<1e-6);
  for(const [id,q] of geo.boxes)if(id!=='half')assert.ok(!c.polygonsOverlap(c.halfVertices(p,p.half),c.halfVertices(q)));
  assert.ok(!c.compactGeometry({...cfg,half_honeycomb_enabled:false},cfg.buttons,450).boxes.has('half'));
  assert.ok(!c.compactGeometry({...cfg,outer_layout:'rectangular'},cfg.buttons,450).boxes.has('half'));
}

{
  const stamp='2026-12-28T08:00:00Z',h={language:'de',states:{'sensor.lydia':{state:'not_home',attributes:{city:'Dresden',last_updated:stamp}},'person.lydia':{state:'home'},'binary_sensor.focus':{state:'on'}}};
  assert.equal(c.entityText(h,'🗺️ {sensor.lydia|city}'),'🗺️ Dresden');
  assert.equal(c.entityText(h,'Vor {sensor.lydia|elapsed:last_updated} aktualisiert',()=>{},Date.parse('2026-12-28T08:12:00Z')),'Vor 12 Minuten aktualisiert');
  assert.equal(c.elapsedMinutes(h.states['sensor.lydia'],'last_updated',Date.parse('2026-12-28T08:12:00Z')),12);
  assert.equal(c.elapsedMinutes({state:'on'},'last_updated'),null);
  const style=c.matchingStyle(h,[{entity:'person.lydia',trigger:'equals',value:'home',priority:10,image:'/local/home.png',opacity:1},{entity:'binary_sensor.focus',trigger:'true',priority:20,image:'/local/sleep.png'}]);
  assert.equal(style.image,'/local/sleep.png');assert.equal(style.opacity,1);
  assert.ok(c.clockDependent({elements:[{text:'{sensor.lydia|elapsed:last_changed}'}]}));
  assert.ok(c.clockDependent({condition:{time_since:true}}));
  assert.equal(c.clockDependent({elements:[{text:'{sensor.lydia|city}'}]}),false);
  assert.equal(c.conditionActive({state:'on',attributes:{last_updated:new Date(Date.now()-12*60000).toISOString()}},{attribute:'last_updated',time_since:true,trigger:'at_least',value:10}),true);
}
console.log('Native image rules, safe entity placeholders and elapsed time passed');

{
  const h={states:{'person.lydia':{state:'home'},'binary_sensor.focus':{state:'on'}}};
  const rules=[{entity:'person.lydia',trigger:'equals',value:'home',image:'/local/home.png'},{entity:'person.lydia',trigger:'equals',value:'home',all:[{entity:'binary_sensor.focus',trigger:'true'}],priority:20,image:'/local/sleep.png'}];
  assert.equal(c.matchingStyle(h,rules).image,'/local/sleep.png');
  h.states['binary_sensor.focus']={state:'off'};
  assert.equal(c.matchingStyle(h,rules).image,'/local/home.png');
  h.states['person.lydia']={state:'unknown'};h.states['binary_sensor.focus']={state:'on'};
  assert.equal(c.matchingStyle(h,rules).image,undefined);
}

{
  const c0={outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:4,button_size:{width:'80px'},honeycomb_shape:'hexagon',scaling:'fixed',gap:2,templates:[{id:'room',shape:'rounded_rectangle',honeycomb_shape:'rounded_hexagon',scaling:'proportional',radius:8,elements:[{id:'e',type:'text',text:'Keep template'}]}],buttons:Array.from({length:11},(_,i)=>({id:'gap'+i,entity:'sensor.room',elements:[{id:'x',type:'text',text:'Keep'}],alarms:[{id:'a',text:'Keep alarm'}],...(i===1?{shape:'rounded_rectangle',radius:16,scaling:'fixed',honeycomb_shape:'rounded_hexagon',button_size:{width:'35px'},honeycomb_free_position:{x:.5,y:.2}}:i===2?{template_id:'room'}:{})}))};
  const data=JSON.stringify(c0.buttons.map(b=>[b.elements,b.alarms,b.entity,b.template_id]));
  c.resetStandardLayout(c0);
  assert.equal(JSON.stringify(c0.buttons.map(b=>[b.elements,b.alarms,b.entity,b.template_id])),data);
  const items=c0.buttons.map(b=>c.resolveButton(b,c0.templates));
  assert.ok(items.every(b=>c.effectiveButtonShape(c0,b)==='hexagon'&&c.effectiveScaling(c0,b)==='fixed'&&!c.hasOuterOverrides(b)));
  for(const width of [180,320,900]){
    const p=[...c.compactGeometry(c0,items,width).boxes.values()];
    const distance=(a,b)=>Math.max(...[[0,1],[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]].map(([x,y])=>Math.abs(x*(a.left+a.width/2-b.left-b.width/2)+y*(a.top+a.height/2-b.top-b.height/2))))-(a.height+b.height)/2;
    assert.ok(Math.abs(distance(p[0],p[1])-2)<1e-5);
    assert.ok(Math.abs(distance(p[0],p[4])-2)<1e-5);
    assert.ok(Math.abs(distance(p[1],p[4])-2)<1e-5);
    assert.ok(p.every(b=>b.width===p[0].width&&b.height===p[0].height));
  }
  c0.buttons[0].honeycomb_shape='rounded_hexagon';c0.buttons[0].button_size={width:'40px'};c0.buttons[0].scaling='proportional';c.resetStandardButton(c0,'gap0',320);assert.ok(!c.hasOuterOverrides(c0.buttons[0]));
  const legacy=c.honeycombGeometry(320,3,2,new Map([['a',{x:1,y:1}],['b',{x:2,y:1}]]),65);
  assert.ok(Math.abs(legacy.dx-(.75*legacy.w+Math.sqrt(3)/2*2))<1e-8);
  const hc={...c0,compact_honeycomb_columns:3,half_honeycomb_enabled:true,buttons:[{id:'a'},{id:'b'},{id:'c'}]};
  const g=c.compactGeometry(hc,hc.buttons,320),half=g.halfSlots.find(p=>p.key==='top:1');
  assert.ok(half);assert.ok(Math.abs(g.boxes.get('b').top-half.top-half.height-2)<1e-5);
}
console.log('Full layout reset, template inheritance and exact regular/half honeycomb gap passed');

{
  const c0={outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:4,button_size:{width:'80px'},gap:2,half_honeycomb_enabled:true,templates:[{id:'room',shape:'circle',honeycomb_shape:'rounded_hexagon',border:'5px solid red',radius:30,scaling:'fixed'}],buttons:Array.from({length:5},(_,i)=>({id:'s'+i,entity:'sensor.room',elements:[{id:'e',text:'Keep'}],...(i===0?{template_id:'room',position:{x:3,y:9,w:8,h:4},border:'8px solid blue',button_size:{width:'30px'}}:{})}))};
  c.resetStandardLayout(c0);
  assert.equal(c0.buttons[0].position,undefined);
  assert.equal(c.resolveButton(c0.buttons[0],c0.templates).border,null);
  assert.ok(c0.buttons.every(b=>b.elements[0].text==='Keep'));
  const slots=c.compactGeometry(c0,c0.buttons,320).halfSlots;
  assert.ok(slots.some(p=>p.key==='bottom:1'),'odd column bottom cutout in partial last row');
  const choices=c.availableHalfSlots(c0,'s4',320);
  assert.ok(choices.some(p=>p.key==='bottom:0'));
  assert.ok(c.setHalfSlot(c0,'s4','bottom:0',320));
  const result=c.compactGeometry(c0,c0.buttons,320);assert.equal(result.boxes.get('s4').half,'bottom');
  assert.ok(Math.abs(result.boxes.get('s4').height-(result.boxes.get('s0').height-result.gap)/2)<1e-6);
  assert.ok(c.setHalfSlot(c0,'s4',null,320));assert.equal(c0.buttons[4].half_slot,undefined);
  assert.equal(c0.buttons[4].elements[0].text,'Keep');
}
console.log('Complete outer reset and full/half bottom cell conversion passed');

{
  const c0={outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:3,button_size:{width:'80px'},honeycomb_shape:'rounded_hexagon',radius:8,border:'1px solid red',scaling:'fixed',gap:2,templates:[{id:'room',shape:'circle',honeycomb_shape:'hexagon',radius:30,border:'8px solid blue',scaling:'proportional',button_size:{width:'25px'},honeycomb_free_position:{x:.5,y:.5}}],buttons:[
    {id:'lydia',template_id:'room',shape:'rounded_rectangle',radius:16,scaling:'proportional',honeycomb_shape:'hexagon',border:'5px solid red',button_size:{width:'40px'},position:{x:4,y:4,w:2,h:2},honeycomb_position:{x:2,y:4},honeycomb_free_position:{x:.5,y:.1},free_position:{x:.2,y:.2},center_free_position:{x:.1,y:.3},honeycomb_size:60,size_mode:'custom',entity:'person.lydia',grid:{cols:16,rows:16},main:{opacity:0},elements:[{id:'picture',type:'image',rules:[{image:'/local/sleep.png'}]}],alarms:[{id:'warning'}],tap_action:{action:'navigate',navigation_path:'#lydia'},template_backup:{shape:'circle',position:{x:2,y:2,w:1,h:1},elements:[]}},
    {id:'b',button_size:{width:'55px'},shape:'circle',honeycomb_shape:'honeycomb_cell'},{id:'c'}]};
  const content=JSON.stringify(c0.buttons[0],['entity','grid','cols','rows','main','opacity','elements','id','type','rules','image','alarms','tap_action','action','navigation_path']);
  c.resetStandardLayout(c0);
  assert.equal(JSON.stringify(c0.buttons[0],['entity','grid','cols','rows','main','opacity','elements','id','type','rules','image','alarms','tap_action','action','navigation_path']),content);
  const normalized=c.normalizeEditorConfig(JSON.parse(JSON.stringify(c0))),items=normalized.buttons.map(b=>c.resolveButton(b,normalized.templates));
  assert.ok(items.every(b=>c.effectiveButtonShape(normalized,b)==='rounded_hexagon'&&c.effectiveScaling(normalized,b)==='fixed'&&!c.hasOuterOverrides(b)));
  assert.equal(items[0].radius,null);assert.equal(items[0].border,null);
  assert.equal(c.restoreTemplateBackup(normalized.buttons[0]).position,undefined);
  for(const width of [180,320,900]){const p=[...c.compactGeometry(normalized,items,width).boxes.values()];assert.ok(p.every(b=>b.width===p[0].width&&b.height===p[0].height));assert.ok(Math.abs(p[1].left-.75*p[0].width-Math.sqrt(3)/2*2)<1e-5);}
  const rectCfg={grid:{cols:4,rows:4},layout_preset:'rectangular',buttons:[{id:'a',position:{x:1,y:1,w:3,h:3}},{id:'b',position:{x:4,y:1,w:1,h:1}}]};
  c.resetStandardLayout(rectCfg);assert.ok(rectCfg.buttons.every(b=>b.position.w===2&&b.position.h===2));
}
console.log('Standard reset defeats conflicting YAML and template values after serialization');

{
  const c0={outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:5,button_size:{width:'100%'},gap:2,half_honeycomb_enabled:true,templates:[{id:'room',half_slot:'top:1',honeycomb_snap_slot:{x:4,y:3},honeycomb_free_position:{x:.5,y:.7}}],buttons:Array.from({length:11},(_,i)=>({id:'s'+i,entity:'sensor.room',elements:[{id:'e',text:'Keep'}],...(i===0?{half_slot:'top:1',template_id:'room'}:i===2?{honeycomb_free_position:{x:.4,y:.8},button_size:{width:'65px'}}:i===4?{honeycomb_snap_slot:{x:5,y:4}}:{})}))};
  c.resetStandardLayout(c0);
  assert.ok(c0.buttons.every(b=>!b.half_slot&&!b.honeycomb_snap_slot&&!b.honeycomb_free_position&&!b.button_size&&b.elements[0].text==='Keep'));
  const items=c0.buttons.map(b=>c.resolveButton(b,c0.templates));
  assert.ok(items.every(b=>!b.half_slot&&!b.honeycomb_snap_slot));
  for(const width of [180,390,900]){
    const p=[...c.compactGeometry(c0,items,width).boxes.values()];assert.equal(p.length,11);assert.ok(p.every(b=>b.width===p[0].width&&b.height===p[0].height));
    assert.ok(Math.abs(p[5].top-p[0].top-p[0].height-2)<1e-5);
    assert.ok(Math.abs(p[1].left-p[0].width*.75-Math.sqrt(3)/2*2)<1e-5);
  }
  c0.buttons[0].honeycomb_snap_slot={x:1,y:3};
  for(const width of [180,390,900]){
    const geo=c.compactGeometry(c0,c0.buttons,width),p=geo.boxes.get('s0'),q=geo.boxes.get('s1');
    assert.equal(p.snapSlot.y,3);assert.ok(Math.abs(p.top-q.top-2*(p.height+2))<1e-5);
  }
}
console.log('Authoritative standard reset and responsive lattice slot regression passed');

assert.equal(c.grid({cols:200,rows:200}).cols,20,'inner grid limit retained');
assert.equal(c.outerGrid({cols:200,rows:200}).rows,200);
for(const n of [20,50,100,200]){
  const items=Array.from({length:n},(_,i)=>({id:'scale'+i,position:{mode:'auto',w:1,h:1}}));
  const g=c.outerGrid({cols:1,rows:1});
  assert.equal(c.outerLayout(items,g,1).size,n);
  const preset=c.outerPreset(items,'vertical',g);assert.equal(preset.grid.rows,n);
  assert.equal(c.outerPreset(items,'horizontal',g).grid.cols,n);
  assert.equal(c.honeycombSlots(items,1).get(items[n-1].id).y,n);
  const cfg={buttons:items,grid:{cols:1,rows:n},outer_layout:'rectangular'};
  assert.ok(c.newButtonPlacement(cfg,'empty','Additional').grid.rows>n);
  assert.ok(c.placeImportedButton(cfg,{position:{w:1,h:1}}).grid.rows>n);
  assert.ok(c.placeImportedButton(cfg,c.duplicateButton(items[0],items)).grid.rows>n);
  const honey={...cfg,outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:1,button_size:{width:'80px'}};
  assert.equal(c.compactGeometry(honey,items,320).boxes.size,n);
  assert.ok(c.honeycombSnapSlots(honey,items,320).some(p=>p.snapSlot?.y===n+1));
}
console.log('Unbounded main-button counts, outer dimensions, import and honeycomb placement passed');

const alarmValues={language:'en',states:{'sensor.a':{state:'62.345',attributes:{unit_of_measurement:'%',volume_level:.42}},'sensor.off':{state:'unavailable',attributes:{}}}};
assert.equal(c.alarmText(alarmValues,{entity:'sensor.a',text_mode:'value',value:55,decimals:1}),'62.3 %');
assert.equal(c.alarmText(alarmValues,{entity:'sensor.a',text_mode:'value',attribute:'volume_level',decimals:0}),'42 %');
assert.equal(c.alarmText(alarmValues,{entity:'sensor.off',text_mode:'value'}),'—');
assert.equal(c.alarmText(alarmValues,{entity:'sensor.a',text:'Value: {value} / {limit}',value:55}),'Value: 62.345 / 55');

for(const kind of ['diamond','bento','staggered','hub','orbit','arc','capsule','radial','octagon','chevron'])for(const width of [320,768,1200])for(const count of [1,9,25,100]){
  const buttons=Array.from({length:count},(_,i)=>({id:'modern'+i}));
  const cfg=c.layoutDraft({buttons,grid:{cols:4,rows:4}},kind);
  assert.equal(cfg.layout_preset,kind);assert.ok(c.compactEnabled(cfg));
  const geo=c.compactGeometry(cfg,cfg.buttons,width);
  assert.equal(geo.boxes.size,count);
  for(const p of geo.boxes.values())assert.ok(p.left>=-1e-6&&p.top>=-1e-6&&p.width>0&&p.height>0&&p.left+p.width<=width+1e-6,kind+' '+JSON.stringify(p));
}
for(const old of ['two_columns','three_columns','horizontal','vertical','mosaic'])assert.ok(!c.EDITOR_PRESETS.includes(old));
console.log('Modern layout capacity and bounds checks passed');

for(const width of [320,768,1200])for(const gap of [0,1,2,8]){
  const buttons=Array.from({length:15},(_,i)=>({id:'uniform'+i}));
  const cfg={outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:5,half_honeycomb_enabled:true,button_size:{},gap,buttons};
  const geo=c.compactGeometry(cfg,buttons,width),full=[...geo.boxes.values()],h=full[0].height;
  const top=geo.halfSlots.find(p=>p.half==='top');assert.ok(top);
  assert.ok(Math.abs(top.top)<1e-6);
  assert.ok(Math.abs(top.height-(h-gap)/2)<1e-6);
  const below=full.find(p=>Math.abs(p.left-top.left)<1e-6);assert.ok(Math.abs(below.top-top.height-gap)<1e-6);
  const bottom=Math.max(...full.map(p=>p.top+p.height));
  for(const p of geo.halfSlots.filter(p=>p.half==='bottom'))assert.ok(Math.abs(p.top+p.height-bottom)<1e-6);
  for(const p of geo.halfSlots){
    const verts=c.halfVertices(p,p.half);
    for(const q of full)assert.equal(c.polygonsOverlap(verts,c.halfVertices(q)),false);
    const same=full.filter(q=>Math.abs(q.left-p.left)<1e-6);const nearest=Math.min(...same.map(q=>Math.max(q.top-p.top-p.height,p.top-q.top-q.height)));
    assert.ok(Math.abs(nearest-gap)<1e-5);
    const dx=.75*full[0].width+Math.sqrt(3)/2*gap;
    for(const q of full.filter(q=>Math.abs(Math.abs(q.left-p.left)-dx)<1e-5&&q.top<p.top+p.height&&q.top+q.height>p.top)){
      const a=c.halfVertices(q),axes=[[Math.sqrt(3)/2,.5],[Math.sqrt(3)/2,-.5]];
      const distances=axes.map(([nx,ny])=>{const x=verts.map(([x,y])=>x*nx+y*ny),y=a.map(([x,y])=>x*nx+y*ny);return Math.max(Math.min(...x)-Math.max(...y),Math.min(...y)-Math.max(...x));});
      assert.ok(Math.abs(Math.max(...distances)-gap)<1e-5);
    }
  }
}
console.log('Full and half honeycomb edge alignment and normal clearance passed');

for(const kind of ['diamond','staggered'])for(const width of [320,768,1200])for(const gap of [0,1,2,8]){
 const buttons=Array.from({length:15},(_,i)=>({id:'edge'+i}));
 const cfg={layout_preset:kind,outer_layout:'rectangular',button_size:{},compact_columns:4,half_edge_enabled:true,gap,buttons};
 const base=c.compactGeometry(cfg,buttons,width);
 assert.ok(base.halfSlots.some(p=>p.half==='left'),kind);
 assert.ok(base.halfSlots.some(p=>p.half==='right'),kind);
 const slot=base.halfSlots.find(p=>p.half==='left'),half={id:'edge-half',half_slot:slot.key};
 const geo=c.compactGeometry({...cfg,buttons:[...buttons,half]},[...buttons,half],width);
 assert.equal(geo.boxes.size,buttons.length+1);assert.equal(geo.boxes.get(half.id).left,0);
 assert.ok(!geo.halfSlots.some(p=>p.key===slot.key));
 assert.ok(!c.compactGeometry({...cfg,half_edge_enabled:false},[...buttons,half],width).boxes.has(half.id));
 for(const p of geo.boxes.values())assert.ok(p.left>=-1e-6&&p.top>=-1e-6&&p.left+p.width<=width+1e-6);
}
console.log('Modern optional edge cells and assignment checks passed');

for(const kind of ['octagon','chevron'])for(const width of [320,768,1200])for(const gap of [0,1,2,8]){
  const buttons=Array.from({length:25},(_,i)=>({id:'polygon'+i}));
  const cfg={layout_preset:kind,outer_layout:'rectangular',button_size:{},compact_columns:4,gap,buttons};
  const geo=c.compactGeometry(cfg,buttons,width);
  assert.equal(geo.boxes.size,buttons.length);
  assert.equal(c.effectiveButtonShape(cfg,buttons[0]),kind);
  if(kind==='octagon')assert.ok([...geo.boxes.values()].some(p=>p.shape==='diamond'));
  for(const p of geo.boxes.values())assert.ok(p.left>=0&&p.top>=0&&p.left+p.width<=width+1e-6);
}
console.log('Octagon and Chevron layout and capacity checks passed');

{
 const buttons=Array.from({length:8},(_,i)=>({id:'o'+i,name:'Keep '+i})),cfg={layout_preset:'octagon',outer_layout:'rectangular',button_size:{},compact_columns:4,gap:2,buttons};
 const before=c.compactGeometry(cfg,buttons,320),old=before.boxes.get('o0').octagonSlot,target=before.boxes.get('o4').octagonSlot;
 assert.ok(target.startsWith('diamond:'));assert.ok(c.setOctagonSlot(cfg,'o0',target,320));
 for(const width of [320,768,1200]){const geo=c.compactGeometry(cfg,buttons,width);assert.equal(geo.boxes.get('o0').shape,'diamond');assert.equal(geo.boxes.get('o4').octagonSlot,old);assert.equal(geo.boxes.size,buttons.length);}
 assert.equal(buttons[0].name,'Keep 0');c.resetStandardLayout(cfg);assert.ok(buttons.every(b=>!b.octagon_slot));
}

{
 const cfg={outer_layout:'honeycomb',layout_preset:'honeycomb',compact_honeycomb_columns:5,button_size:{width:'100%'},gap:2,buttons:Array.from({length:12},(_,i)=>({id:'stable'+i}))};
 cfg.buttons[10].honeycomb_snap_slot={x:4,y:3};cfg.buttons[11].honeycomb_snap_slot={x:3,y:3};
 for(const width of [180,320,480,900]){
  const geo=c.compactGeometry(cfg,cfg.buttons,width),p=geo.boxes.get('stable0'),dx=.75*p.width+Math.sqrt(3)/2*geo.gap,dy=p.height+geo.gap;
  for(const box of geo.boxes.values()){const x=Math.round(box.left/dx);assert.ok(Math.abs(box.left-x*dx)<1e-5);const y=(box.top-(x%2)*dy/2)/dy;assert.ok(Math.abs(y-Math.round(y))<1e-5);}
  assert.equal(geo.boxes.get('stable10').snapSlot.x,4);assert.equal(geo.boxes.get('stable11').snapSlot.x,3);
 }
 c.resetStandardLayout(cfg);
 for(const width of [180,320,900]){const geo=c.compactGeometry(cfg,cfg.buttons,width);for(const [i,b] of cfg.buttons.entries()){const p=geo.boxes.get(b.id);assert.equal(p.snapSlot.x,i%5+1);assert.equal(p.snapSlot.y,Math.floor(i/5)+1);}}
}
console.log('PR 19 snapped honeycomb positions remain on exact lattice across viewport widths');

{
 const cfg={buttons:[{id:'p',name:'Base',state_layouts:[{entity:'person.p',state:'home',name:'Home'}]}],responsive_profiles:[{max_width:600,layout_preset:'diamond'}],dynamic_buttons:[{id:'open',domain:'binary_sensor',state:'on'}]};
 const h={states:{'person.p':{state:'home',attributes:{}},'binary_sensor.a':{state:'on',attributes:{}},'binary_sensor.b':{state:'off',attributes:{}}}};
 const result=c.advancedConfig(cfg,h,320,640);assert.equal(result.layout_preset,'diamond');assert.equal(result.buttons[0].name,'Home');assert.equal(result.buttons.length,1);assert.equal(cfg.dynamic_buttons.length,1);assert.equal(cfg.buttons[0].name,'Base');
 assert.equal(c.advancedConfig(cfg,h,1000,600).layout_preset,undefined);
}
console.log('Responsive, state layout and dynamic filter checks passed');

{
 const cfg={buttons:[{id:'p',name:'Base',pages:[{name:'One'},{name:'Two',elements:[{id:'text',type:'text',text:'Second'}]}],page_cycle:{enabled:true,interval:5}}]};
 const pages=new Map([['p',{index:1}]]);const result=c.advancedConfig(cfg,null,320,640,pages);assert.equal(result.buttons[0].name,'Two');assert.equal(result.buttons[0].elements[0].text,'Second');assert.equal(cfg.buttons[0].name,'Base');assert.equal(c.advancedConfig(cfg,null,320,640).buttons[0].name,'One');
}
console.log('Page variants preserve source configuration');

{
 const items=[{id:'cached',position:{x:1,y:1,w:2,h:2}}],g={cols:4,rows:4};const a=c.layout(items,g);const hits=c.GEOMETRY_STATS.hits;a.positions.get('cached').x=999;const b=c.layout(items,g);assert.equal(b.positions.get('cached').x,1);assert.equal(c.GEOMETRY_STATS.hits,hits+1);items[0].position.x=2;assert.equal(c.layout(items,g).positions.get('cached').x,2);
 const cfg={layout_preset:'diamond',button_size:{},compact_columns:3,gap:2,buttons:items};const first=c.compactGeometry(cfg,items,400);first.boxes.get('cached').left=999;assert.notEqual(c.compactGeometry(cfg,items,400).boxes.get('cached').left,999);assert.notEqual(c.compactGeometry(cfg,items,500).boxes.get('cached').width,c.compactGeometry(cfg,items,400).boxes.get('cached').width);
 for(let i=1;i<=80;i++)c.layout([{id:'cache-'+i,position:{x:1,y:1}}],g);assert.ok(c.GEOMETRY_CACHE.inner.size<=64);
}
console.log('Bounded geometry cache, mutation isolation and invalidation passed');

for(const width of [320,390,768,1024,1440]){assert.equal(c.viewportVisible({},width),true);assert.equal(c.viewportVisible({min_viewport_width:0},width),true);assert.equal(c.viewportVisible({min_viewport_width:768},width),width>=768);}
assert.equal(c.newElementPlacement([],{cols:10,rows:10},'icon').min_viewport_width,0);
assert.ok(c.starter('room','Room').elements.every(e=>e.min_viewport_width===0));
console.log('Viewport default and legacy explicit thresholds passed');

{
 const h={states:{'sensor.a':{state:'1',attributes:{device_class:'temperature'}},'sensor.b':{state:'2',attributes:{}}},entities:{'sensor.a':{area_id:'room'}},devices:{}};
 const b={area:'room',entity:'sensor.b'};
 assert.equal(c.actionEntity(h,b,{type:'sensor',entities:['sensor.a']},{}),'sensor.a');
 assert.equal(c.actionEntity(h,b,{type:'sensor',entity:'sensor.a'},{entity:'sensor.b'}),'sensor.b');
 assert.equal(c.actionEntity(h,b,{type:'sensor',entity:'sensor.a'},{target:{entity_id:'sensor.b'}}),'sensor.b');
 assert.equal(c.actionEntity(h,b,undefined,{}),'sensor.b');
}
console.log('Shared action entity resolution passed');

{
 const states={'binary_sensor.tur_bad_contact':{state:'on',attributes:{device_class:'door'}},'binary_sensor.fenster':{state:'off',attributes:{device_class:'window'}},'binary_sensor.presence':{state:'on',attributes:{device_class:'occupancy'}},'media_player.bad':{state:'playing',attributes:{}},'switch.bad':{state:'on',attributes:{}},'binary_sensor.hidden':{state:'on',attributes:{device_class:'door'}}};
 const entities=Object.fromEntries(Object.keys(states).map(id=>[id,{device_id:'bad'}]));entities['binary_sensor.hidden'].hidden_by='user';const h={states,entities,devices:{bad:{area_id:'bad'}}},b={area:'bad'};
 const e={type:'icon',source:'auto',entities:['binary_sensor.tur_bad_contact'],visibility:'active',condition:{entity:'binary_sensor.tur_bad_contact',trigger:'equals',value:'on'}};
 assert.equal(JSON.stringify(c.entitiesFor(h,b,e)),JSON.stringify(['binary_sensor.tur_bad_contact']));assert.equal(c.displayVisible(h,e,[states['binary_sensor.tur_bad_contact']]),true);
 assert.equal(JSON.stringify(c.entitiesFor(h,b,{type:'icon',source:'auto',auto_domain:['media_player']})),JSON.stringify(['media_player.bad']));
 assert.equal(JSON.stringify(c.entitiesFor(h,b,{type:'icon',source:'auto',auto_device_class:['occupancy']})),JSON.stringify(['binary_sensor.presence']));
 assert.equal(JSON.stringify(c.entitiesFor(h,b,{type:'icon',source:'auto',auto_domain:['switch']})),JSON.stringify(['switch.bad']));
 assert.equal(c.entitiesFor(h,b,{type:'icon',source:'auto'}).length,0);
 assert.equal(c.actionEntity(h,b,{type:'icon',source:'manual',entities:['switch.bad','media_player.bad']},{}),'switch.bad');
 assert.equal(c.actionEntity(h,b,e,{}),'binary_sensor.tur_bad_contact');
}
console.log('Generic icon area discovery and action defaults passed');

assert.equal(c.lightAppearance([{state:'off',attributes:{rgb_color:[255,0,0]}}],{color:'#123456',follow_color:true}).color,'#123456');
assert.equal(c.lightAppearance([{state:'on',attributes:{rgb_color:[255,0,0]}}],{color:'#123456',follow_color:true}).color,'rgb(255,0,0)');
assert.equal(c.lightAppearance([{state:'on',attributes:{rgb_color:[255,0,0]}}],{color:'#123456',follow_color:false}).color,'#123456');
for(const kind of ['tap','double_tap','hold']){const a={action:'card',card:{type:'entities',entities:[]}};assert.equal(c.resolveAction({[kind+'_action']:a},null,kind).action,a);assert.equal(c.resolveAction({}, {[kind+'_action']:a},kind).action,a);}
console.log('Card popup action routing and off-color tests passed');

assert.equal(c.mainIconAppearance([{state:'off',attributes:{rgb_color:[255,0,0]}}],{color:'White',opacity:1}).color,'White');assert.equal(c.mainIconAppearance([{state:'off',attributes:{}}],{color:'White',opacity:.8}).opacity,.8);assert.equal(c.mainIconAppearance([{state:'on',attributes:{brightness:128,rgb_color:[255,0,0]}}],{color:'White',opacity:1}).opacity,c.lightAppearance([{state:'on',attributes:{brightness:128,rgb_color:[255,0,0]}}],{color:'White',opacity:1}).opacity);assert.equal(c.lightAppearance([{state:'off'}]).opacity,.15);

// Registry device classes and area-scoped fan icons.
const areaRegression={states:{'binary_sensor.entry':{state:'on',attributes:{}},'fan.seed':{state:'off',attributes:{}},'fan.bath':{state:'on',attributes:{}}},entities:{'binary_sensor.entry':{area_id:'bath',original_device_class:'door'},'fan.bath':{area_id:'bath'},'fan.seed':{area_id:'other'}}};
assert.deepEqual(Array.from(c.entitiesFor(areaRegression,{area:'bath'},{type:'door'})),['binary_sensor.entry']);
assert.deepEqual(Array.from(c.entitiesFor(areaRegression,{area:'bath'},{type:'icon',entity:'fan.seed',source:'auto'})),['fan.bath']);

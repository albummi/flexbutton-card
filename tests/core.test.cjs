const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({structuredClone});vm.runInContext(fs.readFileSync('src/core.js','utf8')+'\nObject.assign(globalThis,{grid,rect,layout,resizeRect,lightAppearance,resizeItems,stableId,ensureIds,cellOutside,conditionActive,summaryValue,entitiesFor,activeAlarms,alarmText,resolveButton,starter,outerLayout,matchingStyle,exportObject,importObject,migrateRoomPilot,dialogEntries,alarmPlan});',c);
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

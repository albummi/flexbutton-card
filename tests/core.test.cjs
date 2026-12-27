const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({});vm.runInContext(fs.readFileSync('src/core.js','utf8')+'\nObject.assign(globalThis,{grid,rect,layout,resizeRect,lightAppearance,resizeItems,stableId,ensureIds,cellOutside,conditionActive,summaryValue,entitiesFor,activeAlarms,alarmText});',c);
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

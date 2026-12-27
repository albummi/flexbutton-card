const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({});vm.runInContext(fs.readFileSync('src/core.js','utf8')+'\nObject.assign(globalThis,{grid,rect,layout,resizeRect,lightAppearance});',c);
const g=c.grid({cols:3,rows:2});const l=c.layout([{id:'fixed',position:{x:2,y:1,w:2,h:1}},{id:'overlap',position:{x:2,y:1}},{id:'auto',position:{mode:'auto'}}],g);assert.equal(l.collisions.length,1);assert.equal(l.positions.get('auto').x,1);assert.equal(l.positions.get('auto').y,1);
const p=c.resizeRect({x:3,y:3,w:2,h:2},{cols:10,rows:10},{cols:20,rows:20});assert.equal(p.x,5);assert.equal(p.w,4);
const s=[{state:'on',attributes:{brightness:128,rgb_color:[255,0,0]}},{state:'off',attributes:{}}];assert.equal(c.lightAppearance(s).color,'rgb(255,0,0)');assert.ok(c.lightAppearance(s).opacity<.4);assert.equal(c.lightAppearance(s,{follow_brightness:false}).opacity,1);assert.equal(c.lightAppearance(s,{follow_color:false,color:'blue'}).color,'blue');assert.equal(c.lightAppearance([{state:'unavailable'}]).opacity,1);assert.equal(c.lightAppearance([{state:'off'}]).opacity,.15);
console.log('Core assertions passed');

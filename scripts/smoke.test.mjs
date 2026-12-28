import {mockUsers} from "./users-fixture.mjs";
import assert from 'node:assert/strict';import {test} from 'node:test';import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s==='./placement.js'&&c.parentURL?.endsWith('/aoe/smoke.js'))return {shortCircuit:true,url:'data:text/javascript,export const areaCells=()=>structuredClone(globalThis.cells);export const templateData=()=>({t:"ray",x:0,y:0,distance:10,width:10})'};return next(s,c)}});
const {createSmoke,expireSmoke,registerSmoke}=await import('../dist/scripts/aoe/smoke.js');const M='pneuma-combattools';
function setup(){let serial=0;const templates=Object.assign([],{find:Array.prototype.find,filter:Array.prototype.filter});const gm={id:'gm',isGM:true,active:true};const scene={id:'s',templates,async createEmbeddedDocuments(_t,data){const doc={...structuredClone(data[0]),id:String(++serial)};templates.push(doc);return [doc]},async deleteEmbeddedDocuments(_t,ids){for(const id of ids){const i=templates.findIndex(t=>t.id===id);if(i>=0)templates.splice(i,1)}}};globalThis.cells=[[0,0,100,0,100,100,0,100]];globalThis.foundry={utils:{getProperty:(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o)}};globalThis.game={user:gm,users:mockUsers([gm]),time:{worldTime:50},scenes:[scene]};globalThis.canvas={scene};return scene}
test('smoke stores immutable affected cells and one-minute game-time expiry',async()=>{const scene=setup();const id=await createSmoke(scene,{},'message');cells[0][0]=1000;assert.equal(scene.templates[0].flags[M].smoke.cells[0][0],0);assert.equal(scene.templates[0].flags[M].smoke.expires,110);assert.equal(await createSmoke(scene,{},'message'),id);assert.equal(scene.templates.length,1)});
test('smoke expiry preserves unrelated templates and has one GM writer',async()=>{const scene=setup();await createSmoke(scene,{},'message');scene.templates.push({id:'unrelated',flags:{}});game.time.worldTime=109;await expireSmoke();assert.equal(scene.templates.length,2);game.user={id:'player'};game.time.worldTime=111;await expireSmoke();assert.equal(scene.templates.length,2);game.user=game.users[0];await expireSmoke();assert.deepEqual(scene.templates.map(t=>t.id),['unrelated'])});
test('smoke requires its scene and survives independent attack-template removal',async()=>{const scene=setup();canvas.scene={id:'other'};await assert.rejects(createSmoke(scene,{},'message'),/impact scene/);canvas.scene=scene;await createSmoke(scene,{},'message');scene.templates.push({id:'attack'});await scene.deleteEmbeddedDocuments('MeasuredTemplate',['attack']);assert.equal(scene.templates.length,1);assert.ok(scene.templates[0].flags[M].smoke)});

test('combat smoke uses twenty rounds, ignoring world-time drift until its end turn',async()=>{
 const scene=setup();const c={id:'combat',scene,active:true,started:true,round:2,turn:1,turns:[{},{}]};game.combat=c;game.combats=new Map([[c.id,c]]);
 await createSmoke(scene,{},'timed');assert.equal(scene.templates[0].flags[M].smoke.duration.rounds,20);
 game.time.worldTime=1000;c.round=22;c.turn=0;await expireSmoke();assert.equal(scene.templates.length,1);
 c.turn=1;await expireSmoke();assert.equal(scene.templates.length,0);
});


test('movement flags never scan smoke templates; turn changes still expire manually added smoke',async()=>{
 const scene=setup();const hooks={};globalThis.Hooks={on:(name,fn)=>hooks[name]=fn,once:()=>{}};registerSmoke();
 let scans=0;const filter=scene.templates.filter;scene.templates.filter=function(fn){scans++;return filter.call(this,fn);};
 for(let i=0;i<100;i++)hooks.updateCombat({started:true},{flags:{movement:{spent:i}}});assert.equal(scans,0);
 scene.templates.push({id:'manual',flags:{[M]:{smoke:{expires:0}}}});
 hooks.updateCombat({started:true},{turn:1});await Promise.resolve();assert.equal(scans,1);assert.equal(scene.templates.length,0);
});

test('world turns skip scenes without smoke after ready, including after deletion',async()=>{
 const scene=setup(),hooks={};globalThis.Hooks={on:(name,fn)=>hooks[name]=fn,once:(name,fn)=>hooks[name]=fn};
 registerSmoke();hooks.ready();
 let scans=0;const filter=scene.templates.filter;scene.templates.filter=function(fn){scans++;return filter.call(this,fn);};
 hooks.updateCombat({started:true},{turn:1});assert.equal(scans,0);
 const doc={id:'marker',parent:scene,flags:{[M]:{smoke:{expires:0}}}};scene.templates.push(doc);
 canvas.scene=null;hooks.createMeasuredTemplate(doc);await expireSmoke();assert.equal(scans,1);
 hooks.deleteMeasuredTemplate(doc);await expireSmoke();assert.equal(scans,1);
});

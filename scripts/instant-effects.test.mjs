import {mockUsers} from "./users-fixture.mjs";
import {mockFoundry} from "./app-v2-fixture.mjs";
import {installMockLibWrapper} from './lib-wrapper-fixture.mjs';
installMockLibWrapper();
globalThis.Hooks ??= {once(){},on(){}};
import assert from "node:assert/strict";
import {test} from "node:test";
import {registerHooks} from "node:module";
const get=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o),set=(o,p,v)=>{const keys=p.split('.');for(const k of keys.slice(0,-1))o=o[k]??={};o[keys.at(-1)]=v;};
registerHooks({resolve(s,c,next){if(s==="/systems/cyberpunk-red-core/modules/extern/cpr-dice-handler.js")return {shortCircuit:true,url:'data:text/javascript,export default {handle3dDice:async(r,mode)=>globalThis.diceModes.push(mode)}'};return next(s,c);}});
globalThis.FormApplication=class{};globalThis.foundry=mockFoundry({utils:{getProperty:get,setProperty:set,deepClone:structuredClone,randomID:()=>String(++serial)}});
let serial=0;
class Collection extends Map {[Symbol.iterator](){return this.values()}filter(fn){return [...this.values()].filter(fn)}find(fn){return [...this.values()].find(fn)}some(fn){return [...this.values()].some(fn)}}
class Doc {constructor(data,parent){Object.assign(this,data);this.id=data._id??String(++serial);this.parent=parent;this.uuid=parent?parent.uuid+"."+(data.type?"Item":"ActiveEffect")+"."+this.id:undefined;this.effects=new Collection();this.statuses=new Set(data.statuses??[])}async update(changes){for(const [k,v] of Object.entries(changes))set(this,k,k==="statuses"?new Set(v):v);return this}}
class Actor extends Doc {constructor(){super({name:'Target',type:'character',system:{derivedStats:{hp:{value:40}},stats:{luck:{value:3}}}});this.uuid='Actor.'+this.id;this.items=new Collection();this.effects=new Collection();this.isOwner=true}testUserPermission(u){return u.id==='owner'}async createEmbeddedDocuments(type,rows){if(this.failCreate)throw Error('write failed');return rows.map(r=>{const d=new Doc(r,this);(type==='Item'?this.items:this.effects).set(d.id,d);return d})}async deleteEmbeddedDocuments(type,ids){for(const id of ids)(type==='Item'?this.items:this.effects).delete(id)}async updateEmbeddedDocuments(type,rows){for(const row of rows)await (type==='Item'?this.items:this.effects).get(row._id).update(row)}async toggleStatusEffect(id){if(!this.effects.some(e=>e.statuses.has(id)))await this.createEmbeddedDocuments('ActiveEffect',[{statuses:[id]}])}}
globalThis.Actor=Actor;globalThis.Item=Doc;
const {masterStatuses}=await import('../dist/scripts/status-catalog.js');
const {instantEffects,ammoProfile}=await import('../dist/scripts/instant-catalog.js');
const {handleInstant,newInstant,instantContent}=await import('../dist/scripts/instant-effects.js');
const {temporaryInjury,expireInstantActor,sleepTarget,clearInstantCondition,igniteTarget,burnTurn,registerInstantLifetimes,finishTimedEffects}=await import('../dist/scripts/instant-lifetime.js');
const {damageStatusChoices,validateDamageStatuses,inherentDamageStatuses}=await import('../dist/scripts/damage-status.js');
const {cleanupRows,applyCleanup,postCleanupNotice,resetCleanupNotice}=await import('../dist/scripts/status-cleanup.js');

test('cleanup protects injuries, death and addiction; supports deliberate injury-item removal',async()=>{
 const f=setup();await temporaryInjury(f.actor,'Damaged Eye');
 const [permanent]=await f.actor.createEmbeddedDocuments('Item',[{name:'Broken Arm',type:'criticalInjury'}]);
 const [prone,dead,addiction]=await f.actor.createEmbeddedDocuments('ActiveEffect',[
  {name:'Prone',statuses:['prone']},{name:'Dead',statuses:['dead']},{name:'Addiction',statuses:['custom-addiction']}
 ]);
 game.time.worldTime=200;
 const rows=cleanupRows();
 assert(rows.find(r=>r.name==='Damaged Eye').selected);
 assert(rows.find(r=>r.id===permanent.uuid).blocked);
 assert(!rows.find(r=>r.id===prone.uuid).selected);
 assert(rows.find(r=>r.id===dead.uuid).blocked);assert(rows.find(r=>r.id===addiction.uuid).blocked);
 await applyCleanup({},rows.filter(r=>r.selected).map(r=>r.id));
 assert.deepEqual([...f.actor.items].map(i=>i.name),['Broken Arm']);
 await applyCleanup({},[permanent.uuid]);assert(f.actor.items.has(permanent.id));
 await applyCleanup({},[permanent.uuid],true);assert.equal(f.actor.items.size,0);
 await applyCleanup({},[prone.uuid]);assert(!f.actor.effects.has(prone.id));
 assert(f.actor.effects.has(dead.id));assert(f.actor.effects.has(addiction.id));
});

test('cleanup rescans, honors scope and blocks actors in any started encounter',async()=>{
 const f=setup();const [effect]=await f.actor.createEmbeddedDocuments('ActiveEffect',[{name:'Orphan',flags:{'pneuma-combattools':{endWithCombat:'gone'}}}]);
 assert(cleanupRows().find(r=>r.id===effect.uuid).selected);
 assert.equal(cleanupRows({actors:[]}).length,0);
 const c={id:'other-scene',started:true,active:false,combatants:[{actor:f.actor}]};game.combats.set(c.id,c);
 assert(cleanupRows().every(r=>r.blocked));
 assert.match((await applyCleanup({},[effect.uuid])).join(' '),/skipped/);assert(f.actor.effects.has(effect.id));
 game.combats.clear();await applyCleanup({},[effect.uuid]);assert.equal(f.actor.effects.size,0);
 assert.match((await applyCleanup({},[effect.uuid])).join(' '),/Already cleared/);
 game.user=f.owner;await assert.rejects(applyCleanup({},[]),/Only a GM/);
});

test('Artifact Cleanup only reviews and deletes Combat Tools scene templates',async()=>{
 setup();
 const scene={id:'warehouse',name:'Warehouse',tokens:[],templates:new Collection(),regions:new Collection()};
 const template=(id,flags={})=>({id,uuid:`Scene.warehouse.MeasuredTemplate.${id}`,t:'cone',x:100,y:200,flags:{'pneuma-combattools':flags}});
 const outside={...template('outside',{areaCombat:null}),hidden:true};
 const old=template('old',{areaMessage:'old-card'});
 const active=template('active',{areaCombat:'active-combat'});
 const smoke=template('smoke',{smoke:{expires:60}});
 const native=template('native');
 const external={...template('external'),flags:{'other-module':{areaMessage:'old-card'}}};
 const orphan=template('orphan',{areaMessage:'missing-card'});
 const region={id:'stairs',uuid:'Scene.warehouse.Region.stairs',name:'Stairs'};
 for(const row of [outside,old,active,smoke,native,external,orphan])scene.templates.set(row.id,row);
 scene.regions.set(region.id,region);
 const deleted=[];
 scene.deleteEmbeddedDocuments=async(type,[id])=>{
  assert.equal(type,'MeasuredTemplate');
  const documents=scene.templates;
  const document=documents.get(id);
  documents.delete(id);
  deleted.push([type,id]);
  return [document];
 };
 game.scenes.push(scene);
 game.messages=new Map([['old-card',{flags:{'pneuma-combattools':{aoe:{scene:scene.id,exchange:{combatId:'ended'}}}}}]]);
 game.combats.set('active-combat',{id:'active-combat',started:true,combatants:[]});
 const netTemplate={...template('net-blast',{areaCombat:null}),uuid:'Scene.net.MeasuredTemplate.net-blast'};
 const netScene={id:'net',name:'Architecture',flags:{'pneuma-nettools':{sourceArchitecture:'Item.arch'}},tokens:[],
  templates:[netTemplate],deleteEmbeddedDocuments:()=>assert.fail('NetSpace deletion')};
 const avatar=new Actor();
 avatar.isToken=true;
 avatar.token={parent:netScene};
 const [avatarEffect]=await avatar.createEmbeddedDocuments('ActiveEffect',[{name:'Prone'}]);
 netScene.tokens.push({actor:avatar});
 game.scenes.push(netScene);
 const rows=cleanupRows();
 assert.deepEqual(rows.filter(row=>row.selected).map(row=>row.id),[old.uuid,smoke.uuid]);
 assert.equal(rows.find(row=>row.id===active.uuid).blocked,true);
 assert.match(rows.find(row=>row.id===outside.uuid).name,/hidden/);
 assert.equal(rows.find(row=>row.id===orphan.uuid).selected,false);
 const excluded=[region.uuid,native.uuid,external.uuid,netTemplate.uuid,avatarEffect.uuid];
 assert.ok(rows.every(row=>!excluded.includes(row.id)));
 assert.deepEqual(cleanupRows({combat:'ended',actors:[]}).map(row=>row.id),[old.uuid]);
 const scopedResults=await applyCleanup({combat:'ended',actors:[]},[outside.uuid,region.uuid]);
 assert.ok(scopedResults.every(result=>result.startsWith('Already cleared')));
 const selected=[old.uuid,smoke.uuid,outside.uuid,orphan.uuid,active.uuid];
 const results=await applyCleanup({},selected);
 assert.deepEqual(deleted,[['MeasuredTemplate','old'],['MeasuredTemplate','smoke'],['MeasuredTemplate','outside'],['MeasuredTemplate','orphan']]);
 assert.deepEqual([...scene.templates.keys()],['active','native','external']);
 assert.match(results.at(-1),/skipped/);
 assert.ok((await applyCleanup({},excluded)).every(result=>result.startsWith('Already cleared')));
 assert.equal(scene.templates.has(native.id),true);
 assert.equal(scene.templates.has(external.id),true);
 assert.equal(scene.regions.has(region.id),true);
});

test('persistent medical and addiction effects survive expiry, combat cleanup and GM cleanup selection',async()=>{
 const f=setup();const saved=await f.actor.createEmbeddedDocuments('ActiveEffect',[
  {name:'Needs Stabilization',statuses:['pneuma-needs-stabilization']},
  {name:'Dead',statuses:['dead']},
  {name:'Speedheal Addiction',statuses:['speedheal']}
 ].map(data=>({...data,duration:{seconds:1,startTime:0},flags:{'pneuma-combattools':{endWithCombat:'ended'}}})));
 const oldFrom=fromUuid;globalThis.fromUuid=async uuid=>saved.find(effect=>effect.uuid===uuid)??oldFrom(uuid);
 await expireInstantActor(f.actor);await finishTimedEffects({id:'ended',combatants:[{actor:f.actor}],flags:{'pneuma-combattools':{speedhealEffects:[saved[2].uuid]}}});
 const rows=cleanupRows();for(const effect of saved){assert(f.actor.effects.has(effect.id));const row=rows.find(row=>row.id===effect.uuid);assert(row.blocked&&!row.selected);}
 await applyCleanup({},saved.map(effect=>effect.uuid));assert(saved.every(effect=>f.actor.effects.has(effect.id)));
});

test('cleanup reports partial failures and disables timed item effects without removing inventory',async()=>{
 const f=setup();const [drug]=await f.actor.createEmbeddedDocuments('Item',[{name:'Medication',type:'drug'}]);
 const itemEffect=new Doc({name:'Temporary medication',duration:{seconds:5,startTime:0}},drug);drug.effects.set(itemEffect.id,itemEffect);
 f.actor.allApplicableEffects=function*(){yield* this.effects;yield* drug.effects;};
 const [bad,good]=await f.actor.createEmbeddedDocuments('ActiveEffect',[{name:'Bad',duration:{seconds:1,startTime:0}},{name:'Good',duration:{seconds:1,startTime:0}}]);
 const remove=f.actor.deleteEmbeddedDocuments.bind(f.actor);f.actor.deleteEmbeddedDocuments=async(type,ids)=>{if(ids.includes(bad.id))throw Error('write failed');return remove(type,ids);};
 const results=await applyCleanup({},[bad.uuid,good.uuid,itemEffect.uuid]);
 assert.match(results[0],/FAILED/);assert(!f.actor.effects.has(good.id));assert.equal(itemEffect.disabled,true);assert(f.actor.items.has(drug.id));
});

test('automatic cleanup continues after actor failure and repairs missing-combat links on reconciliation',async()=>{
 const f=setup(),other=new Actor();game.actors.push(other);
 await f.actor.createEmbeddedDocuments('ActiveEffect',[{name:'Bad',flags:{'pneuma-combattools':{endWithCombat:'gone'}}}]);
 await other.createEmbeddedDocuments('ActiveEffect',[{name:'Good',flags:{'pneuma-combattools':{endWithCombat:'gone'}}},{name:'Untracked',statuses:['prone']}]);
 f.actor.deleteEmbeddedDocuments=async()=>{throw Error('write failed');};
 const {reconcileEndedEffects}=await import('../dist/scripts/instant-lifetime.js');
 await assert.rejects(reconcileEndedEffects(),/write failed/);
 assert.deepEqual([...other.effects].map(e=>e.name),['Untracked']);
});

test('automatic cleanup leaves actors in another started encounter untouched',async()=>{
 const f=setup();await f.actor.createEmbeddedDocuments('ActiveEffect',[{name:'Old effect',flags:{'pneuma-combattools':{endWithCombat:'gone'}}}]);
 game.combats.set('new',{id:'new',started:true,combatants:[{actor:f.actor}]});
 await finishTimedEffects({id:'gone',combatants:[]});assert.equal(f.actor.effects.size,1);
});

test('cleanup notice is public and retains actor scope after combat deletion',async()=>{
 const f=setup(),messages=[];globalThis.ChatMessage={create:async data=>messages.push(data)};
 const c={id:'notice',name:'Encounter <one>',combatants:[{actor:f.actor}]};resetCleanupNotice(c);
 await postCleanupNotice(c);await postCleanupNotice(c);
 assert.equal(messages.length,1);assert.deepEqual(messages[0].whisper,[]);assert.equal(messages[0].blind,false);
 assert.match(messages[0].content,/Encounter &lt;one&gt;/);
 assert.deepEqual(messages[0].flags['pneuma-combattools'].statusCleanup.actors,[f.actor.uuid]);
});
function setup(){
 const gm={id:'gm',isGM:true,active:true},owner={id:'owner',isGM:false,active:true},actor=new Actor();
 globalThis.canvas={scene:{id:'s'}};
 globalThis.game={user:gm,users:mockUsers(new Collection([[gm.id,gm],[owner.id,owner]])),time:{worldTime:100},settings:{get:()=>''},i18n:{localize:s=>s},actors:[actor],scenes:[],combats:new Collection(),packs:{get:pack=>({getDocument:async id=>{const s=masterStatuses.find(s=>s.binding?.pack===pack&&s.binding.itemId===id);return {type:'criticalInjury',toObject:()=>({_id:id,name:s.name,type:'criticalInjury',effects:[],system:{}})}}})}};
 globalThis.fromUuid=async uuid=>uuid===actor.uuid?actor:null;globalThis.CONFIG={statusEffects:[{id:'prone',name:'Prone'}]};globalThis.diceModes=[];game.dice3d={async showForRoll(_roll,_user,_sync,whisper){if(whisper?.join()===gm.id)diceModes.push("blindroll");}};
 globalThis.Roll=class {constructor(formula){this.formula=formula}async evaluate(){this.total=this.formula==='3d6'?12:8;return this}async render(){return '<div>'+this.total+'</div>'}};
 globalThis.ui={notifications:{error:m=>{throw Error(m)}}};globalThis.hooks={};globalThis.Hooks={on:(n,f)=>{(hooks[n]??=[]).push(f)},once:(n,f)=>{(hooks[n]??=[]).push(f)},callAll:(n,...args)=>{for(const fn of hooks[n]??[])fn(...args);}};
 let saves=0;return {actor,gm,owner,save:async()=>{saves++},saves:()=>saves};
}
async function resist(f,id,total){const s=newInstant(id,f.actor.uuid,f.actor.name);await handleInstant(s,{action:'claim',nonce:'n'},f.owner,f.save);await handleInstant(s,{action:'commit',nonce:'n',total,html:'<div>native</div>'},f.owner,f.save);return s}
test('eligibility is nine grenade types, two rocket types; no basic/expansive/rubber',()=>{
 const ids=['armorPiercing',...Object.keys(instantEffects),'smart'];assert.equal(ids.filter(id=>ammoProfile(id,'grenade')).length,9);assert.deepEqual(ids.filter(id=>ammoProfile(id,'rocket')),['armorPiercing','smart']);for(const id of ['basic','rubber','expansive'])assert.equal(ammoProfile(id,'grenade'),undefined);
});
test('resistance must beat DV; tied poison check fails, higher check resists',async()=>{const f=setup();assert.equal((await resist(f,'poison',13)).state,'failed');const s=await resist(f,'poison',14);await handleInstant(s,{action:'apply'},f.owner,f.save);assert.equal(s.state,'resisted');assert.equal(f.actor.system.derivedStats.hp.value,40)});
test('poison and biotoxin bypass armor, roll once, and do not apply twice',async()=>{for(const [id,amount] of [['poison',8],['biotoxin',12]]){const f=setup();f.actor.armor=11;const s=await resist(f,id,0);await handleInstant(s,{action:'apply'},f.owner,f.save,'blindroll');await handleInstant(s,{action:'apply'},f.owner,f.save);assert.equal(f.actor.system.derivedStats.hp.value,40-amount);assert.equal(f.actor.armor,11);assert.deepEqual(diceModes,['blindroll']);assert.equal(s.state,'applied')}});
test('unowned targets, other users reservations, and non-GM immunity skips are rejected',async()=>{const f=setup(),s=newInstant('poison',f.actor.uuid,'T');await assert.rejects(handleInstant(s,{action:'claim',nonce:'n'},{id:'stranger'},f.save),/owner/);await handleInstant(s,{action:'claim',nonce:'n'},f.owner,f.save);await assert.rejects(handleInstant(s,{action:'commit',nonce:'n',total:30,html:''},f.gm,f.save),/reservation/);await handleInstant(s,{action:'reset'},f.gm,f.save);await assert.rejects(handleInstant(s,{action:'skip'},f.owner,f.save),/GM/);await handleInstant(s,{action:'skip'},f.gm,f.save);assert.equal(s.state,'skipped')});
test('failed application requires GM review; retry never repeats target writes',async()=>{const f=setup(),s=await resist(f,'flashbang',0);f.actor.failCreate=true;await assert.rejects(handleInstant(s,{action:'apply'},f.owner,f.save),/write failed/);assert.equal(s.state,'review');await assert.rejects(handleInstant(s,{action:'apply'},f.owner,f.save),/resistance/);await handleInstant(s,{action:'review'},f.gm,f.save);assert.equal(s.state,'applied')});
test('flashbang applies two native injuries with no HP damage; tear gas only eye',async()=>{for(const [id,n] of [['flashbang',2],['teargas',1]]){const f=setup(),s=await resist(f,id,0);await handleInstant(s,{action:'apply'},f.owner,f.save);assert.equal(f.actor.items.size,n);assert.equal(f.actor.system.derivedStats.hp.value,40);assert.equal(f.actor.effects.filter(e=>e.duration?.seconds===60&&e.duration?.startTime===100&&e.origin).length,n)}});
test('temporary injury expiry preserves permanent injuries and extends repeated temporary exposure',async()=>{const f=setup();await f.actor.createEmbeddedDocuments('Item',[{name:'Damaged Ear',type:'criticalInjury'}]);await temporaryInjury(f.actor,'Damaged Ear');assert.equal(get([...f.actor.items][0],'flags.pneuma-combattools.instantLifetime'),undefined);await temporaryInjury(f.actor,'Damaged Eye');game.time.worldTime=120;await temporaryInjury(f.actor,'Damaged Eye');await expireInstantActor(f.actor,160);assert.equal(f.actor.items.size,2);await expireInstantActor(f.actor,180);assert.equal(f.actor.items.size,1);assert.equal([...f.actor.items][0].name,'Damaged Ear')});
test('sleep waking and expiry preserve prone and pre-existing unconsciousness',async()=>{const f=setup();await sleepTarget(f.actor);await clearInstantCondition(f.actor,'sleep');assert.equal(f.actor.effects.size,1);assert.ok([...f.actor.effects][0].statuses.has(masterStatuses.find(s=>s.name==='Prone').id));await f.actor.createEmbeddedDocuments('ActiveEffect',[{statuses:[masterStatuses.find(s=>s.name==='Unconscious').id]}]);await sleepTarget(f.actor);await expireInstantActor(f.actor,1000);assert.equal(f.actor.effects.size,2)});
test('incendiary cannot stack and applies only once per ended turn; extinguishing stops it',async()=>{const f=setup();await igniteTarget(f.actor);await igniteTarget(f.actor);assert.equal(f.actor.effects.size,1);await burnTurn(f.actor,'c:1:0');await burnTurn(f.actor,'c:1:0');assert.equal(f.actor.system.derivedStats.hp.value,38);await burnTurn(f.actor,'c:2:0');assert.equal(f.actor.system.derivedStats.hp.value,36);await clearInstantCondition(f.actor,'fire');await burnTurn(f.actor,'c:3:0');assert.equal(f.actor.system.derivedStats.hp.value,36)});
test('EMP is gated on started combat before claiming application',async()=>{const f=setup(),s=await resist(f,'emp',0);await assert.rejects(handleInstant(s,{action:'apply'},f.owner,f.save),/Start combat/);assert.equal(s.state,'failed')});
test('Add effects exposes reusable instant effects and retains normal status choices',()=>{setup();assert.ok(damageStatusChoices().some(s=>s.id==='instant:poison'));assert.deepEqual(validateDamageStatuses(['instant:smoke','instant:flashbang','prone']),['instant:smoke','instant:flashbang','prone']);assert.throws(()=>validateDamageStatuses(['instant:unknown']),/available/);assert.throws(()=>validateDamageStatuses(['instant:poison','instant:poison']),/duplicated/)});
test('HP loss wakes module sleep without standing target up',async()=>{const f=setup();registerInstantLifetimes();await sleepTarget(f.actor);hooks.preUpdateActor[0](f.actor);f.actor.system.derivedStats.hp.value--;hooks.updateActor[0](f.actor);await new Promise(r=>setTimeout(r,0));assert.equal(f.actor.effects.size,1)});
test('effect names and scope attributes are escaped',()=>{setup();const s=newInstant('poison','a','T');assert.match(instantContent(s,'"<unsafe>'),/&quot;&lt;unsafe&gt;/)});

test('remote HP loss wakes Sleep without a local preUpdate hook',async()=>{const f=setup();registerInstantLifetimes();await sleepTarget(f.actor);f.actor.system.derivedStats.hp.value-=3;hooks.updateActor[0](f.actor);await new Promise(r=>setTimeout(r,0));assert.equal(f.actor.effects.size,1);assert.ok([...f.actor.effects][0].statuses.has(masterStatuses.find(s=>s.name==='Prone').id))});
test('remote combat advance burns the previous actor once without local preUpdate',async()=>{const f=setup();registerInstantLifetimes();await igniteTarget(f.actor);const c={id:'c',started:true,round:1,turn:0,combatant:{actor:f.actor}};hooks.createCombat[0](c);c.turn=1;c.combatant={actor:null};hooks.updateCombat[0](c);await new Promise(r=>setTimeout(r,0));assert.equal(f.actor.system.derivedStats.hp.value,38);hooks.updateCombat[0](c);await new Promise(r=>setTimeout(r,0));assert.equal(f.actor.system.derivedStats.hp.value,38)});

test('native fire status severity, suppression, and nonstacking work without lifetime flags',async()=>{
 const f=setup();const fire=name=>masterStatuses.find(s=>s.name===name).id;
 await f.actor.createEmbeddedDocuments('ActiveEffect',[{name:'On Fire (Strong)',statuses:[fire('On Fire (Strong)')]},{name:'On Fire (Mild)',statuses:[fire('On Fire (Mild)')]}]);
 await igniteTarget(f.actor);assert.equal(f.actor.effects.size,2);
 await burnTurn(f.actor,'native:1');assert.equal(f.actor.system.derivedStats.hp.value,36);
 [...f.actor.effects][0].isSuppressed=true;await burnTurn(f.actor,'native:2');assert.equal(f.actor.system.derivedStats.hp.value,34);
 await clearInstantCondition(f.actor,'fire');await burnTurn(f.actor,'native:3');assert.equal(f.actor.system.derivedStats.hp.value,34);
});
test('one minute expires after twenty rounds at the application turn, not world-time drift',async()=>{
 const f=setup();const c={id:'clock',scene:canvas.scene,active:true,combatants:[{actor:f.actor}],started:true,round:4,turn:1,turns:[{},{}]};game.combat=c;game.combats.set(c.id,c);
 await sleepTarget(f.actor);await temporaryInjury(f.actor,'Damaged Eye');
 const sleep=[...f.actor.effects].find(e=>e.name==='Sleep');assert.equal(sleep.duration.rounds,20);assert.equal(sleep.duration.seconds,null);assert.equal(sleep.duration.combat,'clock');
 c.round=23;game.time.worldTime=10000;await expireInstantActor(f.actor);assert.equal(f.actor.items.size,1);assert.ok(f.actor.effects.has(sleep.id));
 c.round=24;c.turn=0;await expireInstantActor(f.actor);assert.equal(f.actor.items.size,1);
 c.turn=1;await expireInstantActor(f.actor);assert.equal(f.actor.items.size,0);assert.equal(f.actor.effects.has(sleep.id),false);
 assert.ok([...f.actor.effects].some(e=>e.statuses.has(masterStatuses.find(s=>s.name==='Prone').id)));
});

test('combat end clears manual timed effects but preserves critical injuries and other combats',async()=>{
 const f=setup(),c={id:'ending',combatants:[{actor:f.actor}]};
 const injury=masterStatuses.find(s=>s.name==='Damaged Eye');
 await f.actor.createEmbeddedDocuments('Item',[{name:'Damaged Eye',type:'criticalInjury'}]);
 await f.actor.createEmbeddedDocuments('ActiveEffect',[
  {name:'Manual buff',statuses:['manual'],duration:{seconds:3600,startTime:100}},
  {name:'Timed unconscious',statuses:[masterStatuses.find(s=>s.name==='Unconscious').id],duration:{rounds:20,startRound:1,combat:'ending'}},
  {name:'Another encounter',statuses:['other'],duration:{rounds:20,startRound:1,combat:'other'}},
  {name:'Critical injury',statuses:[injury.id],duration:{rounds:20,startRound:1,combat:'ending'}},
  {name:'Addiction',statuses:['addiction']}
 ]);
 await finishTimedEffects(c);
 assert.deepEqual([...f.actor.effects].map(e=>e.name),['Another encounter','Critical injury','Addiction']);
});

test('timed item effects expire without deleting drug inventory',async()=>{
 const f=setup();const [drug]=await f.actor.createEmbeddedDocuments('Item',[{name:'Manual medication',type:'drug'}]);
 const effect=new Doc({name:'Medication effect',duration:{seconds:10,startTime:100}},drug);drug.effects.set(effect.id,effect);
 f.actor.allApplicableEffects=function*(){yield* this.effects;yield* drug.effects;};
 await f.actor.createEmbeddedDocuments('ActiveEffect',[{name:'Linked marker',origin:drug.uuid,statuses:['manual'],duration:{seconds:10,startTime:100}}]);
 await expireInstantActor(f.actor,111);assert.equal(f.actor.items.size,1);assert.equal(effect.disabled,true);assert.equal(f.actor.effects.size,0);
});

test('Quickhack Overheat burns 4 at turn end once; System Reset wakes on damage without standing',async()=>{
 const {applyQuickhackCondition}=await import('../dist/scripts/quickhack/conditions.js');const f=setup();
 await applyQuickhackCondition(f.actor,'overheat');await applyQuickhackCondition(f.actor,'overheat');assert.equal(f.actor.effects.size,1);assert.equal(f.actor.system.derivedStats.hp.value,40);
 await burnTurn(f.actor,'c:1:0');await burnTurn(f.actor,'c:1:0');assert.equal(f.actor.system.derivedStats.hp.value,36);
 await applyQuickhackCondition(f.actor,'system-reset');const prone=masterStatuses.find(s=>s.name==='Prone').id;await clearInstantCondition(f.actor,'sleep');assert(f.actor.effects.some(e=>e.statuses.has(prone)));
});
test('Quickhack MOVE effects roll once, preserve stronger repeats, and expire without editing base MOVE',async()=>{
 const {applyQuickhackCondition}=await import('../dist/scripts/quickhack/conditions.js');const f=setup();globalThis.CONST={ACTIVE_EFFECT_MODES:{ADD:2}};
 globalThis.Roll=class{async evaluate(){this.total=4;return this;}};f.actor.system.stats.move={value:6};
 assert.equal(await applyQuickhackCondition(f.actor,'slow','blindroll'),4);const effect=[...f.actor.effects][0];assert.deepEqual(effect.changes,[{key:'system.stats.move.value',mode:2,value:'-4',priority:20}]);assert.equal(f.actor.system.stats.move.value,6);await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(diceModes,['blindroll']);
 game.time.worldTime=120;globalThis.Roll=class{async evaluate(){this.total=2;return this;}};assert.equal(await applyQuickhackCondition(f.actor,'slow'),4);await new Promise(resolve=>setImmediate(resolve));assert.equal(f.actor.effects.size,1);
 await applyQuickhackCondition(f.actor,'impair-movement');assert.equal(f.actor.effects.size,2);await expireInstantActor(f.actor,180);assert.equal(f.actor.effects.size,0);assert.equal(f.actor.system.stats.move.value,6);
});
test('Sonic Shock applies temporary native injury and deafness, preserving permanent conditions',async()=>{
 const {applyQuickhackCondition}=await import('../dist/scripts/quickhack/conditions.js');const f=setup();await applyQuickhackCondition(f.actor,'sonic-shock');assert.equal(f.actor.items.size,1);assert.equal(f.actor.system.derivedStats.hp.value,40);assert(f.actor.effects.some(e=>e.statuses.has(masterStatuses.find(s=>s.name==='Deafened').id)));await expireInstantActor(f.actor,160);assert.equal(f.actor.items.size,0);assert.equal(f.actor.effects.size,0);
 await f.actor.createEmbeddedDocuments('Item',[{name:'Damaged Ear',type:'criticalInjury'}]);await f.actor.toggleStatusEffect(masterStatuses.find(s=>s.name==='Deafened').id);await applyQuickhackCondition(f.actor,'sonic-shock');await expireInstantActor(f.actor,300);assert.equal(f.actor.items.size,1);assert(f.actor.effects.some(e=>e.statuses.has(masterStatuses.find(s=>s.name==='Deafened').id)));
});

test('Microwaver has native Cybertech resistance and creates a timed two-item GM selection',async()=>{
 const f=setup();game.combat={id:'c',started:true,flags:{},async update(data){for(const [k,v]of Object.entries(data))set(this,k,v)}};
 game.combats.set('c',game.combat);
 await f.actor.createEmbeddedDocuments('Item',[{name:'Cyberarm',type:'cyberware',system:{isInstalledInActor:true,isFoundational:true},flags:{}}]);
 globalThis.ChatMessage={create:async()=>({id:'card'})};globalThis.Dialog=class{render(){}};
 const s=await resist(f,'microwaver',15);s.encounter={combatId:'c',combatEpoch:''};
 assert.equal(s.state,'failed','DV ties fail');
 await handleInstant(s,{action:'apply'},f.gm,f.save);
 const request=Object.values(game.combat.flags['pneuma-combattools'].empRequests)[0];
 assert.equal(request.count,2);assert.equal(request.seconds,60);assert.equal(request.source,'microwaver');assert.equal(request.chooser,'gm');
 assert.equal(f.actor.system.derivedStats.hp.value,40);
 assert.equal(ammoProfile('microwaver','grenade'),undefined);
});
test('Microwaver dispatches once after a hit, preserves privacy, and skips misses',async()=>{
 const f=setup(),made=[];globalThis.ChatMessage={create:async data=>{made.push(data);return {id:'child'}},getSpeaker:()=>({})};
 const {dispatchMicrowaver}=await import('../dist/scripts/instant-effects.js');
 const m={id:'attack',whisper:['gm'],blind:true,flags:{'pneuma-combattools':{exchange:{combatId:null,disableSource:'microwaver',state:'waiting',hit:false,defenderActor:f.actor.uuid}}},async update(data){for(const [k,v]of Object.entries(data))set(this,k,v)}};
 await dispatchMicrowaver(m);assert.equal(made.length,0);
 Object.assign(m.flags['pneuma-combattools'].exchange,{state:'resolved',hit:false});await dispatchMicrowaver(m);assert.equal(made.length,0);
 m.flags['pneuma-combattools'].exchange.hit=true;
 await Promise.all([dispatchMicrowaver(m),dispatchMicrowaver(m)]);await dispatchMicrowaver(m);
 assert.equal(made.length,0);assert.deepEqual(m.whisper,['gm']);assert.equal(m.blind,true);const attached=Object.values(m.flags['pneuma-combattools'].attachedEffects);assert.equal(attached.length,1);assert.equal(attached[0].effect.id,'microwaver');assert.equal(attached[0].effect.sourceMessage,'attack');
});

test('expiration checks departing actor, round participants and out-of-combat time only',async()=>{
 const f=setup(),second=new Actor(),outside=new Actor();game.actors.push(second,outside);
 for(const actor of [f.actor,second,outside])await actor.createEmbeddedDocuments('ActiveEffect',[{name:'Timed',duration:{seconds:1,startTime:0}}]);
 const combat={id:'turn-test',started:true,round:1,turn:0,combatant:{actor:f.actor},combatants:[{actor:f.actor},{actor:second}]};
 game.combats=new Collection([[combat.id,combat]]);registerInstantLifetimes();hooks.createCombat[0](combat);
 const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
 hooks.updateCombat[0](combat);await flush();assert.equal(f.actor.effects.size,1,'Unrelated update does not expire effects');
 hooks.updateWorldTime[0]();await flush();assert.equal(outside.effects.size,0);assert.equal(second.effects.size,1);assert.equal(f.actor.effects.size,1);
 combat.turn=1;combat.combatant={actor:second};hooks.updateCombat[0](combat);await flush();assert.equal(f.actor.effects.size,0);assert.equal(second.effects.size,1);
 combat.round=2;combat.turn=0;combat.combatant={actor:f.actor};hooks.updateCombat[0](combat);await flush();assert.equal(second.effects.size,0);
});

test('saved outside-combat Sleep retains world time when a combat starts before application',async()=>{const f=setup(),s=newInstant('sleep',f.actor.uuid,'Target',{combatId:null});s.state='failed';game.combat={id:'new',active:true,started:true,scene:canvas.scene,round:1,turn:0,combatants:[{actor:f.actor}]};game.combats.set('new',game.combat);await handleInstant(s,{action:'apply'},f.owner,f.save);const sleep=f.actor.effects.find(e=>e.name==='Sleep');assert.equal(sleep.duration.seconds,60);assert.equal(sleep.duration.combat,null);});
test('saved instant effect refuses a reset encounter before HP writes',async()=>{const f=setup(),s=newInstant('poison',f.actor.uuid,'Target',{combatId:'c',combatEpoch:'before'});s.state='failed';s.damage=8;game.combats.set('c',{id:'c',started:true,flags:{'pneuma-combattools':{evasionEpoch:'after'}}});await assert.rejects(handleInstant(s,{action:'apply'},f.owner,f.save),/reset/);assert.equal(f.actor.system.derivedStats.hp.value,40);});


test('Prone clears when a participant encounter ends regardless of original encounter',async()=>{
 const {applyCombatStatus}=await import('../dist/scripts/status-sync.js');const f=setup();
 const c={id:'damage-combat',combatants:[{actor:f.actor}]},other={id:'other',combatants:[{actor:f.actor}]};
 const prone=masterStatuses.find(s=>s.name==='Prone').id;
 await applyCombatStatus(f.actor,prone,c,true);
 const effect=f.actor.effects.find(e=>e.statuses.has(prone));
 assert.equal(get(effect,'flags.pneuma-combattools.endWithCombat'),c.id);
 await applyCombatStatus(f.actor,prone,other,true);
 assert.equal(get(effect,'flags.pneuma-combattools.endWithCombat'),c.id,'reapplication retains original ownership');
 await finishTimedEffects(other);assert.equal(f.actor.effects.has(effect.id),false);
 c.combatants=[];await finishTimedEffects(c);assert.equal(f.actor.effects.has(effect.id),false,'cleanup also reaches removed participants');
});

test('combat cleanup clears preexisting Prone and preserves death and injuries',async()=>{
 const {applyCombatStatus}=await import('../dist/scripts/status-sync.js');const f=setup(),c={id:'damage-combat',combatants:[{actor:f.actor}]};
 const prone=masterStatuses.find(s=>s.name==='Prone').id,dead=masterStatuses.find(s=>s.name==='Dead').id;
 await applyCombatStatus(f.actor,prone,null,true);await applyCombatStatus(f.actor,prone,c,true);
 await applyCombatStatus(f.actor,dead,c,true);
 await applyCombatStatus(f.actor,masterStatuses.find(s=>s.name==='Broken Leg').id,c,true);
 await finishTimedEffects(c);
 assert.equal(f.actor.effects.some(e=>e.statuses.has(prone)),false);assert.ok(f.actor.effects.some(e=>e.statuses.has(dead)));assert.equal(f.actor.items.size,1);
});

test('damage statuses clear through both delete and reset combat hooks',async()=>{
 const {applyCombatStatus}=await import('../dist/scripts/status-sync.js');
 for(const action of ['deleteCombat','updateCombat']) {
  const f=setup(),c={id:'damage-combat',started:true,round:1,turn:0,combatants:[{actor:f.actor}]};game.combats.set(c.id,c);
  await applyCombatStatus(f.actor,masterStatuses.find(s=>s.name==='Prone').id,c,true);
  registerInstantLifetimes();for(const hook of hooks.createCombat??[])hook(c);
  c.started=false;for(const hook of hooks[action]??[])hook(c);
  await new Promise(r=>setTimeout(r,0));assert.equal(f.actor.effects.size,0,action);
 }
});

test('combat reset/delete clears manually applied fire and disables item-owned fire without another burn',async()=>{
 for(const action of ['deleteCombat','updateCombat']){
  const f=setup(),c={id:'manual-fire',started:true,round:1,turn:0,combatants:[{actor:f.actor}]};game.combats.set(c.id,c);
  const fire=masterStatuses.filter(s=>s.name.startsWith('On Fire ('));
  await f.actor.createEmbeddedDocuments('ActiveEffect',fire.map(s=>({name:s.name,statuses:[s.id]})));
  await f.actor.createEmbeddedDocuments('ActiveEffect',[{name:'Legacy fire',flags:{'pneuma-combattools':{instantLifetime:{kind:'fire'}}}},{name:'Unrelated status',statuses:['custom']}]);
  const [item]=await f.actor.createEmbeddedDocuments('Item',[{name:'Carried item',type:'gear'}]);
  const effect=new Doc({name:'Item fire',statuses:[fire[0].id]},item);item.effects.set(effect.id,effect);
  f.actor.allApplicableEffects=function*(){yield* this.effects;yield* item.effects;};
  registerInstantLifetimes();for(const hook of hooks.createCombat??[])hook(c);
  c.started=false;for(const hook of hooks[action]??[])hook(c);
  await new Promise(r=>setTimeout(r,0));
  assert.deepEqual([...f.actor.effects].map(e=>e.name),['Legacy fire','Unrelated status'],action);
  assert.equal(effect.disabled,true,action);assert(f.actor.items.has(item.id));
  assert.equal(f.actor.system.derivedStats.hp.value,40,'Combat end must not apply another fire tick');
 }
});


test('incendiary damage followup and sleep prone clear at the saved encounter end',async()=>{
 const f=setup(),c={id:'fire-combat',started:true,combatants:[]};game.combats.set(c.id,c);
 const state=newInstant('incendiary',f.actor.uuid,f.actor.name,{combatId:c.id,combatEpoch:''});
 await handleInstant(state,{action:'apply'},f.owner,f.save);
 assert.equal(f.actor.effects.size,1);assert.equal(get([...f.actor.effects][0],'flags.pneuma-combattools.endWithCombat'),c.id);
 await sleepTarget(f.actor,c);await finishTimedEffects({id:'other',combatants:[{actor:f.actor}]});assert.equal(f.actor.effects.size,2);
 await finishTimedEffects(c);assert.equal(f.actor.effects.size,0);
});


test('damage cleanup disables native drug effects without deleting inventory or tagging unrelated markers',async()=>{
 const {applyCombatStatus}=await import('../dist/scripts/status-sync.js');const f=setup(),c={id:'drug-combat',combatants:[{actor:f.actor}]};
 const stim=masterStatuses.find(s=>s.name==='Stim');
 const [drug]=await f.actor.createEmbeddedDocuments('Item',[{name:stim.binding.itemName,type:'drug'}]);
 const native=new Doc({name:stim.binding.effectNames[0],disabled:true},drug);drug.effects.set(native.id,native);
 drug.updateEmbeddedDocuments=async (_type,rows)=>{for(const row of rows)await drug.effects.get(row._id).update(row)};
 f.actor.allApplicableEffects=function*(){yield* this.effects;yield* drug.effects};
 await f.actor.createEmbeddedDocuments('Item',[{name:'Broken Leg',type:'criticalInjury'}]);
 await applyCombatStatus(f.actor,stim.id,c,true);
 assert.equal(native.disabled,false);assert.equal(get(native,'flags.pneuma-combattools.endWithCombat'),c.id);
 const injury=f.actor.effects.find(e=>e.statuses.has(masterStatuses.find(s=>s.name==='Broken Leg').id));
 assert.equal(get(injury,'flags.pneuma-combattools.endWithCombat'),undefined);
 await finishTimedEffects(c);assert.equal(native.disabled,true);assert.equal(f.actor.items.size,2);assert.equal(f.actor.effects.some(e=>e.statuses.has(stim.id)),false);
});

test('temporary eye and ear statuses appear in the affected Biomonitor and clear at combat end',async()=>{
 const {collectHUDConditions}=await import('../dist/scripts/hud-conditions.js');
 for(const names of [['Damaged Eye'],['Damaged Eye','Damaged Ear'],['Damaged Ear']]){
  const f=setup(),c={id:'temporary',started:true,round:1,turn:0,turns:[{},{}],combatants:[{actor:f.actor}]};game.combats.set(c.id,c);
  f.actor.allApplicableEffects=function*(){yield* this.effects;};
  await f.actor.createEmbeddedDocuments('Item',[{name:'Broken Arm',type:'criticalInjury'}]);
  for(const name of names)await temporaryInjury(f.actor,name,c);
  for(const name of names){const status=masterStatuses.find(s=>s.name===name);assert(f.actor.effects.some(e=>e.statuses.has(status.id)));assert(collectHUDConditions(f.actor).medical.some(r=>r.title===name));}
  await finishTimedEffects({id:'another',combatants:[{actor:f.actor}]});assert.equal(f.actor.items.size,names.length+1);
  await finishTimedEffects(c);assert.deepEqual([...f.actor.items].map(i=>i.name),['Broken Arm']);
  for(const name of names)assert(!collectHUDConditions(f.actor).medical.some(r=>r.title===name));
 }
});
test('permanent eye injury remains permanent after tear gas and combat cleanup',async()=>{
 const f=setup(),c={id:'temporary',started:true,round:1,turn:0,combatants:[{actor:f.actor}]};
 await f.actor.createEmbeddedDocuments('Item',[{name:'Damaged Eye',type:'criticalInjury'}]);
 await temporaryInjury(f.actor,'Damaged Eye',c);const id=masterStatuses.find(s=>s.name==='Damaged Eye').id;
 assert(f.actor.effects.some(e=>e.statuses.has(id)));await finishTimedEffects(c);assert.equal(f.actor.items.size,1);assert(f.actor.effects.some(e=>e.statuses.has(id)));
});

test('wake and extinguish reject stale followups and never reapply conditions',async()=>{
 const {hasInstantCondition}=await import('../dist/scripts/instant-lifetime.js');
 for(const [id,kind,action] of [['sleep','sleep','wake'],['incendiary','fire','extinguish']]){
  const f=setup(),s={...newInstant(id,f.actor.uuid,'Target'),state:'applied'};
  await assert.rejects(handleInstant(s,{action},f.owner,f.save),/no longer active/);
  if(kind==='sleep')await sleepTarget(f.actor,null);else await igniteTarget(f.actor,null);
  assert(hasInstantCondition(f.actor,kind));await handleInstant(s,{action},f.owner,f.save);
  assert(!hasInstantCondition(f.actor,kind));assert.equal(s.state,'applied');
  await assert.rejects(handleInstant(s,{action},f.owner,f.save),/no longer active/);
 }
});

test('Speedheal records exact effect UUIDs on Combat and cleans only recorded matching statuses',async()=>{
 const {trackSpeedheal,clearCombatSpeedheal}=await import('../dist/scripts/instant-lifetime.js');
 const combat={id:'speed',flags:{},update:async changes=>{for(const [k,v]of Object.entries(changes))set(combat,k,v);}};
 const removed=[];const effect={uuid:'Actor.a.ActiveEffect.speed',statuses:new Set(['speedheal']),delete:async()=>removed.push('speed')};
 globalThis.game={combats:new Map([['speed',combat]])};
 await trackSpeedheal(effect,combat);await trackSpeedheal(effect,combat);
 assert.deepEqual(get(combat,'flags.pneuma-combattools.speedhealEffects'),[effect.uuid]);
 globalThis.fromUuid=async uuid=>uuid===effect.uuid?effect:null;
 await clearCombatSpeedheal(combat);assert.deepEqual(removed,['speed']);
 effect.statuses=new Set(['other']);await clearCombatSpeedheal(combat);assert.deepEqual(removed,['speed']);
 effect.statuses=new Set(['speedheal']);effect.disabled=true;
 const other={id:'other',flags:{},update:async()=>{throw Error('Disabled effect must not enroll');}};
 await trackSpeedheal(effect,other);
 game.combats.clear();effect.disabled=false;await clearCombatSpeedheal(combat);assert.equal(removed.length,2);
});


test('attached poison resolves on its parent without replacing damage or sibling effects',async()=>{
 const f=setup();const {createInstantCard,handleInstantRequest}=await import('../dist/scripts/instant-effects.js');
 globalThis.ChatMessage={create:async()=>{throw Error('Must not create a separate message')}};
 const parent={id:'parent',content:'Original damage',blind:false,whisper:[],flags:{'pneuma-combattools':{manualRoll:{kind:'damage',rollMode:'selfroll',damage:{status:'applied'}}}},async update(changes){for(const [key,value]of Object.entries(changes))set(this,key,structuredClone(value));}};
 game.messages=new Map([[parent.id,parent]]);
 await createInstantCard(f.actor,'poison',parent,{combatId:null});await createInstantCard(f.actor,'biotoxin',parent,{combatId:null});
 const scopes=Object.keys(parent.flags['pneuma-combattools'].attachedEffects),scope=scopes[0];
 const wire={instantType:'request',id:'wire',message:parent.id,user:'owner',scope};
 await handleInstantRequest({...wire,request:{action:'claim',nonce:'one'}});
 await handleInstantRequest({...wire,request:{action:'commit',nonce:'one',total:99,html:'<p>Resistance</p>'}});
 const cards=parent.flags['pneuma-combattools'].attachedEffects;
 assert.equal(cards[scope].effect.state,'resisted');assert.equal(cards[scope].rollMode,'selfroll');assert.equal(cards[scopes[1]].effect.state,'pending');
 assert.equal(parent.content,'Original damage');assert.equal(parent.flags['pneuma-combattools'].manualRoll.damage.status,'applied');
 await assert.rejects(handleInstantRequest({...wire,scope:scopes[1],request:{action:'apply'}}),/Resolve the resistance/);
 parent.blind=true;await assert.rejects(handleInstantRequest({...wire,request:{action:'claim',nonce:'two'}}),/not visible/);
});

 test('combat cleanup clears native and module Prone regardless of duration or old encounter link',async()=>{
  const f=setup(),c={id:'ended',combatants:[{actor:f.actor}]};
  await f.actor.createEmbeddedDocuments('ActiveEffect',[
   {name:'Native Prone',statuses:['prone']},
   {name:'Prone',statuses:[masterStatuses.find(s=>s.name==='Prone').id],flags:{'pneuma-combattools':{endWithCombat:'old'}}}
  ]);
  await finishTimedEffects(c);assert.equal(f.actor.effects.size,0);
 });

test('addictions survive combat cleanup and expiry, including native item variants and renamed markers',async()=>{
 const f=setup(),c={id:'ended',combatants:[{actor:f.actor}]};
 const addictionStatus=masterStatuses.find(s=>s.name==='Black Lace Addiction');
 const saved=await f.actor.createEmbeddedDocuments('ActiveEffect',[
  {name:'Black Lace Addiction',duration:{seconds:1,startTime:0},flags:{'pneuma-combattools':{endWithCombat:c.id}}},
  {name:'Renamed',statuses:[addictionStatus.id],flags:{'pneuma-combattools':{endWithCombat:c.id}}},
  {name:'Custom renamed',statuses:['custom-addiction'],duration:{seconds:1,startTime:0}}
 ]);
 const [drug]=await f.actor.createEmbeddedDocuments('Item',[{name:'Sixgun',type:'drug'}]);
 const native=new Doc({name:'Sixgun Addiction Primary',duration:{seconds:1,startTime:0,combat:c.id}},drug);drug.effects.set(native.id,native);
 f.actor.allApplicableEffects=()=>[...f.actor.effects,...drug.effects];
 await finishTimedEffects(c);await expireInstantActor(f.actor,1000);
 assert.ok(saved.every(effect=>f.actor.effects.has(effect.id)));assert.notEqual(native.disabled,true);
 assert.ok(cleanupRows().filter(row=>saved.includes(row.document)||row.document===native).every(row=>row.blocked&&!row.selected));
 await applyCleanup({},[...saved.map(e=>e.uuid),native.uuid]);
 assert.ok(saved.every(effect=>f.actor.effects.has(effect.id)));assert.notEqual(native.disabled,true);
});

test('ordinary damage-added statuses wait for confirmation and can be marked unaffected only by GM',async()=>{
 const f=setup(),{createInstantCard}=await import('../dist/scripts/instant-effects.js');
 const parent={id:'parent',blind:false,whisper:[],flags:{},async update(changes){for(const [key,value]of Object.entries(changes))set(this,key,structuredClone(value));}};
 let applied=0;f.actor.toggleStatusEffect=async(id,options)=>{assert.equal(id,'prone');assert.equal(options.active,true);applied++;};
 await createInstantCard(f.actor,'status',parent,{combatId:null},'prone');
 const state=Object.values(parent.flags['pneuma-combattools'].attachedEffects)[0].effect;
 assert.equal(applied,0);assert.match(instantContent(state),/Apply Effect/);
 await assert.rejects(handleInstant(state,{action:'skip'},f.owner,f.save),/GM only/);
 await handleInstant(state,{action:'skip'},game.user,f.save);assert.equal(state.state,'skipped');assert.equal(applied,0);
 const second={...state,state:'failed'};await handleInstant(second,{action:'apply'},f.owner,f.save);await handleInstant(second,{action:'apply'},f.owner,f.save);
 assert.equal(applied,1);assert.equal(second.state,'applied');assert.doesNotMatch(instantContent(second),/data-instant-action="(?:apply|skip)"/);
});
test('GM can skip poison before resistance and incendiary before ignition',async()=>{
 for(const id of ['poison','incendiary']) {
  const f=setup(),state=newInstant(id,f.actor.uuid,f.actor.name,{combatId:null});
  await handleInstant(state,{action:'skip'},game.user,f.save);
  assert.equal(state.state,'skipped');assert.equal(f.actor.effects.size,0);assert.equal(f.actor.system.derivedStats.hp.value,40);
 }
});

 test('effect picker consolidates fire and EMP aliases, preserving legacy Microwaver source',()=>{
  setup();CONFIG.statusEffects=masterStatuses.map(s=>({...s}));
  const fire=masterStatuses.find(s=>s.name==='On Fire (Mild)').id,emp=masterStatuses.find(s=>s.name==='EMP').id;
  const choices=damageStatusChoices();
  assert(!choices.some(c=>['instant:incendiary','instant:emp','instant:microwaver'].includes(c.id)));
  assert.equal(choices.filter(c=>c.id===fire).length,1);assert.equal(choices.filter(c=>c.id===emp).length,1);
  assert.deepEqual(validateDamageStatuses(['instant:incendiary','instant:emp']),[fire,emp]);
  assert.deepEqual(validateDamageStatuses(['instant:microwaver']),['instant:microwaver']);
  assert.throws(()=>validateDamageStatuses(['instant:incendiary',fire]),/duplicated/);
  assert.throws(()=>validateDamageStatuses(['instant:microwaver',emp]),/duplicated/);
 });
 test('effect-generated damage appears before effect resolution controls',()=>{
  setup();const s={...newInstant('poison','a','Target'),state:'applied',damage:7,damageHTML:'<div>DAMAGE DICE</div>',summary:'7 HP applied'};
  const html=instantContent(s);assert(html.indexOf('DAMAGE DICE') < html.indexOf('pneuma-effect-actions'));
 });

 test('inherent ammunition preselects canonical effects without selecting basic damage',()=>{
  setup();assert.deepEqual(inherentDamageStatuses('incendiary'),[masterStatuses.find(s=>s.name==='On Fire (Mild)').id]);
  assert.deepEqual(inherentDamageStatuses('emp'),[masterStatuses.find(s=>s.name==='EMP').id]);
  assert.deepEqual(inherentDamageStatuses('poison'),['instant:poison']);assert.deepEqual(inherentDamageStatuses('basic'),[]);
 });
 test('canonical fire and EMP selections use shared mechanics and retain Microwaver source',async()=>{
  const f=setup();const {createInstantCard}=await import('../dist/scripts/instant-effects.js');
  const source={id:'source',whisper:[],blind:false,flags:{'pneuma-combattools':{exchange:{disableSource:'microwaver'}}},async update(changes){for(const [key,value]of Object.entries(changes))set(this,key,value);}};
  const fire=masterStatuses.find(s=>s.name==='On Fire (Mild)').id,emp=masterStatuses.find(s=>s.name==='EMP').id;
  await createInstantCard(f.actor,'status',source,undefined,fire);
  await createInstantCard(f.actor,'status',source,undefined,emp);
  const states=Object.values(source.flags['pneuma-combattools'].attachedEffects).map(card=>card.effect);
  assert.equal(states[0].id,'incendiary');assert.equal(states[0].state,'failed');
  assert.equal(states[1].id,'microwaver');assert.equal(states[1].state,'pending');
 });

 test('compact area effects retain disabled prerequisites and distinct GM override',()=>{
  setup();const html=instantContent(newInstant('poison','a','Target'),'token',true);
  assert.match(html,/pneuma-aoe-inline-effect/);assert.match(html,/aria-label="Resist Poison DV13"/);
  assert.match(html,/aria-label="Apply Poison — awaiting resistance" disabled/);assert.match(html,/GM: unaffected by Poison/);
  assert(!instantContent({...newInstant('poison','a','Target'),state:'resisted'},'token',true).includes('data-instant-action="skip"'));
 });

test('incendiary placeholder waits for damage without resist or GM application controls',()=>{
 setup();
 const html=instantContent({...newInstant('incendiary','actor','Target'),state:'pending'},'token',true);
 assert.match(html,/pneuma-effect-apply/);
 assert.match(html,/awaiting penetrating damage[^>]*disabled/);
 assert.doesNotMatch(html,/data-instant-action|pneuma-effect-resistance|<span>Applied/);
});

test('effect Apply controls retain their glyph, finish as non-buttons, and omit Extinguish',()=>{
 setup();
 for(const id of ['incendiary','emp','poison']){
  const pending=newInstant(id,'actor','Target'),failed={...pending,state:'failed'},applied={...pending,state:'applied'};
  const before=instantContent(failed,'target',true),after=instantContent(applied,'target',true);
  assert.match(before,/pneuma-effect-apply/);assert.match(before,/<span>Apply<\/span>/);
  assert.match(after,/pneuma-effect-complete/);assert.doesNotMatch(after,/data-instant-action="apply"/);
  assert.doesNotMatch(after,/fa-check|pneuma-effect-state/);
  assert.doesNotMatch(before+after,/fa-wand|data-instant-action="extinguish"/);
  const glyph=before.match(/<img class="pneuma-effect-glyph"[^>]*>|<i class="fas fa-(?:skull|fire|bolt)"[^>]*>/)?.[0];
  assert(glyph);assert(after.includes(glyph));
  assert.doesNotMatch(instantContent(applied),/data-instant-action="extinguish"/);
 }
});

test('AoE timed effects apply to actors outside the originating combat roster',async()=>{
 for(const id of ['sleep','flashbang','teargas','incendiary']){
  const f=setup(),c={id:'outside-effects',started:true,round:1,turn:0,combatants:[],turns:[]};game.combats.set(c.id,c);
  const state=newInstant(id,f.actor.uuid,f.actor.name,{combatId:c.id,combatEpoch:'',combatTokens:[]});state.state='failed';
  await handleInstant(state,{action:'apply'},f.owner,f.save);assert.equal(state.state,'applied',id);
  assert.ok(f.actor.effects.size||f.actor.items.size,id);
 }
});

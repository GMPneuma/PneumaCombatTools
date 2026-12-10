
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=readFileSync('dist/scripts/death-saves.js','utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
function setup(delay=0){
 let serial=0,rolls=0,marks=0,die=3;
 const get=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o);
 const set=(o,p,value)=>{const parts=p.split('.'),last=parts.pop();o=parts.reduce((v,k)=>v[k]??={},o);if(last.startsWith('-='))delete o[last.slice(2)];else o[last]=structuredClone(value)};
 class Collection extends Map{some(fn){return [...this.values()].some(fn)}}
 class Actor{
  uuid='Actor.a';id='a';name='Runner';type='character';hasPlayerOwner=true;effects=[];flags={};
  system={derivedStats:{hp:{value:0,max:41},deathSave:{penalty:0}},stats:{body:{value:8}}};
  async update(changes){for(const [p,v]of Object.entries(changes))set(this,p,v)}
  testUserPermission(user){return user.id==='player'}
  async toggleStatusEffect(id){this.effects.push({disabled:false,statuses:new Set([id])})}
  createRoll(type){assert.equal(type,'deathsave');const actor=this;
   return {initialRoll:die,resultTotal:0,addMod(mods){this.mod=mods[0].value},
    async roll(){rolls++;this.resultTotal=die+actor.system.derivedStats.deathSave.penalty+this.mod},
    toJSON(){return {}}
   };
  }
 }
 const actor=new Actor(),messages=new Collection(),gm={id:'gm',active:true,isGM:true},player={id:'player',active:true,character:{id:'a'},isGM:false};
 const combat={id:'combat',active:true,combatants:{map:fn=>[fn({actor})],some:fn=>fn({actor})},round:1,turn:0,started:true,combatant:{id:'row',actor,players:[player]}};
 const hooks={};
 const context={Hooks:{on:(key,fn)=>hooks[key]=fn,once(){}},Actor,Set,Map,Promise,console,
  game:{user:gm,i18n:{localize:k=>k},settings:{register(){},registerMenu(){},get:(_m,k)=>({deathSaveDelay:delay,deathSaveAutomation:true,deathSaveMode:'saves',bodyRoundsReduction:0,blazeOfGlory:false,blazeRounds:3})[k]},messages,combats:new Map([['combat',combat]]),socket:{emit(){}}},
  ui:{notifications:{error(error){throw Error(error)}}},
  foundry:{utils:{getProperty:get,randomID:()=>String(++serial)}},
  primaryGM:()=>gm,esc:s=>s,CombatForm:class{},GMRequests:class{},withActorMutation:async(_a,fn)=>fn(),
  needsStabilization:()=>true,medicalHP:a=>a.system.derivedStats.hp.value,markMedicalDamage:async()=>{marks++},nativeCard:async()=>'<div class="rollcard">native</div>',rollHidden:r=>r.roll(),showDiceAs:async()=>{},
  fromUuid:async()=>actor,confirmCombatDialog:async()=>false,
  ChatMessage:{getSpeaker:()=>({alias:'Runner'}),async create(initial){
   const message={id:String(++serial),...initial,async update(changes){for(const [p,v]of Object.entries(changes))set(this,p,v)}};
   messages.set(message.id,message);return message;
  }}
 };
 vm.createContext(context);vm.runInContext(source+';this.api={startTurn,resolve,adjust,newEpisode,expireTimers,blaze,registerDeathSaves,getQueue:()=>queue};',context);
 return {hooks,actor,combat,gm,player,messages,api:context.api,context,rolls:()=>rolls,marks:()=>marks,die:value=>die=value};
}
test('one prompt per turn, owner selection, configured delay and new round',async()=>{
 const f=setup(1);await f.api.startTurn(f.combat);assert.equal(f.messages.size,0);
 await f.api.startTurn(f.combat);assert.equal(f.messages.size,0);
 f.combat.round=2;await f.api.startTurn(f.combat);await f.api.startTurn(f.combat);
 assert.equal(f.messages.size,1);const message=[...f.messages.values()][0];
 assert.equal(message.flags['pneuma-combattools'].deathSave.user,'player');assert.ok(f.marks());
});
test('roll-under BODY, increasing penalty, duplicate clicks and natural ten',async()=>{
 const f=setup();await f.api.startTurn(f.combat);const message=[...f.messages.values()][0];
 await f.api.resolve(message,f.player);await f.api.resolve(message,f.player);
 assert.equal(f.rolls(),1);assert.equal(f.actor.system.derivedStats.deathSave.penalty,1);
 assert.equal(message.flags['pneuma-combattools'].deathSave.result.success,true);
 assert.match(message.content,/You have survived!/);
 assert.match(message.content,/GM adjustment for the next save: 0/);
 assert.doesNotMatch(message.content,/Death Save - Runner/);
 f.combat.round++;f.die(10);await f.api.startTurn(f.combat);
 await f.api.adjust([...f.messages.values()][1],f.gm,-20);
 await f.api.resolve([...f.messages.values()][1],f.player);
 assert.match([...f.messages.values()][1].content,/You have died!/);
 assert.doesNotMatch([...f.messages.values()][1].content,/Death save failed/i);
 assert.equal(f.actor.effects.at(-1).statuses.has('dead'),true);
 assert.equal(f.actor.system.derivedStats.deathSave.penalty,2);
});
test('ties fail, adjustments require GM, recovered actors and old turns reject rolls',async()=>{
 const f=setup();await f.api.startTurn(f.combat);const message=[...f.messages.values()][0];
 await assert.rejects(f.api.adjust(message,f.player,2),/Only a GM/);
 f.combat.round++;await assert.rejects(f.api.resolve(message,f.player),/earlier turn/);assert.equal(f.rolls(),0);
 f.combat.round--;f.actor.system.derivedStats.hp.value=1;
 await assert.rejects(f.api.resolve(message,f.player),/no longer/);assert.equal(f.rolls(),0);
 f.actor.system.derivedStats.hp.value=0;f.die(8);await f.api.resolve(message,f.player);
 assert.equal(message.flags['pneuma-combattools'].deathSave.result.success,false);
});
test('retry after effect application failure reuses saved dice and penalty',async()=>{
 const f=setup();f.die(10);await f.api.startTurn(f.combat);const message=[...f.messages.values()][0];
 const toggle=f.actor.toggleStatusEffect.bind(f.actor);let fail=true;
 f.actor.toggleStatusEffect=async id=>{if(fail){fail=false;throw Error('save interrupted')}await toggle(id)};
 await assert.rejects(f.api.resolve(message,f.player),/interrupted/);
 await f.api.resolve(message,f.player);
 assert.equal(f.rolls(),1);assert.equal(f.actor.system.derivedStats.deathSave.penalty,1);
 assert.equal(message.flags['pneuma-combattools'].deathSave.complete,true);
});
test('inactive GM and NPC turns never create player Death Save cards',async()=>{
 const f=setup();f.context.game.user=f.player;await f.api.startTurn(f.combat);assert.equal(f.messages.size,0);
 f.context.game.user=f.gm;f.actor.hasPlayerOwner=false;await f.api.startTurn(f.combat);assert.equal(f.messages.size,0);
});

test('master switch blocks pending saves, adjustments, Blaze and countdowns, then resumes',async()=>{
 const f=setup(),original=f.context.game.settings.get;
 let enabled=true;
 f.context.game.settings.get=(m,k)=>k==='deathSaveAutomation'?enabled:k==='blazeOfGlory'?true:original(m,k);
 f.api.registerDeathSaves();
 await f.api.startTurn(f.combat);
 const [card]=f.messages.values();
 enabled=false;
 await assert.rejects(f.api.resolve(card,f.player),/disabled/);
 await assert.rejects(f.api.adjust(card,f.gm,2),/disabled/);
 await assert.rejects(f.api.blaze(card,f.player),/disabled/);
 assert.equal(f.rolls(),0);
 enabled=true;
 await f.api.blaze(card,f.player);
 enabled=false;
 f.combat.round=4;
 f.hooks.updateCombat(f.combat,{round:4});
 await f.api.getQueue();
 assert.equal(f.actor.effects.length,0);
 assert.equal(f.actor.system.derivedStats.hp.value,21);
 assert.equal(f.messages.size,1);
 enabled=true;
 await f.api.expireTimers(f.combat);
 assert.equal(f.actor.effects.at(-1).statuses.has('dead'),true);
});

test('disabled automation never starts a BODY countdown or prompts for an earlier card',async()=>{
 const f=setup(),original=f.context.game.settings.get;
 f.api.registerDeathSaves();
 await f.api.startTurn(f.combat);
 const [card]=f.messages.values();
 f.actor.flags={};
 f.context.game.settings.get=(m,k)=>k==='deathSaveAutomation'?false:k==='deathSaveMode'?'body':original(m,k);
 f.hooks.updateActor(f.actor,{'system.derivedStats.hp.value':0});
 await f.api.getQueue();
 assert.deepEqual(f.actor.flags,{});
 f.context.game.user=f.player;
 let prompts=0;
 f.context.confirmCombatDialog=async()=>{prompts++;return false;};
 f.hooks.createChatMessage(card);
 assert.equal(prompts,0);
});

test('BODY modifier form preserves saved reductions and round-trips signed whole rounds',async()=>{
 const f=setup(),settings=f.context.game.settings,original=settings.get;
 let storedReduction=2,menu;
 settings.registerMenu=(_m,_k,entry)=>{menu=entry;};
 settings.get=(m,k)=>k==='bodyRoundsReduction'?storedReduction:k==='deathSaveMode'?'body':original(m,k);
 settings.set=async(_m,k,v)=>{if(k==='bodyRoundsReduction')storedReduction=v;};
 f.api.registerDeathSaves();
 const form=new menu.type();
 assert.equal((await form._prepareContext()).bodyModifier,'-2');
 for(const [value,display,rounds] of [['+2','+2',10],['-2','-2',6],['0','0',8],['2','+2',10],['-10','-10',1]]){
   await form.saveForm(null,{delay:0,bodyCountdown:true,bodyModifier:value,blazeRounds:3});
   assert.equal((await form._prepareContext()).bodyModifier,display);
   assert.equal(f.api.newEpisode(f.actor,f.combat).timer.rounds,rounds);
 }
 await assert.rejects(form.saveForm(null,{delay:0,bodyModifier:'1.5',blazeRounds:3}),/whole number/);
});
test('BODY deadline starts on the damage round and expires even off-turn',async()=>{
 const f=setup();const original=f.context.game.settings.get;
 f.context.game.settings.get=(m,k)=>k==='deathSaveMode'?'body':k==='bodyRoundsReduction'?2:original(m,k);
 const state=f.api.newEpisode(f.actor,f.combat);
 assert.equal(state.timer.rounds,6);assert.equal(state.timer.deadline,7);
 await f.actor.update({'flags.pneuma-combattools.deathSaveEpisode':state});
 f.combat.round=2;await f.api.startTurn(f.combat);
 assert.equal([...f.messages.values()][0].content.includes('Roll Death Save'),false);
 f.combat.round=6;await f.api.expireTimers(f.combat);assert.equal(f.actor.effects.length,0);
 f.combat.round=7;await f.api.expireTimers(f.combat);
 assert.equal(f.actor.effects.at(-1).statuses.has('dead'),true);assert.equal(f.rolls(),0);
});
test('Blaze restores half maximum HP rounded up, survives healing, and dies at the configured round',async()=>{
 const f=setup();const original=f.context.game.settings.get;
 f.context.game.settings.get=(m,k)=>k==='blazeOfGlory'?true:original(m,k);
 await f.api.startTurn(f.combat);const card=[...f.messages.values()][0];
 await f.api.blaze(card,f.player);assert.equal(f.actor.system.derivedStats.hp.value,21);
 assert.equal(f.actor.flags['pneuma-combattools'].deathSaveEpisode.timer.deadline,4);
 await assert.rejects(f.api.blaze(card,f.player),/unavailable/);
 f.actor.system.derivedStats.hp.value=41;
 f.combat.round=3;await f.api.expireTimers(f.combat);assert.equal(f.actor.effects.length,0);
 f.combat.round=4;await f.api.expireTimers(f.combat);
 assert.equal(f.actor.effects.at(-1).statuses.has('dead'),true);assert.equal(f.actor.system.derivedStats.hp.value,0);
 assert.equal(f.rolls(),0);
});
test('BODY countdown clamps to one round and successful stabilization stops its deadline',async()=>{
 const f=setup();const original=f.context.game.settings.get;
 f.context.game.settings.get=(m,k)=>k==='deathSaveMode'?'body':k==='bodyRoundsReduction'?99:original(m,k);
 const state=f.api.newEpisode(f.actor,f.combat);assert.equal(state.timer.rounds,1);
 await f.actor.update({'flags.pneuma-combattools.deathSaveEpisode':state});
 f.context.needsStabilization=()=>false;f.actor.system.derivedStats.hp.value=1;
 f.combat.round=2;await f.api.expireTimers(f.combat);assert.equal(f.actor.effects.length,0);
});
test('Blaze requires ownership, current card and the enabled homebrew option',async()=>{
 const f=setup();await f.api.startTurn(f.combat);const card=[...f.messages.values()][0];
 await assert.rejects(f.api.blaze(card,f.player),/unavailable/);
 await assert.rejects(f.api.blaze(card,{id:'other'}),/control/);
});

test('HP hook records the combat round before queued work and healing preserves Blaze',async()=>{
 const f=setup(),original=f.context.game.settings.get;
 f.context.game.settings.get=(m,k)=>k==='deathSaveMode'?'body':original(m,k);
 f.api.registerDeathSaves();f.combat.round=4;
 f.hooks.updateActor(f.actor,{'system.derivedStats.hp.value':0});
 f.combat.round=5;await f.api.getQueue();
 assert.equal(f.actor.flags['pneuma-combattools'].deathSaveEpisode.timer.deadline,12);
 const state=f.actor.flags['pneuma-combattools'].deathSaveEpisode;
 state.timer={kind:'blaze',deadline:7,rounds:3};
 f.actor.system.derivedStats.hp.value=20;
 f.hooks.updateActor(f.actor,{'system.derivedStats.hp.value':20});await f.api.getQueue();
 assert.equal(f.actor.flags['pneuma-combattools'].deathSaveEpisode.timer.kind,'blaze');
});

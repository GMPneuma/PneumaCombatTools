import {mockUsers} from "./users-fixture.mjs";
import {mockFoundry, DialogV2Fixture} from "./app-v2-fixture.mjs";
import {installMockLibWrapper} from './lib-wrapper-fixture.mjs';
installMockLibWrapper();
globalThis.Hooks ??= {once(){},on(){}};
import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import { test } from "node:test";
import { evasionOffer, checkedLuck } from "../dist/scripts/evasion-rules.js";
import { evasionDialog } from "../dist/scripts/native-combat.js";
const q=(qualifies=true,free=false,stacks=false)=>({qualifies,free,stacks});
const rules=(rule="flat")=>({reflex:q(),coprocessor:q(),solo:q(),rule,luckCost:2});
const facts={ref:8,coprocessor:false,solo:false,luck:5};
test("RAW, disabled ranged mode, and unaffected melee",()=>{
  assert.equal(evasionOffer(true,"raw",rules(),facts,500,true).penalty,0);
  assert.equal(evasionOffer(true,"raw",rules(),{...facts,ref:7},0,true).allowed,false);
  assert.equal(evasionOffer(true,"raw",rules(),{...facts,ref:7,coprocessor:true},0,true).allowed,true);
  assert.equal(evasionOffer(true,"none",rules(),facts,0,true).allowed,false);
  assert.equal(evasionOffer(false,"none",rules(),facts,0,false).allowed,true);
});
test("free allowances stack by qualifier, not duplicate implants",()=>{
  const config={...rules(),reflex:q(true,true),coprocessor:q(true,true),solo:q(true,true,true)};
  const eligible={...facts,coprocessor:true,solo:true};
  assert.equal(evasionOffer(true,"custom",config,eligible,0,true).free,2);
  assert.equal(evasionOffer(true,"custom",config,eligible,1,true).penalty,0);
  assert.equal(evasionOffer(true,"custom",config,eligible,2,true).penalty,-4);
});
test("cumulative penalties count excess attempts; LUCK and hard caps",()=>{
  const config={...rules("cumulative"),reflex:q(true,true)};
  assert.equal(evasionOffer(true,"custom",config,facts,1,true).penalty,-1);
  assert.equal(evasionOffer(true,"custom",config,facts,3,true).penalty,-3);
  assert.equal(evasionOffer(true,"custom",rules("luckAfterFree"),facts,0,true).cost,2);
  assert.equal(evasionOffer(true,"custom",rules("luckAfterFree"),{...facts,luck:1},0,true).allowed,false);
  assert.equal(evasionOffer(true,"custom",rules("noAdditional"),facts,0,true).allowed,false);
  assert.equal(evasionOffer(true,"custom",config,facts,0,false).allowed,false);
});
test("cumulative -2 starts after all free evasions and charges no LUCK",()=>{
  const config={...rules("cumulative2"),reflex:q(true,true),solo:q(true,true,true)};
  const defender={...facts,solo:true,luck:0};
  for (const [used,free,penalty] of [[0,2,0],[1,1,0],[2,0,-2],[3,0,-4],[4,0,-6]]) {
    const choice=evasionOffer(true,"custom",config,defender,used,true);
    assert.deepEqual([choice.allowed,choice.free,choice.penalty,choice.cost],[true,free,penalty,0]);
  }
  assert.equal(evasionOffer(true,"custom",rules("cumulative2"),defender,0,true).penalty,-2);
  assert.equal(evasionOffer(true,"custom",config,defender,0,false).allowed,false);
  assert.equal(evasionOffer(true,"raw",config,defender,4,true).penalty,0);
});
test("mandatory LUCK and optional bonus are separate and validated",()=>{
  assert.equal(checkedLuck(5,2,1),2);
  assert.equal(checkedLuck(2,2,1),0);
  assert.equal(checkedLuck(2,0,5),0);
  assert.equal(checkedLuck(0,0,5),0);
  assert.throws(()=>checkedLuck(1,2,0),/Insufficient/);
  assert.throws(()=>checkedLuck(5,0,-1),/Insufficient/);
  assert.throws(()=>checkedLuck(5,1,0.5),/Insufficient/);
});
test("native dialog receives named modifier, forces confirmation, and cancel spends nothing",async()=>{
  const actor={update(){throw new Error("Must not spend inside dialog");}};
  const roll={mods:[],luck:1,addMod(mods){this.mods.push(...mods);},
    async handleRollDialog(event,receivedActor){assert.equal(event.ctrlKey,false);assert.notEqual(event.type,"click");
      assert.equal(receivedActor,actor);return false;}};
  assert.equal(await evasionDialog(roll,actor,{},-2,3),false);
  assert.deepEqual(roll.mods,[{id:"pneuma-ranged-evasion",source:"Additional ranged evasion",value:-2}]);
  assert.equal(roll.luck,1,"mandatory fee never becomes bonus luck");
});

// Mock the native rendering boundary here; real capture/markup is covered in browser checks.
registerHooks({ resolve(specifier, context, nextResolve) {
 if (specifier === "/systems/cyberpunk-red-core/modules/rolls/cpr-rolls.js")
  return {url:"data:text/javascript,export const CPRRoll={create:(...args)=>globalThis.smartRollFactory(...args)}",shortCircuit:true};
 if (specifier === "/systems/cyberpunk-red-core/modules/extern/cpr-dice-handler.js")
  return {url:"data:text/javascript,"+encodeURIComponent('export default {handle3dDice:(roll,mode)=>globalThis.animationHandler(roll,mode)}'),shortCircuit:true};
 if (specifier === "./damage-application.js" && context.parentURL?.endsWith("/damage-flow.js"))
  return {url:"data:text/javascript,"+encodeURIComponent('export async function captureDamageApplication(actor,name,location,id,apply){await apply(actor);return ["<div>native summary</div>"];}'),shortCircuit:true};
 return nextResolve(specifier,context);
}});
globalThis.FormApplication=class{};
const get=(object,path)=>path.split(".").reduce((value,key)=>value?.[key],object);
const set=(object,path,value)=>{const keys=path.split(".");let node=object;for(const key of keys.slice(0,-1))node=node[key]??={};const last=keys.at(-1);if(last.startsWith("-="))delete node[last.slice(2)];else node[last]=structuredClone(value);};
globalThis.foundry=mockFoundry({utils:{getProperty:get,deepClone:structuredClone,randomID:()=>Math.random().toString(36).slice(2)}});
globalThis.DOMParser=class{parseFromString(html){return {body:{innerHTML:html},querySelector:()=>null,querySelectorAll:()=>[]};}};
const {serialized,offer,defenderKey,combatForAttack,resetCombatTracking}=await import("../dist/scripts/combat-resolution.js");
let actor, messages, updates, failResolved, config, combats, failCombat;
function setup() {
  config=rules("luckAfterFree");updates=0;failResolved=false;failCombat=false;
  actor={uuid:"Actor.defender",system:{stats:{ref:{value:8},luck:{value:5}}},items:[],flags:{},
    testUserPermission:user=>user.id==="owner",
    async update(changes){if("system.stats.luck.value" in changes)updates++;for(const [path,value] of Object.entries(changes))set(this,path,value);}};
  const users=[{id:"gm",isGM:true,active:true},{id:"owner",isGM:false,active:true},{id:"stranger",active:true}];
  messages=new Map();
  combats=new Map();
  for(const id of ["combat","other"]) combats.set(id,{id,started:true,round:1,flags:{},combatants:["Token.a","Token.d","Token.selected"].map(uuid=>({token:{uuid}})),
    async update(changes){if(failCombat){failCombat=false;throw new Error("injected combat failure");}
      for(const [path,value] of Object.entries(changes))set(this,path,value);}});
  globalThis.game={users:mockUsers(new Map(users.map(u=>[u.id,u]))),combat:combats.get("combat"),combats:{values:()=>combats.values(),get:id=>combats.get(id),filter:fn=>[...combats.values()].filter(fn)},
    settings:{get:(_module,key)=>key==="evasionEligibility"?"custom":key==="evasionHomebrew"?config:undefined},
    i18n:{localize:k=>k},messages:{get:id=>messages.get(id),find:fn=>[...messages.values()].find(fn),[Symbol.iterator]:()=>messages.values()}};
  globalThis.fromUuid=async()=>({actor});
}
function message(id,combatId="combat") {
  const exchange={combatId,combatEpoch:"",attacker:"Token.a",defender:"Token.d",defenderActor:actor.uuid,attackerName:"Attacker",defenderName:"Defender",
    ranged:true,category:"Ranged",title:"Pistol",dv:13,total:18,html:"attack",dice:[],rollMode:"roll",state:"waiting"};
  const msg={id,flags:{"pneuma-combattools":{exchange}},whisper:[],author:{id:"owner"},
    async update(changes){if(failResolved && changes["flags.pneuma-combattools.exchange"]?.state==="resolved"){failResolved=false;throw new Error("injected write failure");}
      for(const [path,value] of Object.entries(changes))set(this,path,value);}};
  messages.set(id,msg);return msg;
}
const request=(id,action,extra={})=>serialized({id:Math.random()+"",user:"owner",message:id,action,...extra});
const defense=()=>({total:18,html:"defense",dice:[],bonus:1,fee:2,penalty:0});

test("automatic NPC homebrew defense uses round allowances and penalties but leaves LUCK to the GM",async()=>{
  const {automateEvasion,skipUnavailableEvasion}=await import("../dist/scripts/combat-resolution.js");
  setup();game.user=game.users.get("gm");actor.hasPlayerOwner=false;
  globalThis.Roll={fromJSON:JSON.parse};globalThis.renderTemplate=async()=>"<div>Evasion</div>";
  const getSetting=game.settings.get;
  game.settings.get=(m,k)=>k==="npcAutoEvasion"?true:getSetting(m,k);
  config.reflex.free=true;config.rule="cumulative2";
  const rolls=[];
  actor.items.push({type:"skill",name:"Evasion",createRoll(){return {
    luck:3,penalty:0,addMod([mod]){this.penalty=mod.value;},
    async roll(){rolls.push([this.penalty,this.luck]);this.resultTotal=20+this.penalty;},
    wasCritical:()=>false,toJSON(){return {total:this.resultTotal};},render:async()=>"<div>dice</div>"
  };}});
  for(const [id,rule,penalty] of [["free","cumulative2",0],["second","cumulative2",-2],["third","cumulative2",-4],["flat","flat",-4]]){
    config.rule=rule;
    const msg=message(id);await automateEvasion(msg);
    const result=msg.flags["pneuma-combattools"].exchange;
    assert.equal(result.state,"resolved");assert.equal(result.defense.total,20+penalty);
    assert.equal(result.defense.penalty,penalty);
  }
  config.rule="luckAfterFree";
  const paid=message("paid");await automateEvasion(paid);
  assert.equal(paid.flags["pneuma-combattools"].exchange.state,"waiting");
  assert.equal(actor.system.stats.luck.value,5);
  config.rule="noAdditional";
  const capped=message("capped");skipUnavailableEvasion(capped.flags["pneuma-combattools"].exchange,actor,game.combat);
  await automateEvasion(capped);assert.equal(capped.flags["pneuma-combattools"].exchange.state,"resolved");
  assert.deepEqual(rolls,[[0,0],[-2,0],[-4,0],[-4,0]]);
});

test("Smart Ammunition snapshots separate miss windows, modes and roll modifiers",async()=>{
  const {smartShot,eligibleSmartShot}=await import("../dist/scripts/smart-ammo.js");
  const roll={total:-3,resultTotal:11,mods:[{value:-4},{value:2}],additionalMods:[-1,3],luck:2};
  const standard=smartShot("standard",roll,"aimed"),improved=smartShot("improved",roll,"autofire"),simple=smartShot("homebrew",roll,"attack");
  assert.equal(smartShot("standard",roll,"autofire"),undefined);
  assert.equal(smartShot("homebrew",roll,"suppressive"),undefined);
  assert.equal(standard.modifier,10);assert.equal(improved.modifier,9);assert.equal(simple.modifier,14);
  for (const [shot,margin] of [[standard,4],[improved,5]]) {
    assert.equal(eligibleSmartShot(shot,13,13),true);assert.equal(eligibleSmartShot(shot,14,13),false);
    assert.equal(eligibleSmartShot(shot,13-margin,13),true);assert.equal(eligibleSmartShot(shot,12-margin,13),false);
  }
  assert.equal(eligibleSmartShot(simple,-10,23),true);assert.equal(eligibleSmartShot({...simple,used:true},-10,23),false);
});
test("smart rerolls enforce ownership, reuse paid rolls after a failed save, and resolve against the original evasion",async()=>{
  setup();
  const msg=message("smart"), exchange=get(msg,"flags.pneuma-combattools.exchange");
  Object.assign(exchange,{state:"resolved",hit:false,total:12,defense:{...defense(),total:15},smart:{rule:"improved",modifier:12}});
  let rolls=0;
  globalThis.renderTemplate=async()=>"<div>Smart reroll</div>";
  globalThis.Roll={fromJSON:JSON.parse};
  globalThis.smartRollFactory=(_title,formula)=>({
    rollCard:"card",mods:[],addMod(mods){this.mods.push(...mods)},wasCritical:()=>false,render:async()=>"dice",toJSON:()=>({total:4}),
    async roll(){rolls++;assert.equal(formula,"1d10");this.resultTotal=4+this.mods[0].value+this.luck}
  });
  await assert.rejects(serialized({id:"x",user:"stranger",message:msg.id,action:"smartRetry"}),/attacker/);
  await assert.rejects(request(msg.id,"smartRetry",{luck:6}),/LUCK/);
  failResolved=true;
  await assert.rejects(request(msg.id,"smartRetry",{luck:1}),/injected/);
  assert.equal(actor.system.stats.luck.value,4);
  const attempts=await Promise.allSettled([request(msg.id,"smartRetry",{luck:1}),request(msg.id,"smartRetry",{luck:1})]);
  assert.equal(attempts.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(rolls,1);
  const final=get(msg,"flags.pneuma-combattools.exchange");
  assert.equal(final.smart.firstTotal,12);assert.equal(final.total,17);assert.equal(final.hit,true);assert.equal(final.defense.total,15);
  assert.equal(actor.system.stats.luck.value,4);
});
test("standard Smart reroll reopens defense and counts the second evasion independently",async()=>{
  setup();const msg=message("secondDefense");const ex=get(msg,"flags.pneuma-combattools.exchange");
  Object.assign(ex,{smart:{rule:"standard",modifier:10},total:15});
  globalThis.renderTemplate=async()=>"<div>reroll</div>";
  globalThis.smartRollFactory=()=>({rollCard:"card",addMod(){},wasCritical:()=>false,render:async()=>"dice",toJSON:()=>({total:6}),roll:async()=>{},resultTotal:16});
  const first=await request(msg.id,"claim");
  await request(msg.id,"commit",{nonce:first.nonce,defense:{...defense(),bonus:0}});
  await request(msg.id,"smartRetry");
  const second=get(msg,"flags.pneuma-combattools.exchange");
  assert.equal(second.state,"waiting");assert.equal(second.defense,undefined);
  const claim=await request(msg.id,"claim");
  await request(msg.id,"commit",{nonce:claim.nonce,defense:{...defense(),bonus:0,total:17}});
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.hit"),false);
  assert.equal(get(game.combat,"flags.pneuma-combattools.evasionUsage."+defenderKey(actor)+".used"),2);
});
test("attack and evasion animations start together without blocking resolution or replaying revealed attacks",async()=>{
  globalThis.Roll={fromJSON:JSON.parse};
  for(const attackRevealed of [false,true]){
    setup();const msg=message("animations"),starts=[],complete=[];
    const data=get(msg,"flags.pneuma-combattools.exchange");
    data.attackRevealed=attackRevealed;data.dice=[JSON.stringify({face:10}),JSON.stringify({face:4})];
    game.user=game.users.get("owner");
    game.dice3d={showForRoll(roll,user,sync,whisper){starts.push({roll,whisper});return new Promise(resolve=>complete.push(resolve));}};
    const claim=await request(msg.id,"claim");
    await request(msg.id,"commit",{nonce:claim.nonce,defense:{...defense(),dice:[JSON.stringify({face:7})]}});
    await new Promise(setImmediate);
    assert.equal(get(msg,"flags.pneuma-combattools.exchange.state"),"resolved","combat resolves while animations are pending");
    assert.equal(get(msg,"flags.pneuma-combattools.exchange.defense.roller"),'owner','GM saves the actual responding user');
    assert.deepEqual(starts.map(s=>s.roll.face),attackRevealed?[7]:[10,4,7],"every eligible die starts before any animation finishes");
    assert(starts.every(s=>s.whisper===null));
    complete.forEach(resolve=>resolve());await new Promise(setImmediate);
    assert.equal(starts.length,attackRevealed?1:3,"no duplicate playback");
  }
});
test("coordinator serializes competing defender responses and cancel releases without spending",async()=>{
  setup();message("a");message("b");
  const attempts=await Promise.allSettled([request("a","claim"),request("b","claim")]);
  assert.equal(attempts.filter(r=>r.status==="fulfilled").length,1);
  const claim=attempts[0].value;
  assert.equal(updates,0);
  await request("a","release",{nonce:claim.nonce});
  const second=await request("b","claim");
  await request("b","release",{nonce:second.nonce});
  assert.equal(actor.system.stats.luck.value,5);
});
test("one confirmed evasion charges fee plus bonus once, ties miss, duplicate commit is harmless",async()=>{
  setup();const msg=message("a");const claim=await request("a","claim");
  await request("a","commit",{nonce:claim.nonce,defense:defense()});
  assert.equal(actor.system.stats.luck.value,2);
  assert.equal(get(combats.get("combat"),"flags.pneuma-combattools.evasionUsage."+defenderKey(actor)+".used"),1);
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.hit"),false);
  await request("a","commit",{nonce:claim.nonce,defense:defense()});
  assert.equal(updates,1);
});
test("partial message failure resumes the exact roll without a second charge",async()=>{
  setup();const msg=message("a");const claim=await request("a","claim");failResolved=true;
  await assert.rejects(request("a","commit",{nonce:claim.nonce,defense:defense()}),/injected/);
  assert.equal(actor.system.stats.luck.value,2);
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.state"),"applying");
  message("b");await assert.rejects(request("b","claim"),/pending payment/);
  await request("a","resume");
  assert.equal(updates,1);
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.state"),"resolved");
});
test("round/settings changes and unaffordable mandatory LUCK fees reject before any charge",async()=>{
  for(const change of ["round","settings","luck"]) {
    setup();message("a");const claim=await request("a","claim");
    if(change==="round")game.combat.round=2;
    if(change==="settings")config.luckCost=3;
    if(change==="luck")actor.system.stats.luck.value=1;
    await assert.rejects(request("a","commit",{nonce:claim.nonce,defense:defense()}));
    assert.equal(updates,0);
    await request("a","release",{nonce:claim.nonce});
  }
});
test("declining consumes nothing; permissions enforced; GM cancellation works",async()=>{
  setup();const a=message("a");
  await assert.rejects(serialized({id:"x",user:"stranger",message:"a",action:"decline"}),/owner or GM/);
  await request("a","decline");
  assert.equal(updates,0);assert.equal(get(a,"flags.pneuma-combattools.exchange.hit"),true);
  const b=message("b");await request("b","claim");
  await serialized({id:"y",user:"gm",message:"b",action:"cancel"});
  assert.equal(get(b,"flags.pneuma-combattools.exchange.state"),"cancelled");
  assert.equal(updates,0);
});
test("target data uses installed implant and actual allocated Threat Detection rank",()=>{
  setup();actor.system.stats.ref.value=7;config.solo=q(false);
  actor.items=[{type:"cyberware",name:"Reflex Co-Processor",system:{isInstalledInActor:false}}];
  assert.equal(offer(actor,true,game.combat).allowed,false);
  actor.items[0].system.isInstalledInActor=true;
  assert.equal(offer(actor,true,game.combat).allowed,true);
  actor.items=[{type:"role",name:"Solo",system:{abilities:[{name:"Threat Detection",rank:2}]}}];
  config.solo=q(true,true);
  assert.equal(offer(actor,true,game.combat).free,1);
});
test("round advances reset allowance; rewinding cannot restore spent free uses",()=>{
  setup();config.reflex=q(true,true);
  combats.get("combat").flags={"pneuma-combattools":{evasionUsage:{[defenderKey(actor)]:{round:"combat:2",used:1}}}};
  game.combat.round=3;assert.equal(offer(actor,true,game.combat).free,1);
  game.combat.round=1;assert.equal(offer(actor,true,game.combat).allowed,false);
});
test("one actor has independent allowances in simultaneous combats, irrespective of selected combat",async()=>{
  setup();config.reflex=q(true,true);
  const a=message("a","combat"), b=message("b","other");
  const first=await request("a","claim"), second=await request("b","claim");
  assert.equal(first.offer.free,1);assert.equal(second.offer.free,1);
  game.combat=combats.get("other");game.combat.round=4;
  await request("a","commit",{nonce:first.nonce,defense:{...defense(),bonus:0,fee:0}});
  assert.equal(offer(actor,true,combats.get("combat")).free,0);
  assert.equal(offer(actor,true,combats.get("other")).free,1);
  assert.equal(get(a,"flags.pneuma-combattools.exchange.round"),"combat:1");
  await request("b","release",{nonce:second.nonce});
  assert.equal(get(actor,"flags.pneuma-combattools.evasionUsage"),undefined);
  assert.equal(get(actor,"flags.pneuma-combattools.evasionPayment"),undefined);
});
test("shared LUCK is rechecked across independent combat claims",async()=>{
  setup();message("a","combat");message("b","other");
  const first=await request("a","claim"),second=await request("b","claim");
  await request("a","commit",{nonce:first.nonce,defense:defense()});
  await request("b","commit",{nonce:second.nonce,defense:defense()});
  assert.equal(actor.system.stats.luck.value,0);
});
test("failed Combat write resumes without charging twice or double-counting",async()=>{
  setup();message("a");const claim=await request("a","claim");failCombat=true;
  await assert.rejects(request("a","commit",{nonce:claim.nonce,defense:defense()}),/combat failure/);
  assert.equal(actor.system.stats.luck.value,2);
  await request("a","resume");
  assert.equal(updates,1);
  assert.equal(offer(actor,true,combats.get("combat")).cost,2);
  assert.equal(get(combats.get("combat"),"flags.pneuma-combattools.evasionUsage."+defenderKey(actor)+".used"),1);
  assert.equal(get(actor,"flags.pneuma-combattools.evasionPayment"),undefined);
});
test("combat selection uses the active scene encounter, never tracker preference",()=>{
 setup();const scene={id:"s"},attacker={document:{parent:scene,uuid:"Scene.s.Token.a"}},target={document:{parent:scene,uuid:"Scene.s.Token.d"}};
 for(const combat of combats.values())Object.assign(combat,{scene,active:true,combatants:[{token:attacker.document},{token:target.document}]});
 assert.throws(()=>combatForAttack(attacker,target),/Multiple active/);
 combats.get("other").active=false;game.combat=combats.get("other");assert.equal(combatForAttack(attacker,target).id,"combat");
});

test("reset clears only this Combat, invalidates old cards, and deselection does not reset",async()=>{
  setup();message("a");const claim=await request("a","claim");
  const changes={round:0};resetCombatTracking(combats.get("combat"),changes);
  await combats.get("combat").update(changes);combats.get("combat").started=false;
  assert.equal(get(combats.get("combat"),"flags.pneuma-combattools.evasionUsage"),undefined);
  await assert.rejects(request("a","commit",{nonce:claim.nonce,defense:defense()}),/ended or was reset/);
  await request("a","release",{nonce:claim.nonce});
  combats.get("combat").started=true;combats.get("combat").round=1;
  await assert.rejects(request("a","claim"),/ended or was reset/);
  const selection={active:false};resetCombatTracking(combats.get("other"),selection);
  assert.deepEqual(selection,{active:false});
  assert.equal(updates,0);
});
test("deleted combat cannot redirect a pending attack to the selected combat",async()=>{
  setup();message("a");combats.delete("combat");game.combat=combats.get("other");
  await assert.rejects(request("a","claim"),/ended or was reset/);
  assert.equal(updates,0);
});
test("paid interrupted exchange finishes after Combat deletion without recreating counters",async()=>{
  setup();message("a");const claim=await request("a","claim");failResolved=true;
  await assert.rejects(request("a","commit",{nonce:claim.nonce,defense:defense()}));
  combats.delete("combat");
  await request("a","resume");
  assert.equal(updates,1);
  assert.equal(get(actor,"flags.pneuma-combattools.evasionPayment"),undefined);
});
test("older pending cards with no originating combat are never assigned to the current combat",async()=>{
  setup();const msg=message("old");delete get(msg,"flags.pneuma-combattools.exchange").combatId;
  await assert.rejects(request("old","claim"),/originating encounter/);
  await serialized({id:"cancel",user:"gm",message:"old",action:"cancel"});
});
const {configureDamage}=await import("../dist/scripts/damage-flow.js");
const damageResult=()=>({html:"native damage",values:{total:22,bonus:5,location:"head",ablation:2,ammo:"armorPiercing",ignorePercent:0.5,ignoreBelow:0,lethal:true}});
const damageOptions={useShield:true,damageReductionRole:true,damageReductionAE:false,brainDamageReduction:true};
function hit(id="damage") {
  const msg=message(id);const data=get(msg,"flags.pneuma-combattools.exchange");
  Object.assign(data,{state:"resolved",hit:true,weaponId:"weapon",attackMode:"aimed",location:"head"});
  return msg;
}
async function rolled(id="damage") {
  const msg=hit(id);await request(id,"damageClaim",{nonce:"n"});
  await request(id,"damageCommit",{nonce:"n",damage:damageResult()});return msg;
}
test("damage transfers aimed location and capped Autofire margin against DV or Evasion",()=>{
  const roll={autofireMultiplierMax:4};
  configureDamage(roll,{attackMode:"aimed",location:"head"});assert.equal(roll.isAimed,true);assert.equal(roll.location,"head");
  configureDamage(roll,{attackMode:"autofire",total:22,dv:13});assert.equal(roll.autofireMultiplier,4);
  configureDamage(roll,{attackMode:"autofire",total:22,dv:13,defense:{total:20}});assert.equal(roll.autofireMultiplier,2);
  configureDamage(roll,{attackMode:"autofire",total:20,defense:{total:20}});assert.equal(roll.autofireMultiplier,1,"manual override opens with editable multiplier");
});
test("damage cancellation releases reservation; competing roll and nonowner rejected",async()=>{
  setup();const msg=hit();
  await assert.rejects(request("damage","damageClaim",{user:"stranger",nonce:"x"}),/owner or GM/);
  await request("damage","damageClaim",{nonce:"n"});
  await assert.rejects(request("damage","damageClaim",{nonce:"other"}),/already/);
  await request("damage","damageRelease",{nonce:"n"});assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage"),undefined);
  await request("damage","damageClaim",{nonce:"new"});
  await assert.rejects(request("damage","damageCommit",{nonce:"n",damage:damageResult()}),/expired/);
});
test("damage is applied once to captured defender with native armor and critical values",async()=>{
  setup();const msg=await rolled();let calls=[];
  const original=actor;
  original._applyDamage=async(...args)=>calls.push(args);
  globalThis.fromUuid=async uuid=>({actor:uuid==="Token.d"?original:{testUserPermission:()=>false}});
  const results=await Promise.all([request("damage","damageApply",{options:damageOptions}),request("damage","damageApply",{options:damageOptions})]);
  assert.equal(calls.length,1);
  assert.deepEqual(calls[0],[22,5,"head",2,"armorPiercing",0.5,0,true,damageOptions]);
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.status"),"applied");
  assert.equal(updates,0,"native method alone owns damage mutations");
});
test("native partial application failure blocks retry until GM review",async()=>{
  setup();const msg=await rolled();let calls=0;actor._applyDamage=async()=>{calls++;throw new Error("partial armor update");};
  await assert.rejects(request("damage","damageApply",{options:damageOptions}),/interrupted/);
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.status"),"review");
  await assert.rejects(request("damage","damageApply",{options:damageOptions}),/review/);
  assert.equal(calls,1);
  await assert.rejects(request("damage","damageResolved"),/No interrupted/);
  await request("damage","damageResolved",{user:"gm"});
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.status"),"applied");
});
test("failed completion write cannot apply HP twice after reload",async()=>{
  setup();const msg=await rolled();let calls=0;const update=msg.update;
  msg.update=async changes=>{if(changes["flags.pneuma-combattools.exchange"]?.damage?.status==="applied")throw new Error("completion write");return update.call(msg,changes);};
  actor._applyDamage=async()=>{calls++;};
  await assert.rejects(request("damage","damageApply",{options:damageOptions}),/completion write/);
  assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.status"),"applying");
  await assert.rejects(request("damage","damageApply",{options:damageOptions}),/already applying/);
  assert.equal(calls,1);
});
test("GM-approved miss override retains private-card and older-attack guards",async()=>{
  setup();const msg=hit();const data=get(msg,"flags.pneuma-combattools.exchange");data.hit=false;
  await request("damage","damageAllowMiss",{user:"gm"});
  await request("damage","damageClaim",{nonce:"n"});
  await request("damage","damageRelease",{nonce:"n"});
  data.hit=true;msg.blind=true;
  await assert.rejects(request("damage","damageClaim",{nonce:"n"}),/private/);
  msg.blind=false;delete get(msg,"flags.pneuma-combattools.exchange").weaponId;
  await assert.rejects(request("damage","damageClaim",{nonce:"n"}),/older attack/);
});

test("selected damage remains reusable while recorded damage applies only once",async()=>{
 setup();const msg=await rolled();const original=actor;let originalCalls=0,selectedCalls=0;
 original._applyDamage=async()=>{originalCalls++;};
 const selected={uuid:"Actor.selected",name:"Selected",testUserPermission:u=>u.id==="owner",_applyDamage:async()=>{selectedCalls++;}};
 globalThis.fromUuid=async uuid=>({actor:uuid==="Token.selected"?selected:original});
 await assert.rejects(request("damage","damageApply",{user:"stranger",targetUuid:"Token.selected",options:damageOptions}),/owner or GM/);
 await request("damage","damageApply",{targetUuid:"Token.selected",options:damageOptions});
 await request("damage","damageApply",{options:damageOptions});
 await request("damage","damageApply",{options:damageOptions});
 await request("damage","damageApply",{application:"selected",applicationId:"repeat1",targetUuid:"Token.selected",options:damageOptions});
 await request("damage","damageApply",{application:"selected",applicationId:"repeat1",targetUuid:"Token.selected",options:damageOptions});
 await request("damage","damageApply",{application:"selected",applicationId:"repeat2",targetUuid:"Token.selected",options:damageOptions});
 assert.equal(originalCalls,1);assert.equal(selectedCalls,3);
 assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.applications").length,4);
 assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.selectedTargets").length,3);
 assert.deepEqual(get(msg,"flags.pneuma-combattools.exchange.damage.selectedTargets").slice(1).map(row=>row.id),["repeat1","repeat2"]);
 assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.recordedApplied"),true);
});
test("selected damage recipient requires one controlled owned token",async()=>{
 const {selectedDamageTarget}=await import("../dist/scripts/damage-flow.js");
 globalThis.canvas={tokens:{controlled:[]}};assert.throws(selectedDamageTarget,/exactly one/);
 canvas.tokens.controlled=[{},{}];assert.throws(selectedDamageTarget,/exactly one/);
 canvas.tokens.controlled=[{actor:{isOwner:false},document:{uuid:"Token.smitty"}}];assert.throws(selectedDamageTarget,/owner or GM/);
 canvas.tokens.controlled[0].actor.isOwner=true;assert.equal(selectedDamageTarget(),"Token.smitty");
});


test("evasion button matches current paid, penalized and free offers",async()=>{
 const {evasionButtonLabel}=await import("../dist/scripts/evasion-rules.js");
 assert.equal(evasionButtonLabel(evasionOffer(true,"custom",rules("luckAfterFree"),facts,0,true)),"Evade for 2 Luck");
 assert.equal(evasionButtonLabel(evasionOffer(true,"custom",rules("flat"),facts,0,true)),"Evade at -4");
 assert.equal(evasionButtonLabel(evasionOffer(true,"custom",rules("cumulative"),facts,2,true)),"Evade at -3");
 assert.equal(evasionButtonLabel(evasionOffer(true,"custom",{...rules("luckAfterFree"),reflex:q(true,true)},facts,0,true)),"Evade");
});

test("damage statuses validate limit and apply to the exact recipient after native damage",async()=>{
 setup();const msg=await rolled();globalThis.CONFIG={statusEffects:[{id:"prone"},{id:"stunned"},{id:"blind"},{id:"dead"}]};
 await assert.rejects(request("damage","damageStatuses",{statusEffects:["prone","stunned","blind","dead"]}),/up to three/);
 await assert.rejects(request("damage","damageStatuses",{statusEffects:["prone","prone"]}),/duplicated/);
 await assert.rejects(request("damage","damageStatuses",{statusEffects:["missing"]}),/no longer/);
 await assert.rejects(request("damage","damageStatuses",{user:"stranger",statusEffects:["prone"]}),/participant/);
 await request("damage","damageStatuses",{statusEffects:["prone","stunned","blind"]});
 const calls=[];actor._applyDamage=async()=>calls.push("hp");actor.toggleStatusEffect=async(id,options)=>calls.push([id,options]);
 await assert.rejects(request("damage","damageApply",{options:damageOptions}),/changed/);
 assert.equal(calls.length,0);
 await request("damage","damageApply",{options:damageOptions,statusEffects:["prone","stunned","blind"]});
 assert.deepEqual(calls,["hp"]);
 assert.deepEqual(Object.values(get(messages.get("damage"),"flags.pneuma-combattools.attachedEffects")).map(card=>[card.effect.statusId,card.effect.state]),[["prone","failed"],["stunned","failed"],["blind","failed"]]);
 await assert.rejects(request("damage","damageStatuses",{statusEffects:[]}),/locked/);
 assert.deepEqual(get(msg,"flags.pneuma-combattools.exchange.damage.statusEffects"),["prone","stunned","blind"]);
});
test("effect followup persistence failure never retries HP",async()=>{
 setup();await rolled();const msg=messages.get("damage");globalThis.CONFIG={statusEffects:[{id:"prone"}]};
 await request("damage","damageStatuses",{statusEffects:["prone"]});
 let hp=0;actor._applyDamage=async()=>hp++;const update=msg.update.bind(msg);msg.update=async changes=>{if(Object.keys(changes).some(key=>key.includes("attachedEffects")))throw Error("effect save failure");return update(changes);};
 await assert.rejects(request("damage","damageApply",{options:damageOptions,statusEffects:["prone"]}),/interrupted/);
 await assert.rejects(request("damage","damageApply",{options:damageOptions,statusEffects:["prone"]}),/review/);
 await assert.rejects(request("damage","damageStatuses",{statusEffects:[]}),/review/);
 assert.equal(hp,1);
});
test("repeat selected-target damage queues independent status confirmations",async()=>{
 setup();await rolled();const msg=messages.get("damage");globalThis.CONFIG={statusEffects:[{id:"prone"}]};
 await request("damage","damageStatuses",{statusEffects:["prone"]});
 let hp=0;const effects=[];
 const original=actor;
 const selected={uuid:"Actor.selected",name:"Selected",testUserPermission:u=>u.id==="owner",_applyDamage:async()=>hp++,
   toggleStatusEffect:async(id,options)=>effects.push([id,options])};
 globalThis.fromUuid=async uuid=>({actor:uuid==="Token.selected"?selected:original});
 for(const applicationId of ["first","second"]) await request("damage","damageApply",{
   application:"selected",applicationId,targetUuid:"Token.selected",options:damageOptions,statusEffects:["prone"]});
 assert.equal(hp,2);assert.deepEqual(effects,[]);
 assert.equal(Object.values(get(msg,"flags.pneuma-combattools.attachedEffects")).filter(card=>card.effect.actor==="Actor.selected"&&card.effect.statusId==="prone").length,2);
});

test("critical injury counts only active damage d6 sixes and chooses the attack location",async()=>{
 const {damageSixes,criticalLocation,hasCriticalInjury,criticalMethod}=await import("../dist/scripts/critical-injury.js");
 const roll={dice:[{faces:6,results:[{result:6,active:true},{result:6},{result:6,active:false},{result:6,discarded:true},{result:5}]},
   {faces:10,results:[{result:6}]}]};
 assert.equal(damageSixes(roll),2);
 assert.equal(criticalLocation({attackMode:"aimed",location:"head"}),"head");
 assert.equal(criticalLocation({attackMode:"attack",location:"head"}),"body");
 assert.equal(criticalLocation({attackMode:"aimed",location:"leg"}),"body");
 setup();game.settings.get=()=>true;
 const data={ranged:true,damage:{result:{sixes:2}}};
 assert.equal(hasCriticalInjury(data),true);assert.equal(hasCriticalInjury({...data,damage:{result:{sixes:1}}}),false);
 assert.equal(hasCriticalInjury({...data,damage:{result:{}}}),false);
 assert.equal(criticalMethod({...data,attackMode:"autofire"}),"Autofire");
 for(const method of ["Explosion","Grenade","Rocket","Quickhack"]) assert.equal(criticalMethod({...data,criticalMethod:method}),method);
 game.settings.get=(_module,key)=>key!=="criticalRanged";assert.equal(hasCriticalInjury(data),false);
 const registered=[];game.settings.register=(module,key,options)=>registered.push([key,options.default]);
 const {registerCriticalSettings}=await import("../dist/scripts/critical-settings.js");game.settings.registerMenu=()=>{};
 registerCriticalSettings();assert.equal(registered.length,8);assert.ok(registered.every(([key,value])=>value===(key!=="criticalQuickhack")));
});
test("critical injury verifies recipient ownership before native mutation",async()=>{
 const {rollCriticalInjury}=await import("../dist/scripts/critical-injury.js");
 setup();game.settings.get=()=>true;globalThis.fromUuid=async()=>({actor:{isOwner:false}});
 await assert.rejects(rollCriticalInjury({ranged:true,damage:{result:{sixes:2}}},"Token.foreign"),/owner or GM/);
});

test("inline injury resumes a saved roll and recovers a failed card save without duplicating the item",async()=>{
 setup();
 const {handleDamage}=await import("../dist/scripts/damage-flow.js");
 const injury={name:"Foreign Object",targetName:"Defender",item:"Compendium.injury",total:7,html:"native details",dice:[]};
 const data={state:"resolved",hit:true,ranged:true,defender:"Token.d",rollMode:"roll",
  damage:{status:"applied",result:{sixes:2},injuries:{"Token%2Ed":injury}}};
 const source={name:injury.name,type:"criticalInjury",img:"injury.png",system:{description:"Details"},effects:[{toObject:()=>({name:"Native effect"})}]};
 globalThis.fromUuid=async uuid=>uuid===injury.item?source:{actor};
 let created=0;
 actor.createEmbeddedDocuments=async(_type,items)=>{created++;actor.items.push(...items);return items;};
 const request={action:"damageInjury",targetUuid:"Token.d"};
 await assert.rejects(handleDamage(request,game.users.get("stranger"),data,async()=>{}, {uuid:"ChatMessage.crit"}),/owner or GM/);
 await assert.rejects(handleDamage(request,game.users.get("owner"),data,async()=>{throw Error("write interrupted");},{uuid:"ChatMessage.crit"}),/write interrupted/);
 assert.equal(created,1);
 injury.applied=false; // Persisted state before the failed message update.
 await handleDamage(request,game.users.get("owner"),data,async()=>{}, {uuid:"ChatMessage.crit"});
 await handleDamage(request,game.users.get("owner"),data,async()=>{}, {uuid:"ChatMessage.crit"});
 assert.equal(created,1);
 assert.equal(injury.applied,true);
 assert.deepEqual(actor.items[0].effects,[{name:"Native effect"}]);
 assert.equal(injury.total,7);
});

test("injury results survive dotted-path flag expansion and only the GM can enable a re-roll",async()=>{
 setup();
 const {injuryKey,injuryResult,criticalInjuryRow}=await import("../dist/scripts/critical-injury.js");
 const {handleDamage}=await import("../dist/scripts/damage-flow.js");
 const target="Scene.scene.Token.token";
 const injury={name:"Foreign Object",targetName:"Defender",item:"Compendium.injury",total:7,html:"details",dice:[],applied:true};
 const nested={Scene:{scene:{Token:{token:injury}}}};
 assert.equal(injuryResult(nested,target),undefined,"Raw UUID paths are unsupported");
 assert.ok(!injuryKey(target).includes("."));
 const data={state:"resolved",hit:true,ranged:true,defender:target,damage:{result:{sixes:2},injuries:{[injuryKey(target)]:injury}}};
 const request={action:"damageInjuryReroll",targetUuid:target};
 await assert.rejects(handleDamage(request,game.users.get("owner"),data,async()=>{}, {uuid:"ChatMessage.crit"}),/Only a GM/);
 let saved;
 await handleDamage(request,game.users.get("gm"),data,async()=>{saved=structuredClone(data);},{uuid:"ChatMessage.crit"});
 assert.equal(injuryResult(saved.damage.injuries,target).allowReroll,true);
 game.user=game.users.get("gm");
 const result=criticalInjuryRow(injury,"Defender");
 assert.match(result,/7 — Foreign Object/);
 assert.doesNotMatch(result,/<strong>Critical Injury/);
 assert.match(result,/Allow re-roll/);
 game.user=game.users.get("owner");
 assert.doesNotMatch(criticalInjuryRow(injury,""),/Allow re-roll/);
});

test("replacement injury removes only the previous card injury and survives a retry",async()=>{
 setup();
 const {injuryKey}=await import("../dist/scripts/critical-injury.js");
 const {handleDamage}=await import("../dist/scripts/damage-flow.js");
 const target="Token.d";
 const injury={name:"Broken Arm",targetName:"Defender",item:"Compendium.new",total:8,html:"details",dice:[],
  receipt:"new-roll",replacesReceipt:"old-roll"};
 const data={state:"resolved",hit:true,ranged:true,defender:target,damage:{result:{sixes:2},injuries:{[injuryKey(target)]:injury}}};
 actor.items=[{id:"old",flags:{"pneuma-combattools":{injuryReceipt:"old-roll"}}},{id:"unrelated",name:"Existing injury"}];
 const source={name:"Broken Arm",type:"criticalInjury",system:{},effects:[]};
 globalThis.fromUuid=async uuid=>uuid===injury.item?source:{actor};
 let creations=0;
 actor.createEmbeddedDocuments=async(_type,items)=>{creations++;actor.items.push(...items);};
 actor.deleteEmbeddedDocuments=async(_type,ids)=>{assert.deepEqual(ids,["old"]);actor.items=actor.items.filter(item=>!ids.includes(item.id));};
 const request={action:"damageInjury",targetUuid:target};
 await handleDamage(request,game.users.get("gm"),data,async()=>{},{uuid:"ChatMessage.crit"});
 await handleDamage(request,game.users.get("gm"),data,async()=>{},{uuid:"ChatMessage.crit"});
 assert.equal(creations,1);
 assert.ok(actor.items.some(item=>item.id==="unrelated"));
 assert.ok(!actor.items.some(item=>item.id==="old"));
 assert.equal(injury.applied,true);
});

test("native ammo rejection stops attack before dialog, confirmation, LUCK or chat",async()=>{
 const {startCombatExchange}=await import("../dist/scripts/combat-resolution.js");
 for(const mode of ["attack","aimed","autofire"]) {
  setup();game.users.filter=()=>[{id:"gm",isGM:true,active:true}];game.user={isGM:false};
  let dialogs=0,confirms=0;
  const roll={luck:2,handleRollDialog:async()=>{dialogs++;return true;}};
  const item={system:{isRanged:true,weaponType:"heavyPistol"},createRoll:received=>{assert.equal(received,mode);return roll;},
    hasAmmo:received=>{assert.equal(received,roll);return false;},confirmRoll:async()=>{confirms++;}};
  actor.items={get:()=>item};
  const token={actor,document:{uuid:"Token.a"}},target={actor,document:{uuid:"Token.d"}};
  await startCombatExchange(token,target,"gun",mode,{});
  assert.equal(dialogs,0);assert.equal(confirms,0);assert.equal(updates,0);assert.equal(messages.size,0);
 }
});
test("ammo changing during the dialog stops confirmation; sufficient ammo and melee continue",async()=>{
 const {startCombatExchange}=await import("../dist/scripts/combat-resolution.js");
 for(const scenario of ["depleted","loaded","melee","over-pool"]) {
  setup();game.users.filter=()=>[{id:"gm",isGM:true,active:true}];game.user={isGM:false};
  game.tables={getName:()=>({getResultsForRoll:()=>[{
   description:"<p>13</p>",
   get text(){throw Error("Read of deprecated TableResult.text");},
  }]})};
  globalThis.canvas={grid:{measurePath:()=>({distance:5})}};
  let ammo=true,confirms=0;const warnings=[];
  globalThis.ui={notifications:{warn:message=>warnings.push(message)}};
  const roll={luck:scenario==="over-pool"?6:0,handleRollDialog:async()=>{if(scenario==="depleted")ammo=false;return true;}};
  const item={system:{isRanged:scenario!=="melee",weaponType:"heavyPistol",dvTable:"Pistol"},
    createRoll:()=>roll,hasAmmo:()=>scenario==="melee"?false:ammo,
    confirmRoll:async()=>{confirms++;throw Error("confirmation reached");}};
  actor.items={get:()=>item};
  const token={actor,center:{x:0,y:0},document:{uuid:"Token.a",elevation:0}};
  const target={actor,center:{x:5,y:0},document:{uuid:"Token.d",elevation:0}};
  if(scenario==="depleted") {
   await startCombatExchange(token,target,"gun","attack",{});
   assert.equal(confirms,0);assert.deepEqual(warnings,["CPR.messages.weaponAttackOutOfBullets"]);
  } else {
   await assert.rejects(startCombatExchange(token,target,"gun","attack",{}),/confirmation reached/);
   assert.equal(confirms,1);assert.equal(warnings.length,0);
  }
  assert.equal(updates,0);assert.equal(messages.size,0);
 }
});

test("controlled weapons use the correct stats and check sight before committing the shot",async()=>{
 const {startCombatExchange}=await import("../dist/scripts/combat-resolution.js");
 for (const result of ["cancel","blocked","takeover","fire","out of combat","physical"]) {
  setup(); game.users.filter=()=>[{id:"gm",isGM:true,active:true}]; game.user={isGM:false};
  const operator={...actor,uuid:"Actor.runner"};
  const calls=[];
  let blocked=false;
  const roll={luck:0,handleRollDialog:async()=>{blocked=result==="blocked";return result!=="cancel";},
    resultTotal:18,async roll(){},wasCritical:()=>false,render:async()=>"<div>dice</div>",toJSON:()=>({})};
  const item={system:{isRanged:true,weaponType:"heavyPistol",dvTable:"Pistol"},
    createRoll(mode,who){assert.equal(who,result==="physical"?actor:operator);calls.push(mode);return roll;},hasAmmo:()=>true,
    confirmRoll(){calls.push("ammo");if(result!=="fire")throw Error("weapon fired");return roll;}};
  actor.items={get:()=>item};
  const device={id:"a",actor,center:{x:100,y:100},document:{uuid:"Token.a",elevation:0},
    checkCollision(point,options){assert.deepEqual(options.origin,this.center);assert.equal(point.x,200);return blocked;}};
  const target={id:"d",actor,isVisible:true,center:{x:200,y:100},document:{uuid:"Token.d",elevation:0}};
  globalThis.canvas={tokens:new Map([[device.id,device],[target.id,target]]),grid:{measurePath(points){
    assert.deepEqual(points,[device.center,target.center]);return {distance:5};}}};
  game.tables={getName:()=>({getResultsForRoll:()=>[{description:"13"}]})};
  globalThis.Roll={fromJSON:JSON.parse};
  foundry.applications.handlebars={renderTemplate:async()=>"<div>Attack</div>"};
  globalThis.ChatMessage={getSpeaker:()=>({}),applyRollMode(){},async create(data){
    const card=message("device-shot");
    card.flags=data.flags;
    return card;
  }};
  game.combat.combatants[0].token.uuid="Token.runner";
  if(result==="out of combat")game.combat.combatants.splice(1,1);
  const attack={actor:operator,operatorTokenUuid:"Token.runner",combat:game.combat,async commit(){
    calls.push("NET Action");if(result==="takeover")throw Error("Control lost");}};
  game.modules=result==="physical" ? new Map([["pneuma-scenetools",{active:true,api:{hazardCounter:{
    getDeviceAttack(token){assert.equal(token,device.document);return {operatorName:"Tech",async commit(){calls.push("hazard action");}};}
  }}}]]) : new Map([["pneuma-nettools",{active:true,api:{async getDeviceAttack(token){
    assert.equal(token,device.document);return attack;}}}]]);
  const shot=startCombatExchange(device,target,"gun","attack",{});
  if(result==="cancel") assert.equal(await shot,undefined);
  else if(result==="fire") {
    const card=await shot;
    const exchange=get(card,"flags.pneuma-combattools.exchange");
    assert.deepEqual(exchange.combatTokens,["Token.runner","Token.d"]);
    assert.equal(exchange.attacker,"Token.a");
    await request(card.id,"decline");
    assert.equal(get(card,"flags.pneuma-combattools.exchange").hit,true);
    await request(card.id,"damageClaim",{nonce:"device-damage"});
  } else await assert.rejects(shot,{blocked:/line of sight/,takeover:/Control lost/,
    "out of combat":/missing from the current combat/,physical:/weapon fired/}[result]);
  assert.deepEqual(calls,result==="physical"?["attack","hazard action","ammo"]:result==="fire"?["attack","NET Action","ammo"]:
    result==="takeover"?["attack","NET Action"]:result==="out of combat"?[]:["attack"]);
 }
});

test("melee bypasses ranged homebrew while thrown remains subject to it",()=>{
 setup();actor.system.stats.ref.value=1;
 assert.equal(offer(actor,false).allowed,true);assert.equal(offer(actor,false).cost,0);
 assert.equal(offer(actor,true).allowed,false);
});
test("improvised damage uses the attack choice; older cards without a choice are rejected",async()=>{
 setup();const msg=hit();const data=get(msg,"flags.pneuma-combattools.exchange");
 data.improvised=true;
 await assert.rejects(request("damage","damageClaim",{nonce:"n"}),/Start a new attack/);
 data.improvisedDice=4;
 await request("damage","damageClaim",{nonce:"n"});
 assert.equal(get(msg,"flags.pneuma-combattools.exchange.improvisedDice"),4);
});
test("MA homebrew removes only ablation and retains native armor penetration",async()=>{
 for(const type of ["martialArts","unarmed","mediumMelee"]) for(const enabled of [false,true]){
  setup();const msg=await rolled();get(msg,"flags.pneuma-combattools.exchange").weaponType=type;
  game.settings.get=(_module,key)=>key==="maNoAblation"?enabled:undefined;
  let args;actor._applyDamage=async(...values)=>{args=values;};
  await request("damage","damageApply",{options:damageOptions});
  assert.equal(args[3],type==="martialArts"&&enabled?0:2);
  assert.equal(args[5],0.5);
 }
});

test("leg injuries block melee and ranged claims and invalidate an open defense without charging",async()=>{
 setup();actor.items.push({type:"criticalInjury",name:"Dismembered Leg"});
 assert.equal(offer(actor,false,game.combat).allowed,false);assert.equal(offer(actor,true,game.combat).allowed,false);
 message("injury");await assert.rejects(request("injury","claim"),/Cannot evade/);
 actor.items=[];const claim=await request("injury","claim");actor.items.push({type:"criticalInjury",name:"Dismembered Leg"});
 await assert.rejects(request("injury","commit",{nonce:claim.nonce,defense:defense()}),/conditions changed/);assert.equal(updates,0);await request("injury","release",{nonce:claim.nonce});
});


test("half armor uses native 50 percent without double halving or losing armor bypass",async()=>{
 for(const [original,half,expected] of [[0,true,50],[50,true,50],[50,false,0],[100,true,100]]) {
  setup();const msg=await rolled();msg.flags["pneuma-combattools"].exchange.damage.result.values.ignorePercent=original;
  const calls=[];actor._applyDamage=async(...args)=>calls.push(args);
  await request("damage","damageApply",{options:damageOptions,halfArmor:half});
  assert.equal(calls[0][5],expected);
 }
});


test("armor interaction off bypasses SP and ablation without changing stored roll",async()=>{
 setup();const msg=await rolled();const calls=[];actor._applyDamage=async(...args)=>calls.push(args);
 await request("damage","damageApply",{options:damageOptions,interactArmor:false,halfArmor:true});
 assert.equal(calls[0][3],0);assert.equal(calls[0][5],100);
 assert.equal(msg.flags["pneuma-combattools"].exchange.damage.result.values.ablation,2);
});

test("selected damage rejects a recipient removed before GM processing without changing HP",async()=>{
 setup();const msg=await rolled();let calls=0;actor._applyDamage=async()=>calls++;
 combats.get("combat").combatants=combats.get("combat").combatants.filter(p=>p.token.uuid!=="Token.selected");
 await assert.rejects(request("damage","damageApply",{application:"selected",targetUuid:"Token.selected",options:damageOptions}),/missing from the current combat/);
 assert.equal(calls,0);assert.equal(get(msg,"flags.pneuma-combattools.exchange.damage.status"),"rolled");
});


test("empty bow loads before native roll creation; cancelling the attack retains its arrow",async()=>{
 const {startCombatExchange}=await import('../dist/scripts/combat-resolution.js');setup();
 game.users.filter=()=>[{id:'gm',isGM:true,active:true}];game.user={isGM:false};game.tables={getName:()=>({getResultsForRoll:()=>[{description:'13'}]})};
 globalThis.canvas={grid:{measurePath:()=>({distance:5})}};const calls=[];
 const ammo={id:'arrow',name:'Arrows',type:'ammo',system:{variety:'arrow',amount:3}};
 const roll={luck:0,handleRollDialog:async()=>{calls.push('attack-dialog');return false;}};
 const bow={id:'bow',name:'Bow',system:{isRanged:true,weaponType:'bow',dvTable:'Bow',ammoVariety:['arrow'],magazine:{value:0,max:1}},
 getInstalledItems:()=>[ammo],installItems:async()=>true,uninstallItems:async()=>{},reload:async()=>{calls.push('reload');ammo.system.amount--;bow.system.magazine.value=1;},
 createRoll:()=>{calls.push('create-roll');assert.equal(bow.system.magazine.value,1);return roll;},hasAmmo:()=>bow.system.magazine.value>0,confirmRoll:async()=>{throw Error('Must not confirm canceled attack')}};
 actor.items=new Map([['bow',bow],['arrow',ammo]]);actor.items[Symbol.iterator]=actor.items.values.bind(actor.items);
 foundry.applications.api.DialogV2=class extends DialogV2Fixture {
   static async input(){calls.push("ammo-dialog");return {ammo:"arrow"};}
 };
 const token={actor,center:{x:0,y:0},document:{uuid:'Token.a',elevation:0}},target={actor,center:{x:5,y:0},document:{uuid:'Token.d',elevation:0}};
 await startCombatExchange(token,target,'bow','attack',{});
 assert.deepEqual(calls,['ammo-dialog','reload','create-roll','attack-dialog']);assert.equal(bow.system.magazine.value,1);assert.equal(ammo.system.amount,2);assert.equal(messages.size,0);
});


test('missed attacks require explicit GM approval before damage and keep the miss outcome',async()=>{
 setup();const msg=hit();get(msg,'flags.pneuma-combattools.exchange').hit=false;
 for(const action of ['damageClaim','damageApply','damageCommit'])await assert.rejects(request('damage',action,{user:'gm',nonce:'n',options:damageOptions}),/GM must allow/);
 await assert.rejects(request('damage','damageAllowMiss'),/Only a GM/);
 await request('damage','damageAllowMiss',{user:'gm'});
 assert.equal(get(msg,'flags.pneuma-combattools.exchange.hit'),false);
 assert.equal(get(msg,'flags.pneuma-combattools.exchange.damageAllowedOnMiss'),true);
 await request('damage','damageClaim',{nonce:'n'});
 assert.equal(get(msg,'flags.pneuma-combattools.exchange.damage.status'),'rolling');
});

test("ineligible ranged PCs and NPCs bypass prompts; eligible and melee retain choice",async()=>{
 const {skipUnavailableEvasion,exchangeContent}=await import('../dist/scripts/combat-resolution.js');
 for(const npc of [false,true]) {
  setup();game.settings.get=()=>"raw";actor.hasPlayerOwner=!npc;actor.system.stats.ref.value=7;
  const data=message('skip').flags['pneuma-combattools'].exchange;
  skipUnavailableEvasion(data,actor,combats.get('combat'));
  assert.equal(data.state,'resolved');assert.equal(data.hit,true);assert.match(exchangeContent(data),/Target cannot evade/);
  data.total=13;skipUnavailableEvasion(data,actor,combats.get('combat'));assert.equal(data.hit,false);
 }
 for(const ranged of [true,false]) {
  setup();game.settings.get=()=>"raw";
  const data=message('eligible').flags['pneuma-combattools'].exchange;data.ranged=ranged;
  if(!ranged)actor.system.stats.ref.value=7;
  skipUnavailableEvasion(data,actor,combats.get('combat'));assert.equal(data.state,'waiting');
 }
});
test("GM override reopens ineligible attack and permits owner evasion; damage blocks reopening",async()=>{
 setup();game.settings.get=()=>"raw";actor.system.stats.ref.value=7;
 const msg=message('override'),data=msg.flags['pneuma-combattools'].exchange;
 Object.assign(data,{state:'resolved',cannotEvade:'Requires REF 8+',hit:true});
 await assert.rejects(request('override','overrideEvasion'),/Only a GM/);
 const gm=()=>serialized({id:'gm-request',user:'gm',message:'override',action:'overrideEvasion'});
 data.damage={status:'rolling'};await assert.rejects(gm(),/before damage/);delete data.damage;
 await gm();assert.equal(msg.flags['pneuma-combattools'].exchange.state,'waiting');
 const claim=await request('override','claim');assert.equal(claim.offer.allowed,true);assert.equal(claim.offer.cost,0);
 await request('override','commit',{nonce:claim.nonce,defense:{...defense(),fee:0,bonus:0}});
 const result=msg.flags['pneuma-combattools'].exchange;
 assert.equal(result.state,'resolved');assert.equal(result.hit,false);assert.equal(result.attackRevealed,true);
 assert.equal(actor.system.stats.luck.value,5);
 await assert.rejects(gm(),/before damage/);
});

test("Shift-click skips native evasion and GM attack dialogs while retaining costs and smoke modifiers",async()=>{
 const {attackDialog,smokeAttackDialog}=await import('../dist/scripts/native-combat.js');
 setup();game.user={isGM:true};const events=[];
 const roll={mods:[],addMod(mods){this.mods.push(...mods);},handleRollDialog:async event=>{events.push(event);return true;}};
 await evasionDialog(roll,actor,{},-4,2,true);
 assert.equal(events.at(-1).ctrlKey,true);assert.notEqual(events.at(-1).type,'click');assert.equal(roll.mods[0].value,-4);
 const result=await attackDialog(roll,actor,{}, {type:'click',shiftKey:true});assert.equal(result.confirmed,true);assert.equal(result.unaware,false);assert.equal(events.at(-1).ctrlKey,true);
 await smokeAttackDialog(roll,actor,{}, {shiftKey:true},true);assert.equal(events.at(-1).ctrlKey,true);assert.equal(roll.mods.at(-1).value,-4);
 await evasionDialog(roll,actor,{},0,0);assert.equal(events.at(-1).ctrlKey,false);
 await assert.rejects(attackDialog(roll,actor,{}, {shiftKey:true},true),/Choose improvised damage/);assert.equal(events.at(-1).ctrlKey,false);
});

test('Anyone Can Dodge Bullets grants a shared free allowance without actor prerequisites',()=>{
 const low={ref:2,coprocessor:false,solo:false,luck:0};
 const config={...rules('noAdditional'),anyone:q(true,true)};
 assert.equal(evasionOffer(true,'custom',rules(),low,0,true).allowed,false);
 assert.equal(evasionOffer(true,'custom',config,low,0,true).free,1);
 assert.equal(evasionOffer(true,'custom',config,low,1,true).allowed,false);
 assert.equal(evasionOffer(true,'custom',{...config,rule:'cumulative'},low,1,true).penalty,-1);
 assert.equal(evasionOffer(true,'custom',config,low,0,false).allowed,false);
 assert.equal(evasionOffer(true,'raw',config,low,0,true).allowed,false);
 assert.equal(evasionOffer(true,'none',config,low,0,true).allowed,false);
 assert.equal(evasionOffer(true,'custom',{...config,anyone:q(false,true)},low,0,true).allowed,false);
 const withRef={...config,reflex:q(true,true)};
 assert.equal(evasionOffer(true,'custom',withRef,facts,0,true).free,1);
 assert.equal(evasionOffer(true,'custom',{...withRef,reflex:q(true,true,true)},facts,0,true).free,2);
});

test('autofire result bar displays capped damage multiplier against DV or evasion and zero on misses',async()=>{
 const {exchangeContent,autofireResultMultiplier}=await import('../dist/scripts/combat-resolution.js');setup();
 const data=message('autofire-result').flags['pneuma-combattools'].exchange;Object.assign(data,{state:'resolved',attackMode:'autofire',hit:true,total:22,dv:13,autofireMaximum:4});
 assert.equal(autofireResultMultiplier(data),4);assert.match(exchangeContent(data),/pneuma-autofire-multiplier">Autofire ×4/);
 data.defense={total:20,html:'',fee:0};assert.equal(autofireResultMultiplier(data),2);assert.match(exchangeContent(data),/Autofire ×2/);
 data.hit=false;assert.equal(autofireResultMultiplier(data),0);assert.match(exchangeContent(data),/Autofire ×0/);
 data.attackMode='attack';assert.doesNotMatch(exchangeContent(data),/pneuma-autofire-multiplier/);
});

test("Always Ablate choice retains native ablation, SP and original roll",async()=>{
 for(const ablateArmor of [false,true,undefined]){setup();const msg=await rolled();let args;actor._applyDamage=async(...values)=>{args=values;};await request("damage","damageApply",{options:damageOptions,ablateArmor});assert.equal(args[3],2);assert.equal(args[8].pneumaAlwaysAblate,ablateArmor);assert.equal(args[5],0.5);assert.equal(msg.flags["pneuma-combattools"].exchange.damage.result.values.ablation,2);}
});

test("GM resets only current unapplied damage and reopens the player roll",async()=>{
  setup();await rolled();
  await assert.rejects(request("damage","damageReset",{nonce:"n"}),/Only the GM/);
  await assert.rejects(request("damage","damageReset",{user:"gm",nonce:"old"}),/Only the GM/);
  await request("damage","damageReset",{user:"gm",nonce:"n"});
  await request("damage","damageClaim",{nonce:"next"});
  await request("damage","damageCommit",{nonce:"next",damage:damageResult()});
  actor._applyDamage=async()=>{};
  await request("damage","damageApply",{options:damageOptions});
  await assert.rejects(request("damage","damageReset",{user:"gm",nonce:"next"}),/Only the GM/);
});
test("close-combat armor settings apply at damage roll and application",async()=>{
  for(const [type,half,ablate] of [["martialArts",false,true],["mediumMelee",false,false],["unarmed",true,false]]){
    setup();const msg=hit(),data=get(msg,"flags.pneuma-combattools.exchange");
    data.weaponType=type;
    const settings=game.settings.get;
    game.settings.get=(module,key)=>key==="closeArmor"?{martialArts:{half,ablate},melee:{half,ablate},brawling:{half,ablate}}:settings(module,key);
    await request("damage","damageClaim",{nonce:"n"});
    const result=damageResult();result.values.ignorePercent=type==="unarmed"?0:50;
    await request("damage","damageCommit",{nonce:"n",damage:result});
    let args;actor._applyDamage=async(...values)=>{args=values;};
    await request("damage","damageApply",{options:damageOptions});
    assert.equal(args[5],half?50:0);assert.equal(args[3],ablate?2:0);
  }
});
test("ineligible ranged target can wait for a manual response with skipping disabled",async()=>{
  setup();actor.system.stats.ref.value=5;game.settings.get=(_module,key)=>key==="skipIneligibleEvasion"?false:"raw";
  const data=message("skip-off").flags["pneuma-combattools"].exchange;
  const {skipUnavailableEvasion}=await import("../dist/scripts/combat-resolution.js");
  skipUnavailableEvasion(data,actor,game.combat);assert.equal(data.state,"waiting");
});

test("post-roll bonus edits replace the previous amount and lock at application",async()=>{
  setup();const msg=await rolled();
  const bonus=flatBonus=>request("damage","damageBonus",{nonce:"n",flatBonus});
  await assert.rejects(bonus(-1),/whole number/);
  await bonus(3);await bonus(4);
  const result=get(msg,"flags.pneuma-combattools.exchange.damage.result");
  assert.equal(result.values.total,22);assert.equal(result.flatBonus,4);
  let args;actor._applyDamage=async(...values)=>{args=values;};
  await request("damage","damageApply",{options:damageOptions});
  assert.deepEqual(args.slice(0,2),[26,5]);
  await assert.rejects(bonus(2),/unapplied roll/);
});

test("post-roll armor options control SP, ablation and blocked-hit ablation at application",async()=>{
 for(const [interact,ablate,always,expected] of [[true,false,true,0],[false,true,false,0],[true,true,true,2]]){
  setup();await rolled();let args;actor._applyDamage=async(...v)=>{args=v;};
  for(const [armorOption,enabled] of Object.entries({interact,ablate,always}))
    await request("damage","damageArmor",{nonce:"n",armorOption,enabled});
  await request("damage","damageApply",{options:damageOptions});
  assert.equal(args[3],expected);assert.equal(args[5],interact?0.5:100);
  assert.equal(args.at(-1).pneumaAlwaysAblate,always);
  await assert.rejects(request("damage","damageArmor",{nonce:"n",armorOption:"always",enabled:false}),/unapplied/);
 }
});

test("Halve Armor overrides the rolled default and preserves full bypass",async()=>{
 for(const [original,half,expected] of [[0,true,50],[50,false,0],[100,true,100]]){
  setup();hit();await request("damage","damageClaim",{nonce:"n"});
  const result=damageResult();result.values.ignorePercent=original;
  await request("damage","damageCommit",{nonce:"n",damage:result});
  await request("damage","damageArmor",{nonce:"n",armorOption:"half",enabled:half});
  let args;actor._applyDamage=async(...v)=>{args=v;};
  await request("damage","damageApply",{options:damageOptions});
  assert.equal(args[5],expected);
 }
});

test('v13 document results resolve by UUID and reroll an already-owned injury', async () => {
  const {drawCriticalInjury}=await import('../dist/scripts/critical-injury.js');
  const owned={documentUuid:'Compendium.fixture.Item.owned',name:'Table label'};
  const newInjury={documentUuid:'Item.new',name:'Another table label'};
  const rows=[owned,newInjury],draws=[...rows],resolved=[];
  foundry.utils.fromUuid=async uuid=>{resolved.push(uuid);return {type:'criticalInjury',name:uuid===owned.documentUuid?'Owned injury':'New injury'};};
  const table={results:{contents:rows},draw:async()=>({results:[draws.shift()]})};
  const lookup=()=>{throw Error('Document rows must resolve by UUID');};
  const {item}=await drawCriticalInjury(table,lookup,name=>name==='Owned injury','reroll');
  assert.equal(item.name,'New injury');assert.deepEqual(resolved,rows.map(row=>row.documentUuid));
});

for (const [rule, firstToFinish] of [["standard", "original"], ["improved", "retry"]]) {
  test(`Smart retry reveal marker follows its dice when ${firstToFinish} dice finish first (${rule})`, async () => {
    setup();
    const msg = message("smart-reveal-" + rule);
    const flags = msg.flags["pneuma-combattools"];
    Object.assign(flags.exchange, {
      smart: {rule, modifier: 10}, total: 12, dice: [JSON.stringify({attempt: "original"})],
      weaponId: "weapon", attackMode: "attack"
    });
    const writes = [];
    const update = msg.update.bind(msg);
    msg.update = async changes => { writes.push(structuredClone(changes)); return update(changes); };
    const animations = new Map();
    game.user = game.users.get("owner");
    game.dice3d = {showForRoll: roll => new Promise(resolve => animations.set(roll.attempt, resolve))};
    globalThis.Roll = {fromJSON: JSON.parse};
    globalThis.renderTemplate = async () => "<div>Retry</div>";
    globalThis.smartRollFactory = () => ({
      rollCard: "card", addMod() {}, wasCritical: () => false, render: async () => "dice",
      toJSON: () => ({attempt: "retry"}), roll: async () => {}, resultTotal: 16
    });
    const revealKey = "flags.pneuma-combattools.smartRetryRevealed";
    const exchangeKey = "flags.pneuma-combattools.exchange";
    async function finishAnimation(attempt) {
      assert.ok(animations.has(attempt), attempt + " dice started");
      animations.get(attempt)();
      await new Promise(setImmediate);
    }

    await request(msg.id, "decline");
    assert.equal(flags.exchange.hit, false);
    assert.equal(flags.smartRetryRevealed, undefined);
    await request(msg.id, "smartRetry");
    assert.equal(flags.smartRetryRevealed, false);
    assert.equal(writes.find(write => write[exchangeKey]?.smart?.used === true)[revealKey], false);
    if (rule === "standard") {
      assert.equal(flags.exchange.state, "waiting");
      assert.ok(!animations.has("retry"));
      await finishAnimation("original");
      assert.equal(flags.rollsRevealed, true);
      assert.equal(flags.smartRetryRevealed, false);
      await request(msg.id, "decline");
    }
    assert.equal(flags.exchange.state, "resolved");
    assert.equal(flags.exchange.hit, true);
    assert.equal(flags.smartRetryRevealed, false);
    await finishAnimation("retry");
    assert.equal(flags.smartRetryRevealed, true);
    assert.equal(writes.find(write => write[revealKey] === true)["flags.pneuma-combattools.rollsRevealed"], true);
    if (firstToFinish === "retry") await finishAnimation("original");
    await request(msg.id, "damageClaim", {nonce: "after-reveal"});
    assert.equal(flags.smartRetryRevealed, true);
    assert.deepEqual(writes.filter(write => Object.hasOwn(write, revealKey)).map(write => write[revealKey]), [false, true]);
  });
}

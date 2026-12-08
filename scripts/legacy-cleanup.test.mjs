import {mockUsers} from "./users-fixture.mjs";
import assert from "node:assert/strict";
import {test} from "node:test";
import {cleanLegacyWorld, obsoleteDamageCard} from "../dist/scripts/legacy-cleanup.js";

const M = "pneuma-combattools";
const scoped = data => ({flags:{[M]:data}});
globalThis.foundry = {utils:{getProperty:(obj,path)=>path.split(".").reduce((value,key)=>value?.[key],obj)}};
const content = '<div class="pneuma-damage-applied"><button data-action="reverseDamage"></button></div>';
function receiptDOM(dataset) {
  globalThis.DOMParser = class { parseFromString() { return {querySelectorAll:selector=>{
    assert.equal(selector,".pneuma-damage-applied");
    return [{dataset,querySelector:key=>key==='[data-action="reverseDamage"]'}];
  }}; }};
}

test("only CT damage cards with an unusable Undo receipt qualify",()=>{
  const card = {...scoped({exchange:{state:"resolved"}}),content};
  receiptDOM({damageActor:"Actor.a",damageInstance:"r"});
  assert.equal(obsoleteDamageCard(card),false);
  for (const dataset of [{},{damageActor:"Actor.a"},{damageInstance:"r"}]) {
    receiptDOM(dataset);
    assert.equal(obsoleteDamageCard(card),true);
  }
  for (const flags of [{},{manualRoll:{kind:"group"}},{exchange:{state:"applying"}},
    {aoe:{rows:[{damage:{status:"review"}}]}},{manualRoll:{kind:"damage",damage:{status:"applying"}}},
    {exchange:{state:"resolved"},damageReversals:{r:"reversing"}}])
    assert.equal(obsoleteDamageCard({...scoped(flags),content}),false);
});

test("primary GM deletes retired records, retries failures and completes once",async()=>{
  const gm={isGM:true,active:true,id:"a"}, other={...gm,id:"b"};
  let completed=false,attempts=0;
  const markers=new Map();
  const messages=new Set();
  messages.get=id=>[...messages].find(message=>message.id===id);
  const message=id=>({...scoped({exchange:{state:"resolved"}}),content,id,async delete(){
    if (id==="old" && attempts++===0) throw Error("write failed");
    messages.delete(this);
  }});
  const old=message("old"),pending=message("pending");
  messages.add(old);messages.add(pending);
  const actor={...scoped({evasionUsage:{lastPayment:"pending"},evasionPayment:"pending"}),uuid:"Actor.a",
    effects:[],unsetFlag:()=>assert.fail("pending payment was touched")};
  const settings=new Set();
  for(const key of [M+".eyeHUDMessage",M+".evasionHomebrew","another.eyeHUDMessage"])
    settings.add({key,async delete(){settings.delete(this);}});
  globalThis.game={user:other,users:mockUsers([gm,other]),actors:[actor],scenes:[],messages,
    settings:{storage:new Map([["world",settings]]),get:(_m,k)=>markers.get(k),set:async(_m,k,v)=>{markers.set(k,v);completed=!!markers.get("v13LegacyCleanupComplete");}}};
  receiptDOM({});
  await cleanLegacyWorld();assert.equal(settings.size,3);
  game.user=gm;
  await assert.rejects(cleanLegacyWorld(),/write failed/);
  assert.equal(completed,false);assert.equal(settings.size,1);
  await cleanLegacyWorld();assert.equal(completed,true);
  assert.deepEqual([...messages],[pending]);
  const later=message("later");messages.add(later);
  await cleanLegacyWorld();assert(messages.has(later));
});

test("worlds already cleaned reset evasion to RAW once and keep later GM choices",async()=>{
  const gm={id:"gm",isGM:true,active:true};
  const overrides=new Map();
  const add=(key,value)=>overrides.set(key,{key,value,async delete(){overrides.delete(key);}});
  const retired=["evasionReflex","evasionCoprocessor","evasionSolo","evasionAllowance","evasionLuckCost","evasionCumulativePenalty"];
  for(const key of retired)add(M+"."+key,true);
  add(M+".evasionEligibility","custom");add(M+".evasionHomebrew",{rule:"luckEach"});
  add("another.evasionHomebrew",{});add(M+".npcAutoEvasion",true);
  const markers=new Map([["v13LegacyCleanupComplete",true]]);
  globalThis.game={user:gm,users:mockUsers([gm]),settings:{
    storage:new Map([["world",{[Symbol.iterator]:()=>overrides.values()}]]),
    get:(_m,k)=>markers.get(k),set:async(_m,k,v)=>markers.set(k,v)}};
  await cleanLegacyWorld();
  assert.deepEqual([...overrides.keys()],["another.evasionHomebrew",M+".npcAutoEvasion"]);
  assert.equal(markers.get("v13EvasionResetComplete"),true);
  add(M+".evasionEligibility","custom");add(M+".evasionHomebrew",{rule:"flat"});
  await cleanLegacyWorld();
  assert.equal(overrides.get(M+".evasionEligibility").value,"custom");
  assert.equal(overrides.get(M+".evasionHomebrew").value.rule,"flat");
});

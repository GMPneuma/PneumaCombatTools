import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {test} from "node:test";
import {mockFoundry} from "./app-v2-fixture.mjs";
import {installMockLibWrapper} from "./lib-wrapper-fixture.mjs";
import {mockUsers} from "./users-fixture.mjs";

const moduleId="pneuma-combattools";
const gm={id:"gm",isGM:true,active:true};
const otherGM={id:"secondgm",isGM:true,active:true};
const player={id:"roller",isGM:false,active:true};
const gms=[gm.id,otherGM.id];
const getProperty=(object,path)=>path.split(".").reduce((value,key)=>value?.[key],object);
let nextId=0;
globalThis.foundry=mockFoundry({utils:{getProperty,randomID:()=>String(++nextId),deepClone:structuredClone}});
globalThis.Hooks={once(){},on(){}};
const {createInstantCard,handleInstant,newInstant}=await import("../dist/scripts/instant-effects.js");
const {registerSelfChatKey}=await import("../dist/scripts/self-chat-key.js");

test("SELF preserves GM-only area state and requests to the active GM in a mixed batch",async()=>{
  const hooks={},events={};
  installMockLibWrapper();
  globalThis.Hooks={once:(name,handler)=>hooks[name]=handler,on:(name,handler)=>hooks[name]=handler};
  globalThis.document={getElementById:()=>null,querySelector:()=>null,createElement:()=>({dataset:{},setAttribute(){}}),body:{append(){}},addEventListener(){}};
  globalThis.window={addEventListener:(name,handler)=>events[name]=handler};
  globalThis.game={user:otherGM,keybindings:{register(){},get:()=>[{key:"AltLeft"}]},settings:{get:()=>"roll"}};
  globalThis.CONFIG={ChatMessage:{documentClass:{createDocuments:(rows,options)=>({rows,options})}}};
  registerSelfChatKey();
  hooks.ready();
  events.keydown({code:"AltLeft",altKey:true});
  try {
    const supplement={content:'<section data-pneuma-self-user="roller"></section>',whisper:gms,blind:false,
      flags:{[moduleId]:{aoePrivate:{source:"area",state:{exchange:{rollMode:"roll"}}}}}};
    const request={content:'<section data-pneuma-self-user="secondgm"></section>',whisper:[gm.id],blind:false,
      flags:{[moduleId]:{aoePrivateRequest:{action:"commit",target:"hidden"}}}};
    const options={};
    const created=await CONFIG.ChatMessage.documentClass.createDocuments([supplement,request,{content:"ordinary"}],options);
    assert.equal(created.options,options);
    assert.deepEqual(created.rows[2].whisper,[otherGM.id]);
    for(const [index,original] of [supplement,request].entries()){
      assert.equal(created.rows[index],original);
      const doc={...original,whisper:[player.id],updateSource(update){Object.assign(this,update);}};
      hooks.preCreateChatMessage(doc,original,options,otherGM.id);
      assert.deepEqual(doc.whisper,original.whisper);
      assert.equal(doc.blind,false);
    }
  } finally {events.keyup({code:"AltLeft"});}
});

test("private poison damages its target without public exposure, and follow-ups stay on the GM message",async()=>{
  const events=[],created=[],attachments=[];
  const users=mockUsers(new Map([[gm.id,gm],[otherGM.id,otherGM],[player.id,player]]));
  const source={id:"supplement",whisper:gms,blind:false,flags:{[moduleId]:{aoePrivate:{source:"area",state:{exchange:{rollMode:"roll"}}}}},
    update:async data=>attachments.push(data)};
  const visible={id:"area",flags:{[moduleId]:{aoe:{exchange:{rollMode:"roll"}}}},whisper:[],blind:false};
  const gmMessage={id:"gmArea",author:gm,whisper:gms,blind:false,flags:{[moduleId]:{aoe:{rows:[{uuid:"hidden",gmOnly:true},{uuid:"shown"}]}}}};
  globalThis.game={users,user:gm,messages:new Map([[source.id,source],[visible.id,visible],[gmMessage.id,gmMessage]]),combats:new Map(),socket:{emit:(_key,event)=>events.push(event)}};
  globalThis.Hooks={callAll(){}};
  globalThis.canvas={scene:{id:"scene"}};
  globalThis.ChatMessage={getSpeaker:()=>({}),create:async row=>created.push(row)};
  const actor={uuid:"Actor.target",name:"Target",system:{derivedStats:{hp:{value:30}}},update:async data=>{actor.system.derivedStats.hp.value=data["system.derivedStats.hp.value"];}};
  globalThis.fromUuid=async uuid=>uuid===actor.uuid?actor:null;
  const encounter={combatId:null};
  for(const [message,targetToken,eventCount] of [[source,"hidden",0],[visible,"shown",1],[gmMessage,"hidden",1],[gmMessage,"shown",2]]){
    const effect={...newInstant("poison",actor.uuid,actor.name,encounter),state:"failed",sourceMessage:message.id,targetToken,damage:4};
    await handleInstant(effect,{action:"apply"},gm,async()=>{});
    assert.equal(effect.state,"applied");
    assert.equal(events.length,eventCount);
  }
  assert.equal(actor.system.derivedStats.hp.value,14);
  assert.equal(events[0].actor,actor.uuid);
  await createInstantCard(actor,"incendiary",source,encounter,undefined,"Scene.s.Token.private");
  const [card]=Object.values(attachments[0]);
  assert.equal(card.rollMode,"gmroll");
  assert.equal(card.effect.sourceMessage,source.id);
  assert.equal(card.effect.targetToken,"Scene.s.Token.private");
  assert.equal(created.length,0);
  await createInstantCard(actor,"incendiary",undefined,encounter);
  assert.equal(created.length,1);
  assert.deepEqual(created[0].whisper,[]);
  assert.equal(created[0].flags[moduleId].instant.rollMode,"roll");
});

test("damage treats the concealed supplement as area damage and only announces visible exposure",async()=>{
  // Replace only native damage rendering. Exercise the real receipt and follow-up decisions.
  const capture=registerHooks({resolve(name,context,next){
    if(name==="./damage-application.js"&&context.parentURL?.endsWith("/damage-flow.js"))
      return {shortCircuit:true,url:"data:text/javascript,export async function captureDamageApplication(actor,name,where,id,apply,cover,inspect){await apply(actor);inspect({rawDamageDealt:4,hpReduction:4});return ['receipt']}"};
    return next(name,context);
  }});
  let handleDamage;
  try {({handleDamage}=await import("../dist/scripts/damage-flow.js"));} finally {capture.deregister();}
  const exposures=[],attachments=[];
  const actor={name:"Target",uuid:"Actor.target",_applyDamage:async()=>{}};
  const token={name:actor.name,actor,uuid:"Scene.s.Token.private"};
  globalThis.fromUuid=async uuid=>uuid===token.uuid?token:null;
  globalThis.canvas={scene:{id:"s"}};
  globalThis.CONFIG={statusEffects:[]};
  globalThis.Hooks={callAll(){}};
  globalThis.game={user:gm,users:mockUsers(new Map([[gm.id,gm]])),combats:new Map(),i18n:{localize:text=>text},
    socket:{emit:(_key,event)=>exposures.push(event)}};
  const source=flags=>({id:"source",flags:{[moduleId]:flags},whisper:gms,blind:false,update:async data=>attachments.push(data)});
  async function apply(ammo,flags) {
    const damage={status:"rolled",user:gm.id,nonce:"n",statusEffects:[],result:{ammoType:ammo,values:{total:4,bonus:0,location:"body",ablation:1,ammo,ignorePercent:0,ignoreBelow:0,lethal:true}}};
    await handleDamage({action:"damageApply",statusEffects:[],options:{}},gm,{state:"resolved",hit:true,rollMode:"roll",attacker:token.uuid,defender:token.uuid,damage},
      async()=>{},source(flags));
    assert.equal(damage.status,"applied");
    assert.deepEqual(damage.applications,["receipt"]);
  }
  const privateArea={aoePrivate:{source:"area",state:{exchange:{rollMode:"roll"}}}};
  await apply("incendiary",privateArea);
  assert.equal(attachments.length,0,"area workflow creates the incendiary target row");
  await apply("incendiary",{exchange:{rollMode:"roll"}});
  assert.equal(attachments.length,1,"single-target damage still creates the fire follow-up");
  await apply("poison",privateArea);
  assert.equal(exposures.length,0);
  await apply("poison",{aoe:{rows:[{uuid:token.uuid,gmOnly:true}]}});
  assert.equal(exposures.length,0);
  await apply("poison",{aoe:{exchange:{rollMode:"roll"}}});
  assert.deepEqual(exposures.map(event=>event.actor),[actor.uuid]);
});

test("concealing a target preserves a legacy injury receipt across retries",async()=>{
  const {handleDamage}=await import("../dist/scripts/damage-flow.js");
  const target="Scene.s.Token.target",receipt="ChatMessage.original:"+target;
  const owner={id:"gm",isGM:true,active:true};
  const actor={items:[{flags:{[moduleId]:{injuryReceipt:receipt}}}],createEmbeddedDocuments:()=>assert.fail("duplicate injury")};
  globalThis.game={user:owner,messages:new Map([["original",{uuid:"ChatMessage.original"}]]),settings:{get:()=>true}};
  globalThis.fromUuid=async uuid=>uuid===target?{actor}:null;
  const privateMessage={uuid:"ChatMessage.supplement",whisper:[owner.id],flags:{[moduleId]:{aoePrivate:{source:"original"}}}};
  const injury={name:"Broken Arm",item:"Compendium.injury",target,dice:[]};
  const data={state:"resolved",hit:true,ranged:true,defender:target,damage:{result:{sixes:2},injuries:{[target.replaceAll(".","%2E")]:injury}}};
  const req={action:"damageInjury",targetUuid:target};
  await handleDamage(req,owner,data,async()=>{},privateMessage);
  assert.equal(injury.applied,true);
  assert.equal(actor.items.length,1);
});

test("historical attachments move by token, survive vetoed writes, and retain private progress on retry",async()=>{
  const {movePrivateAttachments}=await import("../dist/scripts/aoe/private-attachments.js");
  const actor="Actor.linked",hidden="Scene.s.Token.hidden",sibling="Scene.s.Token.visible";
  const effect=targetToken=>({rollMode:"roll",effect:{actor,targetToken,sourceMessage:"shared",state:"pending"}});
  const writes=[];
  let veto="private";
  function document(id,flags){
    return {id,flags:{[moduleId]:flags},async update(changes){
      writes.push(id);
      if(id===veto)return this;
      for(const [path,value] of Object.entries(changes)){
        const keys=path.split("."),leaf=keys.pop();
        const parent=keys.reduce((entry,key)=>entry[key]??={},this);
        if(leaf.startsWith("-="))delete parent[leaf.slice(2)];
        else parent[leaf]=structuredClone(value);
      }
      return this;
    }};
  }
  const shared=document("shared",{attachedEffects:{hidden:effect(hidden),sibling:effect(sibling),legacy:effect(undefined)},attachedEmp:{emp:{combat:"encounter",request:"emp"}}});
  const detail=document("private",{}),combat=document("encounter",{empRequests:{emp:{actor,message:"shared"}}});
  globalThis.game={combats:new Map([[combat.id,combat]])};
  const move=()=>movePrivateAttachments(shared,detail,[{uuid:hidden,actor}]);

  await assert.rejects(move(),/save effects to the private area card/);
  assert.deepEqual(writes.splice(0),["private"]);
  assert.deepEqual(Object.keys(shared.flags[moduleId].attachedEffects),["hidden","sibling","legacy"]);
  veto="shared";
  await assert.rejects(move(),/remove the effects from the original area card/);
  assert.deepEqual(writes.splice(0),["private","encounter","shared"]);
  const copies=detail.flags[moduleId].attachedEffects;
  assert.deepEqual(Object.keys(copies),["hidden","legacy"]);
  assert.equal(copies.hidden.effect.sourceMessage,detail.id);
  assert.equal(combat.flags[moduleId].empRequests.emp.message,detail.id);
  assert.ok(detail.flags[moduleId].attachedEmp.emp);

  copies.hidden.effect.state="applied";
  veto=undefined;
  await move();
  await move();
  assert.deepEqual(writes,["shared"]);
  assert.equal(copies.hidden.effect.state,"applied");
  assert.deepEqual(shared.flags[moduleId].attachedEffects,{sibling:effect(sibling)});
  assert.deepEqual(shared.flags[moduleId].attachedEmp,{});
});

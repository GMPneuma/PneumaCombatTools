import {mockUsers} from "./users-fixture.mjs";
import {mockFoundry} from "./app-v2-fixture.mjs";
import {installMockLibWrapper} from './lib-wrapper-fixture.mjs';
installMockLibWrapper();
import { overlaps } from "./aoe-geometry-fixture.mjs";
globalThis.CSS={escape:String};
import assert from "node:assert/strict";
import {test} from "node:test";
import {registerHooks} from "node:module";
globalThis.FormApplication=class {}; globalThis.Hooks={once(){},on(){}};
registerHooks({resolve(specifier,context,next){
 if(specifier==="/systems/cyberpunk-red-core/modules/rolls/cpr-rolls.js")return {shortCircuit:true,url:'data:text/javascript,export const CPRRoll={create:(...args)=>globalThis.SmartRoll.create(...args)}'};
 if(specifier==="./placement.js"&&context.parentURL?.endsWith("/aoe/workflow.js"))return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent('export const templateData=area=>({t:area.shape,x:area.origin.x,y:area.origin.y}); export const areaCoverage=area=>box=>globalThis.testCoverage(area,box) && !globalThis.CONFIG.Canvas.polygonBackends.move.testCollision(area.origin,{x:box.x+1,y:box.y+1},{type:"move",mode:"any"}); export const coveredTokenDocuments=(scene,cells)=>globalThis.testCoveredTokenDocuments(scene,cells); export const areaGridPositions=()=>[]; export const areaCells=area=>globalThis.testAreaCells?.(area)??[]; export const clippedPoints=()=>[]; export const placeArea=async(make,p)=>globalThis.previewCancel?null:make(p);')};
 if(specifier==="/systems/cyberpunk-red-core/modules/extern/cpr-dice-handler.js")return {shortCircuit:true,url:"data:text/javascript,export default {handle3dDice:async(roll,mode)=>{globalThis.diceShown.push({roll,mode})}}"};
 if(specifier==="./damage-application.js"&&context.parentURL?.endsWith("/damage-flow.js"))return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent('export async function captureDamageApplication(actor,n,l,id,apply){globalThis.testCoverUp=arguments[5];await apply(actor);arguments[6]?.({rawDamageDealt:globalThis.testPenetrated?5:0,hpReduction:globalThis.testPenetrated?5:0});return ["<div>applied</div>"]}')};
 return next(specifier,context);
}});
const {evadeAllowed,winsAreaDefense}=await import("../dist/scripts/aoe/geometry.js");
globalThis.testCoverage=(area,box)=>area.shape==="circle"?Math.max(Math.abs(box.x+box.width/2-area.origin.x),Math.abs(box.y+box.height/2-area.origin.y))<=area.length:overlaps(area,box);
const {areaKind}=await import("../dist/scripts/aoe/weapon.js");
const {defaults,normalizeArea}=await import("../dist/scripts/aoe/settings.js");
const {startAreaAttack,handleAreaRequest,areaContent,pixelsPerUnit,makeArea}=await import("../dist/scripts/aoe/workflow.js");
const M="pneuma-combattools",get=(o,p)=>p.split(".").reduce((v,k)=>v?.[k],o);
const collection=rows=>Object.assign(rows,{get(id){return this.find(r=>r.id===id)},has(id){return !!this.get(id)}});
function fixture(kind="explosive",total=20){
 let serial=0;const messages=[],docs=new Map(),calls=[];
 globalThis.previewCancel=false;globalThis.diceShown=[];globalThis.Roll={fromJSON:JSON.parse,parse:formula=>[formula]};
 globalThis.foundry=mockFoundry({utils:{getProperty:get,deepClone:structuredClone,randomID:()=>String(++serial)}});
 globalThis.ui={notifications:{info(){},warn(){},error(){}}};
 const users=collection([{id:"gm",isGM:true,active:true},{id:"att",isGM:false,active:true},{id:"def",isGM:false,active:true},{id:"stranger",isGM:false,active:true}]);
 globalThis.game={dice3d:{async showForRoll(roll,user,sync,whisper){diceShown.push({roll,whisper});}},i18n:{localize:key=>key},user:users[0],users:mockUsers(users),messages:collection(messages),modules:new Map([["pneuma-combattools",{}]]),settings:{get:(_m,k)=>k==="areaSettings"?defaults:k==="rollMode"?"roll":false},tables:{getName:()=>({getResultsForRoll:()=>[{description:"13"}]})}};
 const mkActor=(id,owner)=>({id,uuid:"Actor."+id,type:"character",items:collection([]),effects:[],async createEmbeddedDocuments(_type,rows){this.effects.push(...rows.map(r=>({...r,statuses:new Set(r.statuses)})));},system:{stats:{ref:{value:8},luck:{value:5}}},testUserPermission:u=>u.id===owner,update:async()=>{},_applyDamage:async()=>{calls.push("apply:"+id)}});
 const a=mkActor("a","att"),b=mkActor("b","def"),c=mkActor("c","def");for(const actor of [a,b,c])docs.set(actor.uuid,actor);
 const token=(id,actor,x)=>{const document={id,_source:{x,y:0},getCenterPoint:p=>({x:p.x+50,y:p.y+50}),uuid:"Scene.s.Token."+id,actor,name:id,texture:{src:"icon.png"},parent:{id:"s"}};docs.set(document.uuid,document);const token={id,document,actor,name:id,x,y:0,w:100,h:100,center:{x:x+50,y:50},checkCollision:()=>false};document.object=token;document.update=async change=>{document._source={x:change.x,y:change.y};token.x=change.x;token.y=change.y;token.center={x:change.x+50,y:change.y+50};Object.assign(document,change);document.flags??={};document.flags[M]??={};if(change["flags."+M+".aoeEscape"])document.flags[M].aoeEscape=change["flags."+M+".aoeEscape"];};return token;};
 const source=token("a",a,0),target=token("b",b,400),third=token("c",c,500),outside=token("o",c,1000);
 const templates=collection([]);
 const scene={id:"s",grid:{size:100,distance:2,units:"m"},templates,async deleteEmbeddedDocuments(_type,ids){for(const id of ids){const index=templates.findIndex(t=>t.id===id);if(index>=0)templates.splice(index,1);}},async createEmbeddedDocuments(_type,rows){const t={...rows[0],id:"template"+(++serial),update:async data=>Object.assign(t,data)};templates.push(t);return [t]}};
 game.scenes=collection([scene]);
 globalThis.canvas={scene,dimensions:{width:2000,height:1000},tokens:{placeables:[source,target,third,outside]},
 grid:{getCenterPoint:p=>({x:Math.floor(p.x/100)*100+50,y:Math.floor(p.y/100)*100+50}),measurePath:([a,b])=>({distance:Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y))/50})}};
 globalThis.CONFIG={Canvas:{polygonBackends:{move:{testCollision:()=>null},sight:{testCollision:()=>false}}}};
 globalThis.fromUuid=async uuid=>docs.get(uuid);
 globalThis.renderTemplate=async(_p,roll)=>'<div class="rollcard">native '+roll.resultTotal+'</div>';
 globalThis.ChatMessage={getSpeaker:()=>({}),applyRollMode:()=>{},create:async data=>{const message={...data,id:"message"+(++serial),author:game.user,async update(change){if(change.content)this.content=change.content;if(change["flags."+M+".aoe"]){const previous=this.flags[M].aoe;const next=structuredClone(change["flags."+M+".aoe"]);if(previous?.exchange.damage&&!Object.hasOwn(next.exchange,"damage"))next.exchange.damage=previous.exchange.damage;this.flags[M].aoe=next;}if(Object.hasOwn(change,"flags."+M+".aoe.exchange.-=damage"))delete this.flags[M].aoe.exchange.damage;}};messages.push(message);return message;}};
 globalThis.DOMParser=class{parseFromString(html){return {querySelectorAll:()=>[],querySelector:()=>null,body:{innerHTML:html}}}};
 const weapon={id:"w",type:"weapon",name:"Weapon",system:{isRanged:true,weaponType:kind==="shell"?"shotgun":kind==="suppression"?"assaultRifle":"rocketLauncher",magazine:{value:20},dvTable:"DV Rocket Launcher",fireModes:{suppressiveFire:true}},
 _getLoadedAmmoProp:p=>p==="variety"?(kind==="shell"?"shotgunShell":"rocket"):p==="type"?"basic":undefined,
 createRoll(mode){calls.push(mode);return {render:async()=>"<div>dice</div>",dice:[],mods:[],total,toJSON:()=>({total}),formula:mode==="damage"?"8d6":"1d10",luck:0,resultTotal:total,rollCard:"native",wasCritical:()=>false,handleRollDialog:async()=>true,async roll(){calls.push("roll");}};},
 hasAmmo(roll){return this.system.magazine.value>=(kind==="suppression"?10:1)},
 async confirmRoll(roll){this.system.magazine.value-=kind==="suppression"?10:1;calls.push("consume");return roll}};
 a.items.push(weapon);
 return {a,b,c,source,target,third,outside,weapon,messages,calls,docs,scene,users,
 data:()=>messages[0].flags[M].aoe,request:(action,extra={})=>handleAreaRequest({aoeType:"request",id:"r"+(++serial),message:messages[0].id,user:"def",action,target:target.document.uuid,...extra})};
}
test("area classification uses loaded shell variety, never names or shotgun slugs",()=>{
 const f=fixture("shell");assert.equal(areaKind(f.weapon,"attack"),"shell");assert.equal(areaKind(f.weapon,"aimed"),undefined);
 f.weapon._getLoadedAmmoProp=()=>"shotgunSlug";assert.equal(areaKind(f.weapon,"attack"),undefined);
 assert.equal(areaKind({type:"ammo",system:{variety:"grenade"}},"attack"),"explosive");
 assert.equal(areaKind({type:"weapon",system:{isRanged:true,weaponType:"heavyPistol"}},"suppressive"),undefined);
});
test("square footprints, rotation and partial overlaps exclude touching edges",()=>{
 const area={shape:"square",origin:{x:0,y:0},direction:0,length:500,width:500};
 assert.equal(overlaps(area,{x:249,y:0,width:100,height:100}),true);
 assert.equal(overlaps(area,{x:250,y:0,width:100,height:100}),false);
 assert.equal(overlaps({...area,direction:Math.PI/4},{x:300,y:-20,width:20,height:40}),true);
 assert.equal(overlaps({...area,direction:Math.PI/4},{x:300,y:300,width:20,height:20}),false);
});
test("RAW defaults and homebrew validation keep Cover Up disabled",()=>{
 assert.equal(defaults.coverUp,false);assert.equal(defaults.shellSize,6);assert.equal(defaults.blastSize,10);
 assert.equal(evadeAllowed(7,"raw"),false);assert.equal(evadeAllowed(8,"raw"),true);
 assert.equal(evadeAllowed(1,"everyone"),true);assert.equal(evadeAllowed(12,"none"),false);
 assert.equal(winsAreaDefense(15,15),false);assert.equal(winsAreaDefense(15,15,true),true);
 assert.equal(normalizeArea({shellSize:NaN,suppressionWidth:0}).shellSize,6);
 assert.equal(normalizeArea({suppressionWidth:0}).suppressionWidth,1);
});
test("scene scale controls blast size and feet convert to m",()=>{
 fixture();assert.equal(pixelsPerUnit(),50);canvas.scene.grid.distance=1;assert.equal(pixelsPerUnit(),100);
 canvas.scene.grid.units="ft";canvas.scene.grid.distance=5;assert.ok(Math.abs(pixelsPerUnit()-100/1.524)<0.001);
});
test("blast collects footprints, excludes fully wall-blocked tokens, and rolls once",async()=>{
 const f=fixture();CONFIG.Canvas.polygonBackends.move.testCollision=(_a,b,options)=>options.mode==="any"&&b.x>500;
 await startAreaAttack(f.source,f.target,"w","attack");
 assert.equal(f.data().area.width,500);assert.equal(f.data().rows.length,1);assert.equal(f.data().rows[0].name,"b");
 assert.equal(f.calls.filter(x=>x==="roll").length,1);assert.equal(f.weapon.system.magazine.value,19);
 assert.doesNotMatch(f.messages[0].content,/native 20/);assert.doesNotMatch(f.messages[0].content,/data-aoe-action="other"/);
});
test("cancelled placement spends no ammo and produces no roll or card",async()=>{
 const f=fixture();globalThis.previewCancel=true;await startAreaAttack(f.source,f.target,"w","attack");
 assert.equal(f.messages.length,0);assert.equal(f.weapon.system.magazine.value,20);assert.deepEqual(f.calls,[]);
});
test("suppression uses native suppressive mode and requires ten bullets",async()=>{
 const f=fixture("suppression");f.weapon.system.magazine.value=9;
 await assert.rejects(startAreaAttack(f.source,f.target,"w","suppressive"),/Not enough ammunition/);assert.equal(f.messages.length,0);
 f.weapon.system.magazine.value=10;await startAreaAttack(f.source,f.target,"w","suppressive");
 assert.equal(f.weapon.system.magazine.value,0);assert.equal(f.calls.filter(x=>x==="suppressive").length,2);
 assert.equal(f.data().area.width,300);assert.doesNotMatch(f.messages[0].content,/data-aoe-action="decline"/);
});
test("missed blast waits for GM placement and rejects scatter outside the intended square",async()=>{
 const f=fixture("explosive",13);await startAreaAttack(f.source,f.target,"w","attack");
 assert.equal(f.data().phase,"scatter");assert.equal(f.data().rows.length,0);
 assert.match(f.messages[0].content,/GM place new/);assert.match(f.messages[0].content,/True random/);assert.match(f.messages[0].content,/Near\/far scatter/);
 await assert.rejects(f.request("scatter",{area:f.data().area}),/Only the GM/);
 await assert.rejects(f.request("scatter",{user:"gm",area:{...f.data().area,origin:{x:1000,y:1000}}}),/inside/);
 await f.request("scatter",{user:"gm",area:{...f.data().area,origin:{x:550,y:50}}});
 assert.equal(f.data().phase,"responses");assert.equal(f.scene.templates.length,2);assert.notEqual(f.scene.templates[0].fillColor,"#737980");assert.ok(f.data().rows.length>0);
});
test("random placement waits for the GM and resolves a missed blast only once",async()=>{
 const f=fixture("explosive",13);
 await startAreaAttack(f.source,f.target,"w","attack");
 const aim=f.data().intended;
 await assert.rejects(f.request("scatterRandom"),/Only the GM/);
 await assert.rejects(f.request("scatterAny"),/Only the GM/);
 globalThis.CONST={...globalThis.CONST,GRID_TYPES:{GRIDLESS:0}};
 canvas.grid.type=1;
 canvas.grid.getOffset=({x,y})=>({i:Math.floor(y/100),j:Math.floor(x/100)});
 canvas.grid.getAdjacentOffsets=({i,j})=>[{i,j:j+1},{i,j:j-1}];
 canvas.grid.getCenterPoint=({i,j})=>({x:100*j+50,y:100*i+50});
 canvas.dimensions.sceneRect={contains:()=>true};
 await f.request("scatterRandom",{user:"gm"});
 assert.equal(f.data().phase,"responses");
 assert.equal(Math.abs(f.data().area.origin.x-aim.x),100);
 await assert.rejects(f.request("scatterRandom",{user:"gm"}),/Only the GM/);
});
test("target response reservations reject competing users and explosive ties hit",async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");
 await assert.rejects(f.request("claim",{user:"stranger",nonce:"x"}),/owner/);
 await f.request("claim",{nonce:"one"});await assert.rejects(f.request("claim",{nonce:"two"}),/unavailable/);
 await f.request("commit",{nonce:"one",total:20,html:"defense"});assert.equal(f.data().rows[0].state,"hit");
 await f.request("commit",{nonce:"one",total:20,html:"defense"});assert.equal(f.data().rows[0].total,20,'Lost acknowledgement retries the same result');
 await assert.rejects(f.request("commit",{nonce:"one",total:30,html:"again"}),/expired/);
});
test("Cover Up becomes Prone without moving and cannot be used while disabled",async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");
 await assert.rejects(f.request("other"),/unavailable/);
 game.settings.get=(_m,k)=>k==="areaSettings"?{...defaults,coverUp:true}:false;f.data().settings.coverUp=true;assert.match(areaContent(f.data()),/Cover Up/);
 await f.request("other");assert.equal(f.data().rows[0].state,"hit");assert.equal(f.data().rows[0].coverUp,true);assert.equal(f.b.effects.length,1);assert.equal(f.target.x,400);
 await assert.rejects(f.request("other"),/unavailable/);assert.equal(f.b.effects.length,1);
});
test("GM can include a wall-excluded token and override a disputed miss",async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");
 await f.request("add",{user:"gm",target:f.outside.document.uuid});assert.equal(f.data().rows.length,3);
 await f.request("exclude",{user:"gm"});assert.equal(f.data().rows[0].state,"miss");
 await f.request("forcehit",{user:"gm"});assert.equal(f.data().rows[0].state,"hit");
});
test("shells use one fixed DV and shared 3d6, while suppression ties resist",async()=>{
 const f=fixture("shell",13);f.target.x=200;f.target.center.x=250;
 await startAreaAttack(f.source,f.target,"w","attack");assert.equal(f.data().exchange.damageFormula,"3d6");assert.equal(f.data().rows[0].state,"miss");
 const s=fixture("suppression",20);await startAreaAttack(s.source,s.target,"w","suppressive");
 await s.request("claim",{nonce:"s"});await s.request("commit",{nonce:"s",total:20,html:"Concentration"});
 assert.equal(s.data().rows[0].state,"miss");
});
test("one shared damage roll is reused per target and each application is idempotent",async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");await f.request("decline");
 await f.request("damage",{target:undefined,user:"att",damageRequest:{action:"damageClaim",nonce:"damage"}});
 await assert.rejects(f.request("damage",{target:undefined,user:"att",damageRequest:{action:"damageClaim",nonce:"duplicate"}}),/already/);
 const result={html:"<div>damage</div>",sixes:0,values:{total:24,bonus:0,location:"body",ablation:1,ammo:"basic",ignorePercent:0,ignoreBelow:0,lethal:true}};
 await f.request("damage",{target:undefined,user:"att",damageRequest:{action:"damageCommit",nonce:"damage",damage:result}});
 const request={action:"damageApply",targetUuid:f.target.document.uuid,application:"recorded",applicationId:"apply1",options:{useShield:true,damageReductionRole:true,damageReductionAE:true,brainDamageReduction:true}};
 await f.request("exclude",{user:"gm",target:f.third.document.uuid});
 await f.request("damage",{target:undefined,user:"att",damageRequest:{action:"damageStatuses",statusEffects:[]}});
 await f.request("damage",{damageRequest:request});await f.request("damage",{damageRequest:request});
 await assert.rejects(f.request("damage",{target:undefined,user:"att",damageRequest:{action:"damageStatuses",statusEffects:[]}}),/locked/);
 assert.equal(f.data().areaHidden,true);assert.equal(f.scene.templates[0].hidden,true);
 assert.equal(f.calls.filter(x=>x==="apply:b").length,1);assert.equal(f.data().rows[0].damage.recordedApplied,true);
 assert.equal(f.data().exchange.damage.result.values.total,24);
});


test("native asynchronous magazine writes finish before confirm returns",async()=>{
 const {confirmAreaRoll}=await import("../dist/scripts/aoe/weapon.js");
 const log=[];const roll={};
 const item={dischargeItem(){return new Promise(resolve=>setTimeout(()=>{log.push("write");resolve()},5))},confirmRoll(r){this.dischargeItem(r);log.push("confirm");return r}};
 assert.equal(await confirmAreaRoll(item,roll),roll);assert.deepEqual(log,["confirm","write"]);
 item.dischargeItem=()=>Promise.reject(Error("write failed"));
 await assert.rejects(confirmAreaRoll(item,roll),/write failed/);
});
test("thrown grenade uses a native Athletics weapon and consumes exactly one inventory unit",async()=>{
 const f=fixture();f.weapon.type="ammo";f.weapon.system.variety="grenade";f.weapon.system.type="basic";f.weapon.system.amount=2;
 f.weapon.update=async data=>{f.weapon.system.amount=data["system.amount"];};
 game.packs=new Map([["cyberpunk-red-core.core_weapons",{getIndex:async()=>[{_id:"29p2bEfPcAWHpsTY",name:"Thrown Weapon"}],getDocument:async()=>({toObject:()=>({name:"Thrown Weapon",type:"weapon",system:{}})})}]]);
 let transient;
 CONFIG.Item={documentClass:class{constructor(data,{parent}){Object.assign(this,data);this.actor=parent;this.createRoll=f.weapon.createRoll;transient=this;}}};
 await startAreaAttack(f.source,f.target,"w","attack");
 assert.equal(transient.system.weaponSkill,"Athletics");assert.equal(transient.system.dvTable,"DV Grenade Launcher");
 assert.equal(f.weapon.system.amount,1);assert.equal(f.calls.filter(x=>x==="consume").length,0);
 assert.equal(f.data().exchange.criticalMethod,"Grenade");assert.equal(f.data().exchange.thrownSource.system.damage,"6d6");
});
test("linked launcher uses the runner for the attack and the device for damage and ammo",async()=>{
 const f=fixture();const create=f.weapon.createRoll;
 f.weapon.createRoll=function(mode,actor){assert.equal(actor,mode==="attack"?f.b:f.a);return create.call(this,mode);};
 game.modules.set("pneuma-nettools",{active:true,api:{async getDeviceAttack(token){
  assert.equal(token,f.source.document);
  return {actor:f.b,operatorTokenUuid:f.target.document.uuid,
   async commit(){assert.equal(f.weapon.system.magazine.value,20);f.calls.push("NET Action");}};
 }}});
 await startAreaAttack(f.source,f.target,"w","attack");
 assert.equal(f.weapon.system.magazine.value,19);
 assert.ok(f.calls.indexOf("NET Action") < f.calls.indexOf("consume"));
});
test("a physically countered launcher uses its own stats and reports the operator",async()=>{
 const f=fixture(),create=f.weapon.createRoll;
 f.weapon.createRoll=function(mode,actor){assert.equal(actor,f.a);return create.call(this,mode);};
 game.modules.set("pneuma-scenetools",{active:true,api:{hazardCounter:{
  getDeviceAttack(token){
   assert.equal(token,f.source.document);
   return {operatorName:"Tech",async commit(){f.calls.push("hazard action");}};
  }
 }}});
 await startAreaAttack(f.source,f.target,"w","attack");
 assert.equal(f.data().exchange.operatorName,"Tech");
 assert.equal(f.weapon.system.magazine.value,19);
 assert.ok(f.calls.indexOf("hazard action") < f.calls.indexOf("consume"));
});
test("cancelling native attack confirmation spends nothing",async()=>{
 const f=fixture();const create=f.weapon.createRoll;
 f.weapon.createRoll=function(mode){return {...create.call(this,mode),handleRollDialog:async()=>false}};
 await startAreaAttack(f.source,f.target,"w","attack");assert.equal(f.weapon.system.magazine.value,20);assert.equal(f.messages.length,0);
});
test("RAW suppressive mode delegates a circle to area coverage",async()=>{
 const f=fixture("suppression");game.settings.get=(_m,k)=>k==="areaSettings"?{...defaults,suppressionShape:"raw"}:k==="rollMode"?"roll":false;
 f.third.x=1200;f.third.y=1200;f.third.center={x:1250,y:1250};
 await startAreaAttack(f.source,f.target,"w","suppressive");
 assert.ok(f.data().rows.some(r=>r.uuid===f.third.document.uuid));
});

test("only the GM can hide and reveal the shared area, without owning a token",async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");
 f.docs.delete(f.source.document.uuid);
 await assert.rejects(f.request("show",{user:"stranger",hidden:true}),/Only the GM/);
 await f.request("show",{user:"gm",hidden:true});
 assert.equal(f.scene.templates[0].hidden,true);assert.match(f.messages[0].content,/Show attack area/);
 await f.request("show",{user:"gm",hidden:false});
 assert.equal(f.scene.templates[0].hidden,false);assert.match(f.messages[0].content,/Hide attack area/);
});
test("auto-hide waits for damage and manual reveal persists after completion",async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");
 await f.request("show",{user:"gm",hidden:false});await f.request("decline");
 await f.request("exclude",{user:"gm",target:f.third.document.uuid});
 assert.equal(f.scene.templates[0].hidden,false);
 f.data().rows[0].damage={status:"review",recordedApplied:false};
 await f.request("show",{user:"gm",hidden:false});assert.equal(f.data().resolutionComplete,false);
 await f.request("damage",{user:"gm",damageRequest:{action:"damageResolved"}});
 assert.equal(f.data().resolutionComplete,true);assert.equal(f.scene.templates[0].hidden,true);
 await f.request("show",{user:"gm",hidden:false});assert.equal(f.scene.templates[0].hidden,false);
 await f.request("show",{user:"gm",hidden:false});assert.equal(f.scene.templates[0].hidden,false);
 await f.request("add",{user:"gm",target:f.outside.document.uuid});assert.equal(f.data().resolutionComplete,false);
 await f.request("exclude",{user:"gm",target:f.outside.document.uuid});assert.equal(f.scene.templates[0].hidden,true);
});
test("special effects and blast escape remain pending until resolved",async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");f.data().special=true;
 await f.request("decline");await f.request("claim",{target:f.third.document.uuid,nonce:"evade"});
 await f.request("commit",{target:f.third.document.uuid,nonce:"evade",total:30,html:"evaded"});
 await assert.rejects(f.request("effectsResolved"),/GM/);
 await f.request("effectsResolved",{user:"gm"});assert.equal(f.data().resolutionComplete,false);
 await f.request("move",{target:f.third.document.uuid,point:{x:1050,y:50}});assert.equal(f.data().areaHidden,true);
});
test("suppression auto-hides after every concentration result without damage",async()=>{
 const f=fixture("suppression");await startAreaAttack(f.source,f.target,"w","suppressive");
 for(const row of [...f.data().rows]){
  await f.request("claim",{target:row.uuid,nonce:row.uuid});
  await f.request("commit",{target:row.uuid,nonce:row.uuid,total:10,html:"check"});
 }
 assert.equal(f.data().resolutionComplete,true);assert.equal(f.scene.templates[0].hidden,true);
});

test("shape settings migrate old corridors and preserve independent dimensions",()=>{
 const migrated=normalizeArea({suppressionShape:"corridor",suppressionWidth:1,corridorMax:40,shellSize:8});
 assert.equal(migrated.suppressionShape,"ray");assert.equal(migrated.suppressionWidth,1);assert.equal(migrated.corridorMax,40);assert.equal(migrated.shellSize,8);
 assert.equal(normalizeArea({shellAngle:NaN}).shellAngle,45);assert.equal(normalizeArea({blastShape:"cone"}).blastShape,"square");
 const f=fixture();const settings=normalizeArea({shellShape:"cone",shellAngle:90,shellRange:12,blastShape:"circle",blastRadius:5});
 const shell=makeArea("shell",f.source,f.target.center,settings);assert.equal(shell.shape,"cone");assert.equal(shell.angle,90);assert.equal(shell.length,600);
 const blast=makeArea("explosive",f.source,f.target.center,settings);assert.equal(blast.shape,"circle");assert.equal(blast.length,250);assert.deepEqual(blast.origin,f.target.center);
 const suppression=makeArea("suppression",f.source,f.target.center,{...settings,suppressionShape:"cone",suppressionAngle:45});assert.equal(suppression.angle,45);assert.equal(suppression.length,1250);
});

test("removed AoE options are discarded",()=>{const s=normalizeArea({evadeTies:true,shellDV:99,blastAngle:90});assert.equal("evadeTies" in s,false);assert.equal("shellDV" in s,false);assert.equal("blastAngle" in s,false);});

test("Cover Up damage hands the per-target modifier to native application",async()=>{
 const f=fixture();game.settings.get=(_m,k)=>k==="areaSettings"?{...defaults,coverUp:true}:k==="rollMode"?"roll":false;
 await startAreaAttack(f.source,f.target,"w","attack");await f.request("other");
 let args;f.b._applyDamage=async(...values)=>args=values;
 f.data().exchange.damage={status:"rolled",result:{html:"damage",values:{total:25,bonus:5,location:"body",ablation:2,ammo:"grenade",ignorePercent:0,ignoreBelow:0,lethal:true}}};
 await f.request("damage",{damageRequest:{action:"damageApply",targetUuid:f.target.document.uuid,application:"recorded",applicationId:"cover",options:{useShield:false,damageReductionRole:false,damageReductionAE:false,brainDamageReduction:false}}});
 assert.deepEqual(globalThis.testCoverUp,{ablation:4,ignorePercent:0,ignoreBelow:0});
 assert.equal(args[3],0);assert.equal(args[5],-100);assert.equal(f.data().rows[0].damage.recordedApplied,true);
 assert.equal(f.data().exchange.damage.result.values.ignorePercent,0);
});
test("shell evasion also waits for relocation",async()=>{
 const f=fixture("shell");f.target.x=200;f.target.center.x=250;
 await startAreaAttack(f.source,f.target,"w","attack");await f.request("claim",{nonce:"shell"});await f.request("commit",{nonce:"shell",total:30,html:"evasion"});
 assert.equal(f.data().resolutionComplete,false);assert.match(f.messages[0].content,/Move outside AoE/);
 await f.request("show",{user:"gm",hidden:false});assert.equal(f.scene.templates.length,1);
 await f.request("move",{point:{x:1050,y:50}});assert.equal(f.data().resolutionComplete,true);assert.equal(f.scene.templates.length,0);
});

 test("area attack dice reveal only after the last response and never repeat",async()=>{
  const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");
  assert.deepEqual(f.data().exchange.dice,[JSON.stringify({total:20})]);
  f.data().exchange.rollMode="gmroll";
  await f.request("decline");assert.equal(diceShown.length,0);
  await f.request("claim",{target:f.third.document.uuid,nonce:"last"});assert.equal(diceShown.length,0);
  await f.request("commit",{target:f.third.document.uuid,nonce:"last",total:25,html:"defense"});
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(diceShown,[{roll:{total:20},whisper:null}]);
  assert.equal(f.data().attackDiceRevealed,true);
  await f.request("show",{user:"gm",hidden:false});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(diceShown.length,1);
 });
 test("legacy area cards do not replay dice on later saves",async()=>{
  const f=fixture();await startAreaAttack(f.source,f.target,"w","attack");
  delete f.data().attackDiceRevealed;f.data().exchange.dice=[JSON.stringify({total:7})];
  for(const row of f.data().rows)row.state="hit";
  await f.request("show",{user:"gm",hidden:false});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(diceShown.length,0);
 });

test("scatter placement stays silent until all responses resolve",async()=>{
 const f=fixture("explosive",10);await startAreaAttack(f.source,f.target,"w","attack");
 await f.request("show",{user:"gm",hidden:false});assert.equal(diceShown.length,0);
 await f.request("scatter",{user:"gm",area:f.data().area});assert.equal(diceShown.length,0);
 for(const row of [...f.data().rows])await f.request("decline",{target:row.uuid});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(diceShown.length,1);
});

test("poison grenades use per-target resistance instead of normal damage",async()=>{
 const f=fixture();f.weapon.system.weaponType="grenadeLauncher";f.weapon._getLoadedAmmoProp=p=>p==="type"?"poison":"grenade";
 await startAreaAttack(f.source,f.target,"w","attack");assert.equal(f.data().ammoType,"poison");assert.ok(f.data().special);assert.equal(f.data().rows[0].instant.id,"poison");
 await f.request("decline");await f.request("instant",{instantRequest:{action:"claim",nonce:"resist"}});assert.equal(f.data().effectsLocked,true);await f.request("instant",{instantRequest:{action:"commit",nonce:"resist",total:14,html:"native resistance"}});
 assert.equal(f.data().rows[0].instant.state,"resisted");assert.match(f.messages[0].content,/native resistance/);assert.doesNotMatch(f.messages[0].content,/resolve its effects manually/);await assert.rejects(f.request("damage",{damageRequest:{action:"damageClaim",nonce:"x"}}),/unavailable/);
});
test("armor-piercing rocket records its ammunition and damage formula before reload",async()=>{
 const f=fixture();f.weapon._getLoadedAmmoProp=p=>p==="type"?"armorPiercing":"rocket";
 await startAreaAttack(f.source,f.target,"w","attack");f.weapon._getLoadedAmmoProp=()=>"poison";
 assert.deepEqual(f.data().exchange.areaAmmo,{type:"armorPiercing",variety:"rocket"});assert.equal(f.data().exchange.damageFormula,"8d6");assert.equal(f.data().special,false);
});
test("incendiary ignition is offered only after penetrating damage",async()=>{
 for(const penetrates of [true,false]){
  const f=fixture();globalThis.testPenetrated=penetrates;f.weapon.system.weaponType="grenadeLauncher";f.weapon._getLoadedAmmoProp=p=>p==="type"?"incendiary":"grenade";
  await startAreaAttack(f.source,f.target,"w","attack");await f.request("decline");
  f.data().exchange.damage={status:"rolled",user:"att",nonce:"damage",result:{html:"native",values:{total:20,bonus:0,location:"body",ablation:1,ammo:"grenade",ignorePercent:0,ignoreBelow:0,lethal:true}}};
  await f.request("damage",{damageRequest:{action:"damageApply",options:{useShield:false,damageReductionRole:false,damageReductionAE:false,brainDamageReduction:false}}});
  assert.equal(f.data().rows[0].instant.state,penetrates?"failed":"skipped");
  assert.equal(f.b.effects.some(effect=>effect.name?.includes("Fire")),false,"damage must not ignite");
  assert.equal(Object.keys(f.messages[0].flags[M].attachedEffects??{}).length,0,"no duplicate incendiary followup");
 }
});
test("Improved Smart launcher and shells use the original DV before scatter or target responses",async()=>{
 for(const kind of ["explosive","shell"]){
  const f=fixture(kind,8), create=f.weapon.createRoll;
  const ammo={type:"ammo",name:"Improved Smart Ammunition",system:{type:"smart"}};
  f.weapon.getInstalledItems=()=>[ammo];
  await assert.rejects(startAreaAttack(f.source,f.target,"w","attack"),/designated Smart Weapon/);
  f.weapon.flags={[M]:{smartWeapon:true}};
  f.weapon.createRoll=function(mode){const roll=create(mode);roll.mods=[{id:"heavilyObscured-coreBook",value:-4},{value:-2},{value:3}];
   roll.removeMod=id=>{roll.mods=roll.mods.filter(mod=>mod.id!==id)};return roll;};
  foundry.applications.api.DialogV2.prompt=async options=>options.ok.callback(null,null,{element:{querySelector:()=>({value:"0"})}});
  globalThis.SmartRoll=class {static create(){return new this()}addMod(mods){assert.equal(mods[0].value,12)}
    roll(){this.resultTotal=17}render(){return "dice"}wasCritical(){return false}toJSON(){return {total:5}}};
  await startAreaAttack(f.source,f.target,"w","attack");
  assert.equal(f.data().phase,"responses");assert.equal(f.data().exchange.total,17);assert.equal(f.weapon.system.magazine.value,19);
 }
});
test("smart rockets cannot fire without installed Targeting Scope",async()=>{const f=fixture();f.weapon._getLoadedAmmoProp=p=>p==="type"?"smart":"rocket";await assert.rejects(startAreaAttack(f.source,f.target,"w","attack"),/Targeting Scope/);assert.equal(f.weapon.system.magazine.value,20)});

test("smart second chance uses only base 10 and Luck, before scatter, with one rocket consumed",async()=>{
 const f=fixture("explosive",10);f.weapon._getLoadedAmmoProp=p=>p==="type"?"smart":"rocket";f.a.items.push({id:"scope",type:"cyberware",name:"Targeting Scope",system:{isInstalledInActor:true}});
 foundry.applications.api.DialogV2.prompt=async options=>options.ok.callback(null,null,{element:{querySelector:()=>({value:"0"})}});
 globalThis.SmartRoll=class {static create(){return new this();} render(){return "<div>dice</div>";} toJSON(){return {total:8};} constructor(){this.luck=0;this.mods=[];this.additionalMods=[];this.resultTotal=18;this.rollCard="native"}addMod(m){this.mods.push(...m)}async handleRollDialog(){this.mods.push({value:100,source:"unrelated"});this.additionalMods.push({value:100});return true}wasCritical(){return false}async roll(){assert.deepEqual(this.mods,[{value:10,source:"Smart Ammunition"}]);assert.deepEqual(this.additionalMods,[]);}};
 await startAreaAttack(f.source,f.target,"w","attack");assert.equal(f.data().phase,"responses");assert.equal(f.data().exchange.total,18);assert.equal(f.weapon.system.magazine.value,19);assert.equal(f.data().exchange.dice.length,2);assert.match(f.data().exchange.html,/pneuma-smart-first/);
});

test("leg injury blocks shell/blast evasion and late commits, but leaves Concentration available",async()=>{
 for(const kind of ["shell","explosive","suppression"]){
  const f=fixture(kind);f.b.items.push({type:"criticalInjury",name:"Dismembered Leg"});await startAreaAttack(f.source,f.target,"w",kind==="suppression"?"suppressive":"attack");
  if(!f.data().rows.some(r=>r.uuid===f.target.document.uuid))await f.request("add",{user:"gm"});
  if(kind==="suppression"){await f.request("claim",{nonce:"n"});await f.request("release",{nonce:"n"});continue;}
  await assert.rejects(f.request("claim",{nonce:"n"}),/Cannot evade/);
  f.b.items=[];await f.request("claim",{nonce:"n"});f.b.items.push({type:"criticalInjury",name:"Dismembered Leg"});
  await assert.rejects(f.request("commit",{nonce:"n",total:30,html:"defense"}),/Cannot evade/);await f.request("release",{nonce:"n"});
 }
});

test('automatic area defense skips all dialogs, rolls NPCs once and retains manual escape placement',async()=>{
 const {automateArea}=await import('../dist/scripts/aoe/workflow.js');const f=fixture();
 game.settings.get=(_m,k)=>k==='areaSettings'?defaults:k==='npcAutoEvasion'?true:k==='evasionEligibility'?'raw':k==='rollMode'?'roll':false;
 await startAreaAttack(f.source,f.target,'w','attack');const message=game.messages[0];let rolls=0;
 for(const token of canvas.tokens.placeables){token.actor.hasPlayerOwner=false;token.actor.items.push({id:'evade',type:'skill',name:'Evasion',createRoll(){return {render:async()=>'<div>dice</div>',toJSON:()=>({total:30}),luck:0,rollCard:'native',resultTotal:30,handleRollDialog(){throw Error('Unexpected GM dialog')},async roll(){rolls++},wasCritical(){return false}}},async confirmRoll(r){return r}});}
 await Promise.all([automateArea(message),automateArea(message)]);const data=message.flags[M].aoe;assert(rolls>0);assert(data.rows.every(r=>r.state==='miss'));assert(data.rows.every(r=>!r.moved));const n=rolls;await automateArea(message);assert.equal(rolls,n);
});
test('automatic area defense adds area and homebrew penalties, respects limits and leaves LUCK to the GM',async()=>{
 const {automateArea}=await import('../dist/scripts/aoe/workflow.js');
 for(const [rule,once,expected] of [['cumulative2',false,[-2,-4]],['luckAfterFree',false,[-2]],['flat',true,[-2]]]){
  const f=trackedArea({evade:'homebrew',evadePenalty:-2,evadeOnce:once},rule);
  f.rules.reflex.free=true;f.b.hasPlayerOwner=false;f.c.hasPlayerOwner=true;
  const old=game.settings.get;game.settings.get=(m,k)=>k==='npcAutoEvasion'||k==='skipIneligibleEvasion'?true:old(m,k);
  const rolls=[];
  f.b.items.push({id:'evade',type:'skill',name:'Evasion',createRoll(){return {
   render:async()=>'<div>dice</div>',toJSON:()=>({total:30}),luck:1,rollCard:'native',resultTotal:30,
   addMod([mod]){this.penalty=mod.value;},async roll(){assert.equal(this.luck,0);rolls.push(this.penalty);},wasCritical(){return false}
  };},async confirmRoll(r){return r}});
  await startAreaAttack(f.source,f.target,'w','attack');
  await automateArea(game.messages[0]);assert.equal(f.data().rows[0].state,'miss');
  await f.request('reset',{user:'gm'});await automateArea(game.messages[0]);
  assert.deepEqual(rolls,expected);assert.equal(f.b.system.stats.luck.value,5);
  if(rule==='luckAfterFree')assert.equal(f.data().rows[0].state,'waiting');
  assert.equal(get(f.combat,'flags.'+M+'.evasionUsage.Actor%2Eb.used'),expected.length);
 }
});
test('disabled area defense, tactical decisions and player ownership prevent NPC automation',async()=>{
 const {automateArea}=await import('../dist/scripts/aoe/workflow.js');
 for(const changed of [{evade:'none'},{evadeMove:true},{evadeBorrow:true},{coverUp:true},{player:true}]){
  const f=fixture();game.settings.get=(_m,k)=>k==='areaSettings'?{...defaults,...changed}:k==='npcAutoEvasion'?true:k==='evasionEligibility'?'raw':k==='rollMode'?'roll':false;
  await startAreaAttack(f.source,f.target,'w','attack');for(const token of canvas.tokens.placeables)token.actor.hasPlayerOwner=!!changed.player;
  const message=game.messages[0];await automateArea(message);assert(message.flags[M].aoe.rows.every(r=>r.state==='waiting'));
 }
});

function encounterFixture(kind){const f=fixture(kind);const combat={id:'c',scene:f.scene,active:true,started:true,flags:{},combatants:[f.source,f.target,f.third,f.outside].map(t=>({token:t.document,actor:t.actor}))};game.combats=collection([combat]);game.combat={id:'preview',started:true,round:99};return {...f,combat};}
test('AoE captures active scene encounter and follows it across tracker changes',async()=>{const f=encounterFixture();await startAreaAttack(f.source,f.target,'w','attack');assert.equal(f.data().exchange.combatId,'c');f.combat.active=false;game.combat={id:'elsewhere'};await f.request('decline');assert.equal(f.data().rows.find(r=>r.uuid===f.target.document.uuid).state,'hit');});
test('shotgun, flamethrower and suppression templates record their originating encounter',async()=>{
 for (const [kind, name, mode] of [['shell','Shotgun','attack'],['shell','Flamethrower','attack'],['suppression','Assault Rifle','suppressive']]) {
  const f = encounterFixture(kind);
  f.weapon.name = name;
  await startAreaAttack(f.source,f.target,'w',mode);
  await f.request('show',{user:'gm',hidden:true});
  assert.equal(f.scene.templates.length,1);
  assert.equal(f.scene.templates[0].hidden,true);
  assert.equal(f.scene.templates[0].flags[M].areaCombat,f.combat.id);
 }
});
test('ambiguous area encounters stop before ammunition or attack rolls',async()=>{const f=encounterFixture();game.combats.push({...f.combat,id:'second'});await assert.rejects(startAreaAttack(f.source,f.target,'w','attack'),/Multiple active/);assert.equal(f.weapon.system.magazine.value,20);assert.equal(f.messages.length,0);});
test('area attack includes noncombat targets and resolves damage without tracker membership',async()=>{
 const f=encounterFixture();f.combat.combatants=f.combat.combatants.filter(c=>c.token.uuid!==f.target.document.uuid);
 await startAreaAttack(f.source,f.target,'w','attack');await f.request('decline');
 await f.request('damage',{target:undefined,user:'att',damageRequest:{action:'damageClaim',nonce:'damage'}});
 const result={html:'damage',sixes:0,values:{total:24,bonus:0,location:'body',ablation:1,ammo:'basic',ignorePercent:0,ignoreBelow:0,lethal:true}};
 await f.request('damage',{target:undefined,user:'att',damageRequest:{action:'damageCommit',nonce:'damage',damage:result}});
 await f.request('damage',{damageRequest:{action:'damageApply',application:'recorded',applicationId:'outside',options:{useShield:false,damageReductionRole:false,damageReductionAE:false,brainDamageReduction:false}}});
 assert.ok(f.calls.includes('apply:b'));assert.equal(f.data().rows[0].damage.status,'applied');
});
test('reset area encounter rejects responses without adopting replacement',async()=>{const f=encounterFixture();await startAreaAttack(f.source,f.target,'w','attack');f.combat.flags={'pneuma-combattools':{evasionEpoch:'reset'}};await assert.rejects(f.request('decline'),/reset/);assert.equal(f.data().rows.find(r=>r.uuid===f.target.document.uuid).state,'waiting');});


test('area attacks reject unseen aim squares before ammunition is consumed',async()=>{
 const f=fixture();f.source.checkCollision=(_point,options)=>{assert.equal(options.type,'sight');return true};
 await assert.rejects(startAreaAttack(f.source,f.target,'w','attack'),/line of sight/);assert.equal(f.weapon.system.magazine.value,20);assert.equal(f.messages.length,0);
});
test("suppression adds its status on failure, preserves other effects on GM correction, and ties avoid it",async()=>{
 const f=fixture('suppression');
 f.b.createEmbeddedDocuments=async(_type,rows)=>{f.b.effects.push(...rows.map((r,i)=>({...r,id:'suppressed'+i,statuses:new Set(r.statuses)})));};
 f.b.deleteEmbeddedDocuments=async(_type,ids)=>{f.b.effects=f.b.effects.filter(e=>!ids.includes(e.id));};
 await startAreaAttack(f.source,f.target,'w','suppressive');
 await f.request('claim',{nonce:'one'});await f.request('commit',{nonce:'one',total:19,html:'failed'});
 assert.equal(f.data().rows[0].state,'hit');assert.equal(f.b.effects.length,1);assert.equal(f.b.effects[0].name,'Suppressed');
 assert.ok(f.b.effects[0].statuses.has('pd7p69lbketdc8by'));
 f.b.effects.push({id:'manual',name:'Suppressed',statuses:new Set(['pd7p69lbketdc8by'])});
 await f.request('exclude',{user:'gm'});assert.deepEqual(f.b.effects.map(e=>e.id),['manual']);
 await f.request('reset',{user:'gm'});await f.request('claim',{nonce:'two'});await f.request('commit',{nonce:'two',total:20,html:'tie'});
 assert.equal(f.data().rows[0].state,'miss');assert.deepEqual(f.b.effects.map(e=>e.id),['manual']);
 await f.request('forcehit',{user:'gm'});assert.deepEqual(f.b.effects.map(e=>e.id),['manual']);
});

test('original explosive target marker stays put after GM scatter and follows area visibility',async()=>{
 const f=fixture('explosive',5);await startAreaAttack(f.source,f.target,'w','attack');
 const original={...f.data().intended};await f.request('scatter',{user:'gm',area:{...f.data().area,origin:{x:original.x+100,y:original.y}}});
 const marker=f.scene.templates.find(t=>t.flags[M].originalAim);assert.ok(marker);assert.deepEqual(marker.flags[M].areaShape.origin,original);
 const blast=f.scene.templates.find(t=>!t.flags[M].originalAim);assert.equal(blast.flags[M].areaShape.origin.x,original.x+100);
 assert.equal(marker.flags[M].areaShape.length,100);
 await f.request("show",{user:"gm",hidden:true});assert.equal(marker.hidden,true);assert.equal(blast.hidden,true);
 await f.request("show",{user:"gm",hidden:false});assert.equal(marker.hidden,false);assert.equal(f.scene.templates.length,2);
});


test('line of sight is rechecked after the native attack dialog before consuming ammo',async()=>{
 const f=fixture();const create=f.weapon.createRoll.bind(f.weapon);let blocked=false;
 f.source.checkCollision=()=>blocked;
 f.weapon.createRoll=mode=>{const roll=create(mode);roll.handleRollDialog=async()=>{blocked=true;return true};return roll};
 await assert.rejects(startAreaAttack(f.source,f.target,'w','attack'),/line of sight/);assert.equal(f.weapon.system.magazine.value,20);assert.equal(f.messages.length,0);
});

test('AoE item changes refresh indexed pending cards without scanning chat history',async()=>{
 fixture();const hooks={};globalThis.Hooks={on:(n,fn)=>(hooks[n]??=[]).push(fn),once:(n,fn)=>(hooks[n]??=[]).push(fn)};
 globalThis.Actor=class{};globalThis.Item=class{};foundry.data={fields:{ObjectField:class{}}};game.settings.register=()=>{};game.settings.registerMenu=()=>{};game.socket={on(){}};
 const actor=Object.assign(new Actor(),{uuid:'Actor.pending'}),item=Object.assign(new Item(),{parent:actor});
 const card={id:'pending',visible:true,flags:{[M]:{aoe:{phase:'responses',rows:[{actor:actor.uuid,state:'waiting'}],exchange:{combatId:'c'}}}}};
 const frames=[],changed=[];let scans=0;globalThis.requestAnimationFrame=fn=>(frames.push(fn),frames.length);ui.chat={element:{querySelector:()=>true},updateMessage:m=>changed.push(m.id)};
 game.messages={ [Symbol.iterator](){scans++;return [card][Symbol.iterator]();} };
 const {registerAreaAttacks}=await import('../dist/scripts/aoe/workflow.js');registerAreaAttacks();
 for(const fn of hooks.ready)fn();assert.equal(scans,1);
 const fire=(n,...args)=>{for(const fn of hooks[n]??[])fn(...args);},flush=()=>{for(const fn of frames.splice(0))fn();};
 fire('updateItem',item);fire('updateItem',item);flush();assert.deepEqual(changed.splice(0),['pending']);assert.equal(scans,1);
 card.flags[M].aoe.phase='resolved';fire('updateChatMessage',card);fire('updateItem',item);flush();assert.deepEqual(changed,[]);
 card.flags[M].aoe.phase='responses';fire('createChatMessage',card);fire('updateItem',item);fire('deleteChatMessage',card);flush();assert.deepEqual(changed,[]);assert.equal(scans,1);
});

test('GM-scattered blast and aim marker both hide when the card completes',async()=>{
 const f=fixture('explosive',5);await startAreaAttack(f.source,f.target,'w','attack');
 await f.request('scatter',{user:'gm',area:{...f.data().area,origin:{x:f.data().intended.x+100,y:f.data().intended.y}}});
 for(const row of [...f.data().rows])await f.request('exclude',{user:'gm',target:row.uuid});
 assert.equal(f.data().resolutionComplete,true);assert.equal(f.scene.templates.length,2);
 assert(f.scene.templates.every(t=>t.hidden));
 await f.request('show',{user:'gm',hidden:false});assert(f.scene.templates.every(t=>!t.hidden));
});

test('GM smoke removal is reversible and does not delete its footprint or reset expiry',async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,'w','attack');
 const data=f.data(),template={id:'smoke',hidden:false,async update(changes){Object.assign(this,changes)}};f.scene.templates.push(template);data.ammoType='smoke';data.smokeId=template.id;
 template.flags={'pneuma-combattools':{smoke:{cells:[[0,0,100,0,100,100,0,100]],expires:160,source:f.messages[0].id}}};
 const before=structuredClone(template.flags);
 await assert.rejects(f.request('removeSmoke',{hidden:true}),/GM only/);
 await f.request('removeSmoke',{user:'gm',hidden:true});assert.equal(template.hidden,true);
 await f.request('removeSmoke',{user:'gm',hidden:false});assert.equal(template.hidden,false);
 assert.deepEqual(template.flags,before);assert(f.scene.templates.has(template.id));
 await assert.rejects(f.request('removeSmoke',{user:'gm'}),/Choose whether/);
 f.scene.templates.splice(0);await assert.rejects(f.request('removeSmoke',{user:'gm',hidden:false}),/expired or was deleted/);
});

test('GM reset restores one target choices, clears rolls and invalidates unfinished claims',async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,'w','attack');
 const originalOther=structuredClone(f.data().rows.find(r=>r.uuid===f.third.document.uuid));
 await f.request('decline');
 await assert.rejects(f.request('reset'),/GM only/);
 await f.request('reset',{user:'gm'});
 let row=f.data().rows.find(r=>r.uuid===f.target.document.uuid);assert.equal(row.state,'waiting');
 await f.request('claim',{nonce:'old'});await f.request('reset',{user:'gm'});
 await assert.rejects(f.request('commit',{nonce:'old',total:30,html:'stale'}),/expired/);
 await f.request('claim',{nonce:'new'});await f.request('commit',{nonce:'new',total:30,html:'native roll'});
 await f.request('reset',{user:'gm'});row=f.data().rows.find(r=>r.uuid===f.target.document.uuid);
 assert.equal(row.state,'waiting');assert.equal(row.total,undefined);assert.equal(row.html,undefined);assert.equal(row.claim,undefined);
 assert.deepEqual(f.data().rows.find(r=>r.uuid===f.third.document.uuid),originalOther);
 assert.match(f.messages[0].content,/data-aoe-action="exclude"/);
});

test('response reset blocks applied work and clears only Cover Up prone created by this row',async()=>{
 for(const preexisting of [false,true]){
 const f=fixture();game.settings.get=(_m,k)=>k==='areaSettings'?{...defaults,coverUp:true}:k==='rollMode'?'roll':false;
 f.b.createEmbeddedDocuments=async(_type,rows)=>{const created=rows.map((r,i)=>({...r,id:'cover'+i,statuses:new Set(r.statuses)}));f.b.effects.push(...created);return created;};
 f.b.deleteEmbeddedDocuments=async(_type,ids)=>{f.b.effects=f.b.effects.filter(e=>!ids.includes(e.id));};
 if(preexisting){const {masterStatuses}=await import('../dist/scripts/status-catalog.js');f.b.effects.push({id:'existing',statuses:new Set([masterStatuses.find(s=>s.name==='Prone').id])});}
 await startAreaAttack(f.source,f.target,'w','attack');await f.request('other');await f.request('reset',{user:'gm'});
 const row=f.data().rows.find(r=>r.uuid===f.target.document.uuid);assert.equal(row.coverUp,undefined);assert.equal(f.b.effects.length,preexisting?1:0);
 }
 for(const lock of [{moved:true},{damage:{status:'applying'}},{instant:{state:'applied'}},{instant:{state:'rolling'}}]){
 const f=fixture();await startAreaAttack(f.source,f.target,'w','attack');await f.request('decline');Object.assign(f.data().rows.find(r=>r.uuid===f.target.document.uuid),lock);
 await assert.rejects(f.request('reset',{user:'gm'}),/Cannot reset/);
 }
});

test("Molotov uses incendiary blast resolution with native 5d6, including renamed source items",async()=>{
 for(const renamed of [false,true]){
 const f=fixture();f.weapon.name=renamed?'Renamed bottle':'Molotov Cocktail';f.weapon.system.weaponType='thrownWeapon';f.weapon.system.damage='5d6';
 if(renamed)f.weapon._stats={compendiumSource:'Compendium.cyberpunk-red-core.dlc_black-chrome-plus.Item.1004Olp4DHhMOc1z'};
 f.weapon.toObject=()=>({name:f.weapon.name,type:'weapon',system:{...f.weapon.system}});
 CONFIG.Item={documentClass:class{constructor(data,{parent}){Object.assign(this,data);this.actor=parent;this.createRoll=mode=>({...f.weapon.createRoll(mode),formula:mode==='damage'?this.system.damage:'1d10'});}}};
 assert.equal(areaKind(f.weapon,'attack'),'explosive');assert.equal(areaKind(f.weapon,'aimed'),undefined);
 await startAreaAttack(f.source,f.target,'w','attack');
 assert.equal(f.data().ammoType,'incendiary');assert.equal(f.data().special,false);
 assert.equal(f.data().exchange.damageFormula,'5d6');assert.equal(f.data().exchange.thrownSource.system.damage,'5d6');
 assert.equal(f.data().exchange.criticalMethod,'Grenade');assert.equal(f.calls.filter(x=>x==='consume').length,0);
 }
 const ordinary={type:'weapon',name:'Thrown Weapon',system:{weaponType:'thrownWeapon'}};
 assert.equal(areaKind(ordinary,'attack'),undefined,'Other thrown weapons stay single-target');
});

test('suppression accepts covered non-combat tokens and their concentration responses',async()=>{
 const f=fixture('suppression');const combat={id:'c',scene:f.scene,active:true,started:true,round:1,turn:0,flags:{},combatants:[{token:f.source.document,actor:f.a}],turns:[{id:'attacker',token:f.source.document}]};game.combats=collection([combat]);
 await startAreaAttack(f.source,f.target,'w','suppressive');assert.equal(f.weapon.system.magazine.value,10);
 assert.ok(f.data().rows.some(row=>row.uuid===f.target.document.uuid));
 await f.request('claim',{nonce:'one'});await f.request('commit',{nonce:'one',total:19,html:'failed'});
 assert.equal(f.data().rows[0].state,'hit');assert.equal(f.b.effects[0].name,'Suppressed');assert.equal(f.b.effects[0].flags[M].suppressionExpiry,undefined);
 combat.flags={[M]:{evasionEpoch:'reset'}};await assert.rejects(f.request('reset',{user:'gm'}),/reset/);
});

test('every special grenade accepts outside-tracker targets and resistance responses',async()=>{
 for(const ammo of ['poison','biotoxin','flashbang','teargas','sleep','emp']){
  const f=fixture();f.weapon._getLoadedAmmoProp=p=>p==='type'?ammo:'grenade';
  const combat={id:'c',scene:f.scene,active:true,started:true,flags:{},combatants:[{token:f.source.document,actor:f.a}],turns:[]};game.combats=collection([combat]);
  await startAreaAttack(f.source,f.target,'w','attack');await f.request('decline');
  const row=f.data().rows.find(r=>r.uuid===f.target.document.uuid);assert.deepEqual(row.instant.encounter.combatTokens,[f.source.document.uuid]);
  // Legacy pending cards had both source and target membership in their effect reference.
  row.instant.encounter.combatTokens.push(f.target.document.uuid);
  await f.request('instant',{instantRequest:{action:'claim',nonce:'resist'}});
  await f.request('instant',{instantRequest:{action:'commit',nonce:'resist',total:30,html:'resisted'}});
  assert.equal(f.data().rows[0].instant.state,'resisted',ammo);
 }
});
test('shell and incendiary areas include noncombat targets and preserve encounter invalidation',async()=>{
 for(const kind of ['shell','explosive']){
  const f=fixture(kind);if(kind==='shell'){f.target.x=200;f.target.center.x=250;}if(kind==='explosive')f.weapon._getLoadedAmmoProp=p=>p==='type'?'incendiary':'grenade';
  const combat={id:'c',scene:f.scene,active:true,started:true,flags:{},combatants:[{token:f.source.document,actor:f.a}],turns:[]};game.combats=collection([combat]);
  await startAreaAttack(f.source,f.target,'w','attack');assert.ok(f.data().rows.some(r=>r.uuid===f.target.document.uuid));await f.request('decline');
  combat.started=false;await assert.rejects(f.request('reset',{user:'gm'}),/ended/);
 }
});
test('noncombat evader can relocate while optional turn-based MOVE accounting is enabled',async()=>{
 const f=fixture();game.settings.get=(_m,k)=>k==='areaSettings'?{...defaults,evadeMove:true,evadeBorrow:true,evadeMoveRatio:1}:k==='rollMode'?'roll':false;
 const combat={id:'c',scene:f.scene,active:true,started:true,round:1,flags:{},update:async()=>{},combatants:[{token:f.source.document,actor:f.a}],turns:[]};game.combats=collection([combat]);
 await startAreaAttack(f.source,f.target,'w','attack');await f.request('claim',{nonce:'evade'});await f.request('commit',{nonce:'evade',total:30,html:'evaded'});
 await f.request('move',{point:{x:1000,y:500}});assert.equal(f.data().rows[0].moved,true);assert.equal(f.data().rows[0].moveCost,0);
});

test('cancelling shared damage clears persisted reservation and permits repeated retries',async()=>{
 const {rollDamage}=await import('../dist/scripts/damage-flow.js');const f=fixture();await startAreaAttack(f.source,f.target,'w','attack');await f.request('decline');
 const create=f.weapon.createRoll;f.weapon.createRoll=function(mode){const roll=create.call(this,mode);roll.handleRollDialog=async()=>false;return roll;};
 const send=async(action,extra)=>{const viewer=game.user;game.user=f.users.get('gm');try{return await f.request('damage',{target:undefined,user:'att',damageRequest:{action,...extra}});}finally{game.user=viewer;}};
 game.user=f.users.get('att');
 for(let i=0;i<2;i++){await rollDamage(f.messages[0].id,f.data().exchange,send);assert.equal(f.data().exchange.damage,undefined);}
 await send('damageClaim',{nonce:'final'});assert.equal(f.data().exchange.damage.status,'rolling');
 await send('damageCommit',{nonce:'final',damage:{html:'damage',sixes:0,values:{total:12,bonus:0,location:'body',ablation:1,ammo:'basic',ignorePercent:0,ignoreBelow:0,lethal:true}}});assert.equal(f.data().exchange.damage.status,'rolled');
});
test('GM reset clears a shared damage reservation under nested flag merge semantics',async()=>{
 const f=fixture();await startAreaAttack(f.source,f.target,'w','attack');await f.request('decline');
 await f.request('damage',{target:undefined,user:'att',damageRequest:{action:'damageClaim',nonce:'old'}});
 await f.request('damage',{target:undefined,user:'gm',damageRequest:{action:'damageReset'}});assert.equal(f.data().exchange.damage,undefined);
 await f.request('damage',{target:undefined,user:'att',damageRequest:{action:'damageClaim',nonce:'new'}});assert.equal(f.data().exchange.damage.nonce,'new');
});

const {areaEvasionOffer}=await import('../dist/scripts/aoe/evasion.js');
const {offer:rangedOffer,resetCombatTracking}=await import('../dist/scripts/combat-resolution.js');
const setPaths=(doc,changes)=>{for(const [path,value] of Object.entries(changes)){const parts=path.split('.');let target=doc;for(const key of parts.slice(0,-1))target=target[key]??={};target[parts.at(-1)]=value;}};
function trackedArea(settings={},rule='cumulative') {
 const f=encounterFixture();f.combat.round=1;f.combat.update=async changes=>setPaths(f.combat,changes);
 f.b.update=async changes=>setPaths(f.b,changes);
 const yes={qualifies:true,free:false,stacks:false},no={qualifies:false,free:false,stacks:false};
 const rules={reflex:yes,coprocessor:yes,solo:no,anyone:no,rule,luckCost:2};
 const old=game.settings.get;game.settings.get=(m,k)=>k==='areaSettings'?{...defaults,...settings}:k==='evasionHomebrew'?rules:k==='evasionEligibility'?'custom':old(m,k);
 return {...f,rules};
}
test('RAW AoE recognizes installed functional Co-Processors; Anyone and No one remain independent',()=>{
 const f=trackedArea();f.b.system.stats.ref.value=6;
 assert.equal(areaEvasionOffer(f.b,defaults,f.combat).allowed,false);
 const co={type:'cyberware',name:'Reflex Co-Processor',system:{isInstalledInActor:true}};f.b.items.push(co);
 assert.equal(areaEvasionOffer(f.b,defaults,f.combat).allowed,true);
 co.system.isInstalledInActor=false;assert.equal(areaEvasionOffer(f.b,defaults,f.combat).allowed,false);
 assert.equal(areaEvasionOffer(f.b,{...defaults,evade:'everyone'},f.combat).allowed,true);
 assert.equal(areaEvasionOffer(f.b,{...defaults,evade:'none'},f.combat).allowed,false);
 assert.equal(normalizeArea({evade:'homebrew',evadeOnce:true}).evade,'homebrew');
});
for (const [rule, step] of [['cumulative',1],['cumulative2',2]]) {
  test(`AoE shares free attempts and cumulative -${step} penalties with ranged evasion`,async()=>{
    const f=trackedArea({evade:'homebrew',evadePenalty:-2},rule);
    f.rules.reflex.free=true;
    await startAreaAttack(f.source,f.target,'w','attack');
    await f.request('claim',{nonce:'one'});
    assert.equal(f.data().rows[0].claim.offer.penalty,-2);
    await f.request('commit',{nonce:'one',total:1,html:'failed'});
    assert.equal(rangedOffer(f.b,true,f.combat).penalty,-step);
    await f.request('reset',{user:'gm'});
    await f.request('claim',{nonce:'two'});
    assert.equal(f.data().rows[0].claim.offer.penalty,-2 - step);
    await f.request('commit',{nonce:'two',total:30,html:'success'});
    assert.equal(rangedOffer(f.b,true,f.combat).penalty,-2 * step);
    f.combat.round=2;
    assert.equal(rangedOffer(f.b,true,f.combat).free,1);
  });
}
test('one AoE per round counts failed attempts, preserves Cover Up, and resets next round',async()=>{
 const f=trackedArea({evadeOnce:true,coverUp:true});
 await startAreaAttack(f.source,f.target,'w','attack');await f.request('claim',{nonce:'one'});
 await f.request('commit',{nonce:'one',total:1,html:'failed'});
 await f.request('commit',{nonce:'one',total:1,html:'failed'});
 assert.equal(get(f.combat,'flags.'+M+'.areaEvasionUsage.Actor%2Eb.used'),1);
 await f.request('reset',{user:'gm'});await assert.rejects(f.request('claim',{nonce:'two'}),/unavailable/);
 await f.request('other');assert.equal(f.data().rows[0].coverUp,true);
 f.combat.round=2;assert.equal(areaEvasionOffer(f.b,{...defaults,evadeOnce:true},f.combat).allowed,true);
 assert.equal(areaEvasionOffer(f.b,{...defaults,evadeOnce:true}).allowed,false);
 const changes={round:0};resetCombatTracking(f.combat,changes);assert.equal(changes['flags.'+M+'.-=areaEvasionUsage'],null);
});
test('homebrew AoE charges mandatory and bonus LUCK once, and retries a partial commit',async()=>{
 const f=trackedArea({evade:'homebrew'},'luckAfterFree');
 await startAreaAttack(f.source,f.target,'w','attack');await f.request('claim',{nonce:'paid'});
 const update=f.combat.update;let fail=true;f.combat.update=async changes=>{if(fail){fail=false;throw Error('interrupted');}await update(changes);};
 await assert.rejects(f.request('commit',{nonce:'paid',total:30,html:'roll',bonus:2}),/interrupted/);
 assert.equal(f.b.system.stats.luck.value,1);
 await f.request('commit',{nonce:'paid',total:30,html:'roll',bonus:2});
 await f.request('commit',{nonce:'paid',total:30,html:'roll',bonus:2});
 assert.equal(f.b.system.stats.luck.value,1);
 assert.equal(get(f.combat,'flags.'+M+'.evasionUsage.Actor%2Eb.used'),1);
});
test('round changes invalidate an outstanding AoE quote without payment',async()=>{
 const f=trackedArea({evade:'homebrew'},'luckAfterFree');
 await startAreaAttack(f.source,f.target,'w','attack');await f.request('claim',{nonce:'old'});f.combat.round=2;
 await assert.rejects(f.request('commit',{nonce:'old',total:30,html:'roll'}),/round changed/);
 assert.equal(f.b.system.stats.luck.value,5);
});

async function hiddenAreaFixture({total = 20, hiddenTarget = "third", mode = "roll"} = {}) {
  const f = fixture("explosive", total);
  const secret = f[hiddenTarget];
  secret.name = secret.document.name = "Hidden command specialist";
  secret.document.texture.src = "portraits/undisclosed-command-specialist.webp";
  secret.document.hidden = true;
  const defenseHTML = "<p>Defense of undisclosed target</p>";
  const secrets = [secret.name, secret.document.texture.src, secret.document.uuid, secret.actor.uuid, defenseHTML];
  const writes = [];
  const vetoes = new Map();
  const capture = (data, author, payload = data) => ({
    whisper: [...(data.whisper ?? [])], blind: !!data.blind, author,
    payload: JSON.stringify(payload)
  });
  const getGMs = () => game.users.filter(user => user.isGM);
  ChatMessage.getWhisperRecipients = () => getGMs();
  ChatMessage.applyRollMode = (data, mode) => {
    if (mode === "gmroll" || mode === "blindroll") data.whisper = getGMs().map(user => user.id);
    if (mode === "selfroll") data.whisper = [game.user.id];
    if (mode === "blindroll") data.blind = true;
  };
  globalThis.fromUuidSync = uuid => f.docs.get(uuid);
  globalThis.testAreaCells = undefined;
  f.scene.tokens = collection(canvas.tokens.placeables.map(token => token.document));
  for (const token of canvas.tokens.placeables) {
    Object.assign(token.document, {x: token.x, y: token.y, getSize: () => ({width: token.w, height: token.h})});
  }
  const previousGet = game.settings.get;
  game.settings.get = (scope, key) => key === "rollMode" ? mode : previousGet(scope, key);
  const hooks = {};
  globalThis.Hooks = {on: (name, fn) => (hooks[name] ??= []).push(fn), once() {}};
  foundry.data = {fields: {ObjectField: class {}}};
  game.settings.register = game.settings.registerMenu = () => {};
  game.socket = {on() {}};
  const errors = [];
  ui.notifications.error = text => errors.push(text);
  const {registerAreaAttacks} = await import("../dist/scripts/aoe/workflow.js");
  const {evasionWork} = await import("../dist/scripts/combat-resolution.js");
  registerAreaAttacks();
  const create = ChatMessage.create;
  ChatMessage.create = async (data, options) => {
    writes.push(capture(data, game.user));
    const message = await create(structuredClone(data));
    if (options?.keepId && data._id) message.id = data._id;
    const update = message.update.bind(message);
    message.update = async change => {
      writes.push(capture({...message, ...change}, message.author, change));
      if (vetoes.has(message.id) && Object.hasOwn(change, vetoes.get(message.id))) {
        vetoes.delete(message.id);
        return message;
      }
      await update(change);
      for (const [key, value] of Object.entries(change)) {
        if (key === `flags.${M}.aoePrivate`) message.flags[M].aoePrivate = structuredClone(value);
        if (key === `flags.${M}.aoePrivate.state`) message.flags[M].aoePrivate.state = structuredClone(value);
        if (key === `flags.${M}.rollsRevealed`) message.flags[M].rollsRevealed = value;
      }
      writes.push(capture(message, message.author));
      return message;
    };
    return message;
  };
  const isGMOnly = ({whisper, blind, author}) => whisper?.length > 0
    && whisper.every(id => game.users.get(id)?.isGM) && (blind || author.isGM);
  function assertPrivateHistory() {
    for (const write of writes.filter(entry => !isGMOnly(entry))) {
      for (const value of secrets) assert.ok(!write.payload.includes(value), `Player-visible message contains ${value}`);
    }
  }
  function privateCard() {
    const card = f.messages.find(message => isGMOnly(message) && message.content.includes(secret.document.uuid));
    assert.ok(card, "The GM has a private card for the hidden target");
    return card;
  }
  const deliveredByUser = new Map();
  async function deliverAsGM(userId = "gm") {
    game.user = f.users.get(userId);
    let delivered = deliveredByUser.get(userId) ?? 0;
    while (delivered < f.messages.length) {
      const message = f.messages[delivered++];
      deliveredByUser.set(userId, delivered);
      for (const fn of hooks.createChatMessage) fn(message, {}, message.author.id);
      await evasionWork(async () => {});
      await new Promise(resolve => setImmediate(resolve));
    }
    assert.deepEqual(errors, [], "The elected GM processed the chat message");
  }
  return {...f, hooks, secret, defenseHTML, privateCard, deliverAsGM, assertPrivateHistory,
    vetoNext: (message, key) => vetoes.set(message.id, key),
    publicCard: () => f.messages.find(message => !message.whisper?.length)};
}

for (const [author, role] of [["gm", "GM"], ["att", "player"]]) {
  test(`hidden AoE targets stay private on ${role}-authored attacks and later responses`, async () => {
    const f = await hiddenAreaFixture();
    game.user = f.users.get(author);
    const allTokens = canvas.tokens.placeables;
    if (author === "att") canvas.tokens.placeables = allTokens.filter(token => !token.document.hidden);
    await startAreaAttack(f.source, f.target, "w", "attack");
    const shared = f.publicCard();
    assert.ok(shared?.content.includes(f.target.document.uuid), "Visible target keeps its public controls");
    f.assertPrivateHistory();
    canvas.tokens.placeables = allTokens;
    await f.deliverAsGM();
    const gmCard = f.privateCard();
    assert.ok(gmCard.content.includes(f.secret.name));
    assert.ok(gmCard.content.includes(f.secret.document.texture.src));

    await f.request("decline", {user: "def", message: shared.id});
    assert.match(shared.content, /data-state="hit"/);
    await f.request("claim", {user: "gm", message: gmCard.id, target: f.secret.document.uuid, nonce: "private"});
    await f.request("commit", {user: "gm", message: gmCard.id, target: f.secret.document.uuid,
      nonce: "private", total: 25, html: f.defenseHTML});
    assert.ok(gmCard.content.includes(f.defenseHTML));
    assert.equal(shared.flags[M].aoe.attackDiceRevealed, true);
    f.assertPrivateHistory();
    assert.equal(f.calls.filter(call => call === "consume").length, 1);
    assert.equal(f.scene.templates.length, 2, "One aim marker and one blast footprint");
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(diceShown, [{roll: {total: 20}, whisper: null}], "Reveal the shared attack once");
  });
}

for (const action of ["scatter", "add"]) {
  test(`hidden AoE targets acquired by ${action} stay private`, async () => {
    const f = await hiddenAreaFixture(action === "scatter" ? {total: 5} : {hiddenTarget: "outside"});
    // The override token and third token share actor C in the base fixture.
    if (action === "add") {
      canvas.tokens.placeables = canvas.tokens.placeables.filter(token => token !== f.third);
      f.scene.tokens = collection(canvas.tokens.placeables.map(token => token.document));
    }
    await startAreaAttack(f.source, f.target, "w", "attack");
    await f.deliverAsGM();
    const shared = f.publicCard();
    const area = shared.flags[M].aoe.area;
    await f.request(action, {user: "gm", message: shared.id, target: f.secret.document.uuid, area});
    await f.deliverAsGM();
    f.assertPrivateHistory();
    assert.ok(f.privateCard().content.includes(f.secret.name));
    assert.ok(shared.content.includes(f.target.document.uuid));
  });
}

for (const mode of ["gmroll", "blindroll", "selfroll"]) {
  test(`hidden AoE targets retain the original ${mode} audience`, async () => {
    const f = await hiddenAreaFixture({mode});
    game.user = f.users.get("att");
    const shared = await startAreaAttack(f.source, f.target, "w", "attack");
    await f.deliverAsGM();
    assert.deepEqual(shared.whisper, [mode === "selfroll" ? "att" : "gm"]);
    assert.equal(!!shared.blind, mode === "blindroll");
    assert.ok(f.messages.every(message => message.whisper?.length > 0));
    f.assertPrivateHistory();
    if (mode === "selfroll") {
      assert.equal(f.messages.length, 1, "A self roll by a player keeps its sole recipient");
      assert.ok(shared.content.includes(f.target.document.uuid));
    } else {
      assert.ok(f.privateCard().content.includes(f.secret.name));
    }
  });
}

test("hidden AoE targets are adjudicated on their own scene while the elected GM views another scene", async () => {
  const f = await hiddenAreaFixture();
  const {coveredTokenDocuments} = await import("../dist/scripts/aoe/placement.js");
  globalThis.testCoveredTokenDocuments = coveredTokenDocuments;
  globalThis.testAreaCells = () => [[400, 0, 500, 0, 500, 100, 400, 100], [500, 0, 600, 0, 600, 100, 500, 100]];
  f.secret.document.x = 599;  // A one-pixel overlap on the original scene.
  f.outside.document.x = 600; // Its edge only touches the saved footprint.
  game.user = f.users.get("att");
  canvas.tokens.placeables = canvas.tokens.placeables.filter(token => !token.document.hidden);
  const shared = await startAreaAttack(f.source, f.target, "w", "attack");
  canvas.scene = {id: "gm-scene", grid: {size: 200}};
  canvas.tokens.placeables = [];
  await f.deliverAsGM();
  const gmCard = f.privateCard();
  assert.ok(gmCard.content.includes(f.secret.name));
  assert.ok(!gmCard.content.includes(f.outside.document.uuid));
  assert.ok(shared.content.includes(f.target.document.uuid));
  assert.equal(canvas.scene.id, "gm-scene");
  f.assertPrivateHistory();
});

test("hidden AoE targets in a GM self roll keep other GMs outside its audience", async () => {
  const f = await hiddenAreaFixture({mode: "selfroll"});
  f.users.push({id: "other-gm", isGM: true, active: true});
  await startAreaAttack(f.source, f.target, "w", "attack");
  await f.deliverAsGM();
  assert.ok(f.privateCard().content.includes(f.secret.name));
  for (const message of f.messages) assert.deepEqual(message.whisper, ["gm"]);
});

test("hidden AoE targets use the shared damage roll and keep the GM application private on retry", async () => {
  const f = await hiddenAreaFixture();
  const shared = await startAreaAttack(f.source, f.target, "w", "attack");
  await f.deliverAsGM();
  const gmCard = f.privateCard();
  await f.request("exclude", {user: "gm", message: shared.id});
  await f.request("decline", {user: "gm", message: gmCard.id, target: f.secret.document.uuid});

  const damage = {html: "<div>Shared damage</div>", sixes: 0, values: {total: 24, bonus: 0, location: "body",
    ablation: 1, ammo: "basic", ignorePercent: 0, ignoreBelow: 0, lethal: true}};
  const sharedDamage = damageRequest => f.request("damage", {user: "att", message: shared.id, target: undefined, damageRequest});
  await sharedDamage({action: "damageClaim", nonce: "shared"});
  await sharedDamage({action: "damageCommit", nonce: "shared", damage});
  const application = {user: "gm", message: gmCard.id, target: f.secret.document.uuid, damageRequest: {
    action: "damageApply", targetUuid: f.secret.document.uuid, application: "recorded", applicationId: "hidden-application",
    options: {useShield: false, damageReductionRole: false, damageReductionAE: false, brainDamageReduction: false}
  }};
  await f.request("damage", application);
  await f.request("damage", application);
  assert.deepEqual(f.calls.filter(call => call.startsWith("apply:")), ["apply:" + f.secret.actor.id]);
  assert.ok(gmCard.content.includes("<div>applied</div>"));
  assert.ok(!shared.content.includes("<div>applied</div>"));
  assert.equal(shared.flags[M].aoe.exchange.damage.result.values.total, 24);
  f.assertPrivateHistory();
});

test("hidden AoE targets recover from vetoed private and shared writes without duplicating the defense or revealing it", async () => {
  const f = await hiddenAreaFixture();
  const shared = await startAreaAttack(f.source, f.target, "w", "attack");
  await f.deliverAsGM();
  const gmCard = f.privateCard();
  const privateRequest = {user: "gm", message: gmCard.id, target: f.secret.document.uuid, nonce: "retry"};
  await f.request("decline", {user: "def", message: shared.id});

  f.vetoNext(gmCard, `flags.${M}.aoePrivate.state`);
  await assert.rejects(f.request("claim", privateRequest), /could not save/i);
  assert.equal(gmCard.flags[M].aoePrivate.state.rows.find(row => row.uuid === f.secret.document.uuid).state, "waiting");
  f.assertPrivateHistory();
  await f.request("claim", privateRequest);

  f.vetoNext(shared, `flags.${M}.aoe`);
  const commit = {...privateRequest, total: 25, html: f.defenseHTML};
  await assert.rejects(f.request("commit", commit), /could not be refreshed/i);
  assert.ok(gmCard.content.includes(f.defenseHTML));
  assert.notEqual(shared.flags[M].aoe.gmRevision, gmCard.flags[M].aoePrivate.state.gmRevision);
  f.assertPrivateHistory();
  await f.request("commit", commit);
  assert.equal(shared.flags[M].aoe.gmRevision, gmCard.flags[M].aoePrivate.state.gmRevision);
  assert.equal(shared.flags[M].aoe.attackDiceRevealed, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(diceShown, [{roll: {total: 20}, whisper: null}]);
  f.assertPrivateHistory();
});

test("hidden AoE targets on a secondary GM self roll are resolved locally from the chat control", async () => {
  const f = await hiddenAreaFixture({mode: "selfroll"});
  const owner = {id: "other-gm", isGM: true, active: true};
  f.users.push(owner);
  game.user = owner;
  assert.notEqual(game.users.activeGM.id, owner.id);
  const shared = await startAreaAttack(f.source, f.target, "w", "attack");
  const writers = [];
  const update = shared.update.bind(shared);
  shared.update = async change => { writers.push(game.user.id); return update(change); };
  await f.deliverAsGM("gm");
  await f.deliverAsGM(owner.id);
  assert.ok(shared.content.includes(f.secret.name), "The author can adjudicate the hidden target");

  // Exercise the rendered control through send(), including its decision about socket or whisper transport.
  const sent = [];
  game.socket.emit = (...args) => { sent.push(args); throw Error("Unexpected socket request"); };
  const create = ChatMessage.create;
  ChatMessage.create = async (data, options) => {
    if (data.whisper?.some(id => id !== owner.id)) {
      sent.push(data);
      throw Error("Unexpected recipient for a self roll");
    }
    return create(data, options);
  };
  let click;
  const button = {dataset: {aoeAction: "decline", aoeTarget: f.secret.document.uuid},
    addEventListener: (_name, handler) => { click = handler; }};
  const html = {querySelector: () => null, querySelectorAll: selector => selector === "[data-aoe-action]" ? [button] : []};
  shared.visible = true;
  for (const hook of f.hooks.renderChatMessageHTML) await hook(shared, html);
  assert.equal(typeof click, "function");
  await click({preventDefault() {}, stopPropagation() {}});
  assert.deepEqual(sent, [], "No GM whisper or room socket request leaves this self roll");
  assert.equal(shared.flags[M].aoe.rows.find(row => row.uuid === f.secret.document.uuid).state, "hit");
  assert.deepEqual([...new Set(writers)], [owner.id]);
  for (const message of f.messages) assert.deepEqual(message.whisper, [owner.id]);
});

test("shell marker remains for pending damage and is removed after the last recorded hit",async()=>{
 const f=fixture("shell");f.target.x=200;f.target.center.x=250;f.third.x=250;f.third.center.x=300;
 await startAreaAttack(f.source,f.target,"w","attack");
 await f.request("show",{user:"gm",hidden:false});
 assert.equal(f.data().rows.length,2);
 for(const row of f.data().rows)await f.request("decline",{target:row.uuid});
 await f.request("damage",{target:undefined,user:"att",damageRequest:{action:"damageClaim",nonce:"shell"}});
 const result={html:"<div>damage</div>",sixes:0,values:{total:12,bonus:0,location:"body",ablation:1,ammo:"basic",ignorePercent:0,ignoreBelow:0,lethal:true}};
 await f.request("damage",{target:undefined,user:"att",damageRequest:{action:"damageCommit",nonce:"shell",damage:result}});
 for(const row of f.data().rows){
   assert.equal(f.scene.templates.length,1);
   await f.request("damage",{target:row.uuid,damageRequest:{action:"damageApply",targetUuid:row.uuid,application:"recorded",applicationId:row.uuid,options:{useShield:true,damageReductionRole:true,damageReductionAE:true,brainDamageReduction:true}}});
 }
 assert.equal(f.scene.templates.length,0);
 await f.request("show",{user:"gm",hidden:false});assert.equal(f.scene.templates.length,1);
});

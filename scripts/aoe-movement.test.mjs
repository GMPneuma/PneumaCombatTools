import {mockFoundry} from "./app-v2-fixture.mjs";
import assert from "node:assert/strict";
import {test} from "node:test";
globalThis.FormApplication=class{};globalThis.Hooks={once(){}};
const {chargeMovement,movementEntry,moveEvader,registerAreaMovement,movementWork}=await import("../dist/scripts/aoe/movement.js");
const get=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o);
function fixture(){
 globalThis.foundry=mockFoundry({utils:{getProperty:get}});const flags={};
 const actor={uuid:"a",system:{derivedStats:{walk:{value:12}}}};
 const document={id:"t",uuid:"t",_source:{x:0,y:0},getCenterPoint:p=>({x:p.x+50,y:p.y+50}),parent:{id:"s",grid:{units:"m"}},actor,flags:{},async update(data){this._source={x:data.x,y:data.y};Object.assign(this.flags,{'pneuma-combattools':{aoeEscape:data['flags.pneuma-combattools.aoeEscape']}});token.center={x:data.x+50,y:data.y+50}}};
 const participant={id:"c",actor,token:document,flags,async update(data){flags['pneuma-combattools']={aoeMovement:structuredClone(data['flags.pneuma-combattools.aoeMovement'])}}};
 const token={document,w:100,h:100,center:{x:50,y:50}};document.object=token;
 const combat={id:"combat",scene:{id:"s"},active:true,started:true,round:1,turn:0,turns:[participant],combatants:[participant],combatant:participant};
 globalThis.game={user:{id:"gm"},users:[{id:"gm",active:true,isGM:true}],combat,combats:Object.assign([combat],{get:id=>id===combat.id?combat:undefined}),settings:{get:()=>({evadeMove:true})}};
 globalThis.canvas={scene:{grid:{units:"m"}},grid:{measurePath:([a,b])=>({cost:Math.hypot(b.x-a.x,b.y-a.y)/50,distance:Math.hypot(b.x-a.x,b.y-a.y)/50})}};
 return {token,participant,combat};
}
test("vetoed escape refunds the reservation and can be retried",async()=>{
 const f=fixture(),write=f.token.document.update;
 f.token.document.update=async()=>undefined;
 await assert.rejects(moveEvader(f.token,{x:250,y:50},true,false,"veto"),/cancelled/);
 assert.equal(movementEntry(f.token.document).remaining,12);
 f.token.document.update=write;
 await moveEvader(f.token,{x:350,y:50},true,false,"veto");
 assert.equal(movementEntry(f.token.document).remaining,6);
});
test("movement veto cannot commit a flags-only escape receipt",()=>{
 const f=fixture(),hooks={};globalThis.Hooks={on:(key,fn)=>hooks[key]=fn};
 registerAreaMovement();
 assert.equal(hooks.preUpdateToken(f.token.document,{flags:{}},{pneumaEscapeDestination:{x:100,y:0}}),false);
});
test("movement shortfall is optional and cannot exceed next-turn budget",()=>{
 assert.throws(()=>chargeMovement(3,0,12,5,false),/Insufficient/);
 assert.deepEqual(chargeMovement(3,0,12,5,true),{spent:3,debt:2});
 assert.throws(()=>chargeMovement(0,10,12,3,true),/next turn/);
});

test("Prone rejects escape before any movement charge or relocation",async()=>{
 const f=fixture();f.token.actor=f.token.document.actor;
 f.token.actor.effects=[{statuses:new Set(['prone'])}];
 for(const costs of [false,true])await assert.rejects(moveEvader(f.token,{x:250,y:50},costs,true,'prone'),/Get Up/);
 assert.deepEqual(f.token.center,{x:50,y:50});assert.deepEqual(f.participant.flags,{});assert.deepEqual(f.token.document.flags,{});
});
test("evasion cost is recorded once and debt reduces the next turn",async()=>{
 const f=fixture();await f.participant.update({'flags.pneuma-combattools.aoeMovement':{turn:"1",spent:10,debt:0}});
 await moveEvader(f.token,{x:250,y:50},true,true,"escape");
 assert.equal(movementEntry(f.token.document).remaining,0);assert.equal(movementEntry(f.token.document).current.debt,2);
 await moveEvader(f.token,{x:250,y:50},true,true,"escape");assert.equal(movementEntry(f.token.document).current.debt,2);
 f.combat.round=2;assert.equal(movementEntry(f.token.document).remaining,10);
 await f.participant.update({'flags.pneuma-combattools.aoeMovement':movementEntry(f.token.document).current});
 f.combat.round=3;assert.equal(movementEntry(f.token.document).remaining,12);
});
test("relocation remains available without combat and skips optional MOVE bookkeeping",async()=>{
 const f=fixture();game.combat=null;game.combats=[];
 await moveEvader(f.token,{x:1050,y:50},false,false,"raw");
 assert.equal(await moveEvader(f.token,{x:1150,y:50},true,false,"cost"),0);
});
test("interrupted token move reuses its reserved MOVE charge",async()=>{
 const f=fixture(),update=f.token.document.update;let fail=true;
 f.token.document.update=async function(data){if(fail){fail=false;throw Error("write failed")}return update.call(this,data)};
 await assert.rejects(moveEvader(f.token,{x:250,y:50},true,false,"retry"),/write failed/);
 assert.equal(movementEntry(f.token.document).remaining,8);
 await assert.rejects(moveEvader(f.token,{x:1050,y:50},true,false,"retry"),/reserved destination/);
 await moveEvader(f.token,{x:250,y:50},true,false,"retry");assert.equal(movementEntry(f.token.document).remaining,8);
});

test('saved evasion encounter survives a different GM scene and viewed encounter',async()=>{const f=fixture();const ref={combatId:'combat',combatEpoch:'',combatScene:'s',combatTokens:['t']};game.combat={id:'wrong',started:true};canvas.scene={id:'other',grid:{units:'m'}};await moveEvader(f.token,{x:250,y:50},true,false,'saved',ref);assert.equal(f.participant.flags['pneuma-combattools'].aoeMovement.spent,4);});
test('movement reset epoch rejects an evasion before reserving MOVE',async()=>{const f=fixture();f.combat.flags={'pneuma-combattools':{evasionEpoch:'new'}};await assert.rejects(moveEvader(f.token,{x:250,y:50},true,false,'saved',{combatId:'combat',combatEpoch:''}),/reset/);assert.equal(f.participant.flags['pneuma-combattools'],undefined);});

test('normal outside-tracker movement is not blocked by optional AoE accounting',()=>{const f=fixture(),hooks={};globalThis.Hooks={on:(key,fn)=>hooks[key]=fn};registerAreaMovement();f.combat.combatants=[];const options={};assert.equal(hooks.preUpdateToken(f.token.document,{x:150},options),undefined);assert.deepEqual(options,{});});

test('seat placement does not charge optional AoE movement',async()=>{
 const f=fixture(),hooks={};globalThis.Hooks={on:(key,fn)=>hooks[key]=fn};registerAreaMovement();
 const options={vehicleSeats:true};hooks.preUpdateToken(f.token.document,{x:350},options);assert.equal(options.pneumaAreaFrom,undefined);
 assert.deepEqual(f.participant.flags,{});
});

test('seated passenger never accrues AoE movement when custom update options are absent',async()=>{
 const f=fixture(),hooks={};globalThis.Hooks={on:(key,fn)=>hooks[key]=fn};registerAreaMovement();f.token.document.flags['pneuma-scenetools']={vehicleSeat:{vehicleId:'car',seatId:'driver'}};
 const options={};hooks.preUpdateToken(f.token.document,{x:900},options);assert.deepEqual(options,{});
 assert.deepEqual(f.participant.flags,{});
});

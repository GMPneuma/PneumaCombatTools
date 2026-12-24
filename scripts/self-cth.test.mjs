import {mockFoundry} from "./app-v2-fixture.mjs";
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isSelfCTH,hasSpeedware,selfInitiativeControl,rerollSelfInitiative,registerSelfCTH} from '../dist/scripts/self-cth.js';
function fixture(){
 globalThis.foundry=mockFoundry({utils:{getProperty:(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o)}});
 const item={type:'cyberware',name:'Sandevistan',system:{isInstalledInActor:true},flags:{}};
 const token={isOwner:true,document:{uuid:'Scene.s.Token.t',parent:{id:'s'}},actor:{items:[item]}};
 const combatant={id:'ct',initiative:12,token:token.document};const calls=[];
 const combat={id:'c',scene:{id:'s'},active:true,uuid:'Combat.c',started:true,combatants:[combatant],rollInitiative:async(...args)=>{calls.push(args);}};
 globalThis.game={user:{isGM:false},combat,combats:new Map([['c',combat]]),settings:{get:()=>true}};
 return {item,token,combatant,combat,calls};
}
test('player-owned tokens are always self; GM can target another token while acting as one',()=>{
 const f=fixture(),other={isOwner:true};assert(isSelfCTH(f.token,other));assert(!isSelfCTH({isOwner:false},f.token));
 game.user.isGM=true;assert(!isSelfCTH(f.token,undefined));assert(!isSelfCTH(f.token,f.token));f.token.controlled=true;assert(isSelfCTH(f.token,f.token));assert(isSelfCTH(f.token,undefined));assert(!isSelfCTH(other,f.token));f.token.controlled=false;assert(!isSelfCTH(f.token,undefined));game.user.isGM=false;assert(isSelfCTH(f.token,undefined));
});
test('missing actors never qualify for self CTH, including owned GM tokens',()=>{
 fixture();
 for(const isGM of [false,true])for(const controlled of [false,true]){
  game.user.isGM=isGM;assert.equal(isSelfCTH({actor:null,isOwner:true,controlled},undefined),false);
 }
});
test('speedware requires installed, non-EMP cyberware; native source supports renamed items',()=>{
 const f=fixture();assert(hasSpeedware(f.token.actor));f.item.flags={'pneuma-combattools':{itemMarkers:{disabled:{label:'Disabled'}}}};assert(!hasSpeedware(f.token.actor));f.item.flags={};f.item.system.isInstalledInActor=false;assert(!hasSpeedware(f.token.actor));
 f.item.system.isInstalledInActor=true;f.item.name='Translated';assert(!hasSpeedware(f.token.actor));f.item._stats={compendiumSource:'Compendium.cpr.Item.nSdoCKRscSOeaZUH'};assert(hasSpeedware(f.token.actor));
 f.item.flags={'pneuma-combattools':{empCombats:['c']}};assert(!hasSpeedware(f.token.actor));
});
test('control visibility, combat prerequisites, setting and permission are rechecked on click',async()=>{
 const f=fixture();assert.equal(selfInitiativeControl(f.token).show,true);assert.equal(selfInitiativeControl(f.token).disabled,false);
 f.combatant.initiative=null;assert.equal(selfInitiativeControl(f.token).show,false);assert.equal(selfInitiativeControl(f.token).disabled,true);await assert.rejects(rerollSelfInitiative(f.token),/Start combat/);
 f.combatant.initiative=12;game.settings.get=()=>false;assert.equal(selfInitiativeControl(f.token).show,false);await assert.rejects(rerollSelfInitiative(f.token),/requires/);
 game.settings.get=()=>true;f.token.isOwner=false;await assert.rejects(rerollSelfInitiative(f.token),/ownership/);
});
test('native reroll targets just this combatant, preserves turn and prevents duplicate pending rolls',async()=>{
 const f=fixture();let release;f.combat.rollInitiative=async(...args)=>{f.calls.push(args);await new Promise(resolve=>release=resolve);};
 const first=rerollSelfInitiative(f.token);await rerollSelfInitiative(f.token);assert.deepEqual(f.calls,[[['ct'],{updateTurn:true}]]);release();await first;
 f.combat.rollInitiative=async()=>{throw Error('native failure');};await assert.rejects(rerollSelfInitiative(f.token),/native failure/);
 f.combat.rollInitiative=async(...args)=>f.calls.push(args);await rerollSelfInitiative(f.token);assert.equal(f.calls.length,2);
});
test('Pneuma HomeBrew is a default-off world setting',()=>{
 fixture();globalThis.Hooks={on(){}};let settings;game.settings.register=(_module,key,value)=>{settings={key,...value};};registerSelfCTH();assert.equal(settings.key,'pneumaHomebrew');assert.equal(settings.name,'Speedware allows Rerolling Initiative');assert.equal(settings.scope,'world');assert.equal(settings.default,false);
});

test('NPC automation requires opt-in under RAW and Homebrew, never player-owned actors',async()=>{
 globalThis.FormApplication=class{};const {automaticNPCEvasion}=await import('../dist/scripts/evasion-settings.js');let mode='raw',on=true;
 globalThis.game={settings:{get:(_m,key)=>key==='npcAutoEvasion'?on:mode}};
 for(mode of ['raw','custom']){
  on=true;assert(automaticNPCEvasion({hasPlayerOwner:false}));assert(!automaticNPCEvasion({hasPlayerOwner:true}));
  on=false;assert(!automaticNPCEvasion({hasPlayerOwner:false}));
 }
 mode='none';on=true;assert(!automaticNPCEvasion({hasPlayerOwner:false}));
});

test('nonparticipant HUD remains usable but reroll fails clearly',async()=>{const f=fixture();f.combat.combatants=[];assert.equal(selfInitiativeControl(f.token).disabled,true);await assert.rejects(rerollSelfInitiative(f.token),/missing from the current combat/);});

test('initiative entry is hidden without combat participation or working installed speedware',()=>{const f=fixture();assert.equal(selfInitiativeControl(f.token).show,true);f.item.system.isInstalledInActor=false;assert.equal(selfInitiativeControl(f.token).show,false);f.item.system.isInstalledInActor=true;f.combat.started=false;assert.equal(selfInitiativeControl(f.token).show,false);f.combat.started=true;f.combat.combatants=[];assert.equal(selfInitiativeControl(f.token).show,false);});

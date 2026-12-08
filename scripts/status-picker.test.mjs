import {DialogV2Fixture} from "./app-v2-fixture.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseDamageStatuses,registerDamageStatusPicker} from '../dist/scripts/damage-status.js';

test('public status picker preserves other APIs and limits choices to the caller-supported statuses',async()=>{
 const module={api:{sceneAttack:{}}};
 globalThis.game={modules:new Map([['pneuma-combattools',module]]),i18n:{localize:x=>x}};
 globalThis.CONFIG={statusEffects:[{id:'prone',name:'Prone',img:'prone.svg'},{id:'stunned',name:'Stunned'}]};
 let choice="prone";
 foundry.applications.api.DialogV2=class extends DialogV2Fixture {
   static async prompt(options){
     assert.match(options.content,/Prone/);assert.match(options.content,/prone.svg/);
     assert.doesNotMatch(options.content,/value="stunned"|value="instant:/);
     return choice===null?null:options.ok.callback(null,null,{element:{querySelector:()=>({value:choice})}});
   }
 };
 registerDamageStatusPicker();assert.ok(module.api.sceneAttack);assert.equal(module.api.statusPicker.version,1);
 assert.deepEqual(await module.api.statusPicker.choose([],0,{allowedIds:["prone"]}),["prone"]);
 choice="stunned";await assert.rejects(()=>chooseDamageStatuses([],0,{allowedIds:["prone"]}),/unavailable/);
 choice=null;assert.equal(await chooseDamageStatuses(["prone"],0,{allowedIds:["prone"]}),null);
});

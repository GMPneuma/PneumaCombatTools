import {mockFoundry} from "./app-v2-fixture.mjs";

import assert from 'node:assert/strict';
import {test} from 'node:test';
let lastWindow;
foundry.applications.api.ApplicationV2=class {
 constructor(){lastWindow=this;this.focuses=0;}
 render(){return this.pending=Promise.resolve().then(()=>{this.element={};return this;});}
 bringToFront(){assert.ok(this.element,"Cannot focus before rendering");this.focuses++;}
};
const {CombatBarSettings,saveCombatBarSetting,openCombatBarSettings}=await import("../dist/scripts/combat-bar-settings.js");
const {COMBAT_BAR_SETTING_KEYS:keys}=await import('../dist/scripts/settings-layout.js');
const prefix='pneuma-combattools.';
function fixture(can=true){
 globalThis.document={documentElement:{hasAttribute:()=>false}};
 const rows=keys.map(key=>({id:prefix+key,key,name:'Native '+key,hint:'Native hint',value:'stored',choices:{native:'Native choice'}}));
 const writes=[],values=new Map([['combatBarNameOnly',true],['combatBarOrientation','vertical']]);
 const definitions=new Map(keys.map(key=>[prefix+key,{config:true,name:'Native '+key,hint:'Native hint',scope:key==='combatBarDefaultMovement'?'world':'user',type:key==='combatBar'||key==='combatBarNameOnly'?Boolean:String,choices:key==='combatBarOrientation'?{vertical:'Vertical',horizontal:'Horizontal'}:undefined}]));
 class DataField {constructor(options){Object.assign(this,options);}}
 foundry.data={fields:{DataField,BooleanField:class extends DataField{},StringField:class extends DataField{}}};
 globalThis.game={i18n:{localize:text=>text},user:{can:()=>can},settings:{settings:definitions,get:(_m,k)=>values.get(k),set:async(_m,k,v)=>{writes.push([k,v]);values.set(k,v)}}};
 return {rows,writes,values,definitions};
}
test('compact window renders native rows in exactly the Module Settings group order',async()=>{
 const f=fixture();
 const {settings}=await new CombatBarSettings()._prepareContext();
 assert.deepEqual(settings.map(row=>row.field.name),f.rows.map(row=>row.id));
 assert.ok(!settings.some(row=>row.field.name===prefix+"combatBar"));
 assert.ok(settings.every(row=>row.field.hint==="Native hint"));
});
test('native permissions omit world settings for players and save-time checks reject them',async()=>{
 fixture(false);
 const {settings}=await new CombatBarSettings()._prepareContext();
 assert.equal(settings.length,keys.length-1);
 await assert.rejects(saveCombatBarSetting(prefix+'combatBarDefaultMovement','free'),/cannot change/);
});
test('edits update only the selected setting and validate checkboxes and choices',async()=>{
 const f=fixture();await saveCombatBarSetting(prefix+'combatBarOrientation','horizontal');
 await saveCombatBarSetting(prefix+'combatBarNameOnly',false);
 assert.deepEqual(f.writes,[['combatBarOrientation','horizontal'],['combatBarNameOnly',false]]);
 await saveCombatBarSetting(prefix+'combatBarNameOnly',false);assert.equal(f.writes.length,2);
 await assert.rejects(saveCombatBarSetting(prefix+'combatBarNameOnly','false'),/checkbox/);
 await assert.rejects(saveCombatBarSetting(prefix+'combatBarOrientation','diagonal'),/choice/);
 await assert.rejects(saveCombatBarSetting(prefix+'npcAutoEvasion',true),/Unknown/);
 await assert.rejects(saveCombatBarSetting('other.combatBar',true),/Unknown/);
});

test('opening and reopening waits for native rendering before focusing the window',async()=>{
 openCombatBarSettings();
 assert.equal(lastWindow.focuses,0);
 await lastWindow.pending;
 assert.equal(lastWindow.focuses,1);
 const window=lastWindow;window.element=[];
 openCombatBarSettings();
 assert.equal(lastWindow,window);
 await window.pending;
 assert.equal(window.focuses,2);
});

test('players can save the turn glow color and invalid colors are rejected',async()=>{
 const f=fixture(false);
 await saveCombatBarSetting(prefix+'combatBarTurnGlow','#00ccff');
 await assert.rejects(saveCombatBarSetting(prefix+'combatBarTurnGlow','invalid'),/color/);
 assert.deepEqual(f.writes,[['combatBarTurnGlow','#00ccff']]);
});

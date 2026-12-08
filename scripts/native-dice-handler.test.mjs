import test from 'node:test';
import assert from 'node:assert/strict';
import {cprModuleURL} from '../dist/scripts/cpr-module-url.js';
import {rollHidden,diceJSON,showSavedDice} from '../dist/scripts/native-combat.js';
const path='modules/rolls/cpr-rolls.js';
const local='/systems/cyberpunk-red-core/'+path;
const cdn='https://assets.forge-vtt.com/bazaar/systems/cyberpunk-red-core/v13/';
const handler=cdn+path;
function environment(scripts=[],resources=[]){
  globalThis.foundry={utils:{getRoute:path=>'/'+path}};
  globalThis.document={querySelectorAll:()=>scripts.map(src=>({src}))};
  Object.defineProperty(globalThis,'performance',{configurable:true,value:{getEntriesByType:()=>resources.map(name=>({name}))}});
}
test('running CPR script takes precedence over a second module URL and survives timing eviction',()=>{
  environment([cdn+'cpr.js'],['https://example.test'+local,handler]);
  assert.equal(cprModuleURL(path),handler);
  environment([cdn+'cpr.js']);assert.equal(cprModuleURL(path),handler);
  environment(['https://example.test/systems/cyberpunk-red-core/cpr.js']);
  assert.equal(cprModuleURL(path),'https://example.test'+local);
});
test('resource fallback preserves exact URL and ignores unrelated packages',()=>{
  environment([],['https://example.test/modules/unrelated/modules/rolls/cpr-rolls.js',handler+'?version=1']);
  assert.equal(cprModuleURL(path),handler+'?version=1');
  environment();assert.equal(cprModuleURL(path),local);
});
test('evaluated CPR rolls stay silent until their saved dice are revealed once',async()=>{
  const calls=[],user={id:'user'};
  globalThis.game={user,users:new Map([['user',user]]),dice3d:{showForRoll:(...args)=>calls.push(args)}};
  globalThis.Roll={fromJSON:JSON.parse};
  const roll={async roll(){this.total=6;},toJSON(){return {total:this.total};}};
  await rollHidden(roll);assert.equal(roll.total,6);assert.equal(calls.length,0);
  await showSavedDice(diceJSON(roll),'selfroll',user.id);
  assert.deepEqual(calls,[[{total:6},user,true,['user'],false]]);
});

test('route prefix is retained when the CPR entry script and resource timing are unavailable',()=>{
  environment();
  globalThis.foundry={utils:{getRoute:path=>'/table/'+path}};
  assert.equal(cprModuleURL(path),'/table'+local);
});

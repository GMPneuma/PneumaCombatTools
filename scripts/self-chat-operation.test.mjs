import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installMockLibWrapper} from './lib-wrapper-fixture.mjs';
import {installSelfOperationCapture,selfOperationUser,selfUserFromContent} from '../dist/scripts/self-chat-operation.js';

test('AppV2 confirmation captures Self before key release and preserves the native renderer',async()=>{
  installMockLibWrapper();globalThis.game={user:{id:'roller'}};
  const hooks=new Map(),confirm=new EventTarget();
  globalThis.Hooks={on:(name,callback)=>hooks.set(name,callback)};
  let held=false;
  class NativeRoll {
    handleRollDialog(){return true;}
    async roll(){}
    async render(){return '<div>native dice</div>';}
  }
  const renderer={async RenderRollCard(roll){return {content:'<section>'+await roll.render()+'</section>',rolls:[roll],speaker:{actor:'actor'}};}};
  installSelfOperationCapture(NativeRoll.prototype,renderer,()=>held);
  const privateRoll=new NativeRoll(),publicRoll=new NativeRoll();
  hooks.get('renderCPRRollDialog')({rollData:privateRoll},{querySelector:()=>confirm});
  held=true;confirm.dispatchEvent(new Event('click'));held=false;
  await Promise.all([privateRoll.roll(),publicRoll.roll()]);
  assert.equal(selfOperationUser(privateRoll),'roller');assert.equal(selfOperationUser(publicRoll),undefined);
  const card=await renderer.RenderRollCard(privateRoll);
  assert.equal(selfUserFromContent(card.content),'roller');assert.equal(card.rolls[0],privateRoll);
  assert.deepEqual(card.speaker,{actor:'actor'});
  assert.equal(selfUserFromContent((await renderer.RenderRollCard(publicRoll)).content),undefined);
  assert.equal(Object.hasOwn(privateRoll,'render'),false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {installChatRenderGuard} from '../dist/scripts/chat-render-guard.js';
import {installMockLibWrapper} from './lib-wrapper-fixture.mjs';

const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
function fixture(guard=true) {
  globalThis.CSS={escape:String};
  // Match v13: both public operations use one queue. Update inserts through the private method.
  class Log {
    cards=[]; queue=Promise.resolve();
    element={querySelector:()=>({querySelector:selector=>this.cards.find(card=>selector.includes('"'+card.id+'"'))})};
    #enqueue(fn) { const work=this.queue.then(fn); this.queue=work.catch(()=>{}); return work; }
    async #insert(message) {
      const html=await message.renderHTML(); this.cards.push({id:message.id,html});
      if(this.popout) await this.popout.postOne(message);
    }
    postOne(message) { return this.#enqueue(()=>this.#insert(message)); }
    updateMessage(message) { return this.#enqueue(async()=>{
      const old=this.cards.find(card=>card.id===message.id);
      if(old){const html=await message.renderHTML();this.cards.splice(this.cards.indexOf(old),1,{id:message.id,html});}
      else await this.#insert(message);
      if(this.popout) await this.popout.updateMessage(message);
    }); }
  }
  if(guard){installMockLibWrapper();installChatRenderGuard(Log.prototype);}
  let release;const gate=new Promise(resolve=>release=resolve);
  const message={id:'attack',content:'waiting',async renderHTML(){await gate;return this.content;}};
  return {Log,message,release};
}
test('reproduces native duplicate when update arrives before initial insertion',async()=>{
  const {Log,message,release}=fixture(false),log=new Log();
  const update=log.updateMessage(message);await flush();const post=log.postOne(message);
  release();await Promise.all([post,update]);assert.equal(log.cards.length,2);
});
test('update arriving first keeps one card in sidebar and popout',async()=>{
  const {Log,message,release}=fixture(),log=new Log();log.popout=new Log();
  const update=log.updateMessage(message);await flush();const post=log.postOne(message);
  release();await Promise.all([update,post]);
  for(const target of [log,log.popout])assert.equal(target.cards.length,1);
});
test('initial post and overlapping updates keep one latest card in sidebar and popout',async()=>{
  const {Log,message,release}=fixture(),log=new Log();log.popout=new Log();
  const post=log.postOne(message);await flush();
  message.content='resolved';const first=log.updateMessage(message),second=log.updateMessage(message);
  release();await Promise.all([post,first,second]);
  for(const target of [log,log.popout])assert.deepEqual(target.cards,[{id:'attack',html:'resolved'}]);
});
test('overlapping posts coalesce; a missing updated card still inserts',async()=>{
  const {Log,message,release}=fixture(),log=new Log();
  const first=log.postOne(message),second=log.postOne(message);release();await Promise.all([first,second]);
  assert.equal(log.cards.length,1);
  await log.updateMessage({...message,id:'new'});assert.equal(log.cards.length,2);
});
test('overlapping replacements use the mounted latest node',async()=>{
  const {Log,message,release}=fixture(),log=new Log();release();await log.postOne(message);
  let finish;const pause=new Promise(resolve=>finish=resolve);let renders=0;
  message.renderHTML=async()=>{const content=message.content;if(++renders===1)await pause;return content;};
  message.content='first';const first=log.updateMessage(message);await flush();
  message.content='latest';const second=log.updateMessage(message);finish();await Promise.all([first,second]);
  assert.deepEqual(log.cards,[{id:'attack',html:'latest'}]);
});
test('failed render releases pending state so a later update can recover',async()=>{
  const {Log,message,release}=fixture(),log=new Log();release();
  const normal=message.renderHTML;message.renderHTML=async()=>{throw Error('render failed');};
  await assert.rejects(log.postOne(message),/render failed/);
  message.renderHTML=normal;await log.updateMessage(message);assert.equal(log.cards.length,1);
});

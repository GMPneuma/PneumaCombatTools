import { test } from "node:test";
import assert from "node:assert/strict";
import {registerHUDMessages, postHUDMessage, listHUDMessages, dismissHUDMessage} from "../dist/scripts/hud-messages.js";
test("HUD delivery expires timed notices, retains queued notices and routes flashes without a queued row", () => {
  const entry = {}; const flashes=[];
  globalThis.game={user:{id:"self",isGM:false},modules:{get:()=>entry}};
  globalThis.Hooks={once(){}};
  registerHUDMessages(()=>{},(notice,remove)=>flashes.push({notice,remove}));
  try {
    for(let n=0;n<5;n++) postHUDMessage({source:"test",id:"queued"+n,text:"Queue "+n,mode:"queued",duration:1});
    assert.equal(listHUDMessages().length,5);
    assert.ok(listHUDMessages().every(n=>n.expires===0));
    for(let n=0;n<4;n++) postHUDMessage({source:"test",id:"timed"+n,text:"Timed",mode:"timed"});
    assert.equal(listHUDMessages().filter(n=>n.mode==="queued").length,5);
    assert.equal(listHUDMessages().filter(n=>n.mode==="timed").length,3);
    assert.ok(listHUDMessages().filter(n=>n.mode==="timed").every(n=>n.expires>Date.now()));
    postHUDMessage({source:"test",id:"flash",text:"Flash",mode:"flash"});
    assert.equal(listHUDMessages().some(n=>n.id==="flash"),false);
    assert.equal(flashes.at(-1).notice.text,"Flash");
    assert.equal(flashes.at(-1).remove,undefined);
    dismissHUDMessage("test","flash");assert.equal(flashes.at(-1).remove,true);
    assert.equal(entry.api.hud.version,3);
    assert.throws(()=>postHUDMessage({source:"test",id:"bad",text:"x",mode:"bad"}),/mode/);
    postHUDMessage({source:"attack",id:"card",text:"Incoming Attack",mode:"queued",actor:"Scene.scene.Token.token.Actor.actor",chatMessage:"card"});
    const linked=listHUDMessages().find(n=>n.source==="attack");
    assert.equal(linked.actor,"Scene.scene.Token.token.Actor.actor");assert.equal(linked.chatMessage,"card");assert.equal(linked.expires,0);
    dismissHUDMessage("attack","card");assert.equal(listHUDMessages().some(n=>n.source==="attack"),false);
    assert.throws(()=>postHUDMessage({source:"test",text:"x",mode:"timed",actor:123}),/reference/);
    assert.throws(()=>postHUDMessage({source:"test",text:"x",mode:"timed",chatMessage:""}),/reference/);
  } finally { for(const n of listHUDMessages()) dismissHUDMessage(n.source,n.id); }
});

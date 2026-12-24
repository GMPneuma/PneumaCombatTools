import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {runInNewContext} from "node:vm";

const main=await readFile(new URL("../dist/scripts/main.js",import.meta.url),"utf8");
const overrides=main.slice(main.indexOf("    CONFIG.Token.objectClass = class CombatToken"),
  main.indexOf("\n});\nconst boundCombatColumns"));

test("a missing actor cannot claim the right-click or close another token's HUD",async()=>{
  const user={isGM:true};
  const tokens={};
  const canvas={tokens,activeLayer:tokens,stage:{},controls:{ruler:{active:false}}};
  const event={getLocalPosition:()=>({x:0,y:0}),stopPropagation(){}};
  class NativeToken {
    _canHUD() { return true; }
    _onClickRight2() { return "configuration"; }
  }
  class NativeHUD {
    async bind(object) { this.object=object; }
    async close() { this.object=null; this.closed=(this.closed ?? 0)+1; }
  }
  const CONFIG={Token:{objectClass:NativeToken,hudClass:NativeHUD},Canvas:{rulerClass:{canMeasure:false}}};
  let hud;
  runInNewContext("let selection;\n"+overrides,{
    CONFIG,canvas,game:{user},usesNetHud:()=>false,selectedAttacker:()=>healthy,tokenHUD:()=>hud,
  });
  hud=new CONFIG.Token.hudClass();
  const healthy=Object.assign(new CONFIG.Token.objectClass(),{actor:{type:"character"},isVisible:true});
  const other=Object.assign(new CONFIG.Token.objectClass(),{actor:{type:"character"},isVisible:true});
  const orphan=Object.assign(new CONFIG.Token.objectClass(),{actor:null,isVisible:true});
  await hud.bind(healthy);

  assert.equal(orphan._canHUD(user,event),false);
  assert.equal(orphan._onClickRight(event),false);
  assert.equal(orphan._onUnclickRight(event),false);
  assert.equal(orphan._onClickRight2(event),"configuration");
  await hud.bind(orphan);
  assert.equal(hud.object,healthy);
  assert.equal(hud.closed,undefined);

  assert.equal(other._canHUD(user,event),true);
  other._onClickRight(event);
  other._onUnclickRight(event);
  assert.equal(hud.object,other);
});

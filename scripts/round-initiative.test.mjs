import test from "node:test";
import assert from "node:assert/strict";
import {registerRoundInitiative} from "../dist/scripts/round-initiative.js";

for (const scenario of ["permanent failure", "handoff", "retry failed score","NPC rerolls", "skip defeated", "player wins opening", "player rolls after Next"]) {
  test(scenario, async () => {
    const playerScenario=scenario.startsWith("player");
    const gm={id:"gm",isGM:true}, player={id:"pc",active:true};
    const handlers=new Map();
    globalThis.Hooks={on:(key,fn)=>{handlers.set(key,fn);return 1},off:key=>handlers.delete(key),once:(_key,fn)=>fn()};
    const warnings=[];
    globalThis.ui={notifications:{warn:text=>warnings.push(text),error:assert.fail}};
    const rolled=[];
    const rows=["old","new","third"].map((id,i)=>({id,token:{},actor:{id,type:"character"},players:[player],isOwner:true,
      isNPC:!playerScenario || i!==1,isDefeated:scenario==="skip defeated" && i===1,initiative:playerScenario && i===1?null:3-i}));
    const sorted=()=>rows.slice().sort((a,b)=>(b.initiative??-100)-(a.initiative??-100));
    const combat={id:"fight",turn:0,round:2,previous:{round:1},settings:{skipDefeated:scenario==="skip defeated"},combatants:Object.assign(rows,{has:id=>rows.some(row=>row.id===id)}),
      get turns(){return sorted()},async updateEmbeddedDocuments(_type,updates){for(const u of updates)rows.find(r=>r.id===u._id).initiative=u.initiative},
      clone(){let updates;return {updateSource:data=>{updates=data.combatants},setupTurns:()=>rows.map(row=>({...row,...updates.find(u=>u._id===row.id)})).sort((a,b)=>(b.initiative??-100)-(a.initiative??-100))}},
      async rollInitiative(ids){for(const id of ids){
        rolled.push(id);
        if(scenario==="permanent failure" && id==="new")throw Error("permanent");
        if(scenario==="handoff" && id==="old")game.users.activeGM={id:"other"};
        if(scenario==="retry failed score" && id==="new" && rolled.length===2)throw Error("transient roll failure");
        if(scenario.endsWith("Next") && id==="new"){
          combat.turn=this.turns.findIndex(row=>row.id==="third");
          combat.previous.round=2;
          handlers.get("updateCombat")(combat,{turn:combat.turn});
        }
        const current=this.turns[this.turn],row=rows.find(r=>r.id===id),value={old:5,new:20,third:10}[id],options={};
        handlers.get("preUpdateCombatant")(row,{initiative:value},options);row.initiative=value;
        this.turn=options.combatTurn??this.turns.indexOf(current);
      }}
    };
    for(const row of rows)row.parent=combat;
    globalThis.game={user:player,users:{activeGM:gm},combats:new Map([[combat.id,combat]]),settings:{register(){},get:()=>true}};
    registerRoundInitiative();
    handlers.get("updateCombat")(combat,{round:2,turn:0});
    assert.deepEqual(rolled,[]);
    game.user=gm;
    handlers.get("updateCombat")(combat,{round:2,turn:0});
    await new Promise(resolve=>setImmediate(resolve));
    if(scenario==="handoff"){
      assert.deepEqual(rolled,["old"]);
      game.combats=[combat];
      handlers.get("userConnected")();
      game.users.activeGM=gm;
      handlers.get("userConnected")();
      await new Promise(resolve=>setImmediate(resolve));
    }
    if(scenario==="permanent failure"){
      assert.match(warnings[0],/kept the previous score/);
      assert.deepEqual(rows.map(r=>r.initiative),[5,2,10]);
      assert.deepEqual(rolled,["old","new","third","new"]);
      return;
    }
    assert.equal(combat.turns[combat.turn].id,["skip defeated","player rolls after Next"].includes(scenario)?"third":"new");
    assert.deepEqual(rolled,scenario==="retry failed score"?["old","new","third","new"]:["old","new","third"]);
    assert.equal(handlers.has("preUpdateCombatant"),false);
  });
}


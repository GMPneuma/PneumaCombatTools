import test from "node:test";
import assert from "node:assert/strict";
import {registerRoundInitiative} from "../dist/scripts/round-initiative.js";

for (const scenario of ["NPC rerolls", "skip defeated", "player wins opening", "player rolls after Next"]) {
  test(scenario, async () => {
    const playerScenario=scenario.startsWith("player");
    const gm={id:"gm",isGM:true}, player={id:"pc",active:true};
    const handlers=new Map();
    globalThis.Hooks={on:(key,fn)=>{handlers.set(key,fn);return 1},off:key=>handlers.delete(key),once:(_key,fn)=>fn()};
    let socket,confirm;
    globalThis.foundry={applications:{api:{DialogV2:{confirm:()=>new Promise(resolve=>{confirm=resolve})}}}};
    const rows=["old","new","third"].map((id,i)=>({id,token:{},actor:{id,type:"character"},players:[player],isOwner:true,
      isNPC:!playerScenario || i!==1,isDefeated:scenario==="skip defeated" && i===1,initiative:playerScenario && i===1?null:3-i}));
    const sorted=()=>rows.slice().sort((a,b)=>(b.initiative??-100)-(a.initiative??-100));
    const combat={id:"fight",turn:0,round:2,previous:{round:1},settings:{skipDefeated:scenario==="skip defeated"},combatants:Object.assign(rows,{has:id=>rows.some(row=>row.id===id)}),
      get turns(){return sorted()},async updateEmbeddedDocuments(_type,updates){for(const u of updates)rows.find(r=>r.id===u._id).initiative=u.initiative},
      clone(){let updates;return {updateSource:data=>{updates=data.combatants},setupTurns:()=>rows.map(row=>({...row,...updates.find(u=>u._id===row.id)})).sort((a,b)=>(b.initiative??-100)-(a.initiative??-100))}},
      async rollInitiative(ids){for(const id of ids){const current=this.turns[this.turn],row=rows.find(r=>r.id===id),value={old:5,new:20,third:10}[id],options={};
        handlers.get("preUpdateCombatant")(row,{initiative:value},options);row.initiative=value;
        this.turn=options.combatTurn??this.turns.indexOf(current);
      }}
    };
    for(const row of rows)row.parent=combat;
    globalThis.game={user:playerScenario?player:gm,users:{activeGM:gm},combats:new Map([[combat.id,combat]]),settings:{register(){},get:()=>true},socket:{on:(_channel,fn)=>{socket=fn},emit(){}}};
    registerRoundInitiative();
    handlers.get("updateCombat")(combat,{round:2,turn:0});
    if(playerScenario){
      socket({roundInitiative:true,combatId:"fight",round:2});
      if(scenario.endsWith("Next")){combat.turn=1;combat.previous.round=2;handlers.get("updateCombat")(combat,{round:2,turn:1})}
      confirm(true);
    }
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(combat.turns[combat.turn].id,["skip defeated","player rolls after Next"].includes(scenario)?"third":"new");
    assert.equal(handlers.has("preUpdateCombatant"),false);
  });
}


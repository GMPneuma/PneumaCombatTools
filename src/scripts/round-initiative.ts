import {primaryGM} from "./shared.js";

const MODULE = "pneuma-combattools";
const SETTING = "rerollRoundInitiative";

declare global {
  interface SettingConfig {
    "pneuma-combattools.rerollRoundInitiative": boolean;
  }
}

function eligible(row: Combatant) {
  return !!row.token && !!row.actor && String(row.actor.type) !== "container";
}

// Once turns advance, later rolls must preserve the acting combatant.
const openingRound = new WeakMap<Combat,number>();

async function rollForRound(combat: Combat, ids: string[], round: number) {
  const hook = Hooks.on("preUpdateCombatant", (row, changes, options) => {
    if (row.parent !== combat || !ids.includes(row.id!) || typeof changes.initiative !== "number" ||
        combat.round !== round || openingRound.get(combat) !== round || combat.turn === null) return;
    let first = 0;
    if (combat.settings.skipDefeated && combat.turns.some(turn => turn.isDefeated)) {
      // Use the system's own ordering, including tie breakers, with the pending CPR roll.
      const preview = combat.clone();
      preview.updateSource({combatants: [{_id: row.id!, initiative: changes.initiative}]});
      first = Math.max(0, preview.setupTurns().findIndex(turn => !turn.isDefeated));
    }
    Object.assign(options, {combatTurn: first, turnEvents: false});
  });
  try {
    // CPR writes each score separately. Let v13 preserve the acting combatant for late rolls.
    await combat.rollInitiative(ids, {updateTurn: false});
  } finally {
    Hooks.off("preUpdateCombatant", hook);
  }
}

async function startRound(combat: Combat, round: number, resume = false) {
  const rows = combat.combatants.filter(row => eligible(row) && (!resume || row.initiative == null));
  const previous=new Map(rows.map(row=>[row.id!,row.initiative]));
  const resets = rows.filter(row => row.initiative != null).map(row => ({_id: row.id!, initiative: null}));
  if (resets.length) await combat.updateEmbeddedDocuments("Combatant", resets);
  // RED derives ICE and Demon scores from the highest ordinary initiative.
  const netActor = (row: Combatant) => ["blackIce", "demon"].includes(String(row.actor?.type));
  const retry: Combatant[]=[];
  const errors: string[]=[];
  const current=()=>combat.round===round && primaryGM()?.id===game.user?.id;
  const pending=(row:Combatant)=>combat.combatants.has(row.id!) && row.initiative==null;
  for(const group of [rows.filter(row=>!netActor(row)),rows.filter(netActor)]) {
    // Finish ordinary scores before RED derives Black ICE and Demon initiative.
    retry.length=0;
    for(const pass of [group,retry])for(const row of pass){
      if(!current())return;
      if(!game.settings!.get(MODULE,SETTING))break;
      if(!pending(row))continue;
      try{await rollForRound(combat,[row.id!],round);}
      catch(error){
        if(pass===retry || !pending(row))errors.push(String(error));
      }
      if(pass!==retry && pending(row))retry.push(row);
    }
    if(!current())return;
    const restore=group.filter(pending).flatMap(row=>{
      const initiative=previous.get(row.id!);
      errors.push((row.name??row.id)+" "+(initiative==null?"needs initiative":"kept the previous score"));
      return initiative==null?[]:[{_id:row.id!,initiative}];
    });
    if(restore.length)await combat.updateEmbeddedDocuments("Combatant",restore);
  }
  if(errors.length)ui.notifications!.warn(errors.join(". "));
}

export function registerRoundInitiative() {
  game.settings!.register<boolean, typeof MODULE, typeof SETTING>(MODULE, SETTING, {
    name: "Reroll Initiative every round",
    hint: "Automatically reroll player and NPC initiative when combat advances to a new round.",
    scope: "world", config: true, type: Boolean, default: false,
  });
  // A second connected GM can take over after the original GM reset the scores.
  let wasPrimary = false;
  const checkAuthority = () => {
    const active = !!game.user?.isGM && primaryGM()?.id === game.user.id;
    const gained = active && !wasPrimary;
    wasPrimary = active;
    if (!gained || !game.settings!.get(MODULE, SETTING)) return;
    for (const combat of game.combats ?? []) {
      const round = openingRound.get(combat);
      if (round && round === combat.round)
        void startRound(combat, round, true).catch(error => ui.notifications!.error(String(error)));
    }
  };
  Hooks.once("ready", checkAuthority);
  Hooks.on("userConnected", checkAuthority);
  Hooks.on("updateUser", checkAuthority);
  Hooks.on("updateCombat", (combat, changes) => {
    const previous = combat.previous?.round;
    if (changes.round == null && changes.turn === undefined) return;
    openingRound.delete(combat);
    if (typeof changes.round !== "number" || previous == null || previous < 1 || changes.round <= previous ||
        !game.settings!.get(MODULE, SETTING)) return;
    openingRound.set(combat, changes.round);
    if (!game.user?.isGM || primaryGM()?.id !== game.user.id) return;
    wasPrimary = true;
    void startRound(combat, changes.round).catch(error => ui.notifications!.error(String(error)));
  });
}

import {confirmCombatDialog} from "./combat-dialog.js";
import {escapeHTML, primaryGM} from "./shared.js";

const MODULE = "pneuma-combattools";
const SETTING = "rerollRoundInitiative";
const channel = "module." + MODULE;

declare global {
  interface SettingConfig {
    "pneuma-combattools.rerollRoundInitiative": boolean;
  }
}

function playerFor(row: Combatant) {
  const owners = row.players.filter(user => user.active && !user.isGM);
  return owners.find(user => user.character?.id === row.actor?.id) ?? owners[0];
}

function eligible(row: Combatant) {
  return !!row.token && !!row.actor && String(row.actor.type) !== "container";
}

// A deliberate turn change closes the opening, even if a player still has a roll dialog open.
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

async function startRound(combat: Combat, round: number) {
  const rows = combat.combatants.filter(eligible);
  const resets = rows.filter(row => row.initiative != null).map(row => ({_id: row.id!, initiative: null}));
  if (resets.length) await combat.updateEmbeddedDocuments("Combatant", resets);
  const npcs = rows.filter(row => row.isNPC);
  // CPR places Black ICE and Demons relative to the highest existing initiative.
  const netActor = (row: Combatant) => ["blackIce", "demon"].includes(String(row.actor?.type));
  npcs.sort((a, b) => Number(netActor(a)) - Number(netActor(b)));
  for (const row of npcs) {
    if (combat.round !== round) return;
    if (combat.combatants.has(row.id!)) await rollForRound(combat, [row.id!], round);
  }
  if (combat.round === round && rows.some(row => !row.isNPC)) {
    game.socket!.emit(channel, {roundInitiative: true, combatId: combat.id, round});
  }
}

async function promptPlayer(combat: Combat, round: number) {
  const pending = () => combat.combatants.filter(row => eligible(row) && !row.isNPC &&
    row.initiative == null && row.isOwner && playerFor(row)?.id === game.user?.id);
  const rows = pending();
  if (!rows.length) return;
  const names = rows.map(row => escapeHTML(row.name)).join(", ");
  if (!await confirmCombatDialog("Roll Initiative", `<p>Roll initiative for ${names} for round ${round}?</p>`)) return;
  if (game.combats?.get(combat.id!) !== combat || combat.round !== round || !game.settings!.get(MODULE, SETTING)) return;
  const ids = pending().filter(row => rows.includes(row)).map(row => row.id!);
  if (ids.length) await rollForRound(combat, ids, round);
}

export function registerRoundInitiative() {
  game.settings!.register<boolean, typeof MODULE, typeof SETTING>(MODULE, SETTING, {
    name: "Reroll Initiative every round",
    hint: "When combat advances to a new round, reroll NPC initiative and prompt players to roll for their combatants.",
    scope: "world", config: true, type: Boolean, default: false,
  });
  Hooks.on("updateCombat", (combat, changes) => {
    const previous = combat.previous?.round;
    if (changes.round == null && changes.turn === undefined) return;
    openingRound.delete(combat);
    if (typeof changes.round !== "number" || previous == null || previous < 1 || changes.round <= previous ||
        !game.settings!.get(MODULE, SETTING)) return;
    openingRound.set(combat, changes.round);
    if (!game.user?.isGM || primaryGM()?.id !== game.user.id) return;
    void startRound(combat, changes.round).catch(error => ui.notifications!.error(String(error)));
  });
  Hooks.once("ready", () => game.socket!.on(channel, (packet: {roundInitiative?: boolean; combatId?: string; round?: number}) => {
    if (!packet?.roundInitiative || !packet.combatId || game.user?.isGM || !game.settings!.get(MODULE, SETTING)) return;
    const combat = game.combats?.get(packet.combatId);
    if (combat && packet.round !== undefined && combat.round === packet.round) {
      void promptPlayer(combat, packet.round).catch(error => ui.notifications!.error(String(error)));
    }
  }));
}

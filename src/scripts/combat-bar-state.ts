import {displayedEncounter,sceneEncounter} from "./encounter.js";
const MODULE = "pneuma-combattools";
export const MOVEMENT_MODES = {
  default: "Default", none: "No Movement", combat: "Combat Move",
} as const;
export type MovementMode = keyof typeof MOVEMENT_MODES;

declare global {
  interface SettingConfig {
    "pneuma-combattools.combatBar": boolean;
    "pneuma-combattools.combatBarNameOnly": boolean;
    "pneuma-combattools.combatBarArtwork": "actor" | "token";
    "pneuma-combattools.combatBarUnlinkedTokenArt": boolean;
    "pneuma-combattools.combatBarTurnGlow": string;
    "pneuma-combattools.combatBarSize": string;
    "pneuma-combattools.combatBarFullWidth": boolean;
    "pneuma-combattools.combatBarResizeMacros": boolean;
    "pneuma-combattools.combatBarDock": "bottom-left" | "top-right" | "top-center" | "bottom-docked";
    "pneuma-combattools.combatBarOrientation": "vertical" | "horizontal";
    "pneuma-combattools.combatBarMinimized": boolean;
    "pneuma-combattools.combatBarMovement": MovementMode;
    "pneuma-combattools.combatBarDefaultMovement": MovementMode;
  }
}

export function validMode(value: unknown): MovementMode {
  return typeof value === "string" && Object.hasOwn(MOVEMENT_MODES, value) ? value as MovementMode : "default";
}

interface NetCombatContext {
  meatspaceSceneUuid: string;
  combatId: string | null;
  awaitingInitiative?: boolean;
}

interface NetToolsApi {
  getCombatContext?: (scene: Scene) => NetCombatContext | undefined;
  getAvatarCombatant?: (token: TokenDocument) => Combatant | undefined;
  getNetActionReadout?: (token: TokenDocument) => {text:string;description:string;blocked:boolean;empty:boolean;docked?:boolean} | undefined;
}

function netToolsApi(): NetToolsApi | undefined {
  const module = game.modules?.get("pneuma-nettools") as {
    active: boolean;
    api?: NetToolsApi;
  } | undefined;
  return module?.active ? module.api : undefined;
}

export function netCombatContext(scene: Scene | null | undefined): NetCombatContext | undefined {
  return scene ? netToolsApi()?.getCombatContext?.(scene) : undefined;
}

export function netActionReadout(token: TokenDocument) {
  return netToolsApi()?.getNetActionReadout?.(token);
}

/** NET runs follow their bound meatspace encounter. Ordinary scenes use their local encounter. */
export function barCombat(sceneId: string | null | undefined = canvas!.scene?.id): Combat | undefined {
  const scene = sceneId === canvas?.scene?.id ? canvas?.scene : sceneId && game.scenes?.get(sceneId);
  const context = scene ? netCombatContext(scene) : undefined;
  if (!context) return displayedEncounter(sceneId);
  const combat = context.combatId ? game.combats?.get(context.combatId) : undefined;
  if (!combat?.active || (!combat.started && !context.awaitingInitiative)) return;
  const onMeatspace=combat.scene ? combat.scene.uuid===context.meatspaceSceneUuid : combat.combatants.some(row=>
    (row.sceneId && `Scene.${row.sceneId}`===context.meatspaceSceneUuid) || row.token?.parent?.uuid===context.meatspaceSceneUuid);
  return onMeatspace ? combat : undefined;
}

export function movementMode(): MovementMode {
  const mode = validMode(game.settings!.get(MODULE, "combatBarMovement"));
  // Combat Move has no restriction once all active encounters have ended.
  return mode === "combat" && !game.combats?.some(combat => combat.active && combat.started) ? "default" : mode;
}

export interface BarEntry {
  id: string;
  name: string;
  img: string;
  fallbackImg?: string;
  artworkToken?: TokenDocument;
  token?: Token;
  combatant?: Combatant;
  actor?: Actor;
  active: boolean;
  hidden: boolean;
  defeated: boolean;
}

export function barEntries(combat = barCombat()): BarEntry[] {
  const user = game.user;
  if (!user || !canvas?.ready) return [];
  const useToken = game.settings!.get(MODULE, "combatBarArtwork") === "token";
  const unlinked = !useToken && game.settings!.get(MODULE, "combatBarUnlinkedTokenArt");
  function artwork(actor: Actor | null | undefined, token?: TokenDocument | null) {
    const placeholder = "icons/svg/mystery-man.svg";
    const actorArt = actor?.img === placeholder ? undefined : actor?.img;
    const tokenArt = token?.texture?.src === placeholder ? undefined : token?.texture?.src;
    const preferToken = useToken || (unlinked && token?.actorLink === false);
    const primary = preferToken ? tokenArt : actorArt;
    const alternate = preferToken ? actorArt : tokenArt;
    const img = primary || alternate || placeholder;
    const fallbackImg = alternate && alternate !== img ? alternate : undefined;
    // A dynamic token often shares its source path with the actor portrait.
    const artworkToken = token && tokenArt && (preferToken || tokenArt !== actorArt) ? token : undefined;
    return {img, fallbackImg, artworkToken};
  }
  if (combat) return combat.turns.filter(combatant => combatant.visible && String((combatant.actor ?? combatant.token?.actor)?.type) !== "container").map(combatant => ({
    id: combatant.id!, name: combatant.name ?? combatant.actor?.name ?? "Combatant",
    ...artwork(combatant.actor, combatant.token),
    token: combatant.sceneId === canvas!.scene?.id ? combatant.token?.object ?? undefined : undefined,
    combatant, active: combatant.id === combat.combatant?.id,
    hidden: combatant.hidden || !!combatant.token?.hidden, defeated: combatant.isDefeated,
  }));

  const actors = new Map<string, Actor>();
  const users = user.isGM ? Array.from(game.users?.values() ?? []).filter(player => player.active && !player.isGM) : [user];
  for (const player of users) {
    const actor = player.character;
    if (actor && String(actor.type) !== "container" && (user.isGM || actor.testUserPermission(user, "OBSERVER"))) actors.set(actor.id!, actor);
  }
  return [...actors.values()].map(actor => {
    const token = canvas!.tokens?.placeables.find(token => token.actor?.id === actor.id && !token.isPreview && (user.isGM || !token.document.hidden && token.isVisible));
    return {
      id: `actor:${actor.id}`, name: actor.name!, ...artwork(actor, token?.document), actor, token,
      active: false, hidden: false, defeated: false,
    };
  });
}

export function canEndTurn(combat: Combat | undefined): boolean {
  if (!combat?.started || !game.user) return false;
  if (game.user.isGM) return true;
  return !!combat.combatant?.actor?.testUserPermission(game.user, "OWNER");
}

export function movementBlocked(doc: TokenDocument, changes: Record<string, unknown>, userId: string): boolean {
  if (game.users?.get(userId)?.isGM) return false;
  if (!["x", "y", "elevation"].some(key => key in changes && changes[key] !== foundry.utils.getProperty(doc._source, key))) return false;
  let combat:Combat|undefined;
  try{combat=sceneEncounter(doc.parent?.id);}catch(error){ui.notifications!.warn((error as Error).message);return true;}
  const mode = movementMode();
  if (mode === "none") return true;
  if (mode !== "combat") return false;
  const row = netToolsApi()?.getAvatarCombatant?.(doc);
  if (row) {
    const fight = row.parent, user = game.users?.get(userId);
    return !(fight?.active && fight.started && fight.combatant?.id === row.id && user && row.actor?.testUserPermission(user, "OWNER"));
  }
  // Compare token UUIDs, not actors: a second token of the same actor has a separate turn.
  return combat?.combatant?.token?.uuid !== doc.uuid;
}

export function registerBarMovement(refresh: () => void): void {
  const warnings = new Map<MovementMode,number>();
  game.settings!.register<string, typeof MODULE, "combatBarMovement">(MODULE, "combatBarMovement", {
    scope: "world", config: false, type: String, default: "default", onChange: refresh,
  });
  game.settings!.register<string, typeof MODULE, "combatBarDefaultMovement">(MODULE, "combatBarDefaultMovement", {
    name: "Combat bar: movement for new combats",
    hint: "Select the shared player movement mode automatically when a new encounter starts.",
    scope: "world", config: false, type: String, choices: MOVEMENT_MODES, default: "default",
    onChange: refresh,
  });
  type StartOptions = {pneumaBarCombatStarted?: boolean};
  // Carry the transition through the native update; only a successful start changes the shared mode.
  Hooks.on("preUpdateCombat", (combat: Combat, changes: Record<string, unknown>, options) => {
    (options as StartOptions).pneumaBarCombatStarted = !combat.started && Number(changes.round) > 0;
  });
  Hooks.on("updateCombat", (combat: Combat, _changes: unknown, options) => {
    if (!(options as StartOptions | undefined)?.pneumaBarCombatStarted || !combat.started) return;
    const gm = game.users?.activeGM;
    if (gm?.id !== game.user?.id) return;
    void game.settings!.set(MODULE, "combatBarMovement", validMode(game.settings!.get(MODULE, "combatBarDefaultMovement")))
      .catch(error => ui.notifications!.error(String(error)));
  });
  Hooks.on("preUpdateToken", (doc: TokenDocument, changes: Record<string, unknown>, _options: unknown, userId: string) => {
    if (!movementBlocked(doc, changes, userId)) return;
    const mode = movementMode(), now = Date.now();
    if (now - (warnings.get(mode) ?? -Infinity) >= 5000) {
      warnings.set(mode,now);
      ui.notifications!.warn(mode === "none"
        ? "Token movement is paused by the GM." : "Combat Move: wait for this token's turn.");
    }
    return false;
  });
}

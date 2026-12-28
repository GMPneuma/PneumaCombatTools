import {tokenEncounter,encounterRef,resolveEncounter} from "../encounter.js";
import { requireCombatSocket } from "../socket-health.js";
import { showSavedDice, messageDiceAudience } from "../native-combat.js";
import { availableQuickhacks, quickhackId, quickhackLookup, MODULE, type QuickhackItem } from "./availability.js";
import { getQuickhack } from "./catalog.js";
import { enabled, label, mode, routing } from "./settings.js";
import { roleFor, canOperate, criticalD10, gmAudience, nativeQuickhackRoll, publicAudience } from "./rolls.js";
import { escapeHTML, postResult, type QuickhackResult } from "./messages.js";
import { isQuickhackSuccessful, isQuickhackTargetAlerted, isTargetAware, isWithinJackInRange } from "./rules.js";
import { resolveJackInRouting, resolveQuickhackRouting } from "./routing-config.js";
import { requestEffect } from "./effects.js";
import { activeConnection, establishConnection, isEjected } from "./connections.js";
import { hasQuickhackSight } from "./sight.js";

import {selfIce} from "./self-ice.js";

export const actorQuickhacks = (actor: Actor) => {
  if (!enabled()) return [];
  const lookup = quickhackLookup();
  const items = [...actor.items] as unknown as QuickhackItem[];
  const hacks = availableQuickhacks(items, mode(), true, lookup);
  const icons = (source: Iterable<QuickhackItem>) => {
    const result = new Map<string, string>();
    for (const item of source) {
      if (!item.img) continue;
      const id = quickhackId(item, lookup);
      if (id && !result.has(id)) result.set(id, item.img);
    }
    return result;
  };
  const owned = icons(items);
  const world = hacks.some(hack => !hack.img && !owned.get(hack.id))
    ? icons([...game.items ?? []] as unknown as QuickhackItem[]) : new Map<string, string>();
  return hacks.map(hack => ({
    ...hack, img: hack.img || owned.get(hack.id)
      || world.get(hack.id)
      || (hack.tier==="Custom"?`modules/${MODULE}/styles/quickhack-gray.png`:`modules/${MODULE}/styles/quickhacks/${hack.id}-gray.png`),
  }));
};
export function validTokens(source: Token, target: Token) {
  if (!enabled() || !source.actor || !target.actor || ["container", "blackIce", "demon"].includes(String(source.actor.type)) || ["container", "blackIce", "demon"].includes(String(target.actor.type)) || !canOperate(source.actor)
    || source === target || !target.isVisible || !roleFor(source.actor)
    || canvas!.tokens?.get(source.id!) !== source || canvas!.tokens?.get(target.id!) !== target) return false;
  const distance = Number(canvas!.scene?.grid.distance);
  if (!(distance > 0) || !canvas!.grid) return false;
  return isWithinJackInRange(canvas!.grid.measurePath([source.center, target.center], {}).distance / distance);
}
interface NetActions {
  getQuickhackAction(body: TokenDocument): {key: string; reason?: string} | undefined;
  spendQuickhackAction(body: TokenDocument, key: string): Promise<void>;
}
export function quickhackBudget(body: TokenDocument) {
  const net = game.modules?.get("pneuma-nettools") as {active?: boolean; api?: Partial<NetActions>} | undefined;
  if (!net?.active || !net.api?.getQuickhackAction || !net.api.spendQuickhackAction) return;
  const state = net.api.getQuickhackAction(body);
  if (state) return {...state, spend: net.api.spendQuickhackAction};
}

const pending = new Set<string>();
export async function executeQuickhack(source: Token, target: Token, id: string, skipDialog = false) {
  try { requireCombatSocket(); } catch (error) { ui.notifications!.error((error as Error).message); return; }
  if (!validTokens(source, target)) {
    if (enabled()) ui.notifications!.warn("QuickHack requires an owned Netrunner token and another visible target within 25 squares.");
    return;
  }
  if (!hasQuickhackSight(source, target)) { ui.notifications!.warn("Line of sight to this target is required for Jack-In and QuickHack."); return; }
  const actor = source.actor!;
  if (pending.has(actor.uuid)) return;
  let combat:Combat|undefined;
  try{combat=tokenEncounter(source.document.parent?.id,[source.document.uuid,target.document.uuid]);}catch(error){ui.notifications!.error((error as Error).message);return;}
  const encounter=encounterRef(combat,source.document.parent?.id,[source.document.uuid,target.document.uuid]);
  const connection = activeConnection(actor, target.actor!.uuid,undefined,combat);
  if (id === "jack-in" && isEjected(actor, target.actor!.uuid,combat)) { ui.notifications!.warn("Ejected: cannot Jack In to this target again during this encounter."); return; }
  if (id !== "jack-in" && !connection) { ui.notifications!.warn("An active Jack-In connection to this target is required. Start combat to track connections."); return; }
  if (id === "jack-in" && connection) { ui.notifications!.info("Already jacked into this target."); return; }
  if (combat && id === "jack-in" && !game.users!.some(user => user.isGM && user.active)) { ui.notifications!.warn("This function does not work without an active GM logged in."); return; }
  const connectionId = connection?.id;
  const breachCleared = connection?.breachCleared ?? 0;
  const ice = selfIce(target.actor!, breachCleared);
  const breach = id === "breach";
  if (id !== "jack-in" && !breach && ice.blocked) { ui.notifications!.warn("Breach all Self-ICE Passwalls before QuickHacking."); return; }
  if (breach && !ice.blocked) { ui.notifications!.info("No Passwalls remain."); return; }
  const hack = getQuickhack(id);
  if (id !== "jack-in" && !breach && (!hack || !actorQuickhacks(actor).some(entry => entry.id === id))) {
    ui.notifications!.warn("This QuickHack is unavailable under the current rules mode."); return;
  }
  pending.add(actor.uuid);
  try {
    const paidAction = breach || !!hack;
    const budget = paidAction ? quickhackBudget(source.document) : undefined;
    if (budget?.reason) return void ui.notifications!.warn(budget.reason);
    const charge = async () => {
      const current = quickhackBudget(source.document);
      if (current?.key !== budget?.key) throw Error("The NET run or turn changed. Try again.");
      if (current?.reason) throw Error(current.reason);
      if (current) await current.spend(source.document, current.key);
    };
    const combatUuid = combat?.uuid;
    const valid = () => {
      if (resolveEncounter(encounter)?.uuid !== combatUuid || !validTokens(source, target) || !hasQuickhackSight(source, target)) return false;
      if (id === "jack-in") return !isEjected(actor, target.actor!.uuid, combat);
      const current = activeConnection(actor, target.actor!.uuid, connectionId, combat);
      if (!current) return false;
      const currentIce = selfIce(target.actor!, current.breachCleared ?? 0);
      if (breach) return currentIce.blocked && (current.breachCleared ?? 0) === breachCleared && currentIce.dv === ice.dv;
      return !currentIce.blocked && actorQuickhacks(actor).some(entry => entry.id === id);
    };
    const role = roleFor(actor)!;
    if (!Number.isFinite(Number(foundry.utils.getProperty(role, "system.rank")))) throw new Error(label("Error.InterfaceUnreadable", { actor: actor.name! }));
    const roll = await nativeQuickhackRoll(actor, role, breach ? `Breach Passwall · DV${ice.dv} · 1 Net Action` : hack ? `${hack.name} · DV${hack.dv}` : label("Roll.JackInCardTitle"),
      actor.hasPlayerOwner ? publicAudience() : gmAudience(), valid, source, false, skipDialog, false, paidAction ? charge : undefined);
    if (!roll || !valid()) return;
    const scenario = { sourceIsPlayer: actor.hasPlayerOwner, targetIsPlayer: target.actor!.hasPlayerOwner };
    const base = { ...encounter, combatUuid, sourceActorUuid: actor.uuid, targetActorUuid: target.actor!.uuid,
      sourceTokenUuid: source.document.uuid, targetTokenUuid: target.document.uuid };
    if (breach) {
      const success = isQuickhackSuccessful(roll.total, ice.dv);
      const data: QuickhackResult = {...base, type: "breach", connectionId,
        breachCleared, success, alerted: false, audience: actor.hasPlayerOwner ? "sourceOwners" : "gm", revealAttacker: true};
      const message = await postResult(source, target, data, `Breach Passwall · DV${ice.dv}`, success ? "Passwall breached" : "Breach failed",
        `<p>${budget ? "1 NET Action spent." : "1 Net Action - spend manually."} ${ice.cleared + (success ? 1 : 0)}/${ice.walls} Passwalls cleared.</p>`, roll.content);
      if (message && valid()) await establishConnection(message);
      if (message && actor.hasPlayerOwner && !message.blind) void showSavedDice(roll.dice,"roll",roll.roller,messageDiceAudience(message)).catch(error=>console.warn(MODULE,"QuickHack dice display failed",error));
    } else if (hack) {
      const success = isQuickhackSuccessful(roll.total, hack.dv);
      const alreadyAware=!!connection?.awareness?.alerted;
      const alerted = alreadyAware||isQuickhackTargetAlerted({ success, silentOnSuccess: hack.silentOnSuccess, targetIsPlayer: scenario.targetIsPlayer });
      const route = resolveQuickhackRouting(routing(), scenario);
      const data: QuickhackResult = { ...base, type: "quickhack", connectionId: connection?.id, quickhackId: hack.id, ...(hack.tier==="Custom"?{customDescription:hack.description??"",effectResolved:true}:{}), success, alerted, ...route };
      const detail = (budget ? "<p>1 NET Action spent.</p>" : "") + (route.showInterfaceTotal ? `<p>${label("Quickhack.InterfaceSummary", { interface: roll.total })}</p>` : "")
        + `<p>${label(alerted ? "Quickhack.AwarenessShort" : "Quickhack.UnawareShort", { target: escapeHTML(target.name) })}</p>`;
      const message = await postResult(source, target, data, `${hack.name} · DV${hack.dv}`, label(success ? "Quickhack.SuccessShort" : "Quickhack.FailureShort"), detail, roll.content);
      if (message && combatUuid) await establishConnection(message);
      if (message && success && hack.tier!=="Custom" && valid()) await requestEffect(message);
      if (message && actor.hasPlayerOwner && !message.blind) void showSavedDice(roll.dice,"roll",roll.roller,messageDiceAudience(message)).catch(error=>console.warn(MODULE,"QuickHack dice display failed",error));
    } else {
      const automatic = !!roleFor(target.actor!);
      const will = Number(foundry.utils.getProperty(target.actor!, "system.stats.will.value"));
      if (!automatic && !Number.isFinite(will)) throw new Error(label("Error.TargetWillUnreadable", { actor: target.actor!.name! }));
      const willTotal = automatic ? 0 : will + await criticalD10();
      if (!valid()) return;
      const alerted = automatic || isTargetAware(roll.total, willTotal);
      const route = resolveJackInRouting(routing(), { ...scenario, targetAware: alerted });
      const data: QuickhackResult = { ...base, type: "jackIn", success: !alerted, alerted, ...route };
      const message = await postResult(source, target, data, label("Roll.JackInCardTitle"), label(alerted ? "Result.DetectedShort" : "Result.UndetectedShort"),
        route.showTotals ? `<p>${label("Result.ContestSummary", { interface: roll.total, will: automatic ? label("Result.Automatic") : willTotal })}</p>` : "", roll.content);
      if (combatUuid && message && valid()) await establishConnection(message);
      if (message && actor.hasPlayerOwner && !message.blind) void showSavedDice(roll.dice,"roll",roll.roller,messageDiceAudience(message)).catch(error=>console.warn(MODULE,"QuickHack dice display failed",error));
    }
  } catch (error) {
    console.error(MODULE, error); ui.notifications!.error(error instanceof Error ? error.message : "QuickHack failed.");
  } finally { pending.delete(actor.uuid); }
}

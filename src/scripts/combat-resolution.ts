import {eligibleSmartShot, registerSmartAmmo, rollSmartShot, smartChoice, smartRule, smartShot, type SmartShot} from "./smart-ammo.js";
import {withActorMutation} from "./actor-mutation.js";
import {consumeHazardAttack, markControlledHazardAttack} from "./hazard-attacks.js";
import {confirmAreaRoll} from "./aoe/weapon.js";
import {findNativeItem} from "./native-lookup.js";
import {attackTitle,attackHeading} from "./attack-title.js";
import { primaryGM as electedGM, escapeHTML as escape } from "./shared.js";
import {prepareBowAttack} from "./bow-loading.js";
import {tokenEncounter,resolveEncounter,encounterRef,type EncounterRef} from "./encounter.js";
import {attackCrossesSmoke} from "./aoe/smoke-obscuration.js";
import {evasionBlocked} from "./injury-rules.js";
import { empDisabled, isMicrowaver } from "./emp-rules.js";
import { requireCombatSocket } from "./socket-health.js";
import { grappleWeaponBlocked } from "./grapple/state.js";
import { PendingCardRefresh } from "./pending-card-refresh.js";
import { setItemMarker } from "./item-markers.js";
import type { CriticalMethod } from "./critical-injury.js";
import {refreshChatMessage,  bindCardAction, opposedButton, opposedSections, rollDamageControl } from "./card-structure.js";
import { damageContent, handleDamage, renderDamage, type DamageState, type DamageRequest } from "./damage-flow.js";
import { homebrew, automaticNPCEvasion } from "./evasion-settings.js";
import { checkedLuck, evasionButtonLabel, evasionOffer, type EvasionOffer } from "./evasion-rules.js";
import { attackDialog, registerAttackDialog, diceJSON, applyEvasionModifier, evasionDialog, showDiceAs, messageDiceAudience, nativeCard, registerEvasionDialog, rollHidden, spendBonusLuck,
  type RollItem } from "./native-combat.js";
import { distanceWithElevation, tableResultDV } from "./dv-data.js";
import { getTable } from "./dv-hover.js";
import type { AttackMode } from "./attack-menu.js";
import { checkDeviceSight, deviceOperatorLine, getDeviceAttack } from "./device-attack.js";

const MODULE = "pneuma-combattools";
const CHANNEL = "module." + MODULE;
declare global {
  interface SettingConfig {
    "pneuma-combattools.hideAttackWeapon": boolean;
    "pneuma-combattools.smartAmmoHomebrew": boolean;
  }
}
interface Usage { round: string; used: number; lastPayment?: string }
interface Defense { roller?: string; total: number; html: string; dice: string[]; bonus: number; fee: number; penalty: number }

export interface Exchange extends Partial<EncounterRef> {
  operatorTokenUuid?: string;
  operatorName?: string;
  roller?: string;
  cannotEvade?: string; evasionOverride?: boolean; attackRevealed?: boolean;
  disableSource?: "microwaver";
  smart?: SmartShot;
  areaTarget?: boolean;
  autofireMaximum?: number;
  areaAmmo?: {type:string;variety:string};
  attacker: string; defender: string; defenderActor: string; attackerName: string; defenderName: string;
  ranged: boolean; category: string; title: string; dv?: number; total: number; html: string; dice: string[];
  rollMode: string; state: "waiting" | "applying" | "resolved" | "cancelled"; defense?: Defense;
  combatId?: string | null; combatEpoch?: string; round?: string; hit?: boolean; damageAllowedOnMiss?: boolean;
  coverUp?:boolean; weaponType?: string; damageFormula?: string; thrownSource?: object; improvised?: boolean; improvisedDice?: number; criticalMethod?: CriticalMethod; weaponId?: string; attackMode?: AttackMode; location?: string; unaware?: boolean; damage?: DamageState;
}
interface Request { id: string; user: string; message: string; luck?: number; action: "smartRetry" | "overrideEvasion" | "claim" | "release" | "decline" | "commit" | "resume" | "cancel" | DamageRequest["action"];
  statusEffects?: string[]; nonce?: string; defense?: Defense; damage?: DamageRequest["damage"]; options?: DamageRequest["options"]; targetUuid?: string; application?: DamageRequest["application"]; applicationId?: string }
interface Claim { user: string; message: string; nonce: string; offer: EvasionOffer; round: string }
const claims = new Map<string, Claim>();
const pending = new Map<string, { resolve(value: Claim | undefined): void; reject(error: Error): void }>();
const retry = new Map<string, { nonce: string; defense: Defense }>();
const pendingCards = new PendingCardRefresh(message => refreshChatMessage(message), undefined, defenseControls);
let queue: Promise<unknown> = Promise.resolve();
const flag = <T>(doc: object, name: string): T | undefined =>
  foundry.utils.getProperty(doc, "flags." + MODULE + "." + name) as T | undefined;

function authority(): User | undefined { return electedGM(); }
export const defenderKey = (actor: Actor): string => encodeURIComponent(actor.uuid).replaceAll(".", "%2E");
function exchangeCombatId(data: Exchange): string | null | undefined {
  return data.combatId;
}
function exchangeCombat(data: Exchange): Combat | undefined {
  const id = exchangeCombatId(data);
  return id ? game.combats?.get(id) as Combat | undefined : undefined;
}
function roundKey(combat?: Combat): string {
  return combat?.started ? combat.id + ":" + combat.round : "outside-combat";
}
function claimKey(data: Exchange, actor: Actor): string {
  return String(exchangeCombatId(data)) + ":" + actor.uuid;
}
function currentCombat(data: Exchange): Combat | undefined {return resolveEncounter(data);}
export function combatForAttack(attacker:Token,defender:Token):Combat|undefined {
  if(attacker.document.parent?.id!==defender.document.parent?.id)throw Error("Both tokens must be in the same scene.");
  return tokenEncounter(attacker.document.parent?.id,[attacker.document.uuid,defender.document.uuid]);
}
async function tokenActor(uuid: string): Promise<Actor> {
  const token = await fromUuid(uuid) as TokenDocument | null;
  if (!token?.actor) throw new Error("The combat token or actor no longer exists.");
  return token.actor;
}
export function offer(actor: Actor, ranged: boolean, combat?: Combat, mode = game.settings!.get(MODULE, "evasionEligibility")): EvasionOffer {
  const blocked=evasionBlocked(actor);
  if(blocked)return {allowed:false,penalty:0,cost:0,free:0,reason:blocked};
  if (!ranged) return { allowed: true, penalty: 0, cost: 0, free: 0, reason: "Free evasion" };
  const get = (key: string) => foundry.utils.getProperty(actor, key);
  const items = Array.from(actor.items);
  const coName = game.i18n!.localize("CPR.global.itemType.cyberware.reflexCoProcessor");
  const coprocessor = items.some(item => !empDisabled(item) && String(item.type) === "cyberware"
    && (item.name?.toLowerCase() === "reflex co-processor" || item.name === coName
      || String(foundry.utils.getProperty(item, "_stats.compendiumSource") ?? "").endsWith(".0z0v50kDAgHvMquv"))
    && foundry.utils.getProperty(item, "system.isInstalledInActor") === true);
  const solo = items.some(item => String(item.type) === "role"
    && (item.name?.toLowerCase() === "solo" || foundry.utils.getProperty(item, "system.roleName") === "solo")
    && ((foundry.utils.getProperty(item, "system.abilities") ?? []) as { name: string; rank: number }[])
      .some(ability => ["threat detection", game.i18n!.localize("CPR.global.role.solo.ability.threatDetection").toLowerCase()]
        .includes(ability.name.toLowerCase()) && Number(ability.rank) >= 2));
  const usage = combat ? flag<Usage>(combat, "evasionUsage." + defenderKey(actor)) : undefined;
  if (ranged && mode === "custom" && usage?.round.startsWith(combat?.id + ":")
    && Number(usage.round.split(":")[1]) > Number(combat?.round)) {
    return { allowed: false, penalty: 0, cost: 0, free: 0,
      reason: "Combat round moved backward. Return to the latest round before using tracked evasions." };
  }
  return evasionOffer(ranged, mode, homebrew(),
    { ref: Number(get("system.stats.ref.value")), coprocessor, solo, luck: Number(get("system.stats.luck.value")) },
    usage?.round === roundKey(combat) ? usage.used : 0, !!combat?.started);
}
function exchangeOffer(actor: Actor, data: Exchange, combat?: Combat): EvasionOffer {
  const choice = offer(actor, data.ranged, combat);
  return data.evasionOverride && !choice.allowed
    ? { allowed: true, penalty: 0, cost: 0, free: 0, reason: "GM override" } : choice;
}
function defenseControls(message: ChatMessage): string {
  const data = flag<Exchange>(message, "exchange")!;
  const actor = (fromUuidSync(data.defender as TokenDocument["uuid"]) as TokenDocument | null)?.actor;
  if (!actor?.isOwner) return "hidden";
  if (data.state === "applying") return "finish payment";
  try { return JSON.stringify(exchangeOffer(actor, data, currentCombat(data))); }
  catch (error) { return String(error); }
}
export function skipUnavailableEvasion(data: Exchange, actor: Actor, combat?: Combat): void {
  if (data.unaware || game.settings?.get(MODULE,"skipIneligibleEvasion")===false) return;
  const choice = offer(actor, data.ranged, combat);
  if (choice.allowed) return;
  data.cannotEvade = choice.reason;
  data.state = "resolved";
  data.hit = !data.ranged || data.total > data.dv!;
}
function canOverrideEvasion(message: ChatMessage, data: Exchange): boolean {
  return !!data.cannotEvade && !data.evasionOverride && data.state === "resolved" && !data.damage
    && !flag(message, "microwaverClaim");
}
export function autofireResultMultiplier(data: Exchange): number | undefined {
  if(data.attackMode!=="autofire")return;
  if(!data.hit)return 0;
  const maximum=data.autofireMaximum,margin=data.total-(data.defense?.total??data.dv??NaN);
  if(typeof maximum!=="number"||!Number.isFinite(maximum)||maximum<1||!Number.isFinite(margin))return;
  return Math.min(Math.max(margin,1),maximum);
}
export function exchangeContent(data: Exchange): string {
  if (data.state !== "resolved") return '<div class="pneuma-resolution-card">' + opposedSections({pending:'<div class="rollcard pneuma-pending-exchange"><div class="rollcard-top"><div class="cpr-block">'
    + '<div class="pneuma-pending-title">' + attackHeading(data.title,'div') + '</div>' + deviceOperatorLine(data.operatorName)
    + '<p class="pneuma-pending-status">' + (data.state === "cancelled" ? "Exchange cancelled by GM" : data.state === "applying" ? "Finishing evasion payment…" : "Waiting for defense choice")
    + '</p></div></div></div><div class="pneuma-pending-controls"></div>'}) + '</div>';
  const doc = new DOMParser().parseFromString(data.html, "text/html");
  doc.querySelectorAll<HTMLElement>(".rollcard-top .text-normal").forEach(node=>{node.classList.add("pneuma-attack-name");node.title=data.title;});
  doc.querySelectorAll('[data-action="rollDamage"]').forEach(node=>node.remove());
  doc.querySelectorAll(".rollcard-subtitle").forEach(node => node.classList.add("pneuma-attack-subtitle"));
  // Scope expandable defense details separately from the attack's identically named classes.
  let defense: {html:string}|undefined;
  if (data.defense) {
    const part = new DOMParser().parseFromString(data.defense.html, "text/html");
    for (const node of Array.from(part.querySelectorAll("[data-visible-element]"))) {
      const name = node.getAttribute("data-visible-element")!;
      part.querySelectorAll("." + name).forEach(el => el.classList.replace(name, "pneuma-defense-" + name));
      node.setAttribute("data-visible-element", "pneuma-defense-" + name);
    }
    part.querySelectorAll(".rollcard-top .cpr-block > .text-small").forEach(node => node.remove());
    if (data.defense.fee) {
      const heading = part.querySelector(".rollcard-top .cpr-block > .text-normal")
        ?? part.querySelector(".rollcard-top .cpr-block");
      if (heading) {
        heading.classList.add("pneuma-evasion-heading");
        const cost = part.createElement("span"); cost.className = "pneuma-evasion-cost";
        cost.textContent = data.defense.fee + " LUCK";
        cost.title = "Evasion cost: " + data.defense.fee + " LUCK";
        heading.append(cost);
      }
    }
    defense={html:part.body.innerHTML};
  }
  const multiplier=autofireResultMultiplier(data);
  const opposed = data.unaware ? "Defender unaware — no evasion" : data.defense ? "Evasion " + data.defense.total : data.ranged ? "DV " + data.dv : "Defense declined";
  const canRollDamage=data.weaponId && data.disableSource!=="microwaver" && (data.hit!==false || data.damageAllowedOnMiss);
  const damageControl=canRollDamage ? rollDamageControl("Roll Damage",true) : "";
  return '<div class="pneuma-resolution-card">'
    + opposedSections({attack:{html:doc.body.innerHTML+deviceOperatorLine(data.operatorName)},defense,hit:!!data.hit,result:'<p class="pneuma-combat-outcome" title="' + escape(opposed) + '">' + damageControl + '<strong class="pneuma-result-summary">'
    + '<span class="' + (data.hit ? "pneuma-hit" : "pneuma-miss") + '">'
    + (data.hit ? "Hits" : "Misses") + '</span>'
    + (data.smart?.used ? ' <small class="pneuma-smart-history">Second chance (first roll: '+Number(data.smart.firstTotal)+')</small>' : '')
    + (multiplier!==undefined?' <span class="pneuma-autofire-multiplier">Autofire ×'+multiplier+'</span>':'')
    + '</strong></p>' + (data.cannotEvade ? '<small class="pneuma-cannot-evade" title="' + escape(data.cannotEvade) + '">'
      + (data.evasionOverride ? 'GM allowed evasion' : 'Target cannot evade') + '</small>' : ''),damage:damageContent(data)}) + '</div>';
}
function canRetrySmart(data: Exchange): boolean {
  return data.state === "resolved" && data.hit === false && !data.damage && !data.damageAllowedOnMiss
    && eligibleSmartShot(data.smart,data.total,data.defense?.total ?? data.dv);
}

async function applySmartRetry(message: ChatMessage, data: Exchange, user: User, bonus = 0): Promise<void> {
  const attacker = await tokenActor(data.operatorTokenUuid ?? data.attacker);
  if (!user.isGM && (!attacker.testUserPermission(user,"OWNER") || message.blind ||
    (message.whisper.length && !message.whisper.includes(user.id) && message.author?.id !== user.id)))
    throw Error("Only the attacker or GM can reroll this attack.");
  if (!canRetrySmart(data)) throw Error("This attack has no available second chance.");
  currentCombat(data);
  const shot = data.smart!;
  const defender = await tokenActor(data.defender);
  const cost = shot.rule === "homebrew" ? 0 : bonus;
  const receiptKey = "smartPayments." + message.id;
  await withActorMutation(attacker, async () => {
    let result = flag<{total:number;html:string;dice:string[]}>(attacker,receiptKey);
    if (!result) {
      const available = Number(foundry.utils.getProperty(attacker,"system.stats.luck.value"));
      if (!Number.isInteger(cost) || cost < 0 || cost > available) throw Error("Insufficient LUCK.");
      const roll = await rollSmartShot(shot,cost);
      roll.rollTitle = data.title;
      const source=data.operatorTokenUuid ? await tokenActor(data.attacker) : attacker;
      roll.entityData = {actor:source.id!,token:data.attacker.split(".").pop()!,item:data.weaponId!,tokens:[data.defender.split(".").pop()!]};
      result = {total:roll.resultTotal,html:await nativeCard(roll),dice:diceJSON(roll)};
      if (cost) await attacker.update({"system.stats.luck.value":available-cost,["flags."+MODULE+"."+receiptKey]:result} as Parameters<Actor["update"]>[0]);
    }
    shot.used = true; shot.firstTotal = data.total;
    Object.assign(data,result);
    data.attackRevealed = false;
    if (shot.rule === "standard") {
      delete data.defense;
      delete data.cannotEvade;
      data.state = data.unaware ? "resolved" : "waiting";
      data.hit = data.total > data.dv!;
      if (!data.unaware && !data.evasionOverride) skipUnavailableEvasion(data,defender,currentCombat(data));
    } else data.hit = data.total > (data.defense?.total ?? data.dv!);
    await writeExchange(message,data);
    if (flag(attacker,receiptKey)) await attacker.update({["flags."+MODULE+".smartPayments.-="+message.id]:null});
  });
  if (data.state === "resolved") void revealDice({...data,defense:undefined},message).catch(error => console.warn(MODULE,error));
}

async function writeExchange(message: ChatMessage, data: Exchange): Promise<void> {
  const changes: Record<string, unknown> = { ["flags." + MODULE + ".exchange"]: foundry.utils.deepClone(data), content: exchangeContent(data) };
  const previous = flag<Exchange>(message,"exchange");
  if (data.smart?.used && !previous?.smart?.used) changes["flags." + MODULE + ".smartRetryRevealed"] = false;
  if (previous?.defense && !data.defense) changes["flags."+MODULE+".exchange.-=defense"] = null;
  if (previous?.cannotEvade && !data.cannotEvade) changes["flags."+MODULE+".exchange.-=cannotEvade"] = null;
  if (!data.damage && flag<Exchange>(message, "exchange")?.damage)
    changes["flags." + MODULE + ".exchange.-=damage"] = null;
  globalThis.pneumaPerformance?.write(data,message,'exchange');
  await message.update(changes);
}
async function revealDice(data: Exchange, message?: ChatMessage): Promise<void> {
  const smartRetry = data.smart?.used === true;
  await Promise.all([
    ...(data.attackRevealed ? [] : data.dice).map(json => showDiceAs(Roll.fromJSON(json) as Roll, data.rollMode, data.roller,message && messageDiceAudience(message))),
    ...(data.defense?.dice ?? []).map(json => showDiceAs(Roll.fromJSON(json) as Roll, data.rollMode, data.defense?.roller,message && messageDiceAudience(message))),
  ]);
  if (message) await message.update({
    ["flags." + MODULE + ".rollsRevealed"]: true,
    ...(smartRetry ? {["flags." + MODULE + ".smartRetryRevealed"]: true} : {})
  });
}
async function finish(message: ChatMessage, data: Exchange, actor: Actor): Promise<void> {
  const defense = data.defense;
  const paymentId = data.smart?.used ? message.id + ":smart" : message.id;
  if (defense) {
    // The receipt is written atomically with native LUCK, then removed after both documents commit.
    const paid = flag<string>(actor, "evasionPayment") === paymentId
      || flag<Usage>(actor, "evasionUsage")?.lastPayment === paymentId;
    const combat = paid ? exchangeCombat(data) : currentCombat(data);
    if (!paid) {
      const current = Number(foundry.utils.getProperty(actor, "system.stats.luck.value"));
      const luck = checkedLuck(current, defense.fee, defense.bonus);
      await actor.update({ "system.stats.luck.value": luck,
        ["flags." + MODULE + ".evasionPayment"]: paymentId } as Parameters<Actor["update"]>[0]);
    }
    // Never recreate counters on an ended/reset/deleted Combat during payment recovery.
    if (combat?.started && (flag<string>(combat, "evasionEpoch") ?? "") === (data.combatEpoch ?? "")) {
      const key = "evasionUsage." + defenderKey(actor);
      const usage = flag<Usage>(combat, key);
      if (usage?.lastPayment !== paymentId) {
        const round = data.round!;
        const used = (usage?.round === round ? usage.used : 0) + (data.ranged ? 1 : 0);
        await combat.update({ ["flags." + MODULE + "." + key]: { round, used, lastPayment: paymentId } });
      }
    }
  }
  data.hit = defense ? data.total > defense.total : !data.ranged || data.total > data.dv!;
  data.state = "resolved";
  await writeExchange(message, data);
  claims.delete(claimKey(data, actor));
  if (flag<string>(actor, "evasionPayment") === paymentId)
    await actor.update({ ["flags." + MODULE + ".-=evasionPayment"]: null });
  void revealDice(data,message).catch(error => console.warn(MODULE, "Dice display failed", error));
}
export async function handleCombatRequest(request: Request): Promise<Claim | undefined> {
  globalThis.pneumaPerformance?.handlerStart('kind',request.id,request.user);
  const message = game.messages?.get(request.message) as ChatMessage | undefined;
  const stored = message && flag<Exchange>(message, "exchange");
  const user = game.users?.get(request.user) as User | undefined;
  if (!message || !stored || !user?.active) throw new Error("Combat exchange is unavailable.");
  if (request.action === "smartRetry") {
    await applySmartRetry(message,foundry.utils.deepClone(stored),user,request.luck);
    return;
  }
  if (request.action.startsWith("damage")) {
    if(stored.disableSource==="microwaver")throw Error("Resolve Microwaver resistance instead of weapon damage.");
    if (!user.isGM && (message.blind || (message.whisper.length && !message.whisper.includes(user.id) && message.author?.id !== user.id)))
      throw new Error("This is a private exchange.");
    const data = foundry.utils.deepClone(stored);
    globalThis.pneumaPerformance?.bindWrite(data,request.id);
    await handleDamage(request as DamageRequest, user, data, () => writeExchange(message, data), message);
    return;
  }
  const actor = await tokenActor(stored.defender);
  if (!user.isGM && !actor.testUserPermission(user, "OWNER")) throw new Error("Only the defender's owner or GM can respond.");
  if (!user.isGM && message.whisper.length && !message.whisper.includes(user.id) && message.author?.id !== user.id)
    throw new Error("This is a private exchange.");
  const data = foundry.utils.deepClone(stored);
  globalThis.pneumaPerformance?.bindWrite(data,request.id);
  const claim = claims.get(claimKey(data, actor));
  if (request.action === "release") {
    if (claim && claim.nonce === request.nonce && claim.user === user.id) claims.delete(claimKey(data, actor));
    return;
  }
  if (request.action === "overrideEvasion") {
    if (!user.isGM) throw new Error("Only a GM can override evasion.");
    if (!canOverrideEvasion(message, data)) throw new Error("Evasion can only be reopened before damage or follow-up effects begin.");
    currentCombat(data);
    data.evasionOverride = true; data.attackRevealed = true; data.state = "waiting";
    data.hit = undefined;
    await writeExchange(message, data);
    return;
  }
  const paymentId = data.smart?.used ? message.id + ":smart" : message.id;
  if (data.state === "resolved" || data.state === "cancelled") {
    if (flag<string>(actor, "evasionPayment") === paymentId)
      await actor.update({ ["flags." + MODULE + ".-=evasionPayment"]: null });
    return;
  }
  if (request.action === "cancel") {
    const paid = flag<string>(actor, "evasionPayment") === paymentId
      || flag<Usage>(actor, "evasionUsage")?.lastPayment === paymentId;
    if (!user.isGM || (data.state === "applying" && paid))
      throw new Error("Only a GM can cancel, and a charged payment must finish first.");
    data.state = "cancelled"; await writeExchange(message, data); claims.delete(claimKey(data, actor)); return;
  }
  if (request.action === "resume") {
    if (data.state !== "applying") throw new Error("There is no payment to finish.");
    await finish(message, data, actor); return;
  }
  if (data.state !== "waiting") throw new Error("Finish the pending payment before continuing.");
  const combat = currentCombat(data);
  pendingCards.seed(game.messages);
  const unfinished = pendingCards.find(actor.uuid, other => {
    const exchange = flag<Exchange>(other, "exchange");
    return other.id !== message.id! && exchange?.defenderActor === actor.uuid && exchange.state === "applying";
  });
  if (unfinished) throw new Error("Finish the defender's pending payment on the earlier card first.");
  if (request.action === "claim") {
    if (claim?.user === user.id && claim.message === message.id!) return claim;
    if (claim && game.users?.get(claim.user)?.active) throw new Error("Another Evasion dialog is already open for this defender.");
    const choice = exchangeOffer(actor, data, combat);
    if (!choice.allowed) throw new Error(choice.reason);
    const next = { user: user.id!, message: message.id!, nonce: foundry.utils.randomID(), offer: choice, round: roundKey(combat) };
    claims.set(claimKey(data, actor), next); return next;
  }
  if (request.action === "decline") {
    if (claim && game.users?.get(claim.user)?.active) throw new Error("Close the open Evasion dialog first.");
    await finish(message, data, actor); return;
  }
  if (!claim || claim.nonce !== request.nonce || claim.user !== user.id || claim.message !== message.id!)
    throw new Error("Review evasion: the reservation expired. Try again.");
  const current = exchangeOffer(actor, data, combat);
  if (!current.allowed || claim.round !== roundKey(combat) || current.penalty !== claim.offer.penalty || current.cost !== claim.offer.cost)
    throw new Error("Review evasion: conditions changed. Try again with the new cost.");
  const defense = request.defense;
  if (!defense || !Number.isFinite(defense.total) || defense.penalty !== current.penalty || defense.fee !== current.cost)
    throw new Error("Invalid Evasion result.");
  try { checkedLuck(Number(foundry.utils.getProperty(actor, "system.stats.luck.value")), defense.fee, defense.bonus); }
  catch (error) { throw new Error("Review evasion: " + (error as Error).message); }
  data.defense = {...defense, roller: user.id!}; data.round = claim.round; data.state = "applying";
  // Persist the exact roll before charging: a retry finishes it without another roll or payment.
  await writeExchange(message, data);
  await finish(message, data, actor);
}
export function evasionWork<T>(run:()=>Promise<T>):Promise<T> {
  const next = queue.then(run);
  queue = next.catch(() => undefined);
  return next;
}
export function serialized(request: Request): Promise<Claim | undefined> {
  return evasionWork(()=>handleCombatRequest(request));
}
async function request(message: string, action: Request["action"], extra: Partial<Request> = {}): Promise<Claim | undefined> {
  requireCombatSocket();
  const gm = authority();
  if (!gm) throw new Error("This function does not work without an active GM logged in.");
  const packet: Request = { ...extra, id: foundry.utils.randomID(), user: game.user!.id, message, action };
  if (gm.id === game.user!.id) return serialized(packet);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(packet.id); reject(new Error("GM response timed out. Retry this card.")); }, 15000);
    pending.set(packet.id, { resolve: value => { clearTimeout(timer); pending.delete(packet.id); resolve(value); },
      reject: error => { clearTimeout(timer); pending.delete(packet.id); reject(error); } });
    game.socket!.emit(CHANNEL, { kind: "request", gm: gm.id, packet });
  });
}
async function respond(message: ChatMessage, evade: boolean, automatic = false, skipDialog = false): Promise<void> {
  const data = flag<Exchange>(message, "exchange")!;
  if (data.state === "applying") { await request(message.id!, "resume"); retry.delete(message.id!); return; }
  if (!evade) { await request(message.id!, "decline"); return; }
  const previous = retry.get(message.id!);
  if (previous) {
    try { await request(message.id!, "commit", previous); retry.delete(message.id!); }
    catch (error) {
      if ((error as Error).message.startsWith("Review evasion:")) {
        retry.delete(message.id!);
        await request(message.id!, "release", { nonce: previous.nonce });
      }
      throw error;
    }
    return;
  }
  const claim = await request(message.id!, "claim");
  if (!claim) return;
  try {
    const actor = await tokenActor(data.defender);
    const skill = findNativeItem(actor.items, "Evasion") as RollItem | undefined;
    if (!skill) throw new Error("The defender has no Evasion skill item.");
    const roll = skill.createRoll("skill", actor);
    if(automatic){
      // Another defense may have used the last free evasion before this claim.
      if(!automaticNPCEvasion(actor)||claim.offer.cost)return;
      applyEvasionModifier(roll,claim.offer.penalty);
      roll.luck=0;
    }
    else if (!await evasionDialog(roll, actor, skill, claim.offer.penalty, claim.offer.cost, skipDialog)) return;
    checkedLuck(Number(foundry.utils.getProperty(actor, "system.stats.luck.value")), claim.offer.cost, roll.luck);
    await rollHidden(roll);
    const result = { nonce: claim.nonce, defense: { total: roll.resultTotal, html: await nativeCard(roll),
      dice: diceJSON(roll), bonus: roll.luck, fee: claim.offer.cost, penalty: claim.offer.penalty } };
    retry.set(message.id!, result);
    await request(message.id!, "commit", result);
    retry.delete(message.id!);
  } catch (error) {
    if ((error as Error).message.startsWith("Review evasion:")) retry.delete(message.id!);
    throw error;
  } finally {
    // Keep the claim while a submitted result can still be retried.
    if (!retry.has(message.id!)) await request(message.id!, "release", { nonce: claim.nonce });
  }
}
export async function startCombatExchange(attacker: Token, target: Token, itemId: string, mode: AttackMode, event: Pick<MouseEvent, "type" | "shiftKey" | "ctrlKey" | "metaKey">, thrown?: { item: RollItem; source: object; improvised: boolean }): Promise<ChatMessage | undefined> {
  if ([attacker, target].some(token => ["container", "blackIce", "demon"].includes(String(token.actor?.type)))) return;
  requireCombatSocket();
  if (!authority()) throw new Error("This function does not work without an active GM logged in.");
  const device=await getDeviceAttack(attacker.document);
  const combat = device?.combat ?? combatForAttack(attacker, target);
  const combatId = combat?.id ?? null;
  const combatEpoch = combat ? flag<string>(combat, "evasionEpoch") ?? "" : "";
  const actor = attacker.actor!;
  const operator = device?.actor ?? actor;
  if (device) checkDeviceSight(attacker,target);
  const position=(token:Token)=>[token.document.x,token.document.y,token.document.elevation].join("/");
  const firingPosition=device && position(attacker), targetPosition=device && position(target);
  const item = thrown?.item ?? actor.items.get(itemId) as RollItem;
  if (!item || typeof item.createRoll !== "function") throw new Error("Native weapon roll is unavailable.");
  let ranged = !!foundry.utils.getProperty(item, "system.isRanged");
  const type = String(foundry.utils.getProperty(item, "system.weaponType"));
  if (type.toLowerCase().includes("melee") || ["unarmed", "martialArts"].includes(type)) ranged = false;
  const category = ranged ? "Ranged" : ["unarmed", "martialArts"].includes(type) ? "Unarmed" : "Melee";
  if (!thrown && !await prepareBowAttack(actor,item)) return;
  currentCombat({combatId,combatEpoch} as Exchange);
  // Native createRoll displays its own out-of-bullets warning but does not abort.
  let roll = item.createRoll(mode, operator);
  if (ranged && item.hasAmmo && !item.hasAmmo(roll)) return;
  const rule = ranged && !thrown ? smartRule(actor,item) : undefined;
  let dv: number | undefined;
  if (ranged) {
    const distance = distanceWithElevation(canvas!.grid!.measurePath([attacker.center, target.center], {}).distance,
      attacker.document.elevation, target.document.elevation);
    const tableName = String(foundry.utils.getProperty(item, "system.dvTable") ?? "") + (mode === "autofire" ? " (Autofire)" : "");
    dv = tableResultDV((await getTable(tableName))?.getResultsForRoll(distance)[0]);
    if (dv === undefined) throw new Error("No ranged DV is available for this weapon and distance.");
  }
  const choice = await attackDialog(roll, operator, item, event, !!thrown?.improvised, rule !== "improved" && attackCrossesSmoke(attacker.center,target.center));
  if (!choice.confirmed) return;
  if (ranged && !thrown && smartRule(actor,item) !== rule) throw Error("Ammunition changed. Start the attack again.");
  if (rule === "improved") roll.removeMod("heavilyObscured-coreBook");
  if (!thrown && grappleWeaponBlocked(actor, item)) throw new Error("Grappled characters cannot use weapons requiring two hands.");
  if (ranged && item.hasAmmo && !item.hasAmmo(roll)) {
    ui.notifications!.warn(game.i18n!.localize("CPR.messages.weaponAttackOutOfBullets"));
    return;
  }
  currentCombat({ combatId, combatEpoch } as Exchange);
  checkedLuck(Number(foundry.utils.getProperty(operator, "system.stats.luck.value")), 0, roll.luck);
  if (device) {
    if (canvas!.tokens?.get(attacker.id)!==attacker || canvas!.tokens.get(target.id)!==target ||
        position(attacker)!==firingPosition || position(target)!==targetPosition || (!thrown && actor.items.get(itemId)!==item))
      throw Error("The device, weapon, or target changed. Aim again.");
    checkDeviceSight(attacker,target);
    await device.commit();
    markControlledHazardAttack(roll);
  }
  else await consumeHazardAttack(actor, roll, attacker.document);
  roll = await confirmAreaRoll(item,roll);
  await spendBonusLuck(operator, roll.luck);
  await rollHidden(roll);
  roll.entityData = { actor: actor.id!, token: attacker.id, item: itemId, tokens: [target.id] };
  if (mode === "aimed") await operator.update({ "flags.cyberpunk-red-core.aimedLocation": roll.location } as Parameters<Actor["update"]>[0]);
  const title = attackTitle(item,game.settings!.get(MODULE, "hideAttackWeapon") && !actor.hasPlayerOwner,roll.skillName);
  roll.rollTitle = title;
  const data: Exchange = { ...encounterRef(combat,attacker.document.parent?.id,[attacker.document.uuid,target.document.uuid]), ...(!thrown&&isMicrowaver(item)?{disableSource:"microwaver" as const}:{}), weaponType: type, ...(thrown ? { thrownSource: thrown.source, improvised: thrown.improvised, improvisedDice: choice.improvisedDice } : {}), criticalMethod: type === "grenadeLauncher" ? "Grenade" : type === "rocketLauncher" ? "Rocket" : undefined, weaponId: itemId, attackMode: mode, location: roll.location, unaware: choice.unaware, combatId, combatEpoch, attacker: attacker.document.uuid, defender: target.document.uuid, defenderActor: target.actor!.uuid,
    attackerName: attacker.name ?? "", defenderName: target.name ?? "", ranged, category, title, dv,
    total: roll.resultTotal, html: await nativeCard(roll), dice: diceJSON(roll), roller: game.user!.id!,
    ...(device?.operatorTokenUuid ? {operatorTokenUuid:device.operatorTokenUuid} : {}),
    ...(device ? {operatorName:device.operatorName ?? operator.name} : {}),
    rollMode: game.settings!.get("core", "rollMode") ?? "roll", state: "waiting" };
  if (rule) data.smart = smartShot(rule,roll,mode);
  skipUnavailableEvasion(data, target.actor!, combat);
  if(mode==="autofire")data.autofireMaximum=item.createRoll("damage",actor,{damageType:mode}).autofireMultiplierMax;
  if (choice.unaware) { data.state = "resolved"; data.hit = !ranged || data.total > dv!; }
  const messageData = { content: exchangeContent(data), speaker: ChatMessage.getSpeaker({ actor, token: attacker.document }),
    flags: { [MODULE]: { exchange: data } } } as Parameters<typeof ChatMessage.applyRollMode>[0];
  ChatMessage.applyRollMode(messageData, data.rollMode as "roll");
  const message = await ChatMessage.create(messageData);
  if (!message) throw Error("Attack card creation was cancelled after the attack roll. Check ammunition and the roll before retrying.");
  if (thrown && !thrown.improvised) {
    const original = actor.items.get(itemId);
    if (original) await setItemMarker(original, "used", { label: "Used" });
  }
  if (data.state === "resolved") void revealDice(data,message ?? undefined).catch(error => console.warn(MODULE, error));
  return message;
}
/** Resetting a Combat removes only its transient counters; deselecting it must not. */
export function resetCombatTracking(_combat: Combat, changes: Record<string, unknown>): void {
  if (changes.round === undefined || Number(changes.round) !== 0) return;
  changes["flags." + MODULE + ".-=evasionUsage"] = null;
  changes["flags." + MODULE + ".-=areaEvasionUsage"] = null;
  changes["flags." + MODULE + ".-=quickhackConnections"] = null;
  changes["flags." + MODULE + ".evasionEpoch"] = foundry.utils.randomID();
}
/** Move the first test version's counters to their recorded Combat without choosing a current combat. */
/** Styling metadata only; never use these attributes to authorize an action. */
export function decorateCombatMessage(root: HTMLElement, data: Exchange): void {
  root.classList.add("pneuma-combat-message");
  root.dataset.pneumaExchangeState = data.state;
  root.dataset.pneumaDamageState = data.damage?.status ?? "none";
  root.dataset.pneumaOutcome = data.state === "resolved" ? (data.hit ? "hit" : "miss") : "none";
}
export async function automateEvasion(message: ChatMessage): Promise<void> {
  const data = flag<Exchange>(message, "exchange");
  if (authority()?.id !== game.user?.id || data?.state !== "waiting") return;
  const actor = await tokenActor(data.defender);
  if (!automaticNPCEvasion(actor)) return;
  const choice = offer(actor, data.ranged, currentCombat(data));
  if (choice.allowed && !choice.cost) await respond(message, true, true);
}

export function registerCombatResolution(): void {
  for (const [key, name, hint, value] of [
    ["smartAmmoHomebrew", "Simplified Smart Ammunition (homebrew)", "Standard Smart Ammunition may reroll any missed attack once with its original modifiers.", false],
    ["hideAttackWeapon", "Hide attack weapon names for NPCs", "For attackers without a player owner, show weapon types, melee types, Martial Arts, Grenade or Rocket instead of weapon names. Player-owned attackers always show their weapon names.", false],
  ] as const) game.settings!.register<boolean, typeof MODULE, typeof key>(MODULE, key, { name, hint, scope: "world", config: true, type: Boolean, default: value });
  registerSmartAmmo();
  registerEvasionDialog();
  registerAttackDialog();
  const refreshPending = () => pendingCards.refresh();
  const autoDefend = (message: ChatMessage) => {
    void automateEvasion(message).catch(error=>ui.notifications!.error("NPC evasion: "+(error as Error).message));
  };
  Hooks.on("createChatMessage", (message:ChatMessage) => { pendingCards.remember(message); autoDefend(message); });
  Hooks.on("updateChatMessage", (message:ChatMessage, changes:object) => {
    pendingCards.remember(message);
    const updated = foundry.utils.getProperty(changes,"flags."+MODULE+".exchange") as Partial<Exchange>|undefined;
    if (updated?.state === "waiting" && updated.smart?.used) autoDefend(message);
  });
  Hooks.on("deleteChatMessage", (message: ChatMessage) => { if (message.id) pendingCards.forget(message.id); });
  Hooks.on("updateActor", (actor: Actor) => pendingCards.refresh(actor.uuid));
  for (const hook of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"] as const) {
    Hooks.on(hook, (doc: Item | ActiveEffect) => {
      const owner = doc.parent;
      if (owner?.uuid) pendingCards.refresh(owner.uuid);
      if (owner?.parent?.uuid) pendingCards.refresh(owner.parent.uuid);
    });
  }
  Hooks.on("preUpdateCombat", resetCombatTracking);
  const clearCombatClaims = (combat: Combat) => {
    for (const [key, claim] of claims) {
      const message = game.messages?.get(claim.message);
      const data = message && flag<Exchange>(message, "exchange");
      if (data && exchangeCombatId(data) === combat.id) claims.delete(key);
    }
  };
  Hooks.on("updateCombat", (combat: Combat, changes: { round?: number | null }) => {
    if (changes.round !== undefined && Number(changes.round) === 0) clearCombatClaims(combat);
    if (combat.id) pendingCards.refresh(undefined, combat.id);
  });
  Hooks.on("deleteCombat", (combat: Combat) => { clearCombatClaims(combat); if (combat.id) pendingCards.refresh(undefined, combat.id); });
  Hooks.on("updateSetting", (setting: { key?: string }) => {
    if (setting.key?.startsWith(MODULE + ".evasion")) refreshPending();
  });
  Hooks.once("ready", () => {
    pendingCards.seed(game.messages);
    game.socket!.on(CHANNEL, async (wire: { kind: string; gm?: string; packet?: Request; id?: string; user?: string; error?: string; value?: Claim }) => {
      if (wire.kind === "reply" && wire.user === game.user!.id && wire.id) {
        const waiting = pending.get(wire.id);
        if (wire.error) waiting?.reject(new Error(wire.error)); else waiting?.resolve(wire.value);
      }
      if (wire.kind !== "request" || wire.gm !== game.user!.id || authority()?.id !== game.user!.id || !wire.packet) return;
      try { const value = await serialized(wire.packet);
        game.socket!.emit(CHANNEL, { kind: "reply", id: wire.packet.id, user: wire.packet.user, value });
      } catch (error) {
        game.socket!.emit(CHANNEL, { kind: "reply", id: wire.packet.id, user: wire.packet.user, error: String((error as Error).message) });
      }
    });
  });
  Hooks.on("renderChatMessageHTML", (message: ChatMessage, html: HTMLElement) => {
    const data = flag<Exchange>(message, "exchange");
    if (!data || !message.visible || (message.blind && !game.user!.isGM)) return;
    pendingCards.recordDisplay(message);
    if (html) decorateCombatMessage(html, data);
    if (data.state === "cancelled") return;
    const sender = html.querySelector(".message-sender");
    if (sender) sender.textContent = data.attackerName + " → " + data.defenderName;
    if (data.state === "resolved") {
      const result = html.querySelector(".pneuma-resolution-result-body");
      const attacker = data.smart && (fromUuidSync((data.operatorTokenUuid ?? data.attacker) as TokenDocument["uuid"]) as TokenDocument|null)?.actor;
      if (result && canRetrySmart(data) && attacker && (attacker.isOwner || game.user!.isGM) && !result.querySelector('[data-chat-action="smartRetry"]')) {
        const button = document.createElement("button");
        button.type = "button"; button.dataset.chatAction = "smartRetry"; button.dataset.chatIcon = "fa-dice-d10"; button.textContent = "Smart Ammo Reroll";
        bindCardAction(button,async () => {
          if (button.disabled) return;
          button.disabled = true;
          try {
            const luck = await smartChoice(data.smart!,attacker);
            if (luck !== null) await request(message.id!,"smartRetry",{luck});
          } catch (error) { ui.notifications!.error((error as Error).message); }
          finally { button.disabled = false; }
        });
        result.querySelector(".pneuma-combat-outcome")?.append(button);
      }
      let gmActions = result?.querySelector<HTMLElement>(".pneuma-result-gm-actions");
      if (result && game.user!.isGM && !gmActions) {
        gmActions = document.createElement("div");
        gmActions.className = "pneuma-result-gm-actions";
        result.append(gmActions);
      }
      if (gmActions && game.user!.isGM && canOverrideEvasion(message, data)) {
        const button = html?.querySelector<HTMLButtonElement>(".pneuma-evasion-override") ?? document.createElement("button");
        button.type = "button"; button.className = "pneuma-evasion-override";
        button.dataset.gmOnly = "true"; button.textContent = "Allow evasion";
        button.title = "GM override for this attack; the attack roll has already been revealed";
        bindCardAction(button, async () => {
          if (button.disabled) return;
          button.disabled = true;
          try { await request(message.id!, "overrideEvasion"); }
          catch (error) { ui.notifications!.error((error as Error).message); button.disabled = false; }
        });
        gmActions.prepend(button);
      } else html?.querySelectorAll(".pneuma-evasion-override").forEach(button => button.remove());
      if(data.disableSource==="microwaver")return;
      void renderDamage(message, data, html, (action, extra) => request(message.id!, action, extra))
        .catch(error => console.warn(MODULE, error));
      return;
    }
    void tokenActor(data.defender).then(actor => {
      if (!actor.isOwner || html.querySelector(".pneuma-defense-controls")) return;
      let choice: EvasionOffer;
      let available = true;
      try { choice = exchangeOffer(actor, data, currentCombat(data)); }
      catch (error) {
        available = false;
        choice = { allowed: false, penalty: 0, cost: 0, free: 0, reason: (error as Error).message };
      }
      const panel = document.createElement("div"); panel.className = "pneuma-defense-controls";
      for (const [text, evade] of data.state === "applying" ? [["Finish payment", true] as const]
        : [[data.ranged ? evasionButtonLabel(choice) : "Free evasion", true] as const, ["Do not Evade", false] as const]) {
        const button = opposedButton("defend",text); button.dataset.chatAction = data.state === "applying" ? "retry" : evade ? "evade" : "decline";
        if (evade && data.state === "waiting") {
          const icon = document.createElement("i"); icon.className = "fas fa-person-running pneuma-evade-icon";
          icon.setAttribute("aria-hidden", "true");
          button.prepend(icon, document.createTextNode(" "));
        }
        button.disabled = data.state === "waiting" && (!available || (evade && !choice.allowed));
        if (data.state === "waiting" && (evade || !available)) {
          button.title = choice.reason;
          button.setAttribute("aria-description", choice.reason);
        }
        button.addEventListener("click", async event => {
          const buttons = panel.querySelectorAll<HTMLButtonElement>("button:enabled"); buttons.forEach(b => b.disabled = true);
          try { await respond(message, evade, false, event.shiftKey); }
          catch (error) { ui.notifications!.error((error as Error).message); }
          finally { buttons.forEach(b => b.disabled = false); }
        });
        panel.append(button);
      }
      if (game.user!.isGM && data.state === "waiting") {
        const cancel = opposedButton("cancel","Cancel exchange");
        cancel.addEventListener("click", () => {
          void request(message.id!, "cancel").catch(error => ui.notifications!.error(error.message));
        });
        panel.append(cancel);
      }
      const controls = html.querySelector(".pneuma-pending-controls") ?? html.querySelector(".message-content");
      controls?.append(panel);
    }).catch(error => console.warn(MODULE, error));
  });
}

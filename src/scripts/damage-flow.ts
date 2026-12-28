import {cprModuleURL} from "./cpr-module-url.js";
import {opposedButton, refreshChatMessage, bindCardAction} from "./card-structure.js";
import { escapeHTML as escape } from "./shared.js";
import {requireParticipants,resolveEncounter,encounterRef,tokenEncounter,type EncounterRef} from "./encounter.js";
import {renderDamageEditor} from "./damage-editor.js";
import {weaponArmor} from "./close-armor.js";
import {damageCardOptions, halfArmorControl, armorIgnorePercent} from "./half-armor.js";
import {reportExposure} from "./effect-events.js";
import {instantId} from "./instant-catalog.js";
import {concealedAreaTarget,createInstantCard} from "./instant-effects.js";
import { thrownRollItem } from "./thrown-weapons.js";
import { captureDamageApplication } from "./damage-application.js";
import { rollCriticalInjury, criticalInjuryRow, injuryKey, injuryResult, damageSixes, hasCriticalInjury, type InlineInjury } from "./critical-injury.js";
import { damageStatusChoices, validateDamageStatuses, canonicalDamageStatus, inherentDamageStatuses, renderDamageStatusPicker } from "./damage-status.js";
import { resolutionSection } from "./card-structure.js";
import { diceJSON, showSavedDice, messageDiceAudience, rollHidden, nativeCard, type DiceAudience, type NativeRoll, type RollItem } from "./native-combat.js";
import type { Exchange } from "./combat-resolution.js";

export interface DamageValues {
  total: number; bonus: number; location: string; ablation: number; ammo: string;
  interactArmor?: boolean; ignorePercent: number; ignoreBelow: number; lethal: boolean;
}
export interface DamageResult { armorOptions?:Partial<Record<"interact"|"ablate"|"always"|"half",boolean>>; flatBonus?:number; ammoType?:string; html: string; values: DamageValues; sixes?: number }
export interface DamageState {
  effectsOnly?: boolean;
  injuries?: Record<string,InlineInjury>;
  status: "rolling" | "rolled" | "applying" | "applied" | "review";
  effectsLocked?: boolean;
  selectedTargets?: {id:string; uuid:string; name:string}[];
  user: string; nonce: string; penetrated?: boolean; statusEffects?: string[]; applications?: string[]; result?: DamageResult; appliedTo?: string; recordedApplied?: boolean; application?: "recorded" | "selected"; applicationId?: string;
}
export interface DamageOptions { useShield: boolean; damageReductionRole: boolean; damageReductionAE: boolean; brainDamageReduction: boolean }
export interface DamageRequest {
  encounter?:EncounterRef;
  armorOption?: "interact"|"ablate"|"always"|"half"; enabled?:boolean; flatBonus?:number;
  action: "damageArmor" | "damageBonus" | "damageInjuryReroll" | "damageInjury" | "damageAllowMiss" | "damageClaim" | "damageRelease" | "damageCommit" | "damageApply" | "damageReset" | "damageResolved" | "damageStatuses";
  ablateArmor?: boolean; interactArmor?: boolean; halfArmor?: boolean; statusEffects?: string[]; nonce?: string; damage?: DamageResult; options?: DamageOptions; targetUuid?: string; application?: "recorded" | "selected"; applicationId?: string;
}
export async function damageActor(uuid: string): Promise<Actor> {
  const token = await fromUuid(uuid) as TokenDocument | null;
  if (!token?.actor) throw new Error("The combat token or actor no longer exists.");
  return token.actor;
}
function configureAreaAmmo(roll:NativeRoll,data:Exchange):void {
  if (data.areaAmmo) {
    const native=roll as NativeRoll & {rollCardExtraArgs:Record<string,unknown>};
    native.rollCardExtraArgs={...native.rollCardExtraArgs,ammoType:data.areaAmmo.type,ammoVariety:data.areaAmmo.variety,ablationValue:data.areaAmmo.type==="armorPiercing"?2:1};
  }
}
export function configureDamage(roll: NativeRoll, data: Exchange): void {
  if (data.damageFormula && data.damageFormula !== roll.formula) {
    // CPR’s v13 formula setter is display-only. Retain any native damage modifier
    // already captured with the fired ammunition, and mark old plain d6 formulas.
    const terms = Roll.parse(data.damageFormula.replace(/(\d*d6)(?!\w)/i, "$1dmg"), {});
    roll.terms = terms;
  }
  configureAreaAmmo(roll,data);
  roll.location = data.location ?? "body";
  roll.isAimed = data.attackMode === "aimed";
  if (data.attackMode === "autofire") {
    const margin = data.total - (data.defense?.total ?? data.dv!);
    const maximum = Number(roll.autofireMultiplierMax);
    if (!Number.isFinite(maximum) || maximum < 1)
      throw new Error("No valid Autofire margin or weapon maximum is available.");
    // A GM-approved miss uses an editable multiplier for the native dialog to review.
    roll.autofireMultiplier = Math.min(Math.max(Number.isFinite(margin) ? margin : 1, 1), maximum);
  }
}
export function damageValues(html: string): DamageValues {
  const node = new DOMParser().parseFromString(html, "text/html").querySelector<HTMLElement>('[data-action="applyDamage"]');
  if (!node) throw new Error("Native damage card has no damage application data.");
  const get = (key: string) => node.getAttribute("data-" + key) ?? "";
  const number = (key: string, integer = true) => {
    const value = integer ? parseInt(get(key), 10) : parseFloat(get(key));
    return Number.isFinite(value) ? value : 0;
  };
  const location = get("damage-location");
  return { total: number("total-damage"), bonus: number("bonus-damage"),
    location: ["head", "brain"].includes(location) ? location : "body",
    ablation: number("ablation"), ammo: get("ammo-variety"), ignorePercent: number("ignore-armor-percent", false),
    ignoreBelow: number("ignore-below-sp"), lethal: /true/i.test(get("damage-lethal")) };
}
// Current receipts already contain their target. Older applications
// can recover it from the saved application id without re-parsing on every render.
const legacyReceipts = new WeakMap<DamageState, Map<string, {uuid:string; html:string}>>();
function applicationMarkup(damage: DamageState, defender?: string) {
  return (damage.applications ?? []).map(html => {
    if (html.includes("data-damage-target=") || !html.includes("data-damage-instance=")) return html;
    const instance = /data-damage-instance=["']([^"']+)["']/.exec(html)?.[1];
    const id = instance?.replace(/-\d+$/, "");
    if (!id || id === instance) return html;
    const selected = damage.selectedTargets?.find(target => target.id === id);
    const uuid = selected ? selected.uuid : defender;
    if (!uuid) return html;
    let cache = legacyReceipts.get(damage);
    if (!cache) legacyReceipts.set(damage, cache = new Map());
    const saved = cache.get(html);
    if (saved?.uuid === uuid) return saved.html;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const card = doc.querySelector<HTMLElement>(".pneuma-damage-applied[data-damage-instance]");
    if (!card || card.dataset.damageInstance !== instance) return html;
    card.dataset.damageTarget = uuid;
    const updated = doc.body.innerHTML;
    cache.set(html, {uuid, html: updated});
    return updated;
  }).join("");
}

export function damageContent(data: Exchange, mode: "full" | "roll" = "full"): string {
  const damage = data.damage;
  if (!damage) return "";
  const labels = { rolling: "Damage roll in progress", rolled: "Damage rolled — awaiting application", applying: "Damage application in progress — do not apply again",
    applied: "Damage resolved", review: "Damage application interrupted — GM must check HP, armor, shield and effects before marking resolved" };
  const ready = damage.result || damage.effectsOnly;
  let html = damage.effectsOnly ? '<div class="cpr-block">0d6 (effects only)</div>' : "";
  if (damage.result) {
    const doc = new DOMParser().parseFromString(damage.result.html, "text/html");
    doc.querySelectorAll('[data-action="applyDamage"]').forEach(node => node.remove());
    const header = doc.querySelector(".rollcard-top .cpr-block");
    if (header) {
      const ammo = header.querySelector(".rollcard-subtitle-2-center")?.textContent?.trim() ?? "";
      const row = doc.createElement("div"); row.className = "pneuma-damage-heading";
      const label = doc.createElement("span"); label.className = "pneuma-damage-label";
      label.textContent = game.i18n!.localize("CPR.global.generic.damage");
      const ammoLabel = doc.createElement("span"); ammoLabel.className = "pneuma-damage-ammo"; ammoLabel.textContent = ammo;
      row.append(label, ammoLabel);
      header.replaceChildren(row);
    }
    const bonus=damage.result.flatBonus??0;
    const breakdown=bonus ? `<p class="pneuma-bonus-total">Rolled ${damage.result.values.total} + ${bonus} bonus = <strong>${damage.result.values.total+bonus} damage</strong></p>` : "";
    html = doc.body.innerHTML + breakdown + halfArmorControl(damage.result.values.ignorePercent,damage.result.values.interactArmor!==false);
  }
  const status = ["rolled", "applied"].includes(damage.status) ? ""
    : '<p class="pneuma-damage-status">' + labels[damage.status] + '</p>';
  const targets = (damage.selectedTargets ?? []).map(target=>'<li data-application-id="'+escape(target.id)+'">'+escape(target.name)+'</li>').join("");
  const history = targets ? '<div class="pneuma-damage-targets"><strong>Applied to</strong><ol class="pneuma-damage-target-history" aria-label="Applied to selected tokens">'+targets+'</ol></div>' : "";
  const actions = mode === "full" && ready ? resolutionSection("damage-apply",
    '<div class="rollcard-bottom pneuma-damage-application"><div class="cpr-block pneuma-damage-application-box"></div></div>'
      + history + '<div class="pneuma-damage-applications">' + applicationMarkup(damage, data.defender) + '</div>',"",damage.effectsOnly ? "Apply effects" : undefined) : "";
  return '<div class="pneuma-damage-result">' + resolutionSection("damage-roll", html + status + (ready ? (mode === "full" ? '<div class="pneuma-damage-effects-slot"></div>' : '<div class="pneuma-aoe-effects-picker"></div>') : ""))
    + actions + (mode === "full" ? resolutionSection("effects", '<div class="pneuma-damage-effect-results"></div>') : "") + (mode === "full" ? '<div class="pneuma-resolution-recovery-slot"></div>' : "") + "</div>";
}
export function recordedDamageApplied(data: Exchange): boolean {
  const damage = data.damage;
  return damage?.recordedApplied ?? (!!damage && damage.status === "applied" && !damage.application
    && (!damage.appliedTo || damage.appliedTo === data.defender));
}
export function damageEffectsLocked(damage?:DamageState):boolean {
  return !!damage && (!!damage.effectsLocked || ["applying","applied","review"].includes(damage.status) || !!damage.applicationId || !!damage.applications?.length);
}
/** Called only by the existing serialized GM coordinator. */
export async function handleDamage(request: DamageRequest, user: User, data: Exchange,
  save: () => Promise<void>, sourceMessage?: ChatMessage): Promise<void> {
  if(data.combatId===undefined&&request.encounter)Object.assign(data,request.encounter);
  if(data.combatId!==undefined)resolveEncounter(data);
  if (data.state !== "resolved") throw new Error("Damage requires a resolved attack.");

  if (request.action === "damageAllowMiss") {
    if (!user.isGM) throw new Error("Only a GM can allow damage on a miss.");
    if (data.hit !== false) throw new Error("This attack is not a miss.");
    data.damageAllowedOnMiss = true; await save(); return;
  }
  if (data.hit === false && !data.damageAllowedOnMiss && ["damageClaim", "damageCommit", "damageApply", "damageInjury"].includes(request.action))
    throw new Error("This attack missed. A GM must allow damage first.");

  if (request.action === "damageStatuses") {
    const attacker = await damageActor(data.attacker);
    const defender = await damageActor(data.defender);
    if (!user.isGM && !attacker.testUserPermission(user, "OWNER") && !defender.testUserPermission(user, "OWNER"))
      throw new Error("Only an exchange participant's owner or GM can edit damage effects.");
    if (!data.damage?.result || !["rolled", "applied"].includes(data.damage.status))
      throw new Error("Damage effects cannot change while damage is pending or requires GM review.");
    if(damageEffectsLocked(data.damage))throw Error("Effect selection is locked because resolution has started.");
    data.damage.statusEffects = validateDamageStatuses(request.statusEffects);
    await save(); return;
  }
  if (request.action === "damageInjury" || request.action === "damageInjuryReroll") {
    if (!sourceMessage || !hasCriticalInjury(data)) throw Error("This damage roll does not qualify for a critical injury.");
    const target = request.targetUuid ?? data.defender;
    const recipient = await damageActor(target);
    if (!user.isGM && !recipient.testUserPermission(user,"OWNER")) throw Error("Only the recipient's owner or GM can apply an injury.");
    const injuries = data.damage!.injuries ??= {};
    let injury = injuryResult(injuries,target);
    if (request.action === "damageInjuryReroll") {
      if (!user.isGM) throw Error("Only a GM can allow an injury re-roll.");
      if (!injury?.applied) throw Error("Finish the current injury application first.");
      injuries[injuryKey(target)] = {...injury,target,allowReroll:true};
      await save();
      return;
    }
    if (injury?.applied && !injury.allowReroll) return;
    const linkedId=foundry.utils.getProperty(sourceMessage,"flags.pneuma-combattools.aoePrivate.source");
    const originalUuid=typeof linkedId==="string" ? game.messages?.get(linkedId)?.uuid??"ChatMessage."+linkedId : sourceMessage.uuid;
    const receiptBase=originalUuid+":"+target;
    if (!injury || injury.allowReroll) {
      const replacesReceipt = injury ? injury.receipt ?? receiptBase : undefined;
      injury = {...await rollCriticalInjury(data,target,replacesReceipt),target,replacesReceipt,
        receipt:receiptBase + ":" + foundry.utils.randomID()};
      injuries[injuryKey(target)] = injury;
      await save();
    }
    // An interrupted message update can be retried without creating another injury.
    const receipt = injury.receipt ?? receiptBase;
    if (!recipient.items.some(item => foundry.utils.getProperty(item,"flags.pneuma-combattools.injuryReceipt")===receipt)) {
      const source = await fromUuid(injury.item) as Item|null;
      if (!source || String(source.type)!=="criticalInjury") throw Error("The rolled injury item is unavailable.");
      await recipient.createEmbeddedDocuments("Item", [{
        name:source.name,type:source.type,img:source.img,system:foundry.utils.deepClone(source.system),
        effects:source.effects.map(effect=>effect.toObject()),flags:{"pneuma-combattools":{injuryReceipt:receipt}},
      }] as never);
    }
    if (injury.replacesReceipt) {
      const previous = recipient.items.filter(item => foundry.utils.getProperty(item,"flags.pneuma-combattools.injuryReceipt")===injury.replacesReceipt).map(item=>item.id!);
      if (previous.length) await recipient.deleteEmbeddedDocuments("Item",previous);
    }
    injury.applied = true;
    injuries[injuryKey(target)] = injury;
    await save();
    await showSavedDice(injury.dice,data.rollMode,user.id!,messageDiceAudience(sourceMessage));
    return;
  }
  const applying = request.action === "damageApply" || request.action === "damageResolved";
  const application = request.application ?? (request.targetUuid && request.targetUuid !== data.defender ? "selected" : "recorded");
  const destination = request.action === "damageApply" && application === "selected" ? request.targetUuid : data.defender;
  if (!destination) throw new Error("Select exactly one token to apply damage.");
  if(request.action === "damageApply" && data.combatId && !data.areaTarget)requireParticipants(resolveEncounter(data)!,[destination]);
  const actor = await damageActor(applying ? destination : data.attacker);
  if (!user.isGM && !actor.testUserPermission(user, "OWNER")) throw new Error("Only this actor's owner or GM can continue.");
  const damage = data.damage;
  if (request.action === "damageClaim") {
    if (damage) throw new Error("Damage is already being rolled or has been rolled.");
    if (data.improvised && (!Number.isInteger(data.improvisedDice) || data.improvisedDice! < 1 || data.improvisedDice! > 6))
      throw new Error("This older improvised attack has no damage choice. Start a new attack.");
    if (!data.weaponId || !data.attackMode || !request.nonce) throw new Error("This older attack lacks damage context. Use the native weapon damage roll.");
    data.damage = { status: "rolling", user: user.id!, nonce: request.nonce }; await save(); return;
  }
  if (!damage) throw new Error("No damage roll is pending.");
  if (request.action === "damageBonus" || request.action==="damageArmor") {
    if (damage.status!=="rolled" || !damage.result || damage.nonce!==request.nonce || !canResetDamage(damage))
      throw Error("Damage options can only change on the current unapplied roll.");
    if(request.action==="damageArmor"){
      const key=request.armorOption;
      if(!key || !["interact","ablate","always","half"].includes(key) || typeof request.enabled!=="boolean")throw Error("Invalid armor option.");
      damage.result.armorOptions={...damage.result.armorOptions,[key]:request.enabled};
      await save();return;
    }
    const bonus=request.flatBonus;
    if (bonus===undefined || !Number.isSafeInteger(bonus) || bonus<0 || !Number.isSafeInteger(damage.result.values.total+bonus))
      throw Error("Bonus damage must be a nonnegative whole number within the supported damage range.");
    damage.result.flatBonus=bonus;
    await save();return;
  }
  if (request.action === "damageReset") {
    if (!user.isGM || !canResetDamage(damage) || (damage.status==="rolled" && request.nonce!==damage.nonce)) throw new Error("Only the GM can reset the current unapplied damage roll.");
    delete data.damage; await save(); return;
  }
  if (request.action === "damageRelease") {
    if (damage.status === "rolling" && damage.user === user.id && damage.nonce === request.nonce) {
      delete data.damage; await save();
    }
    return;
  }
  if (request.action === "damageCommit") {
    if (damage.user !== user.id || damage.nonce !== request.nonce) throw new Error("Damage reservation expired.");
    if (damage.status !== "rolling") return;
    const result = request.damage;
    if (!result || ![result.values.total, result.values.bonus, result.values.ablation, result.values.ignorePercent, result.values.ignoreBelow].every(Number.isFinite))
      throw new Error("Invalid damage result.");
    if (result.sixes !== undefined && (!Number.isInteger(result.sixes) || result.sixes < 0)) throw new Error("Invalid damage dice.");
    const armor=weaponArmor(data.weaponType);
    if(armor)result.values.ignorePercent=armorIgnorePercent(result.values.ignorePercent,armor.half);
    damage.result = result; damage.statusEffects ??= inherentDamageStatuses(result.ammoType); damage.status = "rolled"; await save(); return;
  }
  if (request.action === "damageResolved") {
    if (!user.isGM || !["review", "applying"].includes(damage.status)) throw new Error("No interrupted application to resolve.");
    if (damage.application !== "selected") damage.recordedApplied = true;
    damage.status = "applied"; await save(); return;
  }
  if (request.action !== "damageApply") return;
  if (request.applicationId && damage.applicationId === request.applicationId) return;
  if (application === "recorded" && recordedDamageApplied(data)) return;
  const result=damage.effectsOnly ? undefined : damage.result;
  if (!["rolled", "applied"].includes(damage.status) || (!result && !damage.effectsOnly)) throw new Error("Damage is already applying or requires GM review.");
  if (result && (!request.options || !Object.values(request.options).every(value => typeof value === "boolean"))) throw new Error("Missing native damage options.");
  const target = actor as Actor & { _applyDamage(...args: unknown[]): Promise<void> };
  if (result && typeof target._applyDamage !== "function") throw new Error("Native damage application is unavailable.");
  const effects = validateDamageStatuses((damage.statusEffects ?? inherentDamageStatuses(result?.ammoType)).slice(0, 3));
  const requestedEffects = validateDamageStatuses(request.statusEffects ?? inherentDamageStatuses(result?.ammoType));
  if (JSON.stringify(effects) !== JSON.stringify(requestedEffects))
    throw new Error("Damage status effects changed. Review the updated card and apply again.");
  if (damage.effectsOnly && !effects.length) throw Error("Choose at least one effect before applying.");
  damage.statusEffects = effects;
  damage.recordedApplied = recordedDamageApplied(data);
  damage.application = application;
  damage.applicationId = request.applicationId ?? foundry.utils.randomID();
  damage.appliedTo = destination;
  damage.effectsLocked = true; damage.status = "applying"; await save();
  try {
    const token = await fromUuid(destination) as TokenDocument | null;
    if (result) {
      const v=result.values;
      const armor=result.armorOptions;
      const interact=armor?.interact??request.interactArmor??v.interactArmor;
      const ignorePercent=armorIgnorePercent(v.ignorePercent,armor?.half??request.halfArmor,interact);
      const ablates=armor?.ablate??(weaponArmor(data.weaponType)?.ablate!==false);
      const always=armor?.always??request.ablateArmor;
      const summaries = await captureDamageApplication(actor, token?.name ?? actor.name ?? "", v.location, damage.applicationId!,
        view => target._applyDamage.call(view, v.total+(result.flatBonus??0), v.bonus, v.location, (interact===false || data.coverUp || !ablates) ? 0 : v.ablation, v.ammo, data.coverUp?2*ignorePercent-100:ignorePercent, data.coverUp?v.ignoreBelow/2:v.ignoreBelow, v.lethal, always===undefined?request.options:{...request.options,pneumaAlwaysAblate:always}),
        data.coverUp?{ablation:interact===false||!ablates?0:2*v.ablation,ignorePercent:ignorePercent,ignoreBelow:v.ignoreBelow}:undefined, native=>{damage.penetrated=Number(native.rawDamageDealt)>0&&native.hpReduction>0;},data.attackMode==="aimed"&&v.location==="head",destination);
      if(damage.penetrated && !concealedAreaTarget(sourceMessage,destination)) {
        const ammo=result.ammoType;
        if(ammo&&ammo!=="incendiary")await reportExposure(actor,ammo);
      }
      damage.applications = [...(damage.applications ?? []), ...summaries];
    }
    const areaFlags=foundry.utils.getProperty(sourceMessage??{},"flags.pneuma-combattools") as {aoe?:unknown;aoePrivate?:unknown}|undefined;
    if (application === "selected") damage.selectedTargets = [...(damage.selectedTargets ?? []), {
      id:damage.applicationId!, uuid:destination, name:token?.name ?? actor.name ?? "Target"
    }];
    const fire = canonicalDamageStatus("instant:incendiary");
    const area = !!(areaFlags?.aoe || areaFlags?.aoePrivate);
    const followups=effects.filter(id=>!(canonicalDamageStatus(id)===fire && result?.ammoType==="incendiary" && (!damage.penetrated || area)));
    if(damage.penetrated&&result?.ammoType==="incendiary"&&!area&&!followups.includes(fire))followups.push(fire);
    const visibility={blind:data.rollMode==="blindroll",whisper:["gmroll","blindroll"].includes(data.rollMode??"")?game.users!.filter(u=>u.isGM).map(u=>u.id!):data.rollMode==="selfroll"?[user.id!]:[]} as ChatMessage;
    for (const id of followups) {
      const instant=id.startsWith("instant:")?id.slice(8):"";
      await createInstantCard(actor,instantId(instant)?instant:"status",sourceMessage??visibility,data.combatId!==undefined?encounterRef(resolveEncounter(data),data.combatScene,data.combatTokens):undefined,instantId(instant)?undefined:id,destination);
    }
  } catch (error) {
    damage.status = "review"; await save();
    throw new Error("Damage or status application was interrupted. Check HP, armor, shield and effects before continuing: " + (error as Error).message);
  }
  // If this write fails, the persisted applying state prevents a second HP change.
  if (application === "recorded") damage.recordedApplied = true;
  damage.status = "applied"; await save();
}
const retry = new Map<string, { result: { nonce: string; damage: DamageResult }; dice: string[]; mode: string; roller: string; audience?: DiceAudience }>();
type Send = (action: DamageRequest["action"], extra?: Partial<DamageRequest>) => Promise<unknown>;
export function canResetDamage(damage?:DamageState):boolean {
  return !!damage && (damage.status==="rolling" || damage.status==="rolled") && !damageEffectsLocked(damage)
    && !damage.recordedApplied && !Object.keys(damage.injuries??{}).length;
}
export async function rollDamage(id: string, data: Exchange, send: Send, modifyDialog = false): Promise<void> {
  const previous = retry.get(id);
  if(previous){
    const card=game.messages?.get(id);
    const saved=card && (foundry.utils.getProperty(card,"flags.pneuma-combattools.exchange") ?? foundry.utils.getProperty(card,"flags.pneuma-combattools.aoe.exchange")) as Exchange|undefined;
    if(saved && saved.damage?.nonce!==previous.result.nonce)retry.delete(id);
  }
  if (previous && retry.has(id)) {
    await send("damageCommit", previous.result); retry.delete(id);
    await showSavedDice(previous.dice,previous.mode,previous.roller,previous.audience); return;
  }
  const nonce = foundry.utils.randomID();
  await send("damageClaim", { nonce });
  try {
    const actor = await damageActor(data.attacker);
    const item = data.thrownSource ? thrownRollItem(data.thrownSource, actor, data.improvisedDice)
      : actor.items.get(data.weaponId!) as RollItem | undefined;
    if (!item?.createRoll) throw new Error("The original weapon is unavailable.");
    let roll = item.createRoll("damage", actor, { damageType: data.attackMode });
    configureDamage(roll, data);
    if (!await roll.handleRollDialog({ type: "pneuma-damage", ctrlKey: !modifyDialog, metaKey: false }, actor, item)) return;
    roll = await item.confirmRoll(roll);
    if(data.areaAmmo)configureAreaAmmo(roll,data);
    await rollHidden(roll);
    roll.rollTitle = data.title;
    // The native global application button is replaced with our original-defender control.
    roll.entityData = { actor: actor.id!, token: data.attacker.split(".").at(-1)!, item: item.id!, tokens: [] };
    const html = await nativeCard(roll);
    const result = { nonce, damage: { ammoType:(roll as NativeRoll & {rollCardExtraArgs?:{ammoType?:string}}).rollCardExtraArgs?.ammoType, html, values: damageValues(html), sixes: damageSixes(roll) } };
    const message = game.messages?.get(id);
    const playback = {result,dice:diceJSON(roll),mode:data.rollMode,roller:game.user!.id,audience:message && messageDiceAudience(message)};
    retry.set(id, playback);
    await send("damageCommit", result); retry.delete(id);
    await showSavedDice(playback.dice,playback.mode,playback.roller,playback.audience);
  } finally {
    if (!retry.has(id)) await send("damageRelease", { nonce });
  }
}
export function selectedDamageTarget(): string {
  const tokens = canvas!.tokens?.controlled ?? [];
  if (tokens.length !== 1) throw new Error("Select exactly one token to apply damage.");
  const token = tokens[0]!;
  if (!token.actor?.isOwner) throw new Error("Only the selected actor’s owner or GM can apply damage.");
  return token.document.uuid;
}
type DamageCardApplication = ReturnType<typeof damageCardOptions> & {
  targetUuid?: string;
  application?: "recorded" | "selected";
};
export async function applyFromCard(data: Exchange, send: Send, selection: DamageCardApplication): Promise<void> {
  const {shiftKey, targetUuid = data.defender, application = "recorded", halfArmor, interactArmor, ablateArmor} = selection;
  const token=await fromUuid(targetUuid) as TokenDocument|null;
  const encounter=data.combatId!==undefined?encounterRef(resolveEncounter(data),data.combatScene,[...(data.combatTokens??[]),...(data.areaTarget?[]:[targetUuid])]):encounterRef(tokenEncounter(token?.parent?.id,[targetUuid]),token?.parent?.id,[targetUuid]);
  resolveEncounter(encounter);
  const actor = await damageActor(targetUuid);
  if (!actor.isOwner) throw new Error("Only the selected actor’s owner or GM can apply damage.");
  let options: DamageOptions = { useShield: true, damageReductionRole: true, damageReductionAE: true, brainDamageReduction: true };
  if (shiftKey && !data.damage?.effectsOnly) {
    const path = cprModuleURL("modules/dialog/cpr-dialog.js");
    const { cprFormPrompt } = await import(path) as { cprFormPrompt(config: {data: object; title: string; template: string}): Promise<DamageOptions | null> };
    const location = data.damage!.result!.values.location;
    const chosen = await cprFormPrompt({ data: { ...options, allowedActors: [actor], forbiddenActors: [], count: 0,
      showBrainDamageReduction: location === "brain",
      allowedTypesMessage: game.i18n!.format("CPR.chat.damageApplication.prompt.allowedTypes", { location }) },
      title: game.i18n!.localize("CPR.chat.damageApplication.prompt.title"),
      template: "systems/cyberpunk-red-core/templates/dialog/cpr-damage-application-prompt.hbs",
    }).catch(() => undefined);
    if (!chosen) return;
    options = { useShield: !!chosen.useShield, damageReductionRole: !!chosen.damageReductionRole,
      damageReductionAE: !!chosen.damageReductionAE, brainDamageReduction: !!chosen.brainDamageReduction };
  }
  await send("damageApply", { encounter, halfArmor, interactArmor, ablateArmor, targetUuid, application, applicationId: foundry.utils.randomID(), options,
    statusEffects: (data.damage?.statusEffects ?? inherentDamageStatuses(data.damage?.result?.ammoType)).slice(0, 3) });
}
export async function renderDamage(message: ChatMessage, data: Exchange, html: HTMLElement, send: Send, manual?: {canEditEffects: boolean; recordedOnly?: boolean}): Promise<void> {
  if (!manual && !data.weaponId || html.querySelector(".pneuma-damage-controls, .pneuma-damage-recovery-controls")) return;
  const missed = !manual && data.hit === false && !data.damageAllowedOnMiss;
  if (missed) html.querySelectorAll('[data-action="pneumaRollDamage"]').forEach(control => control.remove());
  const attacker = manual ? {isOwner:false} : await damageActor(data.attacker);
  const defender = manual ? {isOwner:true} : await damageActor(data.defender);
  const panel = document.createElement("div"); panel.className = "pneuma-damage-controls";
  const recoveryPanel = document.createElement("div"); recoveryPanel.className = "pneuma-damage-recovery-controls";
  const button = (label: string, run: (event: MouseEvent) => Promise<unknown>, destination?: "recorded" | "selected", gmOnly = false, container: HTMLElement = recoveryPanel) => {
    const node = destination ? opposedButton("apply",label) : document.createElement("button");
    node.type="button";
    node.dataset.gmOnly = String(gmOnly);
    if (destination) {
      node.dataset.pneumaDamageTarget = destination;
      node.title = data.damage?.effectsOnly ? "Apply effects to the selected token" :
        (destination === "recorded" ? "Apply damage to " + data.defenderName : "Apply damage to the selected token") + " (Shift-click for options)";
      node.setAttribute("aria-label", node.title);
      const row = document.createElement("div"); row.className = "pneuma-damage-recipient";
      row.dataset.damageRecipient=destination;
      panel.append(row);
      const recipientLabel=document.createElement("span"); recipientLabel.className="pneuma-damage-recipient-label"; recipientLabel.textContent=label; row.append(recipientLabel,node);
    } else {
      (node as HTMLButtonElement).type = "button"; node.textContent = label; container.append(node);
    }
    const locked = destination === "recorded" && recordedDamageApplied(data);
    if (locked) node.setAttribute("aria-disabled", "true");
    let busy = false;
    node.addEventListener("click", async event => {
      event.preventDefault(); event.stopPropagation();
      if (busy || locked) return;
      busy = true; node.setAttribute("aria-disabled", "true");
      if (node instanceof HTMLButtonElement) node.disabled = true;
      try { await run(event as MouseEvent); } catch (error) { ui.notifications!.error((error as Error).message); refreshChatMessage(message); }
      finally {
        busy = false; node.removeAttribute("aria-disabled");
        if (node instanceof HTMLButtonElement) node.disabled = false;
      }
    });
    return node;
  };
  const effectsPanel = document.createElement("div"); effectsPanel.className = "pneuma-damage-effects-picker";
  const drops = html.querySelectorAll<HTMLElement>('[data-action="pneumaRollDamage"]');

  const outcome = html.querySelector<HTMLElement>(".pneuma-combat-outcome");
  if (missed && outcome && game.user!.isGM && !html.querySelector('[data-chat-action="allowDamageOnMiss"]')) {
    const allowDamage = button("Allow damage on miss", () => send("damageAllowMiss"), undefined, true, outcome);
    allowDamage.dataset.chatAction = "allowDamageOnMiss";
    allowDamage.dataset.chatIcon = "fa-wrench";
  }

  for (const drop of Array.from(drops)) {
    if (data.damage?.result) {
      if (!manual && game.user!.isGM && data.damage.status==="rolled" && canResetDamage(data.damage)) {
        const reset=button("Reset Damage",()=>send("damageReset",{nonce:data.damage!.nonce}),undefined,true);
        reset.dataset.pneumaControl="reset-damage-roll";reset.dataset.chatAction="damageReset";
        reset.className="pneuma-result-reset";drop.replaceWith(reset);
      } else drop.remove();
      continue;
    }
    if (attacker.isOwner && !data.damage && (!data.improvised || data.improvisedDice)) {
      bindCardAction(drop, event => {
        event.stopPropagation();
        return rollDamage(message.id!, data, send, event.shiftKey).catch(error => {
          ui.notifications!.error(error.message);
          void refreshChatMessage(message);
        });
      });
    } else {
      if (drop instanceof HTMLButtonElement) drop.disabled = true;
      drop.setAttribute("aria-disabled", "true");
      drop.title = data.damage ? "Damage already started or resolved" : data.improvised && !data.improvisedDice ? "This older improvised attack has no damage choice. Start a new attack" : "Only the attacker owner or GM can roll damage";
    }
  }
  const status = data.damage?.status;
  if (attacker.isOwner && status === "rolling" && retry.has(message.id!))
    button("Finish damage roll", () => rollDamage(message.id!, data, send)).dataset.pneumaControl = "finish-damage-roll";
  if ((data.damage?.result || data.damage?.effectsOnly) && (attacker.isOwner || defender.isOwner || game.user!.isGM)) {

    const statusBox = document.createElement("div"); statusBox.className = "pneuma-damage-status-effects";
    const selected = (data.damage.statusEffects ?? inherentDamageStatuses(data.damage.result?.ammoType)).slice(0, 3);
    renderDamageStatusPicker(statusBox,selected,damageEffectsLocked(data.damage),
      manual?.canEditEffects===false||!["rolled","applied"].includes(status!),
      statusEffects=>send("damageStatuses",{statusEffects}));
    if (!manual?.recordedOnly || manual.canEditEffects) effectsPanel.append(statusBox);
    if (!manual || manual.recordedOnly) button(data.defenderName, event => applyFromCard(data, send, damageCardOptions(event)), "recorded");
    if (!manual?.recordedOnly) {
      const apply=button("Selected Token", event => applyFromCard(data, send, {...damageCardOptions(event), targetUuid:selectedDamageTarget(), application:"selected"}), "selected");
      if (data.damage.effectsOnly && !selected.length) {
        apply.disabled=true;
        apply.title="Choose at least one effect before applying.";
        apply.setAttribute("aria-label",apply.title);
      }
    }
  }
  if (!manual && game.user!.isGM && status === "rolling") button("Release unfinished damage roll", () => send("damageReset"), undefined, true).dataset.pneumaControl = "release-damage-roll";
  if (!manual && game.user!.isGM && (status === "review" || status === "applying"))
    button("Mark resolved after GM review", () => send("damageResolved"), undefined, true).dataset.pneumaControl = "mark-damage-resolved";
  const actions = html.querySelector(".pneuma-damage-application-box");
  const injuryPanel = document.createElement("div");
  injuryPanel.className = "pneuma-damage-injuries";
  if (!manual && hasCriticalInjury(data) && (attacker.isOwner || defender.isOwner || game.user!.isGM)) {
    const injuries = data.damage?.injuries ?? {};
    const addInjury = (target:string|undefined, label:string) => {
      const wrapper = document.createElement("div");
      const result = target ? injuryResult(injuries,target) : undefined;
      wrapper.innerHTML = criticalInjuryRow(result,label);
      const control = wrapper.querySelector<HTMLButtonElement>(".pneuma-apply-critical");
      control?.addEventListener("click",async event => {
        event.preventDefault(); event.stopPropagation();
        if (control.disabled) return;
        control.disabled = true;
        try { await send("damageInjury",{targetUuid:target ?? selectedDamageTarget()}); }
        catch (error) { ui.notifications!.error((error as Error).message); }
        finally { control.disabled = false; }
      });
      const reroll = wrapper.querySelector<HTMLButtonElement>(".pneuma-critical-reroll");
      reroll?.addEventListener("click",async event=>{
        event.preventDefault(); event.stopPropagation();
        if (reroll.disabled) return;
        reroll.disabled = true;
        try { await send("damageInjuryReroll",{targetUuid:target}); }
        catch (error) { ui.notifications!.error((error as Error).message); }
        finally { reroll.disabled = false; }
      });
      const destination = target === data.defender ? "recorded" : target === undefined ? "selected" : undefined;
      const recipient = destination ? panel.querySelector('[data-damage-recipient="'+destination+'"]') : null;
      if (recipient) {
        if (control) recipient.append(control);
        else if (result?.applied) {
          const applied = document.createElement("button");
          applied.type = "button";
          applied.className = "pneuma-apply-critical";
          applied.disabled = true;
          applied.title = "Critical injury applied";
          applied.setAttribute("aria-label", applied.title);
          applied.innerHTML = '<i class="fas fa-heart-crack" aria-hidden="true"></i>';
          recipient.append(applied);
        }
      }
      if (result || !recipient) {
        const application = target
          ? Array.from(html.querySelectorAll('.pneuma-resolution-damage-apply .pneuma-damage-applied[data-damage-target="'+CSS.escape(target)+'"]')).at(-1)
          : undefined;
        if (result && application) application.append(wrapper.firstElementChild!);
        else {
          if (result) {
            const heading = document.createElement("strong");
            heading.textContent = label;
            wrapper.firstElementChild!.prepend(heading);
          }
          injuryPanel.append(wrapper.firstElementChild!);
        }
      }
    };
    if (defender.isOwner || game.user!.isGM || injuryResult(injuries,data.defender)?.applied) addInjury(data.defender,data.defenderName);
    for (const [key,injury] of Object.entries(injuries)) {
      const target = injury.target ?? decodeURIComponent(key);
      if (target !== data.defender && injury.name) addInjury(target,injury.targetName);
    }
    addInjury(undefined,"Selected Token");
  }
  if (panel.childElementCount) (actions ?? html.querySelector(".message-content") ?? html).append(panel);
  if (injuryPanel.childElementCount) {
    const applications = html.querySelector(".pneuma-resolution-damage-apply .pneuma-damage-applications");
    if (applications) applications.after(injuryPanel);
    else (html.querySelector(".message-content") ?? html).append(injuryPanel);
  }
  if (!manual && data.damage?.result && html) {
    renderDamageEditor(html,message,data,effectsPanel,canResetDamage(data.damage)&&(attacker.isOwner||game.user!.isGM),send);
  } else if (effectsPanel.childElementCount) {
    const effectSlot = html.querySelector(".pneuma-damage-effects-slot");
    (effectSlot ?? html.querySelector(".message-content") ?? html).append(effectsPanel);
  }
  if (recoveryPanel.childElementCount) {
    const recovery = document.createElement("div");
    recovery.innerHTML = resolutionSection("recovery", "");
    if(recoveryPanel.querySelector('button[data-gm-only="true"]'))recovery.querySelector(".pneuma-resolution-label")?.remove();
    recovery.querySelector(".pneuma-resolution-body")!.append(recoveryPanel);
    const slot = html.querySelector(".pneuma-resolution-recovery-slot");
    (slot ?? html.querySelector(".message-content") ?? html).append(recovery.firstElementChild!);
  }
}

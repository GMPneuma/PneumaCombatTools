import {cprModuleURL} from "./cpr-module-url.js";
import {nativeCriticalTable} from "./native-lookup.js";
import type { Exchange } from "./combat-resolution.js";
import {nativeCard, diceJSON, type NativeRoll} from "./native-combat.js";
import {escapeHTML as esc} from "./shared.js";

export const criticalMethods = {
  Ranged: "Ranged attacks", Melee: "Melee attacks", Unarmed: "Unarmed attacks", Autofire: "Autofire",
  Explosion: "Explosions", Grenade: "Grenades", Rocket: "Rockets", Quickhack: "Quickhacks",
} as const;
export type CriticalMethod = keyof typeof criticalMethods;
type CriticalSettings = Record<`pneuma-combattools.critical${CriticalMethod}`, boolean>;
declare global { interface SettingConfig extends CriticalSettings {} }

export function criticalMethod(data: Exchange): CriticalMethod {
  if (data.criticalMethod) return data.criticalMethod;
  return data.attackMode === "autofire" ? "Autofire" : data.category === "Unarmed" ? "Unarmed" : data.ranged ? "Ranged" : "Melee";
}
export function damageSixes(roll: NativeRoll): number {
  return (roll.dice ?? []).filter(die => die.faces === 6)
    .reduce((total, die) => total + die.results.filter(result => result.result === 6 && result.active !== false && !result.discarded).length, 0);
}
export function criticalLocation(data: Exchange): "head" | "body" {
  return data.attackMode === "aimed" && data.location === "head" ? "head" : "body";
}
export function hasCriticalInjury(data: Exchange): boolean {
  return (data.damage?.result?.sixes ?? 0) >= 2
    && game.settings!.get("pneuma-combattools", `critical${criticalMethod(data)}`) !== false;
}
export interface InlineInjury { name:string; targetName:string; target?:string; item:string; total:number; html:string; dice:string[]; applied?:boolean; allowReroll?:boolean; receipt?:string; replacesReceipt?:string }
// Foundry expands dotted update keys. Token UUIDs must not be used as raw flag keys.
export const injuryKey = (target:string):string => encodeURIComponent(target).replaceAll(".","%2E");
export function injuryResult(injuries:Record<string,InlineInjury>|undefined,target:string):InlineInjury|undefined {
  return injuries?.[injuryKey(target)];
}
type InjuryRow = Pick<TableResult, "documentUuid" | "name" | "description">;
const injuryRowName = (row: InjuryRow) => row.name?.trim() || row.description?.replace(/<[^>]*>/g, "").trim();
export async function resolveInjuryRow(row: InjuryRow, lookup: (name:string)=>Promise<Item>): Promise<Item> {
  const name = injuryRowName(row);
  const item = row.documentUuid ? await foundry.utils.fromUuid(row.documentUuid) as Item | null : name ? await lookup(name) : null;
  if (!item || String(item.type) !== "criticalInjury") throw Error("The rolled injury item is unavailable.");
  return item;
}
type InjuryResolver = (row: InjuryRow) => Promise<Item>;
export async function allInjuriesOwned(table: RollTable, lookup: (name:string)=>Promise<Item>, hasInjury:(name:string)=>boolean,
  resolve: InjuryResolver = row => resolveInjuryRow(row,lookup)) {
  for (const row of table.results.contents) {
    if (!hasInjury((await resolve(row)).name!)) return false;
  }
  return table.results.contents.length > 0;
}
/** Keep native probabilities, reusing resolved items from the availability check. */
export async function drawCriticalInjury(table: RollTable, lookup: (name: string) => Promise<Item>, hasInjury: (name: string) => boolean, duplicate: unknown) {
  const items = new Map<string, Item>();
  const resolve = async (row: InjuryRow) => {
    const key = row.documentUuid || injuryRowName(row) || "";
    let item = items.get(key);
    if (!item) {
      item = await resolveInjuryRow(row, lookup);
      items.set(key, item);
    }
    return item;
  };
  if (duplicate === "reroll" && await allInjuriesOwned(table, lookup, hasInjury, resolve))
    throw Error("This character already has every injury on this table.");
  for (let attempt = 0; attempt < 1000; attempt++) {
    if (attempt && attempt % 16 === 0) await new Promise<void>(resolve => setTimeout(resolve, 0));
    const result = await table.draw({displayChat:false} as Parameters<RollTable["draw"]>[0]);
    if (result.results.length !== 1) throw Error("The injury table must return one injury.");
    const item = await resolve(result.results[0]!);
    if (duplicate !== "reroll" || !hasInjury(item.name!)) return {result, item};
  }
  throw Error("No unused injury found. Check the actor's existing injuries.");
}
/** Use the native table, duplicate policy, roll card and injury item without publishing a separate message. */
export async function rollCriticalInjury(data: Exchange, targetUuid: string, replacesReceipt?:string): Promise<InlineInjury> {
  if (!hasCriticalInjury(data)) throw new Error("This damage roll does not qualify for a critical injury.");
  const token = await fromUuid(targetUuid) as TokenDocument | null;
  const actor = token?.actor;
  if (!actor?.isOwner) throw new Error("Only the recipient's owner or GM can apply an injury.");
  const utilsPath = cprModuleURL("modules/utils/cpr-systemUtils.js");
  const utils = (await import(utilsPath)).default as {
    GetCompendiumDoc(pack: string, name: string): Promise<RollTable | Item>;
    GetCompendiumIdByLabel(label: string): string | null;
  };
  const tableName = criticalLocation(data) === "head" ? "Critical Injuries (Head)" : "Critical Injuries (Body)";
  const tablePack = game.settings!.get("cyberpunk-red-core", "criticalInjuryRollTableCompendium" as never) as string;
  if (!game.packs!.get(tablePack)) throw new Error("The configured critical injury table compendium is unavailable.");
  await game.packs!.get(tablePack)!.getIndex();
  const native = await nativeCriticalTable(tablePack, criticalLocation(data));
  if (!native && !game.packs!.get(tablePack)!.index.find(entry => entry.name === tableName))
    throw new Error("The configured compendium has no " + tableName + " table.");
  const table = native ?? await utils.GetCompendiumDoc(tablePack, tableName) as RollTable;
  const injuryPack = native ? "cyberpunk-red-core.core_critical-injuries-" + criticalLocation(data) : utils.GetCompendiumIdByLabel(tableName);
  if (!table) throw new Error("The configured critical injury table is unavailable.");
  const duplicate = game.settings!.get("cyberpunk-red-core", "preventDuplicateCriticalInjuries" as never);
  const hasInjury = (name:string) => actor.items.some(item => String(item.type)==="criticalInjury" && item.name===name
    && (!replacesReceipt || foundry.utils.getProperty(item,"flags.pneuma-combattools.injuryReceipt")!==replacesReceipt));
  const lookup = (name:string) => {
    if (!injuryPack) throw Error("The configured injury compendium is unavailable.");
    return utils.GetCompendiumDoc(injuryPack, name) as Promise<Item>;
  };
  const {result, item} = await drawCriticalInjury(table, lookup, hasInjury, duplicate);
  if (hasInjury(item.name!)) {
    if (duplicate === "warn") ui.notifications!.warn(actor.name + " already has " + item.name + ".");
  }
  const path = cprModuleURL("modules/rolls/cpr-rolls.js");
  const {CPRTableRoll} = await import(path) as {CPRTableRoll:{create:(name:string,roll:Roll,template:string)=>NativeRoll & {rollCardExtraArgs:Record<string,unknown>}}};
  const roll = CPRTableRoll.create(item.name!,result.roll,"systems/cyberpunk-red-core/templates/chat/cpr-critical-injury-rollcard.hbs");
  roll.resultTotal = result.roll.total!;
  roll.rollCardExtraArgs = {tableName:table.name,itemName:item.name,itemImg:item.img};
  const description = await TextEditor.enrichHTML(String(foundry.utils.getProperty(item,"system.description") ?? ""));
  return {name:item.name!,targetName:actor.name!,item:item.uuid,total:result.roll.total!,html:await criticalInjuryCard(roll,item)+description,dice:diceJSON(roll)};
}

export async function criticalInjuryCard(roll: NativeRoll, item: Item): Promise<string> {
  const card = new DOMParser().parseFromString(await nativeCard(roll),"text/html");
  for (const link of Array.from(card.querySelectorAll<HTMLElement>('[data-action="displayInjury"], [data-action="itemEdit"]'))) {
    link.removeAttribute("data-action");
    link.className = "content-link";
    link.dataset.uuid = item.uuid;
  }
  return card.body.innerHTML;
}

export function criticalInjuryRow(result:InlineInjury|undefined, label:string):string {
  const content = result
    ? '<details><summary>'+esc(result.total)+' — '+esc(result.name)+(result.applied?'':' — application pending')+'</summary><div class="pneuma-critical-details">'+result.html+'</div></details>'
    : '<strong>Critical Injury'+(label?' — '+esc(label):'')+'</strong>';
  const roll = !result || !result.applied || result.allowReroll
    ? '<button type="button" class="pneuma-apply-critical" title="'+(result?.allowReroll?'Re-roll critical injury':result?'Finish injury application':'Roll critical injury')+'" aria-label="Roll or finish critical injury"><i class="fas fa-heart-crack" aria-hidden="true"></i></button>' : '';
  const reroll = result?.applied && !result.allowReroll && game.user?.isGM
    ? '<button type="button" class="pneuma-critical-reroll" data-gm-only="true" title="Allow re-roll" aria-label="Allow re-roll"><i class="fas fa-rotate-left" aria-hidden="true"></i></button>' : '';
  return '<div class="pneuma-critical-row">'+content+roll+reroll+'</div>';
}

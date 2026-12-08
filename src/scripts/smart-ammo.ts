import {cprModuleURL} from "./cpr-module-url.js";
import {empDisabled} from "./emp-state.js";
import {nativeItemMatches} from "./native-lookup.js";
import {promptCombatDialog} from "./combat-dialog.js";
import {rollHidden, type NativeRoll} from "./native-combat.js";

const MODULE = "pneuma-combattools";
export type SmartRule = "standard" | "improved" | "homebrew";
export interface SmartShot {
  rule: SmartRule;
  modifier: number;
  used?: boolean;
  firstTotal?: number;
}
type Loadable = Item & {getInstalledItems?(type: string): Item[]; _getLoadedAmmoProp?(prop: string): unknown};
const prop = (item: object, path: string) => foundry.utils.getProperty(item, path);

export function smartRule(actor: Actor, weapon: Loadable): SmartRule | undefined {
  const ammo = String(weapon.type) === "ammo" ? weapon : weapon.getInstalledItems?.("ammo")?.[0];
  const type = String(ammo ? prop(ammo,"system.type") : weapon._getLoadedAmmoProp?.("type") ?? "");
  if (type === "improvedSmart" || (ammo && (prop(ammo,"flags."+MODULE+".improvedSmart") || /\bimproved smart\b/i.test(ammo.name ?? "")))) {
    if (String(weapon.type) === "ammo" || !prop(weapon,"flags."+MODULE+".smartWeapon"))
      throw Error("Improved Smart Ammunition requires a designated Smart Weapon. Mark it in the weapon settings.");
    return "improved";
  }
  if (type !== "smart") return;
  if (!actor.items.some(item => nativeItemMatches(item,"Targeting Scope") && !empDisabled(item)
    && !!(prop(item,"system.isInstalledInActor") ?? prop(item,"system.isInstalled"))))
    throw Error("Smart Ammunition requires an installed, operational Targeting Scope.");
  return game.settings!.get(MODULE,"smartAmmoHomebrew") ? "homebrew" : "standard";
}

export function smartShot(rule: SmartRule, roll: NativeRoll, mode: string): SmartShot | undefined {
  if (mode === "suppressive" || (rule === "standard" && mode === "autofire")) return;
  const native = roll as NativeRoll & {total: number; additionalMods?: (number|string)[]};
  if (rule === "homebrew") return {rule,modifier:roll.resultTotal - native.total};
  if (rule === "standard") return {rule,modifier:10};
  const penalties = [...roll.mods.map(mod => mod.value), ...(native.additionalMods ?? []).map(Number)]
    .filter(value => Number.isFinite(value) && value < 0).reduce((sum,value) => sum + value,0);
  return {rule,modifier:14 + penalties};
}

export function eligibleSmartShot(shot: SmartShot | undefined, total: number, dv: number | undefined): boolean {
  if (!shot || shot.used || dv === undefined || !Number.isFinite(dv) || !Number.isFinite(total) || total > dv) return false;
  return shot.rule === "homebrew" || dv - total <= (shot.rule === "improved" ? 5 : 4);
}

export async function smartChoice(shot: SmartShot, actor: Actor): Promise<number|null> {
  const homebrew = shot.rule === "homebrew";
  return promptCombatDialog({title:"Smart Ammunition second chance",label:"Reroll",
    content:homebrew ? "<p>Reroll with the original attack modifiers ("+shot.modifier+").</p>"
      : '<p>Second chance modifier: '+shot.modifier+'.</p><label>Additional LUCK <input type="number" name="luck" min="0" max="'+Number(prop(actor,"system.stats.luck.value"))+'" step="1" value="0"></label>',
    callback:root => homebrew ? 0 : Number(root.querySelector<HTMLInputElement>('input[name="luck"]')!.value)});
}
export async function rollSmartShot(shot: SmartShot, luck: number): Promise<NativeRoll> {
  const path = cprModuleURL("modules/rolls/cpr-rolls.js");
  const {CPRRoll} = await import(path) as {CPRRoll:{create(title:string,formula:string):NativeRoll}};
  const roll = CPRRoll.create("Smart Ammunition second chance",shot.rule === "homebrew" ? "1d10red" : "1d10");
  roll.addMod([{source:"Smart Ammunition",value:shot.modifier}]);
  roll.luck = luck;
  await rollHidden(roll);
  return roll;
}

export function registerSmartAmmo(): void {
  Hooks.on("renderCPRItemSheet", (app:{item:Item;isEditable:boolean}, root:HTMLElement) => {
    const weapon = String(app.item.type) === "weapon";
    if (!weapon && String(app.item.type) !== "ammo") return;
    const anchor = root.querySelector(weapon ? '[name="system.weaponType"]' : '[name="system.variety"]');
    if (!anchor || root.querySelector("[data-smart-ammo-option]")) return;
    const label = document.createElement("label"), input = document.createElement("input");
    const key = weapon ? "smartWeapon" : "improvedSmart";
    label.dataset.smartAmmoOption = key;
    input.type = "checkbox"; input.disabled = !app.isEditable;
    input.name = "flags."+MODULE+"."+key;
    input.checked = !!prop(app.item,input.name);
    label.append(input,document.createTextNode(weapon ? " Designated Smart Weapon" : " Improved Smart Ammunition"));
    const row = document.createElement("li"); row.className = "item flexrow";
    row.append(label); anchor.closest("li")?.after(row);
  });
}

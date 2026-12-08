import {allActors, primaryGM} from "./shared.js";

const moduleId = "pneuma-combattools";
const completed = "v13LegacyCleanupComplete";
const evasionReset = "v13EvasionResetComplete";
declare global { interface SettingConfig {
  "pneuma-combattools.v13LegacyCleanupComplete": boolean;
  "pneuma-combattools.v13EvasionResetComplete": boolean;
} }

const evasionSettings = new Set(["evasionEligibility", "evasionHomebrew", "evasionReflex", "evasionCoprocessor",
  "evasionSolo", "evasionAllowance", "evasionLuckCost", "evasionCumulativePenalty"].map(key => moduleId + "." + key));
interface Damage {status?: string}
interface Exchange {state?: string; damage?: Damage}
interface Area {kind?: string; exchange?: Exchange & {combatId?: string}; rows?: {damage?: Damage}[]}
const flag = <T = unknown>(doc: object, key: string) => foundry.utils.getProperty(doc, "flags." + moduleId + "." + key) as T | undefined;

export function obsoleteDamageCard(message: ChatMessage): boolean {
  const exchange = flag<Exchange>(message, "exchange");
  const area = flag<Area>(message, "aoe");
  const manual = flag<{kind?: string; damage?: Damage}>(message, "manualRoll");
  if (!exchange && !area && manual?.kind !== "damage") return false;
  if ([exchange, area?.exchange].some(row => row?.state === "applying")) return false;
  const damages = [exchange?.damage, area?.exchange?.damage, manual?.damage,
    ...(Array.isArray(area?.rows) ? area.rows.map(row => row?.damage) : [])];
  if (damages.some(damage => ["applying", "review", "rolling"].includes(damage?.status ?? ""))) return false;
  if (Object.values(flag(message, "damageReversals") ?? {}).some(state => state === "review" || state === "reversing")) return false;
  const content = message.content ?? "";
  if (!content.includes("pneuma-damage-applied") || !content.includes("reverseDamage")) return false;
  const doc = new DOMParser().parseFromString(content, "text/html");
  return Array.from(doc.querySelectorAll<HTMLElement>(".pneuma-damage-applied")).some(receipt =>
    !!receipt.querySelector('[data-action="reverseDamage"]') && (!receipt.dataset.damageInstance || !receipt.dataset.damageActor));
}

export async function cleanLegacyWorld(): Promise<void> {
  if (!game.user?.isGM || game.user.id !== primaryGM()?.id) return;
  const settings = game.settings!.storage.get("world") as foundry.documents.collections.WorldSettings;
  if (!game.settings!.get(moduleId, evasionReset)) {
    // Removing the stored eligibility override restores the registered RAW default.
    for (const setting of settings) if (evasionSettings.has(setting.key)) await setting.delete();
    await game.settings!.set(moduleId, evasionReset, true);
  }
  if (game.settings!.get(moduleId, completed)) return;
  for (const setting of settings) if (setting.key === moduleId + ".eyeHUDMessage") await setting.delete();

  const pendingPayments = new Set<string>();
  for (const actor of allActors()) {
    const usage = flag<{lastPayment?:string}>(actor, "evasionUsage");
    const last = usage?.lastPayment && game.messages!.get(usage.lastPayment);
    const payment = flag<string>(actor, "evasionPayment");
    if (payment) pendingPayments.add(payment);
    if (usage && !payment && (!last || ["resolved","cancelled"].includes(flag<Exchange>(last, "exchange")?.state ?? "")))
      await actor.unsetFlag(moduleId as never, "evasionUsage" as never);
    const markers = actor.effects.filter(effect => !!flag(effect, "empItem") && !effect.changes.length &&
      (effect.statuses.has("pneuma-emp-limb") || !!flag(effect, "frameRequest")));
    if (markers.length) await actor.deleteEmbeddedDocuments("ActiveEffect", markers.map(effect => effect.id!));
  }

  for (const scene of game.scenes!) {
    const markers = scene.templates.filter(template => {
      const source = flag(template, "areaMessage");
      if (flag(template, "grenadeCombat") !== undefined || typeof source !== "string") return false;
      const area = flag<Area>(game.messages!.get(source) ?? {}, "aoe");
      const encounter = area?.exchange?.combatId;
      return area?.kind === "explosive" && !!encounter && !game.combats!.get(encounter)?.started;
    });
    if (markers.length) await scene.deleteEmbeddedDocuments("MeasuredTemplate", markers.map(template => template.id!));
  }

  for (const message of Array.from(game.messages!)) {
    if (message.id && !pendingPayments.has(message.id) && obsoleteDamageCard(message)) await message.delete();
  }
  await game.settings!.set(moduleId, completed, true);
}

export function registerLegacyCleanup(): void {
  game.settings!.register(moduleId, evasionReset, {scope:"world", config:false, type:Boolean, default:false});
  game.settings!.register(moduleId, completed, {scope:"world", config:false, type:Boolean, default:false});
  Hooks.once("ready", () => { void cleanLegacyWorld().catch(error => {
    console.error(moduleId, "World cleanup interrupted", error);
    ui.notifications?.error("Combat Tools world cleanup was interrupted. It will retry on the next GM load.");
  }); });
}


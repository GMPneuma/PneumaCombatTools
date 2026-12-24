import { checkedLuck } from "./evasion-rules.js";
import {markSelfContent} from "./self-chat-operation.js";
import { withActorMutation } from "./actor-mutation.js";

export interface NativeRoll {
  skillName?: string; rollTitle: string; rollCard: string; resultTotal: number; luck: number; formula?: string;
  mods: { id?: string; value: number; source: string }[];
  entityData?: { actor: string; token: string; item: string; tokens: string[] };
  terms: Roll["terms"]; dice: Roll["dice"]; render(): Promise<string>; toJSON(): ReturnType<Roll["toJSON"]>; diceHTML?: string;
  criticalCard?: boolean; location?: string; isAimed?: boolean; isAutofire?: boolean; autofireMultiplier?: number; autofireMultiplierMax?: number; _tableRoll?: Roll;
  removeMod(id: string): void;
  addMod(mods: { id?: string; value: number; source: string }[]): void;
  handleRollDialog(event: unknown, actor: Actor, item: Item): Promise<boolean>;
  roll(): Promise<unknown>; wasCritical(): boolean;
}
export interface RollItem extends Item {
  hasAmmo?(roll: NativeRoll): boolean;
  createRoll(type: string, actor: Actor, options?: unknown): NativeRoll;
  confirmRoll(roll: NativeRoll): Promise<NativeRoll>;
}
export interface DiceAudience { whisper: string[]; blind: boolean }
export function messageDiceAudience(message: {whisper?: readonly unknown[]; blind?: boolean}): DiceAudience {
  const whisper = (message.whisper ?? []).map(value => typeof value === "string" ? value
    : value && typeof value === "object" && "id" in value ? value.id : undefined)
    .filter((id): id is string => typeof id === "string");
  return {whisper,blind:!!message.blind};
}
/** Play only published results, using the message recipients and the original roller. */
export async function showDiceAs(roll: Roll, mode: string, userId?: string, audience?: DiceAudience): Promise<void> {
  const dice3d = (game as unknown as {dice3d?: {showForRoll(roll: Roll, user: User, synchronize: boolean, whisper: string[] | null, blind: boolean): Promise<unknown>}}).dice3d;
  if (!dice3d?.showForRoll || !game.user) return;
  const user = (userId ? game.users?.get(userId) as User | undefined : undefined) ?? game.user;
  const gms = Array.from(game.users?.values() ?? []).filter(user => user.isGM).map(user => user.id!);
  const recipients = audience ? (audience.blind ? (audience.whisper.length ? audience.whisper.filter(id => gms.includes(id)) : gms) : audience.whisper)
    : mode === "selfroll" ? [user.id!] : mode === "gmroll" ? [...new Set([...gms,user.id!])] : mode === "blindroll" ? gms : [];
  const restricted = recipients.length > 0 || (audience ? audience.blind : mode === "blindroll");
  await dice3d.showForRoll(roll, user, true, restricted ? recipients : null, restricted && !recipients.includes(game.user.id!));
}
export async function showSavedDice(dice: string[], mode: string, userId?: string, audience?: DiceAudience): Promise<void> {
  if (!(game as unknown as {dice3d?: object}).dice3d) return;
  await Promise.all(dice.map(json => showDiceAs(Roll.fromJSON(json) as Roll, mode, userId, audience)));
}
/** CPR v13 evaluates here. Dice So Nice runs only when a roll is published or replayed. */
export async function rollHidden(roll: NativeRoll): Promise<void> { await roll.roll(); }
export function diceJSON(roll: NativeRoll): string[] {
  return [JSON.stringify((roll._tableRoll ?? roll).toJSON())];
}
/** Stable presentation identity; no roll evaluation or DSN coordination. */
const rollIds = new WeakMap<object, string>();
export function markRollResult(html: string, roll: object): string {
  let id = rollIds.get(roll);
  if (!id) { id = foundry.utils.randomID(); rollIds.set(roll, id); }
  return html.replace(/^(\s*<[\w-]+)/, `$1 data-pneuma-roll-result="${id}"`);
}
export async function nativeCard(roll: NativeRoll): Promise<string> {
  roll.criticalCard = roll.wasCritical();
  roll.diceHTML = await (roll._tableRoll ?? roll).render();
  const html = await foundry.applications.handlebars.renderTemplate(roll.rollCard, roll as NativeRoll & Record<string, unknown>);
  return markSelfContent(markRollResult(html, roll), roll);
}
export interface CPRRollApplication { rollData?: NativeRoll; render(): unknown }
const dialogNotes = new WeakMap<NativeRoll, { penalty: number; fee: number }>();
export function registerEvasionDialog(): void {
  Hooks.on("renderCPRRollDialog", (app: CPRRollApplication, html: HTMLElement) => {
    if (!app.rollData) return;
    const note = dialogNotes.get(app.rollData);
    if (!note) return;
    html.querySelectorAll(".pneuma-evasion-note").forEach(row => row.remove());
    const total = html.querySelector(".total-mods");
    for (const text of [
      note.penalty ? "Additional ranged evasion: " + note.penalty : "",
      note.fee ? "This evasion will spend " + note.fee + " Luck" : "",
    ].filter(Boolean)) {
      const row = document.createElement("li");
      row.className = "dialog-item flexrow pneuma-evasion-note";
      row.textContent = text;
      total?.before(row);
    }
  });
}
export function applyEvasionModifier(roll: NativeRoll, penalty: number): void {
  if (penalty) roll.addMod([{ id: "pneuma-ranged-evasion", source: "Additional ranged evasion", value: penalty }]);
}
export async function evasionDialog(roll: NativeRoll, actor: Actor, item: Item,
  penalty: number, fee: number, skipDialog = false): Promise<boolean> {
  applyEvasionModifier(roll, penalty);
  dialogNotes.set(roll, { penalty, fee });
  try {
    // Shift-click accepts the displayed cost; native validation and modifiers remain.
    return await roll.handleRollDialog({ type: "pneuma-evasion", ctrlKey: skipDialog, metaKey: false }, actor, item);
  } finally { dialogNotes.delete(roll); }
}
export async function spendBonusLuck(actor: Actor, bonus: number): Promise<void> {
  await withActorMutation(actor, async () => {
    const current = Number(foundry.utils.getProperty(actor, "system.stats.luck.value"));
    const remaining = checkedLuck(current, 0, bonus);
    if (bonus) await actor.update({ "system.stats.luck.value": remaining } as Parameters<Actor["update"]>[0]);
  });
}
// Reuse CPR's obscured-task ID so its own situational toggle cannot stack the same penalty.
const smokeModId="heavilyObscured-coreBook";
const smokeRolls=new WeakSet<NativeRoll>();
export async function smokeAttackDialog(roll:NativeRoll,actor:Actor,item:Item,event:unknown,obscured:boolean):Promise<boolean> {
  const skipDialog = !!(event as {shiftKey?:boolean})?.shiftKey;
  if(!obscured)return roll.handleRollDialog(skipDialog ? {type:"pneuma-fast",ctrlKey:true,metaKey:false} : event,actor,item);
  if(!roll.mods.some(mod=>mod.id===smokeModId))roll.addMod([{id:smokeModId,source:"Smoke",value:-4}]);
  smokeRolls.add(roll);
  try{return await roll.handleRollDialog({type:"pneuma-smoke",ctrlKey:skipDialog,metaKey:false},actor,item);}
  finally{smokeRolls.delete(roll);}
}
interface AttackChoice { unaware: boolean; improvised: boolean; improvisedDice?: number }
const attackChoices = new WeakMap<NativeRoll, AttackChoice>();
/** CPR builds the form body and footer as separate AppV2 parts. */
export function layoutAttackDialog(root: HTMLElement): void {
  root.classList.add("pneuma-attack-dialog");
  const mods = root.querySelector<HTMLInputElement>('input[name="additionalMods"]');
  if (!mods) return;
  mods.setAttribute("aria-label", "Additional modifiers");
  mods.placeholder = "e.g. 1, -2";
  const row = mods.closest(".dialog-item");
  row?.classList.add("pneuma-additional-mods-row");
  if (row && !row.querySelector(".pneuma-modifier-hint")) {
    const hint = document.createElement("p");
    hint.className = "pneuma-modifier-hint";
    hint.id = root.id + "-modifier-hint";
    hint.textContent = "Separate modifiers with commas, e.g. 1, -2.";
    row.append(hint);
    mods.setAttribute("aria-describedby", hint.id);
  }
}
export function registerAttackDialog(): void {
  Hooks.on("renderCPRRollDialog", (app: CPRRollApplication, html: HTMLElement) => {
    if(app.rollData&&smokeRolls.has(app.rollData)){
      const roll=app.rollData;
      html.querySelectorAll(".pneuma-smoke-choice").forEach(row => row.remove());
      const row=document.createElement("li");row.className="dialog-item flexrow pneuma-smoke-choice";
      const label=document.createElement("label"),input=document.createElement("input");
      input.type="checkbox";input.checked=!roll.mods.some(mod=>mod.id===smokeModId);
      input.addEventListener("change",()=>{
        if(input.checked){if(roll.mods.some(mod=>mod.id===smokeModId))roll.removeMod(smokeModId);}
        else if(!roll.mods.some(mod=>mod.id===smokeModId))roll.addMod([{id:smokeModId,source:"Smoke",value:-4}]);
        app.render();
      });
      label.append(input,document.createTextNode(" Ignore smoke penalty (−4) — equipment / GM ruling"));
      row.append(label);row.title="Smoke crosses this attack: −4 unless ignored.";
      html.querySelector(".total-mods")?.before(row);
      layoutAttackDialog(html);
    }
    const choice = app.rollData && attackChoices.get(app.rollData);
    if (!choice) return;
    html.querySelectorAll(".pneuma-unaware-choice, .pneuma-improvised-damage-choice").forEach(row => row.remove());
    if (choice.improvised) {
      const row = document.createElement("li");
      row.className = "dialog-item flexrow pneuma-improvised-damage-choice";
      const label = document.createElement("label");
      label.append(document.createTextNode("Improvised damage (GM agreed) "));
      const select = document.createElement("select");
      select.required = true; select.setAttribute("aria-label", "Improvised damage (GM agreed)");
      select.append(new Option("Choose damage", ""));
      for (let dice = 1; dice <= 6; dice++) select.append(new Option(dice + "d6", String(dice)));
      select.value = choice.improvisedDice ? String(choice.improvisedDice) : "";
      const validate = () => {
        const dice = Number(select.value);
        choice.improvisedDice = Number.isInteger(dice) && dice >= 1 && dice <= 6 ? dice : undefined;
        const confirm = html.querySelector<HTMLButtonElement>('button[data-action="confirm"]');
        if (confirm) confirm.disabled = choice.improvisedDice === undefined;
      };
      select.addEventListener("change", validate);
      validate(); label.append(select); row.append(label);
      html.querySelector(".total-mods")?.before(row);
    }
    layoutAttackDialog(html);
    if (!game.user?.isGM) return;
    const row = document.createElement("li");
    row.className = "dialog-item flexrow pneuma-unaware-choice";
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox"; input.checked = choice.unaware;
    input.addEventListener("change", () => { choice.unaware = input.checked; });
    label.append(input, document.createTextNode(" Defender is unaware"));
    row.append(label); html.querySelector(".total-mods")?.before(row);
  });
}
export async function attackDialog(roll: NativeRoll, actor: Actor, item: Item, event: unknown, improvised = false, obscured = false) {
  const choice: AttackChoice = { unaware: false, improvised };
  if (game.user?.isGM || improvised) attackChoices.set(roll, choice);
  try {
    const confirmed = await smokeAttackDialog(roll, actor, item, game.user?.isGM || improvised
      ? { type: "pneuma-attack", ctrlKey: false, metaKey: false, shiftKey: !improvised && !!(event as {shiftKey?:boolean})?.shiftKey } : event, obscured);
    if (confirmed && improvised && choice.improvisedDice === undefined)
      throw new Error("Choose improvised damage from 1d6 to 6d6 before attacking.");
    return { confirmed, unaware: !!game.user?.isGM && choice.unaware,
      ...(improvised ? { improvisedDice: choice.improvisedDice } : {}) };
  } finally { attackChoices.delete(roll); }
}

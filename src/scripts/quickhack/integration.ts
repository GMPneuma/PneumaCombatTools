import {refreshChatMessage} from "../card-structure.js";
import {tokenHUD} from "../hud-v13.js";
import {postHUDMessage} from "../hud-messages.js";
import {bindCardAction} from "../card-structure.js";
import { MODULE } from "./availability.js";
import { registerQuickhackSheet } from "./sheet.js";
import { enabled, registerQuickhackSettings } from "./settings.js";
import { initializeQuickhackContent, primaryGM } from "./content.js";
import { beginForceOut, clearForceOut, registerForceOut } from "./force-out.js";
import { registerQuickhackEffects, rollResultDamage } from "./effects.js";
import { resultFlag, escapeHTML } from "./messages.js";
import { canOperate } from "./rolls.js";
import { executeQuickhack, actorQuickhacks, quickhackBudget } from "./workflow.js";
import { registerConnections, connectionFor, resultConnectionValid, combatConnections, connectionKey } from "./connections.js";

export async function executeActorAction(action: string, actorUuid: string, quickhackId?: string, skipDialog = false) {
  if (!enabled()) return;
  const actor = await fromUuid(actorUuid) as Actor | null;
  if (!actor || !canOperate(actor)) return;
  const controlled = canvas!.tokens?.controlled.filter(token => token.actor?.uuid === actor.uuid) ?? [];
  const active = controlled.length ? controlled : actor.getActiveTokens();
  const targets = [...game.user!.targets];
  if (active.length !== 1 || targets.length !== 1) { ui.notifications!.warn("Select one source token and target one other token."); return; }
  if (action === "breach" || action === "jack-in" || quickhackId) await executeQuickhack(active[0]!, targets[0]!, action === "breach" ? "breach" : action === "jack-in" ? "jack-in" : quickhackId!, skipDialog);
  else if (action === "quickhack") {
    const reason = quickhackBudget(active[0]!.document)?.reason;
    if (reason) return void ui.notifications!.warn(reason);
    const hacks = actorQuickhacks(actor);
    if (!hacks.length) { ui.notifications!.warn("No QuickHacks available under the current rules mode."); return; }
    const selection = await foundry.applications.api.DialogV2.input({
      window: {title: "QuickHack Target"}, classes: ["pneuma-combat-dialog"], rejectClose: false,
      content: `<div class="form-group"><label>QuickHack</label><select name="quickhack">`
      + hacks.map(hack => `<option value="${hack.id}">${escapeHTML(hack.name)} — DV${hack.dv}</option>`).join("") + "</select></div>",
      ok: {label: "Perform QuickHack"},
    });
    const id = selection?.quickhack;
    if (typeof id === "string" && id && enabled()) await executeQuickhack(active[0]!, targets[0]!, id, skipDialog);
  }
}
// Class lookups use the browser's live element index. Detached cards drop out automatically.
const allCards="pneuma-quickhack-refresh";
const combatClass=(id:string)=>allCards+"-"+id;
const pairClass=(id:string,pair:string)=>combatClass(id)+"-"+pair;
const displayed=new WeakMap<Element,{message:ChatMessage;valid:boolean}>();
const guardedRoots=new WeakSet<HTMLElement>();
const queuedClasses=new Set<string>();
function refreshCards(scope:string) {
  const scheduled=queuedClasses.size>0;
  queuedClasses.add(scope);
  if(scheduled)return;
  requestAnimationFrame(()=>{
    const scopes=[...queuedClasses],force=queuedClasses.has(allCards);
    queuedClasses.clear();
    const redraw=new Set<ChatMessage>();
    for(const log of [ui.chat?.element,ui.chat?.popout?.element]){
      if(!log)continue;
      for(const name of force?[allCards]:scopes)for(const root of Array.from(log.getElementsByClassName(name))){
        const card=displayed.get(root);
        if(!card || !card.message.visible || card.message.isContentVisible===false || (card.message.blind&&!game.user?.isGM))continue;
        const valid=cardValidity(card.message);
        if(force||valid!==card.valid)redraw.add(card.message);
        card.valid=valid;
      }
    }
    for(const message of redraw)void refreshChatMessage(message);
  });
}
function cardValidity(message:ChatMessage):boolean {
  const result=resultFlag(message);
  return !!result && resultConnectionValid({uuid:result.sourceActorUuid} as Actor,
    {...result,connectionId:result.type==="jackIn"?message.id!:result.connectionId});
}
function refreshQuickhack() {
  if (!enabled()) clearForceOut();
  void tokenHUD()?.close();
  for (const app of Object.values(ui.windows)) if (app instanceof ActorSheet) app.render(false);
  refreshCards(allCards);
  if (game.ready && enabled() && primaryGM()) void initializeQuickhackContent().catch(reportError);
}
function reportError(error: unknown) { console.error(MODULE, error); ui.notifications!.error(error instanceof Error ? error.message : "QuickHack failed."); }
const announced=new Set<string>();
const detectionKey=(combat:string|undefined,id:string)=>JSON.stringify([combat??null,id]);
export function announceDetection(message:ChatMessage) {
  if(!game.ready||!enabled()||game.user?.isGM)return;
  const result=resultFlag(message);
  if(!result?.alerted||!message.id)return;
  const id=result.type==="jackIn"?message.id:result.connectionId??message.id;
  const key=detectionKey(result.combatUuid,id);
  if(announced.has(key))return;
  const target=canvas!.tokens?.placeables?.find(t=>t.actor?.uuid===result.targetActorUuid)?.actor??game.actors?.find(a=>a.uuid===result.targetActorUuid);
  if(!target?.isOwner)return;
  announced.add(key);
  postHUDMessage({mode:"timed",source:MODULE,id:message.id,text:"NETRUNNER DETECTED — NEURAL LINK COMPROMISED",duration:60});
}
export function registerQuickhack(context: () => {source?: Token; target?: Token; self?: boolean} = () => ({})) {
  registerQuickhackSheet(executeActorAction);
  registerQuickhackSettings(refreshQuickhack);
  let hudQueued = false;
  const refreshSight = () => {
    if (!enabled() || !tokenHUD()?.rendered || context().self || hudQueued) return;
    hudQueued = true;
    requestAnimationFrame(() => {
      hudQueued = false;
      if (enabled() && tokenHUD()?.rendered && !context().self) void tokenHUD()?.render();
    });
  };
  const refreshCardHUD = (message: ChatMessage) => {
    const result=resultFlag(message);
    if(!result)return;
    const {source,target}=context();
    if([source?.document.uuid,target?.document.uuid].some(id=>id && [result.sourceTokenUuid,result.targetTokenUuid].includes(id)))refreshSight();
  };
  for(const hook of ["createChatMessage","updateChatMessage","deleteChatMessage"] as const)Hooks.on(hook,refreshCardHUD);
  Hooks.on("createChatMessage",announceDetection);
  Hooks.on("deleteCombat",(combat:Combat)=>{if(enabled()){refreshSight();refreshCards(combatClass(combat.id!));}});
  Hooks.on("updateToken", (token: TokenDocument, changes: Record<string,unknown>) => {
    const {source,target} = context();
    if (token !== source?.document && token !== target?.document) return;
    if (["x","y","elevation","hidden","actorId","actorLink","width","height"].some(key => key in changes)) refreshSight();
  });
  for (const hook of ["createWall","updateWall","deleteWall"] as const) Hooks.on(hook, (wall: WallDocument) => {
    if (wall.parent?.id === canvas!.scene?.id) refreshSight();
  });
  Hooks.once("ready", async () => {
    // Restore detection suppression on reconnect from the encounter-owned connection state.
    for(const combat of game.combats?.values()??[])for(const connection of combatConnections(combat)){
      if(connection.awareness?.alerted)announced.add(detectionKey(combat.uuid,connection.id));
    }
    const module = game.modules!.get(MODULE) as unknown as { api?: Record<string, unknown> };
    module.api = { ...module.api, quickhack: { execute: executeQuickhack, executeActorAction, connectionFor } };
    registerConnections(); registerQuickhackEffects(); registerForceOut();
    if (primaryGM()) {
      try { await initializeQuickhackContent(); } catch (error) { reportError(error); }
    }
  });
  Hooks.on("updateCombat", (combat: Combat, changes: Record<string, unknown>) => {
    if (!enabled()) return;
    const prefix=`flags.${MODULE}.quickhackConnections`;
    const keys=Object.keys(foundry.utils.flattenObject(changes)).map(key=>key.replace(/(^|\.)-=/g,"$1"));
    const broad="active" in changes || "scene" in changes || changes.round===0 || changes.round===1 ||
      keys.some(key=>key===prefix || prefix.startsWith(key+".") || key===`flags.${MODULE}.evasionEpoch`);
    if(broad){refreshSight();refreshCards(combatClass(combat.id!));return;}
    for(const key of keys){
      if(!key.startsWith(prefix+"."))continue;
      refreshSight();
      const [pair,field]=key.slice(prefix.length+1).split(".");
      if(pair && (!field || field==="id" || field==="state"))refreshCards(pairClass(combat.id!,pair));
    }
  });
  Hooks.on("renderChatMessageHTML", async (message: ChatMessage, html: HTMLElement) => {
    const state = ((message.flags as Record<string, unknown>)[MODULE] as { quickhack?: unknown } | undefined)?.quickhack;
    if (!state) return;
    const root = html; if (!root) return;
    root.classList.add(allCards);
    const result=resultFlag(message);
    if(result?.combatId)root.classList.add(combatClass(result.combatId),pairClass(result.combatId,connectionKey(result.sourceActorUuid,result.targetActorUuid)));
    displayed.set(root,{message,valid:cardValidity(message)});
    // Capture also blocks already-rendered native damage controls after the switch changes.
    if (!guardedRoots.has(root)) {
      guardedRoots.add(root);
      root.addEventListener("click", event => {
        if (!enabled()) { event.preventDefault(); event.stopImmediatePropagation(); }
      }, true);
    }
    if (!enabled()) { html.querySelectorAll("button, a[data-action], [data-quickhack-action]").forEach(control => control.remove()); return; }
    if (!result) return;
    const source = await fromUuid(result.sourceActorUuid) as Actor | null;
    const target = await fromUuid(result.targetActorUuid) as Actor | null;
    for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>("[data-quickhack-action]"))) {
      const actor = button.dataset.quickhackAction === "damage" ? source : target;
      const connectionId = result.type === "jackIn" ? message.id! : result.connectionId;
      if (!actor || !canOperate(actor) || !enabled() || !source || !resultConnectionValid(source, { ...result, connectionId })) { button.remove(); continue; }
      bindCardAction(button, async event => {
        event.preventDefault(); event.stopPropagation(); if (!enabled() || button.disabled) return;
        button.disabled = true;
        try { if (button.dataset.quickhackAction === "damage") await rollResultDamage(message); else await beginForceOut(message,event.shiftKey); }
        catch (error) { reportError(error); } finally { button.disabled = false; }
      });
    }
  });
}

import {createSerialQueue} from "../serial-queue.js";
import {confirmCombatDialog} from "../combat-dialog.js";
import {findNativeItem} from "../native-lookup.js";
import {withActorMutation} from "../actor-mutation.js";
import { primaryGM as gm, escapeHTML } from "../shared.js";
import {tokenEncounter,encounterRef,resolveEncounter,requireParticipants,type EncounterRef} from "../encounter.js";
import {updateTouchesPath} from "../update-path.js";
import { requireCombatSocket } from "../socket-health.js";
import {GMRequests} from "../gm-request.js";
import {refreshChatMessage,  rollOutcomeClass } from "../card-structure.js";
import { nativeCard, rollHidden, diceJSON, showSavedDice, messageDiceAudience, spendBonusLuck, type RollItem } from "../native-combat.js";
import { masterStatuses } from "../status-catalog.js";
import { chokeDamage, nextChoke, visibleChoke, winsGrab } from "./rules.js";
import { MODULE, grappleActionBlocked, property, grapples, grappleFor, actorGrapples, type Grapple, type Participant, type SkillResult } from "./state.js";

const CHANNEL = `module.${MODULE}`;

const owns = (actor: Actor, user: User) => user.isGM || actor.testUserPermission(user, "OWNER");
const report = (error: unknown) => { console.error(MODULE, error); ui.notifications!.error(String((error as Error).message ?? error)); };
export interface GrappleRequest {
  encounter?:EncounterRef;
  grappleType: "request"; request: string; user: string; scene: string; id: string; revision: number;
  action: string; rollMode?: string; source?: string; target?: string; result?: SkillResult; claim?: string;
}
interface Reply { grappleType: "reply"; request: string; user: string; gm: string; error?: string; claim?: string }
const requests=new GMRequests<string|undefined>();
const claims = new Map<string, { user: string; id: string; expires: number }>();
const serialized = createSerialQueue();
function sceneFor(id: string): Scene {
  const scene = game.scenes?.get(id) as Scene | undefined; if (!scene) throw new Error("Grapple scene no longer exists."); return scene;
}
function tokenFor(scene: Scene, uuid: string): TokenDocument {
  const token = scene.tokens.find(t => t.uuid === uuid);
  if (!token?.actor) throw new Error("Grapple token or actor no longer exists."); return token;
}
function participant(token: TokenDocument): Participant { return { token: token.uuid, actor: token.actor!.uuid, name: token.name! }; }
function inReach(scene: Scene, source: TokenDocument, target: TokenDocument): boolean {
  // Closest occupied grid-cell centres support larger tokens as well as standard 1x1 tokens.
  const size = Number(scene.grid.size), units = Number(scene.grid.distance);
  const dx = Math.max(0, Math.abs(source.x + (source.width ?? 1) * size / 2 - target.x - (target.width ?? 1) * size / 2) - ((source.width ?? 1) + (target.width ?? 1) - 2) * size / 2);
  const dy = Math.max(0, Math.abs(source.y + (source.height ?? 1) * size / 2 - target.y - (target.height ?? 1) * size / 2) - ((source.height ?? 1) + (target.height ?? 1) - 2) * size / 2);
  // RED adjacent squares, including diagonals, are within a 2 m/yd reach.
  return Math.max(dx, dy) / size * units <= 2.01 && Math.abs(source.elevation - target.elevation) <= 2;
}
function validatePair(scene: Scene, source: TokenDocument, target: TokenDocument) {
  if (source.uuid === target.uuid || source.actor!.uuid === target.actor!.uuid) throw new Error("Choose two different characters.");
  if (!inReach(scene, source, target)) throw new Error("Grab requires a target within 2 m/yd reach.");
}
function checkedResult(result?: SkillResult): SkillResult {
  if (!result || !Number.isFinite(result.total) || typeof result.html !== "string") throw new Error("Missing Brawling roll.");
  return result;
}
function grappleExplanation(note: string): string {
  if (!/^Grapple active:/i.test(note)) return "";
  const rules = note.replace(/^Grapple active:\s*/i, "").split(/;\s*|\.\s+/).filter(Boolean);
  return `<section class="pneuma-grapple-explanation"><strong>Grapple active</strong><ul>${rules.map(rule => `<li>${escapeHTML(rule.replace(/\.$/, ""))}</li>`).join("")}</ul></section>`;
}
export function grappleContent(g: Grapple): string {
  const sourceWins = !!g.defense && winsGrab(g.attack.total,g.defense.total);
  const rolls = g.defense && !g.lastAction ? `<div class="pneuma-grapple-rolls"><div class="${rollOutcomeClass(sourceWins)}">${g.attack.html}</div><div class="${rollOutcomeClass(!sourceWins)}">${g.defense.html}</div></div>` : "";
  return `<section class="pneuma-grapple-card" data-state="${g.state}"><div class="rollcard"><div class="rollcard-top"><div class="cpr-block"><strong>${g.lastAction ? {release:"Release",choke:"Choke",throw:"Throw"}[g.lastAction] : g.purpose === "break" ? "Break Grapple" : "Grab"}: ${escapeHTML(g.source.name)} → ${escapeHTML(g.target.name)}</strong></div></div><div class="rollcard-bottom"><p class="pneuma-grapple-note"${grappleExplanation(g.note) ? " hidden" : ""}>${escapeHTML(g.note)}</p>${rolls}<div class="pneuma-grapple-controls"></div></div></div></section>${grappleExplanation(g.note)}`;
}
function findRecord(scene: Scene, id: string): Grapple | undefined {
  return grapples(scene).find(g => g.id === id) ?? property<Grapple>(game.messages?.find(m => {
    const value = property<Partial<Grapple>>(m,"grapple");
    // Creation renders the reference before save() publishes the full record.
    return value?.id === id && value.scene === scene.id && !!value.source?.token && !!value.target?.token && !!value.attack;
  }) ?? {},"grapple");
}
async function save(scene: Scene, g: Grapple) {
  const owner = g.combat ? game.combats?.get(g.combat) as Combat | undefined : scene;
  if (!owner) throw new Error("The originating combat no longer exists.");
  const path = `flags.${MODULE}.grapples.${g.id}`;
  const update: Record<string,unknown> = {[path]:g};
  if (!g.operation) update[path + ".-=operation"] = null;
  if (!g.choke) update[path + ".-=choke"] = null;
  await owner.update(update);
  const message = game.messages?.get(g.message ?? "");
  if (message) {
    try {
      const changes: Record<string,unknown> = {content:grappleContent(g),[`flags.${MODULE}.grapple`]:g};
      if (!g.operation) changes[`flags.${MODULE}.grapple.-=operation`] = null;
      if (!g.choke) changes[`flags.${MODULE}.grapple.-=choke`] = null;
      const history=property<Grapple>(message,"grappleHistory");
      if(history)changes.content=grappleContent(history);
      else if(g.state==="active")changes["flags."+MODULE+".grappleHistory"]={...g};
      const previous=property<Grapple>(message,"grapple");
      if(history&&previous?.revision!==g.revision&&!g.operation){
        await ChatMessage.create({content:grappleContent(g),speaker:message.speaker,whisper:message.whisper,blind:message.blind,
          flags:{[MODULE]:{grappleParticipants:{source:g.source,target:g.target},rollsRevealed:true}}} as never);
      }
      await message.update(changes);
    }
    catch (error) { console.warn(MODULE, "Grapple saved; chat refresh failed", error); }
  }
  // Encounter cleanup must not depend on a surviving or writable chat card.
  if (g.state === "ended") await owner.update({[`flags.${MODULE}.grapples.-=${g.id}`]:null});
}
async function status(actor: Actor, name: string) {
  const definition = masterStatuses.find(s => s.name === name);
  if (!definition) throw new Error(`Missing ${name} status.`);
  if (!Array.from(actor.allApplicableEffects?.() ?? actor.effects).some(e => !e.disabled && !e.isSuppressed && (e.statuses.has(definition.id) || e.name===name)))
    await actor.createEmbeddedDocuments("ActiveEffect", [{description:"Created by Pneuma Combat Tools.", name, img:definition.img, statuses:[definition.id], changes:[]}]);
}
async function grappleEffect(actor: Actor, id: string) {
  const own = Array.from(actor.effects).find(e => property<string>(e, "grappleId") === id);
  if (own) { if (own.disabled) await own.update({disabled:false}); return; }
  const definition = masterStatuses.find(s => s.name === "Grappled")!;
  const existingPenalty = Array.from(actor.allApplicableEffects()).some(e => !e.disabled && !e.isSuppressed
    && !foundry.utils.getProperty(e,"system.isSuppressed") && (e.statuses.has(definition.id) || e.name === "Grappled")
    && e.changes.some(c => c.key === "bonuses.allActions" && Number(c.value) === -2));
  if (existingPenalty) return;
  await actor.createEmbeddedDocuments("ActiveEffect", [{description:"Created by Pneuma Combat Tools.", name:"Grappled",img:definition.img,statuses:[definition.id],
    changes:[{key:"bonuses.allActions",mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:"-2",priority:20}],
    flags:{[String(MODULE)]:{grappleId:id},[String("cyberpunk-red-core")]:{changes:{cats:{0:"misc"},situational:{0:{isSituational:false,onByDefault:true}}}}}}]);
}
async function chokingEffect(actor: Actor, id: string, count: number) {
  const definition = masterStatuses.find(s => s.name === `Choking ${count}`);
  const own = Array.from(actor.effects).filter(e => property<string>(e,"grappleId") === id && property<boolean>(e,"choking"));
  if (definition && own.some(e => !e.disabled && e.statuses.has(definition.id))) return;
  if (own.length) await actor.deleteEmbeddedDocuments("ActiveEffect",own.map(e => e.id!));
  if (definition) await actor.createEmbeddedDocuments("ActiveEffect",[{description:"Created by Pneuma Combat Tools.", name:definition.name,img:definition.img,statuses:[definition.id],changes:[],flags:{[String(MODULE)]:{grappleId:id,choking:true}}}]);
}
async function removeGrappleEffects(scene: Scene, g: Grapple) {
  const target = scene.tokens.find(t => t.uuid === g.target.token);
  if (target && g.tokenPlacement) await target.update({
    texture: {scaleX: g.tokenPlacement.scaleX, scaleY: g.tokenPlacement.scaleY},
  });
  for (const p of [g.source,g.target]) {
    const actor = scene.tokens.find(t => t.uuid === p.token)?.actor;
    if (!actor) continue;
    const ids = Array.from(actor.effects).filter(e => property<string>(e,"grappleId") === g.id || isChoking(e)).map(e => e.id!);
    if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect",ids);
  }
}
function isChoking(effect:ActiveEffect):boolean {
  return masterStatuses.some(s=>s.name.startsWith("Choking ")&&(effect.statuses.has(s.id)||effect.name===s.name));
}
async function end(scene: Scene, g: Grapple, note: string, endedBy?: string) {
  await removeGrappleEffects(scene,g);
  const ended: Grapple = {...g,state:"ended",note,revision:g.revision+1,...(endedBy ? {endedBy} : {})}; delete ended.choke; delete ended.operation;
  await save(scene,ended);
}
/** GM repair of a saved grapple whose combat has ended; retain native placement restoration. */
export async function cleanupEndedGrapple(actor:Actor,id:string){
  if(!game.user?.isGM)throw Error("Only a GM can clean grapples.");
  await serialized(async()=>{
    const g=actorGrapples(actor).find(g=>g.id===id);
    if(!g)return;
    if(!g.combat||game.combats?.get(g.combat)?.started)throw Error("This grapple is still active.");
    if(Array.from(game.combats??[]).some(c=>c.started&&c.combatants.some(p=>[g.source.actor,g.target.actor].includes(p.actor?.uuid??""))))throw Error("A grapple participant is in a started encounter.");
    const scene=game.scenes?.get(g.scene) as Scene|undefined;if(!scene)throw Error("Grapple scene is unavailable.");
    await end(scene,g,"Grapple ended: GM status cleanup.");
  });
}
export async function waitGrappleCleanup(){await serialized(async()=>{});}
function activeCombat(scene:Scene,g:Grapple):Combat|undefined {
  return g.combatId!==undefined?resolveEncounter(g):tokenEncounter(scene.id,[g.source.token,g.target.token]);
}
function otherActive(actor: Actor, id: string) { return Array.from(game.scenes ?? []).flatMap(scene => grapples(scene)).some(g => g.id !== id && (g.state === "active" || g.operation?.action === "hold") && [g.source.actor,g.target.actor].includes(actor.uuid)); }

/** All cross-owner writes are serialized on the first connected GM. */
export async function handleGrappleRequest(r: GrappleRequest): Promise<string | undefined> {
  if (gm()?.id !== game.user?.id) throw new Error("An active GM is required.");
  const user = game.users!.get(r.user) as User | undefined; if (!user?.active) throw new Error("Requester is unavailable.");
  const scene = sceneFor(r.scene);
  let g = findRecord(scene,r.id);
  if (r.action === "start" || r.action === "startBreak") {
    if (g) return; // A retried request must not create another exchange.
    const source = tokenFor(scene,r.source!), target = tokenFor(scene,r.target!);
    if (!owns(source.actor!,user)) throw new Error("You do not control this character.");
    validatePair(scene,source,target);
    const broken = grappleFor(target);
    if (r.action === "startBreak" && (!broken || broken.source.token !== target.uuid)) throw new Error("Target is no longer grappling anyone.");
    if (r.action === "start" && (actorGrapples(source.actor!).length || actorGrapples(target.actor!).length)) throw new Error("A character is already grappling. Resolve that grapple first.");
    g = {id:r.id,revision:0,scene:r.scene,source:participant(source),target:participant(target),purpose:r.action === "start" ? "grab" : "break",
      ...(broken && r.action === "startBreak" ? {breaks:broken.id} : {}),state:"waiting",attack:{...checkedResult(r.result),roller:r.user},rollMode:r.rollMode ?? "roll",note:"Waiting for opposed Brawling."};
    const combat = r.encounter?resolveEncounter(r.encounter):activeCombat(scene,g);
    if(combat)requireParticipants(combat,[g.source.token,g.target.token]);
    Object.assign(g,encounterRef(combat,scene.id,[g.source.token,g.target.token]));
    if (combat) g.combat = combat.id!;
    const messageData = {user:r.user,content:grappleContent(g),speaker:ChatMessage.getSpeaker({actor:source.actor!,token:source}),
      flags:{[String(MODULE)]:{grapple:{scene:r.scene,id:r.id}}}} as Parameters<typeof ChatMessage.applyRollMode>[0];
    ChatMessage.applyRollMode(messageData,r.rollMode === "gmroll" || r.rollMode === "blindroll" || r.rollMode === "selfroll" ? r.rollMode : "roll");
    if (r.rollMode === "selfroll") messageData.whisper = [r.user];
    const message = await ChatMessage.create(messageData);
    if (!message) throw new Error("Could not create Grab card.");
    g.message = message.id!;
    try { await save(scene,g); } catch(error) { await message.delete(); throw error; }
    return;
  }
  if (!g || g.state === "ended") throw new Error("This grapple has ended.");
  if (r.revision !== g.revision) throw new Error("This card changed. Use its current controls.");
  const key = scene.id + ":" + g.id;
  if (r.action === "cancel" && user.isGM) { claims.delete(key); await end(scene,g,"Ended by GM."); return; }
  resolveEncounter(g);
  const source = tokenFor(scene,g.source.token), target = tokenFor(scene,g.target.token);
  if (g.operation && (g.operation.action !== r.action || g.operation.user !== user.id && !user.isGM))
    throw new Error("Finish the pending grapple action first; the GM can retry it.");
  if (["claim","unclaim","respond"].includes(r.action)) {
    if (g.state !== "waiting" || !owns(target.actor!,user)) throw new Error("Only the responding character's owner or GM can roll.");
    const claim = claims.get(key);
    if (r.action === "claim") {
      if (claim && claim.expires > Date.now()) throw new Error("Another user is rolling this response.");
      const id = foundry.utils.randomID(); claims.set(key,{id,user:user.id!,expires:Date.now()+300000}); return id;
    }
    if (!claim || claim.id !== r.claim || claim.user !== user.id) throw new Error("This response is no longer reserved. Roll again.");
    if (r.action === "unclaim") { claims.delete(key); return; }
    validatePair(scene,source,target);
    const defense = {...checkedResult(r.result),roller:r.user}, success = winsGrab(g.attack.total,defense.total);
    if (g.purpose === "break" && success) {
      const broken = findRecord(scene,g.breaks ?? "");
      if (!broken || broken.source.token !== target.uuid || broken.state !== "active" && broken.endedBy !== g.id) throw new Error("The original grapple has ended.");
      if (broken.operation) throw new Error("Finish the original grapple's pending action first.");
      if (broken.state === "active") await end(scene,broken,`${source.name} broke the grapple.`,g.id);
    }
    const attempt = g.purpose === "grab" ? "Grab" : findRecord(scene,g.breaks ?? "")?.target.token === g.source.token ? "Escape" : "Break Grapple";
    const next: Grapple = {...g,defense,revision:g.revision+1,state:success && g.purpose === "grab" ? "choice" : "ended",
      note:success ? g.purpose === "grab" ? "Grab succeeded. Choose Hold Target or Take Held Object." : "Grapple broken." : `${attempt} failed. Ties favor the responding character.`};
    await save(scene,next); claims.delete(key);
    const message = game.messages?.get(g.message ?? "");
    const audience = message ? messageDiceAudience(message) : undefined;
    void Promise.all([showSavedDice(g.attack.dice ?? [],g.rollMode ?? "roll",g.attack.roller,audience),
      showSavedDice(defense.dice ?? [],g.rollMode ?? "roll",defense.roller,audience)])
      .then(async()=>{if(message)await message.update({[`flags.${MODULE}.rollsRevealed`]:true} as Parameters<typeof message.update>[0]);})
      .catch(error => console.warn(MODULE,"Grapple dice display failed",error));
    return;
  }
  if (!owns(source.actor!,user)) throw new Error("Only the grappler's owner or GM can use this action.");
  if (r.action === "hold" || r.action === "take") {
    if (g.state !== "choice") throw new Error("Resolve the opposed Grab first.");
    validatePair(scene,source,target);
    if (r.action === "take") {
      await end(scene,g,"Grab succeeded: take one object held in the target's hands into your free hand. Transfer the item manually; no grapple established."); return;
    }
    if (otherActive(source.actor!,g.id) || otherActive(target.actor!,g.id)) throw new Error("A character is already in another grapple.");
    const tokenPlacement = g.tokenPlacement ?? {
      scaleX: Number(target.texture.scaleX ?? 1), scaleY: Number(target.texture.scaleY ?? 1),
    };
    const locked: Grapple = {...g,tokenPlacement,operation:{action:r.action,user:r.user}};
    await save(scene,locked);
    await grappleEffect(source.actor!,g.id); await grappleEffect(target.actor!,g.id);
    await target.update({
      texture: {scaleX: tokenPlacement.scaleX < 0 ? -0.8 : 0.8,
        scaleY: tokenPlacement.scaleY < 0 ? -0.8 : 0.8},
    });
    const next: Grapple = {...locked,establishedRound:g.combat?Number(game.combats?.get(g.combat)?.round):undefined,state:"active",revision:g.revision+1,note:"Grapple active: −2 Actions; no two-handed weapons. Grabbing hand occupied. Held token follows the grappler; defender cannot use Move Action."};
    delete next.operation; await save(scene,next); return;
  }
  if (g.state !== "active") throw new Error("Establish the grapple first.");
  if (grappleActionBlocked(g)) throw new Error("Grapple actions are available from the grappler’s next turn.");
  if (r.action === "release") { await save(scene,{...g,operation:{action:r.action,user:r.user}}); await end(scene,{...g,lastAction:"release"},`${g.source.name} released ${g.target.name} (no Action).`); return; }
  if (!["choke","throw"].includes(r.action)) throw new Error("Unknown grapple action.");
  const body = Number(foundry.utils.getProperty(source.actor!,"system.stats.body.value"));
  if (!Number.isFinite(body) || body < 0) throw new Error("Attacker BODY is unavailable.");
  const receiptKey = `${scene.id}:${g.id}:${g.revision}:${r.action}`;
  type Receipt = {id:string;hp:number;unconscious:boolean;amount:number;choke?:Grapple["choke"]};
  const receipt = await withActorMutation(target.actor!,async()=>{
    let receipt = property<Receipt>(target.actor!,"grappleDamage");
    if (receipt?.id !== receiptKey) {
      const combat = g.combat ? activeCombat(scene,g) : undefined;
      const choke = r.action === "choke" ? combat ? nextChoke(g.choke,combat.id!,Number(combat.round)) : {combat:"",round:0,count:0} : undefined;
      const hp = Number(foundry.utils.getProperty(target.actor!,"system.derivedStats.hp.value"));
      const damage = r.action === "choke" ? chokeDamage(hp,body,choke!.count) : {hp:hp-body,unconscious:false};
      if (!Number.isFinite(damage.hp)) throw new Error("Target HP is unavailable.");
      await save(scene,{...g,operation:{action:r.action,user:r.user}});
      receipt = {id:receiptKey,amount:body,...damage,...(choke ? {choke} : {})};
      // HP and receipt change together, so retries after an effect/scene failure cannot deal damage twice.
      await target.actor!.update({"system.derivedStats.hp.value":receipt.hp,[`flags.${MODULE}.grappleDamage`]:receipt} as Parameters<Actor["update"]>[0]);
    }
    return receipt;
  });
  if (receipt.unconscious) await status(target.actor!,"Unconscious");
  if (r.action === "throw") {
    await status(target.actor!,"Prone");
    await end(scene,{...g,lastAction:"throw"},`${g.source.name} threw ${g.target.name}: ${receipt.amount} direct HP damage; Prone. Grapple ended. Get Up before using Move Action.`);
  } else {
    await chokingEffect(target.actor!,g.id,receipt.unconscious ? 0 : Math.max(1,receipt.choke?.count ?? 1));
    const next: Grapple = {...g,lastAction:"choke",revision:g.revision+1,choke:receipt.choke,
      note:`Choke: ${receipt.amount} direct HP damage; armor unchanged. ${receipt.choke?.combat ? `${receipt.choke.count}/3 consecutive rounds.` : "Outside combat: GM tracks consecutive rounds."}${receipt.unconscious ? " Target is Unconscious." : ""}`};
    delete next.operation; await save(scene,next);
  }
}
async function request(data: Omit<GrappleRequest,"grappleType"|"request"|"user">): Promise<string | undefined> {
  requireCombatSocket();
  if (!gm()) throw new Error("This function does not work without an active GM logged in.");
  const wire: GrappleRequest = {...data,grappleType:"request",request:foundry.utils.randomID(),user:game.user!.id};
  if (gm()?.id === game.user?.id) return serialized(() => handleGrappleRequest(wire));
  return requests.request(wire.request,()=>game.socket!.emit(CHANNEL,wire),15000,"GM did not confirm. Check the updated card before retrying.");
}
async function brawling(actor: Actor, skipDialog = false): Promise<SkillResult | undefined> {
  const item = findNativeItem(actor.items,"Brawling") as RollItem | undefined;
  if (!item) throw new Error("Character has no native Brawling skill.");
  if (foundry.utils.getProperty(item,"system.stat") !== "dex") throw new Error("Brawling must use DEX. Correct the native skill before rolling.");
  let roll = item.createRoll("skill",actor);
  if (!await roll.handleRollDialog({type:"grapple",ctrlKey:skipDialog,metaKey:false},actor,item)) return;
  roll = await item.confirmRoll(roll);
  await spendBonusLuck(actor,Number(roll.luck) || 0);
  await rollHidden(roll);
  return {total:Number(roll.resultTotal),html:await nativeCard(roll),dice:diceJSON(roll),roller:game.user!.id};
}
const localBusy = new Set<string>();
export async function useGrapple(source: Token, target: Token, action: string, skipDialog = false) {
  const key = source.document.uuid;
  if (localBusy.has(key)) return;
  localBusy.add(key);
  try {
    if (!source.actor?.isOwner || !target.actor || !target.isVisible) throw new Error("Select an owned character and visible target.");
    requireCombatSocket();
    if (!gm()) throw new Error("This function does not work without an active GM logged in.");
    const scene = source.document.parent as Scene;
    if (target.document.parent !== scene) throw new Error("Both characters must be in the same scene.");
    const own = grappleFor(source.document);
    if (action === "grab" || action === "escape" || action === "break") {
      const opponent = action === "escape" && own ? tokenFor(scene,own.source.token) : target.document;
      validatePair(scene,source.document,opponent);
      const encounter=encounterRef(tokenEncounter(scene.id,[source.document.uuid,opponent.uuid]),scene.id,[source.document.uuid,opponent.uuid]);
      if (!skipDialog && !await confirmCombatDialog(action === "grab" ? "Grab" : action === "escape" ? "Escape" : "Break Grapple",action === "grab" ? "<p>This costs an Action. Confirm you have a free hand to attempt this Grab.</p>" : "<p>This costs an Action. Attempt to break the grapple?</p>")) return;
      const result = await brawling(source.actor,skipDialog); if (!result) return;
      resolveEncounter(encounter);
      await request({encounter,scene:scene.id!,id:foundry.utils.randomID(),revision:0,action:action === "grab" ? "start" : "startBreak",source:source.document.uuid,target:opponent.uuid,result,rollMode:game.settings!.get("core","rollMode") ?? "roll"});
    } else {
      if (!own || own.source.token !== source.document.uuid) throw new Error("Only the attacker can Choke, Throw, or Release.");
      await request({scene:scene.id!,id:own.id,revision:own.revision,action});
    }
  } catch(error) { report(error); } finally { localBusy.delete(key); }
}
const responseCache = new Map<string,{result:SkillResult;claim:string | undefined}>();
async function respond(g: Grapple, skipDialog = false) {
  const base = {scene:g.scene,id:g.id,revision:g.revision};
  const key = g.scene + ":" + g.id + ":" + g.revision;
  const cached = responseCache.get(key);
  const claim = cached?.claim ?? await request({...base,action:"claim"});
  let result = cached?.result;
  try {
    if (!result) result = await brawling(tokenFor(sceneFor(g.scene),g.target.token).actor!,skipDialog);
    if (!result) { await request({...base,action:"unclaim",claim});return; }
    responseCache.set(key,{result,claim});
    await request({...base,action:"respond",claim,result});
    responseCache.delete(key);
  } catch(error) {
    if (!result) {try {await request({...base,action:"unclaim",claim});} catch {}}
    else if (String((error as Error).message).includes("no longer reserved")) responseCache.set(key,{result,claim:undefined});
    throw error;
  }
}
export function renderGrapple(message: ChatMessage, html: HTMLElement) {
  const reference = property<{scene:string;id:string}>(message,"grapple");
  if (!reference || !message.visible || !message.isContentVisible) return;
  const scene = game.scenes?.get(reference.scene) as Scene | undefined;
  const g = scene ? findRecord(scene,reference.id) : undefined;
  if (!g) return;
  const card = html.querySelector<HTMLElement>(".pneuma-grapple-card");
  if (!card) return;
  // Preserve native roll nodes already decorated by Chat Dice and other render hooks.
  // Roll markup changes through message.update, before the normal render hook sequence.
  const history=property<Grapple>(message,"grappleHistory")??g;
  card.dataset.state = history.state;

  const cardNode = card;
  const noteNode = cardNode?.querySelector<HTMLElement>(".pneuma-grapple-note");
  if (noteNode) noteNode.textContent = history.note;
  const explanation = grappleExplanation(history.note);
  if (noteNode) noteNode.hidden = !!explanation;
  const previousExplanation = cardNode?.nextElementSibling;
  if (previousExplanation?.classList.contains("pneuma-grapple-explanation")) previousExplanation.remove();
  if (explanation) cardNode?.insertAdjacentHTML("afterend", explanation);

  if (history.lastAction) card.querySelector(".pneuma-grapple-rolls")?.remove();
  else if (history.defense) {
    // Older cards predate contest styling. Keep the original decorated dice nodes.
    const won = winsGrab(history.attack.total, history.defense.total);
    card.querySelectorAll(".pneuma-grapple-rolls > div").forEach((row, index) => {
      row.classList.remove("pneuma-roll-winner", "pneuma-roll-loser");
      row.classList.add(rollOutcomeClass(index === 0 ? won : !won));
    });
  }
  const controls = html.querySelector(".pneuma-grapple-controls");
  if (!controls) return;
  controls.replaceChildren();
  const source = scene?.tokens.find(t => t.uuid === g.source.token), target = scene?.tokens.find(t => t.uuid === g.target.token);
  const canSource = !!source?.actor && owns(source.actor,game.user!);
  const canTarget = !!target?.actor && owns(target.actor,game.user!);
  const add = (label: string, run: (event: MouseEvent) => Promise<unknown>, gmOnly = false, action = "apply") => {
    const button = document.createElement("button");button.type="button";button.textContent=label;button.dataset.gmOnly=String(gmOnly);button.dataset.chatAction=action;
    button.addEventListener("click",async event => {
      event.preventDefault();event.stopPropagation();
      if (localBusy.has(g.id)) return; localBusy.add(g.id); button.disabled=true;
      try { await run(event); } catch(error) { report(error); } finally { localBusy.delete(g.id);button.disabled=false; }
    });controls.append(button);
  };
  const act = (action: string) => request({scene:g.scene,id:g.id,revision:g.revision,action});
  if (g.operation) {
    if (canSource || game.user?.isGM) add(`Retry ${g.operation.action}`,() => act(g.operation!.action),false,"retry");
  } else if (g.state === "waiting" && canTarget) add("Roll Brawling",event => respond(g,event.shiftKey),false,"roll");
  else if (g.state === "choice" && canSource) { add("Hold Target",() => act("hold"));add("Take Held Object",() => act("take")); }

  if (game.user?.isGM && g.state !== "ended") add("End (GM)",() => act("cancel"),true,"cancel");
}
export function registerGrapple() {
  Hooks.once("ready",() => {
    game.socket!.on(CHANNEL,(wire: GrappleRequest | Reply) => {
      if (wire?.grappleType === "request" && gm()?.id === game.user?.id) {
        void serialized(() => {
          globalThis.pneumaPerformance?.handlerStart('grappleType',wire.request,wire.user);
          return handleGrappleRequest(wire);
        }).then(claim => reply(wire,undefined,claim),error => reply(wire,String((error as Error).message ?? error)));
      } else if (wire?.grappleType === "reply") requests.reply({...wire,id:wire.request},wire.claim);
    });
  });
  Hooks.on("renderChatMessageHTML",renderGrapple);
  const refresh = (owner: Scene | Combat,changes: object) => {
    if (!updateTouchesPath(changes, "flags.pneuma-combattools.grapples")) return;
    for (const g of Object.values(property<Record<string,Grapple>>(owner,"grapples") ?? {})) {
      const message = game.messages?.get(g.message ?? "");
      if (message) void refreshChatMessage(message as ChatMessage);
    }
    canvas!.tokens?.hud?.render();
  };
  Hooks.on("updateScene",refresh);
  Hooks.on("updateCombat",refresh);
  const finishCombat = (combat: Combat,deleted = false) => {
    if (gm()?.id !== game.user?.id) return;
    void serialized(async () => {
      for (const g of Object.values(property<Record<string,Grapple>>(combat,"grapples") ?? {})) {
        const scene = game.scenes?.get(g.scene) as Scene | undefined;
        if (!scene) continue;
        if (!deleted) await end(scene,g,"Grapple ended: combat reset.");
        else {
          await removeGrappleEffects(scene,g);
          const ended: Grapple = {...g,state:"ended",note:"Grapple ended: combat deleted.",revision:g.revision+1};
          delete ended.choke;delete ended.operation;
          const changes: Record<string,unknown> = {content:grappleContent(ended),[`flags.${MODULE}.grapple`]:ended};
          await game.messages?.get(g.message ?? "")?.update(changes);
        }
      }
    }).catch(report);
  };
  Hooks.on("updateCombat",(combat: Combat,changes) => {if (changes.round === 0) finishCombat(combat);});
  Hooks.on("updateCombat",(combat: Combat,changes) => {
    if(gm()?.id!==game.user?.id||changes.round===undefined||changes.round===0)return;
    void serialized(async()=>{
      for(const g of Object.values(property<Record<string,Grapple>>(combat,"grapples")??{})){
        if(!g.choke||visibleChoke(g.choke,combat.id!,Number(combat.round)))continue;
        const actor=game.scenes?.get(g.scene)?.tokens.find(t=>t.uuid===g.target.token)?.actor;
        if(actor)await chokingEffect(actor,g.id,0);
      }
    }).catch(report);
  });
  Hooks.on("deleteCombat",(combat: Combat) => finishCombat(combat,true));
  type Position = Pick<TokenDocument, "x" | "y" | "elevation">;
  type Follow = { id: string; position: Position };
  type MoveOptions = { pneumaMovementReset?: boolean; grappleMoves?: Record<string, { origin?: Follow; trail?: Follow }> };
  const position = ({x,y,elevation}:Position):Position => ({x,y,elevation});
  const samePosition = (a:Position,b:Position) => a.x===b.x && a.y===b.y && a.elevation===b.elevation;
  // An operation can move multiple tokens. Preserve each grappler's path across the update hooks.
  const grappleMove = (options:MoveOptions,token:TokenDocument) => ((options.grappleMoves ??= {})[token.uuid] ??= {});
  // One GM moves cross-owner tokens. Re-read current state inside the same queue as release/throw.
  Hooks.on("updateToken",(token: TokenDocument,changes,options) => {
    if (gm()?.id !== game.user?.id || !["x","y","elevation"].some(key => key in changes)) return;
    const g = grappleFor(token);
    const {grappleMoves,pneumaMovementReset}=options as MoveOptions;
    const move = grappleMoves?.[token.uuid];
    const previous = move?.trail ?? move?.origin;
    if (!g || g.source.token !== token.uuid || previous?.id !== g.id) return;
    const arrival=position(token._source ?? token);
    void serialized(async () => {
      const current = grappleFor(token);
      if (current?.id !== g.id) return;
      const target = (token.parent as Scene).tokens.find(t => t.uuid === current.target.token);
      if (!target) return;
      if (!pneumaMovementReset) {
        await target.update(previous.position);
        return;
      }
      // Displacement has no intermediate trail. Keep the held token at its offset from the grappler.
      const from=position(target._source ?? target);
      const destination={
        x:from.x+arrival.x-previous.position.x,
        y:from.y+arrival.y-previous.position.y,
        elevation:from.elevation+arrival.elevation-previous.position.elevation,
      };
      await target.update(destination,{movement:{[target.id!]:{waypoints:[{...destination,action:"displace",snapped:false}]}}} as never);
    }).catch(report);
  });
  function blockHeldMovement(token:TokenDocument, g:Grapple|undefined, isGM:boolean) {
    if (isGM || g?.target.token!==token.uuid) return;
    ui.notifications!.warn("Grappled: this token moves with the grappler.");
    return false;
  }
  Hooks.on("preMoveToken",(token,movement,operation) => {
    const g = grappleFor(token);
    const options = operation as MoveOptions;
    if (blockHeldMovement(token,g,!!game.user?.isGM) === false) return false;
    if (options.pneumaMovementReset) return;
    const waypoints = movement.passed?.waypoints;
    if (g?.source.token !== token.uuid || !waypoints?.length) return;
    // Expand the committed path so a long drag can end one grid step behind the grappler.
    const points = [movement.origin,...waypoints].map(point => ({...point})) as TokenDocument.GetCompleteMovementPathWaypoint[];
    const path = token.getCompleteMovementPath(points);
    const destination = path.at(-1);
    const previous = destination && path.reverse().find(step => !samePosition(step,destination));
    if (previous) grappleMove(options,token).trail = {id:g.id,position:position(previous)};
  });
  Hooks.on("preUpdateToken",(token: TokenDocument,changes,options,userId: string) => {
    if (changes.x === undefined && changes.y === undefined && changes.elevation === undefined) return;
    const g = grappleFor(token);
    const from=token._source ?? token;
    if (!(["x","y","elevation"] as const).some(key => changes[key] !== undefined && changes[key] !== from[key])) return;
    if (g?.source.token === token.uuid) {
      grappleMove(options as MoveOptions,token).origin = {id:g.id,position:position(from)};
    }
    return blockHeldMovement(token,g,!!game.users?.get(userId)?.isGM);
  });
  Hooks.on("deleteScene",(scene: Scene) => {
    if (gm()?.id !== game.user?.id) return;
    void serialized(async () => {for (const g of grapples(scene)) {
      await removeGrappleEffects(scene,g);
      if (g.combat) await end(scene,g,"Grapple ended: scene deleted.");
    }}).catch(report);
  });
  Hooks.on("deleteActor",(actor: Actor) => {
    if (gm()?.id !== game.user?.id) return;
    void serialized(async () => {for (const scene of game.scenes ?? []) for (const g of grapples(scene)) {
      if ([g.source.actor,g.target.actor].includes(actor.uuid)) await end(scene,g,"Grapple ended: a participant actor was deleted.");
    }}).catch(report);
  });
  Hooks.on("deleteToken",(token: TokenDocument) => {
    if (gm()?.id !== game.user?.id) return;
    const scene = token.parent as Scene;
    void serialized(async () => {for (const g of grapples(scene).filter(g => g.state !== "ended" && [g.source.token,g.target.token].includes(token.uuid))) {
      // Synthetic actor can still be read from the deleted token during this hook.
      if (token.actor) {
        const ids = Array.from(token.actor.effects).filter(e => property<string>(e,"grappleId") === g.id || isChoking(e)).map(e => e.id!);
        if (ids.length && token.actor.isToken === false) await token.actor.deleteEmbeddedDocuments("ActiveEffect",ids);
      }
      await end(scene,g,"Grapple ended: a participant token was deleted.");
    }}).catch(report);
  });
}
function reply(wire: GrappleRequest,error?: string,claim?: string) {
  game.socket!.emit(CHANNEL,{grappleType:"reply",request:wire.request,user:wire.user,gm:game.user!.id,error,claim});
}

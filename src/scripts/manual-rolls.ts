import {netCommandOnly} from "./update-path.js";
import type {NativeSettingScope} from "./user-scope.js";
import {cprModuleURL} from "./cpr-module-url.js";
import {combatDialog, promptCombatDialog, refreshCombatDialog} from "./combat-dialog.js";
import {nativeCriticalTable, findNativeItem} from "./native-lookup.js";
import {openTreatment} from "./treatment.js";
import {markRollResult} from "./native-combat.js";
import {removeRollFavorite, rollFavorites, sameFavorite, toggleRollFavorite, rollFavorite, type RollFavorite} from "./roll-favorites.js";
import { primaryGM as authority } from "./shared.js";
import { MANUAL_MODULE as M, manualEscape as esc, manualNumber, groupContent, type ManualCard, type InjuryResult } from "./manual-roll-state.js";
import { damageContent, handleDamage, damageEffectsLocked, renderDamage, selectedDamageTarget, damageValues, type DamageRequest } from "./damage-flow.js";
import { validateDamageStatuses } from "./damage-status.js";
import { damageSixes, allInjuriesOwned, resolveInjuryRow, criticalInjuryCard } from "./critical-injury.js";
import { nativeCard, rollHidden, showDiceAs, diceJSON, showSavedDice, messageDiceAudience, spendBonusLuck, type DiceAudience, type NativeRoll, type RollItem } from "./native-combat.js";
import {refreshChatMessage,  canRenderCombatCard } from "./card-structure.js";
import { requireCombatSocket } from "./socket-health.js";
import {GMRequests} from "./gm-request.js";
import type { Exchange } from "./combat-resolution.js";

declare global { interface SettingConfig { "pneuma-combattools.showRollMenuSparkles": boolean } }

type ManualNativeRoll = NativeRoll & { bonusDamage: number; rollCardExtraArgs: Record<string, unknown>; calculateCritical: boolean };
type Request = { action: "effects" | "damage" | "injury" | "review" | "claim" | "commit" | "release" | "reset"; target?: string; row?: string; nonce?: string; effects?: string[]; damage?: DamageRequest; total?: number; html?: string };
type Wire = { manualType: "request" | "reply"; id: string; user: string; message: string; request: Request; gm?: string; error?: string };
const channel = "module." + M;
const flag = "flags." + M + ".manualRoll";
const state = (message: ChatMessage) => foundry.utils.getProperty(message, flag) as ManualCard | undefined;
const report = (error: unknown) => ui.notifications!.error((error as Error).message ?? String(error));
let queue: Promise<unknown> = Promise.resolve();
const requests=new GMRequests();
const retry = new Map<string, {request: Request; dice: string[]; mode: string; roller: string; audience: DiceAudience}>();
async function nativeRolls() {
  const path = cprModuleURL("modules/rolls/cpr-rolls.js");
  return await import(path) as { CPRRoll: {create:(title: string, formula: string) => ManualNativeRoll}; CPRDamageRoll: {create:(title: string, formula: string, weapon: string) => ManualNativeRoll}; CPRTableRoll: {create:(title: string, roll: Roll, template: string) => ManualNativeRoll} };
}
function rollMode(): string { return game.settings!.get("core", "rollMode") as string; }
async function showDice(roll: NativeRoll, mode: string) {
  await showSavedDice(diceJSON(roll), mode);
}
function exchange(data: ManualCard, target = ""): Exchange {
  return {attacker:target,defender:target,defenderActor:"",attackerName:data.title,defenderName:"Selected token",ranged:false,category:"Manual",title:data.title,total:0,html:"",dice:[],rollMode:data.rollMode,state:"resolved",damage:data.damage,attackMode:data.damage?.result?.values.location === "head" ? "aimed" : "attack",location:data.damage?.result?.values.location,criticalMethod:"Ranged"};
}
export function manualContent(data: ManualCard): string {
  const content = data.kind === "group" ? groupContent(data) : data.kind === "damage" ? '<h3>' + esc(data.title) + '</h3>' + damageContent(exchange(data)) : data.injury?.html ?? "";
  return '<section class="rollcard pneuma-combat-message pneuma-manual-card" data-manual-kind="' + data.kind + '">' + content
    + '<div class="pneuma-manual-controls"></div><div class="pneuma-manual-receipts">' + (data.injuryApplications ?? []).map(name => '<p>' + esc(name) + '</p>').join('') + '</div></section>';
}
async function save(message: ChatMessage, data: ManualCard) { await message.update({content:manualContent(data),[flag]:foundry.utils.deepClone(data)} as never); }
async function create(data: ManualCard) {
  const message = {content:manualContent(data),speaker:ChatMessage.getSpeaker(),flags:{[M]:{manualRoll:data}}};
  ChatMessage.applyRollMode(message as never, data.rollMode as never);
  return ChatMessage.create(message as never);
}
async function injuryTable(location: "body" | "head") {
  const path = cprModuleURL("modules/utils/cpr-systemUtils.js");
  const utils = (await import(path)).default as {GetCompendiumDoc(pack:string,name:string):Promise<RollTable | Item>;GetCompendiumIdByLabel(name:string):string | null};
  const name = location === "head" ? "Critical Injuries (Head)" : "Critical Injuries (Body)";
  const pack = game.settings!.get("cyberpunk-red-core", "criticalInjuryRollTableCompendium" as never) as string;
  const tablePack = game.packs!.get(pack);
  if (!tablePack) throw Error("The configured critical injury table compendium is unavailable.");
  await tablePack.getIndex();
  const native = await nativeCriticalTable(pack, location);
  if (!native && !tablePack.index.find(entry=>entry.name===name)) throw Error("The configured compendium has no " + name + " table.");
  const table = native ?? await utils.GetCompendiumDoc(pack,name) as RollTable;
  const items = native ? "cyberpunk-red-core.core_critical-injuries-" + location : utils.GetCompendiumIdByLabel(name);
  if (!table) throw Error("The configured critical injury table is unavailable.");
  const lookup = (name:string) => {
    if (!items) throw Error("The configured injury compendium is unavailable.");
    return utils.GetCompendiumDoc(items, name) as Promise<Item>;
  };
  return {table,lookup};
}
async function rollInjury(location: "body" | "head", mode: string): Promise<InjuryResult> {
  const {table,lookup} = await injuryTable(location);
  const result = await table.roll();
  if (result.results.length !== 1) throw Error("The native injury table must return one injury.");
  const item = await resolveInjuryRow(result.results[0]!, lookup);
  const {CPRTableRoll} = await nativeRolls();
  const roll = CPRTableRoll.create(item.name!, result.roll, "systems/cyberpunk-red-core/templates/chat/cpr-critical-injury-rollcard.hbs");
  roll.resultTotal = result.roll.total!;
  roll.rollCardExtraArgs = {tableName:table.name,itemName:item.name,itemImg:item.img};
  await showDice(roll, mode);
  return {location,item:item.uuid,name:item.name!,html:await criticalInjuryCard(roll,item)};
}
async function applyInjuryResult(data: ManualCard, actor: Actor): Promise<string> {
  let injury = data.injury!;
  const duplicate = game.settings!.get("cyberpunk-red-core", "preventDuplicateCriticalInjuries" as never) as string;
  if (duplicate === "reroll") {
    const {table,lookup}=await injuryTable(injury.location);
    if (await allInjuriesOwned(table, lookup, name=>actor.items.some(item=>String(item.type)==="criticalInjury" && item.name===name)))
      throw Error("This character already has every injury on this table.");
  }
  let attempts = 0;
  while (actor.items.some(item => String(item.type) === "criticalInjury" && item.name === injury.name)) {
    if (duplicate !== "reroll") { if (duplicate === "warn") ui.notifications!.warn(actor.name + " already has " + injury.name + "."); break; }
    if (++attempts > 100) throw Error("No unused injury found. Check the actor's existing injuries.");
    injury = await rollInjury(injury.location, data.rollMode);
  }
  const source = await fromUuid(injury.item) as Item | null;
  if (!source || String(source.type) !== "criticalInjury") throw Error("The injury item no longer exists.");
  await actor.createEmbeddedDocuments("Item", [{name:source.name,type:source.type,img:source.img,system:foundry.utils.deepClone(source.system),effects:source.effects.map(effect=>effect.toObject())}] as never);
  return actor.name + " — " + injury.name;
}
/** Serialized by the elected GM, including local requests. */
export async function handleManualRequest(wire: Pick<Wire,"message" | "user" | "request"> & {id?:string}): Promise<void> {
  globalThis.pneumaPerformance?.handlerStart('manualType',wire.id,wire.user);
  const message = game.messages!.get(wire.message) as ChatMessage | undefined;
  const user = game.users!.get(wire.user) as User | undefined;
  const original = message && state(message);
  if (!message || !user || !original) throw Error("This roll card is unavailable.");
  if (!user.isGM && (message.blind || message.whisper.length && !message.whisper.includes(user.id!) && message.author?.id !== user.id)) throw Error("This card is not visible to you.");
  const data = foundry.utils.deepClone(original);
  const req = wire.request;
  if (data.kind === "group") {
    const row = data.rows?.find(row=>(row.id ?? row.user)===req.row);
    if (!row || (!user.isGM && row.user !== user.id)) throw Error("This roll belongs to another player.");
    const actor = await fromUuid(row.actor) as Actor | null;
    if (!actor || !actor.testUserPermission(user,"OWNER")) throw Error("You do not own the requested character.");
    if (req.action === "claim") {
      if (row.state !== "waiting" || !req.nonce) throw Error("This roll is already in progress or complete.");
      row.state="rolling";row.nonce=req.nonce;row.roller=user.id!;
    } else if (req.action === "commit") {
      if (row.nonce !== req.nonce || row.roller !== user.id) throw Error("This roll reservation expired.");
      if (row.state === "done") return;
      if (row.state !== "rolling" || !Number.isFinite(req.total) || typeof req.html !== "string") throw Error("Invalid roll result.");
      row.state="done";row.total=req.total;row.html=req.html;
    } else if (req.action === "release" || req.action === "reset") {
      if (req.action === "reset" ? !user.isGM : row.nonce !== req.nonce || row.roller !== user.id) throw Error("Cannot release this roll.");
      if (row.state !== "rolling") return;
      row.state="waiting";delete row.nonce;delete row.roller;
    } else throw Error("Unknown group action.");
    await save(message,data);return;
  }
  if (req.action === "effects") {
    if (!user.isGM && user.id !== data.creator) throw Error("Only the roller or GM can edit effects.");
    if (!data.damage || !["rolled","applied"].includes(data.damage.status)) throw Error("Damage is busy or awaiting review.");
    if(damageEffectsLocked(data.damage))throw Error("Effect selection is locked because resolution has started.");
    data.damage.statusEffects=validateDamageStatuses(req.effects);await save(message,data);return;
  }
  if (req.action === "review") {
    if (!user.isGM) throw Error("GM only.");
    if (data.damage && ["review","applying"].includes(data.damage.status)) data.damage.status="applied";
    data.injuryBusy=false;await save(message,data);return;
  }
  const token = req.target ? await fromUuid(req.target) as TokenDocument | null : null;
  const actor = token?.actor;
  if (!actor || !actor.testUserPermission(user,"OWNER")) throw Error("Select a token you own, or ask the GM to apply this roll.");
  if (req.action === "damage" && data.kind === "damage" && req.damage?.action === "damageApply") {
    const ex=exchange(data,token!.uuid);
    await handleDamage({...req.damage,targetUuid:token!.uuid,application:"selected"},user,ex,()=>save(message,data),message);
  } else if (req.action === "injury") {
    if (data.kind === "damage" && (data.damage?.result?.sixes ?? 0) < 2) throw Error("This damage roll does not qualify for a critical injury.");
    if (data.injuryBusy) throw Error("Injury application is in progress or needs GM review.");
    data.injuryBusy=true;await save(message,data);
    try {
      const summary=await applyInjuryResult(data.kind === "critical" ? data : {...data,injury:await rollInjury(data.damage?.result?.values.location === "head" ? "head" : "body",data.rollMode)},actor);
      data.injuryApplications=[...(data.injuryApplications??[]),summary];data.injuryBusy=false;await save(message,data);
    } catch(error) { throw Error("Injury application interrupted; GM must check the actor before clearing review. " + (error as Error).message); }
  } else throw Error("Unknown manual roll action.");
}
function send(message: string, request: Request): Promise<void> {
  requireCombatSocket();const gm=authority();if(!gm)throw Error("This function does not work without an active GM logged in.");
  const wire:Wire={manualType:"request",id:foundry.utils.randomID(),message,user:game.user!.id!,request};
  if (gm.id===game.user!.id) { const next=queue.catch(()=>{}).then(()=>handleManualRequest(wire));queue=next;return next; }
  return requests.request(wire.id,()=>game.socket!.emit(channel,wire),30000,"The GM did not confirm this action. Check the card before retrying.");
}
async function rollGroup(message: ChatMessage, data: ManualCard, rowId: string, skipDialog = false) {
  const key=message.id+":"+rowId,previous=retry.get(key);
  if(previous){await send(message.id!,previous.request);retry.delete(key);await showSavedDice(previous.dice,previous.mode,previous.roller,previous.audience);return;}
  const row=data.rows!.find(row=>(row.id ?? row.user)===rowId)!;
  const actor=await fromUuid(row.actor) as Actor | null;
  if(!actor?.isOwner)throw Error("You do not own this character.");
  const item=findGroupSkill(actor, data.skill ?? "") as RollItem | undefined;
  if(!item?.createRoll)throw Error("This character does not have the requested skill.");
  const nonce=foundry.utils.randomID();await send(message.id!,{action:"claim",row:rowId,nonce});
  let rolled=false;
  try {
    let roll=item.createRoll("skill",actor);
    if(!await roll.handleRollDialog({type:"pneuma-group",ctrlKey:skipDialog,metaKey:false},actor,item))return;
    roll=await item.confirmRoll(roll);await spendBonusLuck(actor,roll.luck);await rollHidden(roll);rolled=true;
    const commit:Request={action:"commit",row:rowId,nonce,total:roll.resultTotal,html:await nativeCard(roll)};
    const playback={request:commit,dice:diceJSON(roll),mode:data.rollMode,roller:game.user!.id,audience:messageDiceAudience(message)};
    retry.set(key,playback);await send(message.id!,commit);retry.delete(key);await showSavedDice(playback.dice,playback.mode,playback.roller,playback.audience);
  } finally {if(!rolled)await send(message.id!,{action:"release",row:rowId,nonce});refreshChatMessage(message);}
}
function addButton(parent: HTMLElement, label: string, run: (event: MouseEvent)=>Promise<unknown>, className="") {
  const button=document.createElement("button");button.type="button";button.textContent=label;button.className=className;button.dataset.chatAction="injury";
  button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();button.disabled=true;void run(event).catch(report).finally(()=>{button.disabled=false;});});parent.append(button);return button;
}
export function bindManualCard(message: ChatMessage, html: HTMLElement) {
  const data=state(message);if(!data || !canRenderCombatCard(message))return;
  const root=html.querySelector<HTMLElement>(".pneuma-manual-card");if(!root||root.dataset.bound)return;root.dataset.bound="true";
  if(data.kind==="group") {
    // Upgrade already-saved cards to the current row presentation as well.
    if(root.querySelector(".pneuma-group-rows details, .pneuma-group-rows > li:not(:has(> .pneuma-group-actor))") || !root.querySelector(".pneuma-group-heading"))root.innerHTML=groupContent(data);
    for(const total of Array.from(root.querySelectorAll<HTMLElement>(".pneuma-group-total"))) {
      const details=total.closest("li")!.querySelector<HTMLElement>(".pneuma-group-details")!;
      // Set the initial state on the rendered DOM, not just serialized chat HTML.
      details.hidden=true;details.style.setProperty("display","none","important");total.setAttribute("aria-expanded","false");
      const toggle=()=>{
        details.hidden=!details.hidden;details.style.setProperty("display",details.hidden?"none":"block","important");total.setAttribute("aria-expanded",String(!details.hidden));
        if(!details.hidden)for(const mods of Array.from(details.querySelectorAll<HTMLElement>(".d10-data-details"))) {
          mods.classList.remove("hide");mods.hidden=false;mods.style.setProperty("display","block","important");
        }
      };
      total.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();toggle();});
      total.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();toggle();}});
    }
    if(game.user!.isGM && data.hideDV && data.dv!==undefined)root.querySelector(".pneuma-group-dv")!.textContent="DV "+data.dv+" (hidden from players)";
    for(const row of data.rows??[]) {
      if(!game.user!.isGM && row.user!==game.user!.id)continue;
      const rowId = row.id ?? row.user;
      const attribute = row.id ? "data-group-id" : "data-group-user";
      const slot = root.querySelector<HTMLElement>(`[${attribute}="${CSS.escape(rowId)}"] .pneuma-group-action`)!;
      const hasRetry = retry.has(message.id + ":" + rowId);
      if(row.state==="waiting" || hasRetry){const button=addButton(slot,hasRetry?"Finish roll":"Roll",event=>rollGroup(message,data,rowId,event.shiftKey));button.dataset.chatAction=hasRetry?"retry":"roll";button.dataset.gmOnly=String(game.user!.isGM && row.user!==game.user!.id); }
      else if(row.state==="rolling" && game.user!.isGM){const button=addButton(slot,"Release",()=>send(message.id!,{action:"reset",row:rowId}));button.dataset.gmOnly="true";button.dataset.chatAction="release";}
    }return;
  }
  const controls=root.querySelector<HTMLElement>(".pneuma-manual-controls")!;
  if(data.kind==="damage" && data.damage) {
    const ready=["rolled","applied"].includes(data.damage.status);
    if(ready) void renderDamage(message,exchange(data),html,(action,extra)=>{
      if(action === "damageStatuses") return send(message.id!,{action:"effects",effects:extra?.statusEffects});
      return send(message.id!,{action:"damage",target:extra?.targetUuid,damage:{...extra,action}});
    },{canEditEffects:!!game.user!.isGM || game.user!.id===data.creator}).catch(report);
    if((data.damage.result?.sixes??0)>=2 && !data.injuryBusy)addButton(controls,"Roll critical injury for selected token",()=>send(message.id!,{action:"injury",target:selectedDamageTarget()})).dataset.pneumaControl = "roll-critical-injury";
  } else if(!data.injuryBusy)addButton(controls,"Apply injury to selected token",()=>send(message.id!,{action:"injury",target:selectedDamageTarget()})).dataset.pneumaControl = "apply-injury";
  if(game.user!.isGM && (data.injuryBusy || data.damage && ["review","applying"].includes(data.damage.status))){const button=addButton(controls,"Mark resolved after GM review",()=>send(message.id!,{action:"review"}));button.dataset.gmOnly="true";button.dataset.chatAction="review";}
}
function field(label:string, control:string) {const name=/name="([^"]+)"/.exec(control)?.[1]??'field';return '<div class="form-group"><label for="pneuma-roll-'+name+'">'+label+'</label><div class="form-fields">'+control.replace('name=', 'id="pneuma-roll-'+name+'" name=')+'</div></div>';}
const pair=(content:string)=>'<div class="pneuma-roll-pair">'+content+'</div>';
const check=(name:string,label:string,checked=false)=>'<label class="pneuma-roll-check"><input type="checkbox" name="'+name+'"'+(checked?' checked':'')+'>'+label+'</label>';
function numeric(name:string,value:number,min=-100,max=100) {return '<input name="'+name+'" type="number" value="'+value+'" min="'+min+'" max="'+max+'" step="1" required>';}
async function prompt(title:string,content:string,label:string,run:(form:HTMLFormElement)=>Promise<void>, render?:(form:HTMLFormElement)=>void, width=380, windowClass?:string) {
  await promptCombatDialog({title,content:'<div class="pneuma-manual-form">'+content+'</div>',label,options:{width,classes:['pneuma-roll-dialog',...(windowClass ? [windowClass] : [])]},render:html=>{const form=html.querySelector<HTMLFormElement>(".dialog-form");if(form)render?.(form);},callback:async html=>{const form=html.querySelector<HTMLFormElement>(".dialog-form")!;if(!form.reportValidity())throw Error("Complete the required fields.");await run(form);}});
}
const value=(form:HTMLFormElement,name:string)=>new FormData(form).get(name)?.toString()??"";
async function damagePrompt() {
  const diceOptions='<option value="0">0d6 (effects only)</option>'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'"'+(i===2?' selected':'')+'>'+(i+1)+'d6</option>').join('');
  await prompt("Manual damage roll",field("Label",'<input name="title" value="Manual damage" maxlength="100">')+pair(field("Damage dice",'<select name="dice">'+diceOptions+'</select>')+field("Modifier",numeric("modifier",0)))+field("Location",'<select name="location"><option value="body">Body</option><option value="head">Head (aimed)</option></select>')+'<div class="pneuma-roll-checks">'+check("armor","Interact w/armor",true)+check("halfArmor","Halves Armor SP (round up)")+check("critical","Critical bonus / injuries",true)+'</div>',"Roll",async form=>{
    const mode=rollMode(),dice=manualNumber(value(form,"dice"),"Dice",0,8);
    const title=value(form,"title").trim()||"Manual damage";
    const creator=game.user!.id!,nonce=foundry.utils.randomID();
    if (!dice) {
      await create({kind:"damage",creator,title,rollMode:mode,damage:{status:"rolled",user:creator,nonce,effectsOnly:true}});
      return;
    }
    const modifier=manualNumber(value(form,"modifier"),"Modifier",-100,100);
    const {CPRDamageRoll}=await nativeRolls();
    const roll=CPRDamageRoll.create(title,dice+"d6"+(modifier>=0?"+":"")+modifier,"ranged");
    roll.isAimed=value(form,"location")==="head";roll.location=roll.isAimed?"head":"body";
    const interactArmor=new FormData(form).has("armor"),halfArmor=interactArmor&&new FormData(form).has("halfArmor");
    roll.rollCardExtraArgs={ablationValue:1,ignoreArmorPercent:halfArmor?50:0,ignoreBelowSP:0,ammoVariety:""};
    await rollHidden(roll);if(!new FormData(form).has("critical"))roll.wasCritical=()=>false;
    const html=await nativeCard(roll);
    await create({kind:"damage",creator,title,rollMode:mode,damage:{status:"rolled",user:creator,nonce,result:{html,values:{...damageValues(html),ignorePercent:halfArmor?50:0,interactArmor},sixes:new FormData(form).has("critical")?damageSixes(roll):0}}});
    await showDice(roll,mode);
  },form=>{
    const armor=form.querySelector<HTMLInputElement>('[name="armor"]')!,half=form.querySelector<HTMLInputElement>('[name="halfArmor"]')!;
    const dice=form.querySelector<HTMLSelectElement>('[name="dice"]')!;
    const damageFields=form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[name="modifier"],[name="location"],[name="armor"],[name="critical"]');
    const sync=()=>{
      const effectsOnly=dice.value==="0";
      damageFields.forEach(control=>control.disabled=effectsOnly);
      half.disabled=effectsOnly||!armor.checked;
    };
    dice.addEventListener("change",sync);armor.addEventListener("change",sync);sync();
  });
}
async function basePrompt() {
  const content='<div class="pneuma-manual-form">'+'<div class="pneuma-roll-description-modifier">'+field("Description",'<input name="title" value="Cyberpunk roll" maxlength="100">')
    +field("Modifier",numeric("base",0))+'</div>'
    +'<div class="pneuma-roll-modes"><label class="pneuma-roll-check"><input type="radio" name="diceMode" value="standard" checked>Standard Cyberpunk 1D10</label>'
    +'<p class="pneuma-roll-hint">Natural 10: Critical Success. Natural 1: Critical Failure.</p>'
    +'<label class="pneuma-roll-check"><input type="radio" name="diceMode" value="custom">Custom</label></div>'
    +'<fieldset class="pneuma-custom-roll" disabled><div class="pneuma-custom-dice">'
    +'<label><span>Dice</span>'+numeric("customDice",1,1,20)+'</label><span aria-hidden="true">d</span>'
    +'<label><span>Sides</span>'+numeric("customSides",6,1,100)+'</label></div>'
    +'<p class="pneuma-roll-hint">1–20 dice, 1–100 sides.</p></fieldset></div>';
  await promptCombatDialog({title:"Cyberpunk roll",content,label:"Roll",options:{width:380,classes:["pneuma-roll-dialog"]},render:html=>{
    const fields=html.querySelector<HTMLFormElement>(".dialog-form")!;
    const sync=()=>{fields.querySelector<HTMLFieldSetElement>(".pneuma-custom-roll")!.disabled=value(fields,"diceMode")!=="custom";};
    fields.addEventListener("change",sync);sync();
  },callback:async html=>{
    const fields=html.querySelector<HTMLFormElement>(".dialog-form")!,modifier=manualNumber(value(fields,"base"),"Modifier",-100,100),mode=rollMode();
    const custom=value(fields,"diceMode")==="custom",title=value(fields,"title").trim()||(custom?"Custom Roll":"Cyberpunk roll");
    if(custom){
      const count=manualNumber(value(fields,"customDice"),"Dice",1,20),sides=manualNumber(value(fields,"customSides"),"Sides",1,100);
      const roll=await new Roll(count+"d"+sides+(modifier>=0?"+":"")+modifier).evaluate();
      const message={content:markRollResult('<section class="pneuma-custom-roll-card"><strong>'+esc(title)+'</strong>'+await roll.render()+'</section>',roll),speaker:ChatMessage.getSpeaker()};
      ChatMessage.applyRollMode(message as never,mode as never);await ChatMessage.create(message as never);
      await showDiceAs(roll,mode);
    } else {
      const {CPRRoll}=await nativeRolls(),roll=CPRRoll.create(title,"1d10red");
      roll.addMod([{value:modifier,source:"Modifier"}]);await rollHidden(roll);
      const message={content:await nativeCard(roll),speaker:ChatMessage.getSpeaker()};ChatMessage.applyRollMode(message as never,mode as never);await ChatMessage.create(message as never);await showDice(roll,mode);
    }
  }});
}
/** A roll-under check, deliberately separate from native STAT + d10 skill-style rolls. */
async function statPrompt(selectedStat?:string) {
  const tokens=canvas!.tokens?.controlled ?? [];
  if(tokens.length>1)throw Error("Select only one token for a STAT roll.");
  const actor=tokens.length ? tokens[0]!.actor : game.user?.character;
  if(!actor?.isOwner||["container", "blackIce", "demon"].includes(String(actor.type)))throw Error("Select a token you own or assign your player character first.");
  const stats=["int","ref","dex","tech","cool","will","move","body","luck","emp"];
  const current=(source:Actor,stat:string):number=>{
    const native=source as Actor & {getStat(name:string):number};
    const result=native.getStat(stat);
    if(!Number.isFinite(result))throw Error("This character has no current " + stat.toUpperCase() + " value.");
    return result;
  };
  const options=stats.filter(stat=>foundry.utils.getProperty(actor,"system.stats."+stat+".value")!==undefined)
    .map(stat=>'<option value="'+stat+'">'+stat.toUpperCase()+' ('+current(actor,stat)+')</option>').join('');
  if(!options)throw Error("This character has no available stats.");
  const run=async(stat:string)=>{
    const source=await fromUuid(actor.uuid) as Actor | null;
    if(!source?.isOwner)throw Error("This character is unavailable or no longer owned by you.");
    if(!stats.includes(stat))throw Error("Choose a valid STAT.");
    const target=current(source,stat),mode=rollMode(),{CPRRoll}=await nativeRolls();
    const roll=CPRRoll.create((source.name??"Character")+" — "+stat.toUpperCase()+" roll","1d10");
    roll.calculateCritical=false;roll.wasCritical=()=>false;
    await rollHidden(roll);
    const success=roll.resultTotal<target;
    const result='<p class="pneuma-stat-result" data-stat-outcome="'+(success?'success':'fail')+'">'+stat.toUpperCase()+' '+target+' · Rolled '+roll.resultTotal+' · <strong>'+(success?'Success':'Fail')+'</strong> (roll under)</p>';
    const message={content:'<section class="pneuma-combat-message pneuma-stat-card">'+await nativeCard(roll)+result+'</section>',speaker:ChatMessage.getSpeaker({actor:source})};
    ChatMessage.applyRollMode(message as never,mode as never);await ChatMessage.create(message as never);await showDice(roll,mode);
  };
  if(selectedStat){await run(selectedStat);return;}
  await prompt("STAT roll",'<p class="pneuma-roll-character">'+esc(actor.name)+'</p>'+field("STAT",'<select name="stat">'+options+'</select>')+'<p class="pneuma-roll-hint">Roll below the current STAT. Ties fail. No Critical Success or Critical Failure.</p>',"Roll",async form=>run(value(form,"stat")));
}
async function criticalPrompt() {
  await prompt("Critical injury",field("Location",'<select name="location"><option value="body">Body</option><option value="head">Head</option></select>'),"Roll",async form=>{
    const mode=rollMode(),location=value(form,"location")==="head"?"head":"body";
    await create({kind:"critical",creator:game.user!.id!,title:"Critical injury",rollMode:mode,injury:await rollInjury(location,mode)});
  });
}
function bindGroupShortcuts(form:HTMLFormElement):void {
  const root=form.querySelector<HTMLElement>(".pneuma-group-shortcuts")!;
  const select=form.querySelector<HTMLSelectElement>('[name="skill"]')!;
  const path="flags."+M+".groupSkillShortcuts";
  const slotsCount=4;
  let busy=false;
  const draw=()=>{
    const saved=foundry.utils.getProperty(game.user!,path) as (string|null)[]|undefined;
    root.replaceChildren();
    for(let index=0;index<slotsCount;index++){
      const name=Array.isArray(saved)?saved[index]:undefined;
      const row=document.createElement("div");row.className="pneuma-group-shortcut-row";
      const button=document.createElement("button");button.type="button";
      const icon=document.createElement("i");icon.className=name?"fas fa-star":"fas fa-plus";icon.setAttribute("aria-hidden","true");
      const label=document.createElement("span");label.textContent=name||"Save selected skill";
      button.append(icon,label);button.className="pneuma-group-shortcut";
      button.dataset.empty=String(!name);button.setAttribute("aria-pressed",String(!!name&&select.value===name));
      button.title=name?"Select "+name:"Save the selected skill in slot "+(index+1);
      button.setAttribute("aria-label",button.title);
      button.disabled=name ? !Array.from(select.options).some(option=>option.value===name) : !select.value;
      button.addEventListener("click",()=>{
        if(name){select.value=name;select.dispatchEvent(new Event("change",{bubbles:true}));return;}
        void save(index,select.value);
      });
      row.append(button);
      if(name){const clear=document.createElement("button");clear.type="button";clear.className="pneuma-group-shortcut-clear";
        clear.textContent="×";clear.title="Remove "+name;clear.setAttribute("aria-label",clear.title);
        clear.addEventListener("click",()=>{void save(index,null);});row.append(clear);}
      root.append(row);
    }
  };
  const save=async(index:number,name:string|null)=>{
    if(busy||!game.user!.isGM)return;busy=true;
    try{
      const stored=foundry.utils.getProperty(game.user!,path) as (string|null)[]|undefined;
      const slots=Array.from({length:slotsCount},(_,i)=>Array.isArray(stored)?stored[i]??null:null);
      if(name&&slots.includes(name))throw Error("That skill already has a shortcut.");
      slots[index]=name;await game.user!.update({[path]:slots});draw();
    }catch(error){report(error);}finally{busy=false;}
  };
  select.addEventListener("change",draw);
  draw();
}
function findGroupSkill(actor: Actor, name: string): Item | undefined {
  return actor.items.find(item => String(item.type) === "skill" && item.name?.toLowerCase() === name.toLowerCase());
}
function skillRollNumbers(actor: Actor, name: string, level: number, stat?: string) {
  const mod = Number(Handlebars.helpers.cprGetSkillModInfo!(name, actor, "modTotal", {hash:{}}));
  const base = level + mod + Number(foundry.utils.getProperty(actor, `system.stats.${stat}.value`));
  return {mod, base};
}
async function groupPrompt() {
  if (!game.user!.isGM) throw Error("Only the GM can request a group check.");
  const users = game.users!.filter(user => !user.isGM);
  const isCharacter = (actor: Actor) => ["character", "mook"].includes(String(actor.type));
  const actors = game.actors?.filter(isCharacter) ?? [];
  const scene = canvas!.scene;
  const sceneActors = new Map<string, {actor: Actor; sourceId: string | null}>();
  for (const token of scene?.tokens ?? []) {
    if (token.actor && !foundry.utils.getProperty(token, "flags.pneuma-scenetools.CreatedByVehicleTools"))
      sceneActors.set(token.actor.uuid, {actor: token.actor, sourceId: token.actorId});
  }
  const playerActors = users.flatMap(user => {
    const assigned = user.character;
    const world = assigned ? [assigned, ...actors] : actors;
    const candidates = new Map<string, {actor: Actor; inWorld: boolean; isDefault: boolean}>(world.map(actor => [actor.uuid, {actor, inWorld: true, isDefault: actor === assigned}]));
    for (const [uuid, {actor, sourceId}] of sceneActors) {
      if (candidates.has(uuid)) continue;
      const isDefault = !!assigned && sourceId === assigned.id;
      if (isDefault || isCharacter(actor)) candidates.set(uuid, {actor, inWorld: false, isDefault});
    }
    return [...candidates.values()]
      .filter(({actor}) => actor.testUserPermission(user, "OWNER"))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
      .map(entry => ({...entry, user, onScene: sceneActors.has(entry.actor.uuid)}));
  });
  const byActor = new Map<string, typeof playerActors>();
  const skillNames = new Map<string, string>();
  for (const entry of playerActors) {
    const {actor} = entry;
    const grouped = byActor.get(actor.uuid);
    if (grouped) { grouped.push(entry); continue; }
    if (foundry.utils.getProperty(actor, "flags.pneuma-scenetools.promotedVehicle")
        || foundry.utils.getProperty(actor, "flags.pneuma-scenetools.defaultVehicleTemplate")) continue;
    const skills = actor.items.filter(item => String(item.type) === "skill" && !!item.name);
    if (!skills.length) continue;
    byActor.set(actor.uuid, [entry]);
    for (const skill of skills) skillNames.set(skill.name!.toLowerCase(), skill.name!);
  }
  const roster = [...byActor.values()].map(owners => ({actor: owners[0]!.actor, owners}));
  const recipients = new Map<string, User>();
  const preferredPlayers = new Map<string, string>();
  const skills = [...skillNames.values()].sort((a,b) => a.localeCompare(b));
  const content = '<div class="pneuma-group-options"><div class="pneuma-group-dv-options">'+field("Skill", '<select name="skill">'+
      (skills.map(skill => '<option>'+esc(skill)+'</option>').join("") || '<option value="">No skills available</option>')+'</select>')
    + field("DV", '<input name="dv" type="number" min="0" max="100" step="1" placeholder="No DV">')
    + check("hideDV", "Hide DV from players")+'</div>'
    + '<fieldset class="pneuma-group-favorites"><legend>Favorites</legend><div class="pneuma-group-shortcuts" role="group" aria-label="Common group skills"></div></fieldset></div>'
    + '<div class="pneuma-group-filters">'+check("defaultActors", "Only Default Actor", true)+check("onlinePlayers", "Online Only", true)+check("currentScene", "Only current scene", true)+'</div>'
    + '<section class="pneuma-group-actors" aria-label="Actors"><div class="pneuma-group-list"><table class="pneuma-group-roster"><thead><tr><th scope="col">Player / Actor</th><th scope="col">Online</th><th scope="col">Skill</th><th scope="col">Base</th></tr></thead><tbody>'
    + roster.map(({actor, owners}) => '<tr><td><div class="pneuma-group-participant"><label class="pneuma-group-player"><input name="players" type="checkbox" value="'+esc(actor.uuid)+'"'
      +(owners.some(({user, isDefault}) => user.active && isDefault) ? ' checked' : '')+'><span data-player-actor></span></label>'
      +(owners.length > 1 ? '<select data-group-recipient hidden aria-label="Choose player for '+esc(actor.name)+'"></select>' : '')
      +'</div></td><td data-player-state></td><td data-skill-level></td><td data-skill-base></td></tr>').join("")
    + '</tbody></table><p data-group-empty>No player actors match these filters.</p></div></section>';
  await prompt("Request group check", content, "Request rolls", async form => {
    if (!game.user!.isGM) throw Error("GM only.");
    const ids = new Set(new FormData(form).getAll("players").map(String));
    const chosen = roster.flatMap(({actor}) => {
      const user = recipients.get(actor.uuid);
      return user && ids.has(actor.uuid) ? [{actor, user}] : [];
    });
    if (!chosen.length) throw Error("Select at least one player actor with the requested skill.");
    if (new FormData(form).has("currentScene")) {
      const placed = new Set(Array.from(canvas!.scene?.tokens ?? [], token => token.actor?.uuid));
      if (!scene || scene.id !== canvas!.scene?.id || chosen.some(({actor}) => !placed.has(actor.uuid)))
        throw Error("The scene roster changed. Reopen Group Skill Check and select the actors again.");
    }
    const skill = value(form,"skill");
    const rows = await Promise.all(chosen.map(async ({user, actor}) => {
      const current = await fromUuid(actor.uuid) as Actor | null;
      if (!current?.testUserPermission(user, "OWNER") || !findGroupSkill(current, skill))
        throw Error(user.name+" needs ownership of a character with "+skill+".");
      return {id:user.id + ":" + current.uuid,user:user.id!,actor:current.uuid,actorName:current.name ?? "",state:"waiting" as const};
    }));
    const dv = value(form,"dv");
    await create({kind:"group",creator:game.user!.id!,title:skill,rollMode:"roll",skill,
      ...(dv!=="" ? {dv:manualNumber(dv,"DV",0,100)} : {}),hideDV:new FormData(form).has("hideDV"),rows});
  }, form => {
    const skill = form.querySelector<HTMLSelectElement>('[name="skill"]')!;
    const defaults = form.querySelector<HTMLInputElement>('[name="defaultActors"]')!;
    const online = form.querySelector<HTMLInputElement>('[name="onlinePlayers"]')!;
    const currentScene = form.querySelector<HTMLInputElement>('[name="currentScene"]')!;
    const table = form.querySelector<HTMLTableElement>(".pneuma-group-roster")!;
    const rows = Array.from(table.tBodies[0]!.rows);
    const refresh = () => {
      recipients.clear();
      rows.forEach((row,index) => {
        const {actor, owners} = roster[index]!;
        const eligible = owners.filter(({user, isDefault, inWorld, onScene}) =>
          (!defaults.checked || isDefault) && (!online.checked || user.active) && (currentScene.checked ? onScene : inWorld));
        const chosen = preferredPlayers.get(actor.uuid);
        const owner = eligible.find(entry => entry.user.id === chosen)
          ?? eligible.find(entry => entry.isDefault && entry.user.active) ?? eligible.find(entry => entry.isDefault)
          ?? eligible.find(entry => entry.user.active) ?? eligible[0];
        const user = owner?.user;
        row.hidden = !user;
        if (user) recipients.set(actor.uuid, user);
        const item = user ? findGroupSkill(actor, skill.value) : undefined;
        row.querySelector<HTMLInputElement>('input')!.disabled = !item;
        const picker = row.querySelector<HTMLSelectElement>("[data-group-recipient]");
        const shared = eligible.length > 1;
        if (picker) {
          picker.hidden = !shared;
          if (shared) {
            picker.replaceChildren(...eligible.map(({user: player}) => new Option(player.name ?? "", player.id!)));
            picker.value = user!.id!;
          }
        }
        row.querySelector('[data-player-actor]')!.textContent = shared ? actor.name ?? "" : user ? user.name + " - " + actor.name : "";
        row.querySelector('[data-player-state]')!.textContent = user?.active ? "Online" : "Offline";
        const data = item?.system as {level?: number; stat?: string} | undefined;
        const level = data?.level;
        const base = level === undefined ? undefined : skillRollNumbers(actor, item!.name!, level, data?.stat).base;
        row.querySelector('[data-skill-level]')!.textContent = level === undefined ? "—" : String(level);
        row.querySelector('[data-skill-base]')!.textContent = base !== undefined && Number.isFinite(base) ? String(base) : "—";
      });
      table.hidden = rows.every(row => row.hidden);
      form.querySelector<HTMLElement>('[data-group-empty]')!.hidden = !table.hidden;
    };
    for (const control of [skill, defaults, online, currentScene]) control.addEventListener("change", refresh);
    rows.forEach((row,index) => {
      const picker = row.querySelector<HTMLSelectElement>("[data-group-recipient]");
      picker?.addEventListener("change", () => {
        preferredPlayers.set(roster[index]!.actor.uuid, picker.value);
        refresh();
      });
    });
    bindGroupShortcuts(form);
    refresh();
  }, 520, "pneuma-group-check-dialog");
}
export async function manualEvasion(skipDialog = false): Promise<void> {
  const selected = canvas!.tokens?.controlled ?? [];
  if (selected.length !== 1 || !selected[0]?.actor) throw Error("Select one character token first.");
  const actor = selected[0].actor;
  if (["container", "blackIce", "demon"].includes(String(actor.type))) throw Error("Select a character token first.");
  if (!actor.isOwner) throw Error("You do not control this character.");
  const skill = findNativeItem(actor.items, "Evasion");
  if (!skill) throw Error("This character has no native Evasion skill.");
  const sheet = actor.sheet as ActorSheet & { _onRoll?(event: unknown): Promise<void> };
  if (!sheet?._onRoll) throw Error("The character sheet does not provide CPR's native roll handler.");
  const control = document.createElement("a");
  control.dataset.itemId = skill.id!; control.dataset.rollType = "skill"; control.dataset.rollTitle = skill.name!;
  await sheet._onRoll({ currentTarget: control, target: control, type: "pneuma-manual-evasion",
    ctrlKey: skipDialog, metaKey: false, shiftKey: skipDialog });
}
async function characterRollPrompt(kind: "skill" | "roleAbility") {
  const selected=canvas!.tokens?.controlled??[];
  if(selected.length!==1||!selected[0]?.actor||["container", "blackIce", "demon"].includes(String(selected[0].actor.type)))throw Error("Select one character token first.");
  const actor=selected[0].actor;
  if(!actor.isOwner)throw Error("You do not control this character.");
  type Choice={item:Item;name:string;subtype?:string;hasRoll:boolean;rank:number;stat?:string};
  const favorite = (choice:Choice):RollFavorite => ({kind,name:choice.name,subtype:choice.subtype});
  let choices:Choice[]=[];
  let filter="",selectedStat="";
  const content=()=>{
    choices=actor.items.filter(item=>String(item.type)===(kind==="skill"?"skill":"role")).flatMap<Choice>(item=>{
      const data=item.system as unknown as {level:number;stat:string;rank:number;mainRoleAbility:string;hasRoll:boolean;abilities:{name:string;rank:number;hasRoll:boolean}[]};
      if(kind==="skill")return [{item,name:item.name!,hasRoll:true,rank:data.level,stat:data.stat}];
      return [{item,name:data.mainRoleAbility||item.name!,subtype:"mainRoleAbility",hasRoll:data.hasRoll,rank:data.rank},
        ...(data.abilities??[]).map(ability=>({item,name:ability.name,subtype:"subRoleAbility",hasRoll:ability.hasRoll,rank:ability.rank}))];
    }).sort((a,b)=>a.name.localeCompare(b.name));
    const stats=kind==="skill"?'<div class="pneuma-skill-stat-roll"><label>STAT <select data-stat-choice>'+["int","ref","dex","tech","cool","will","move","body","luck","emp"].filter(stat=>foundry.utils.getProperty(actor,"system.stats."+stat+".value")!==undefined).map(stat=>'<option value="'+stat+'"'+(selectedStat===stat?' selected':'')+'>'+stat.toUpperCase()+' ('+(actor as Actor&{getStat(stat:string):number}).getStat(stat)+')</option>').join('')+'</select></label><button type="button" data-stat-roll>Roll STAT</button><small>Roll under; ties fail.</small></div><label class="pneuma-skill-filter">Filter skills <input type="search" data-skill-filter value="'+esc(filter)+'" placeholder="Type a skill name"></label>':'';
    return stats+'<div class="pneuma-character-roll-list"><table><thead><tr><th class="text-normal text-bold">Favorite</th><th class="text-normal text-bold">'+(kind==="skill"?'Skill':'Role Ability')+'</th><th class="text-normal text-bold">'+(kind==="skill"?'Level':'Rank')+'</th><th class="text-normal text-bold">Mod</th>'+(kind==="skill"?'<th class="text-normal text-bold">Base</th>':'')+'<th class="text-normal text-bold" colspan="2">Actions</th></tr></thead><tbody>'+choices.map((choice,index)=>{
      // Same modifier helper and base formula as CPR's character sheet.
      const {mod,base} = skillRollNumbers(actor, choice.name, choice.rank, choice.stat);
      const starred = rollFavorites().some(f => sameFavorite(f, favorite(choice)));
      const star = choice.hasRoll ? '<button type="button" class="pneuma-roll-favorite" data-choice="'+index+'" data-action="favorite" aria-label="'+(starred?'Remove favorite ':'Favorite ')+esc(choice.name)+'" aria-pressed="'+starred+'" title="'+(starred?'Remove favorite':'Favorite (maximum 3 across skills and role abilities)')+'"><i class="'+(starred?'fas':'far')+' fa-star" aria-hidden="true"></i></button>' : '';
      return '<tr data-skill-name="'+esc(choice.name.toLowerCase())+'"'+(kind==="skill"&&!choice.name.toLowerCase().includes(filter.toLowerCase().trim())?' hidden':'')+'><td>'+star+'</td><td>'+esc(choice.name)+(kind==="roleAbility"?'<small>'+esc(choice.item.name!)+'</small>':'')+'</td><td>'+choice.rank+'</td><td>'+mod+'</td>'+(kind==="skill"?'<td>'+base+'</td>':'')+'<td><button type="button" data-choice="'+index+'" data-action="view" aria-label="View '+esc(choice.name)+'">View</button></td><td><button type="button" data-choice="'+index+'" data-action="roll" aria-label="Roll '+esc(choice.name)+'"'+(choice.hasRoll?'':' disabled title="This ability has no native roll"')+'>Roll</button></td></tr>';
    }).join('')+'</tbody></table></div>';
  };
  const initial=content();
  if(!choices.length)throw Error(kind==="skill"?"This character has no skills.":"This character has no role abilities.");
  const run=async(choice:Choice,action:string,skipDialog=false)=>{
      if(!actor.isOwner)throw Error("You do not control this character.");
      if(!choice||actor.items.get(choice.item.id!)!==choice.item)throw Error("This ability is no longer available.");
      if(action==="favorite"){await toggleRollFavorite(actor,favorite(choice));refreshCombatDialog(dialog, content());return;}
      if(action==="view"){choice.item.sheet?.render(true);return;}
      if(!choice.hasRoll)return;
      // The native sheet owns modifiers, dialogs, LUCK, dice animation and chat publication.
      const sheet=actor.sheet as ActorSheet & {_onRoll?(event:unknown):Promise<void>};
      if(!sheet?._onRoll)throw Error("The character sheet does not provide CPR's native roll handler.");
      const control=document.createElement("a");
      control.dataset.itemId=choice.item.id!;control.dataset.rollType=kind;control.dataset.rollTitle=choice.name;
      if(choice.subtype)control.dataset.rollSubtype=choice.subtype;
      await sheet._onRoll({currentTarget:control,target:control,type:skipDialog?"pneuma-fast":"click",ctrlKey:skipDialog,metaKey:false,shiftKey:skipDialog});
  };
  let busy=false;
  const hooks:[Hooks.HookName,number][]=[];
  const dialog=combatDialog({title:(kind==="skill"?"Skill Roll — ":"Role Ability — ")+actor.name,content:initial,buttons:{},
    render:html=>{
      const root=html;
      root.querySelector<HTMLInputElement>("[data-skill-filter]")?.addEventListener("input",event=>{filter=(event.currentTarget as HTMLInputElement).value;root.querySelectorAll<HTMLTableRowElement>("tr[data-skill-name]").forEach(row=>{row.hidden=!row.dataset.skillName!.includes(filter.toLowerCase().trim());});});
      root.querySelector<HTMLSelectElement>("[data-stat-choice]")?.addEventListener("change",event=>{selectedStat=(event.currentTarget as HTMLSelectElement).value;});
      root.querySelector<HTMLButtonElement>("[data-stat-roll]")?.addEventListener("click",()=>{if(busy)return;busy=true;const stat=root.querySelector<HTMLSelectElement>("[data-stat-choice]")!.value;void statPrompt(stat).catch(report).finally(()=>{busy=false;});});
      root.querySelectorAll<HTMLButtonElement>("button[data-choice]").forEach(button=>button.addEventListener("click",event=>{
        if(busy)return;
        const choice=choices[Number(button.dataset.choice)];if(!choice)return;
        busy=true;
        void run(choice,button.dataset.action!,event.shiftKey).catch(report).finally(()=>{busy=false;});
      }));
    },close:()=>{for(const [event,id] of hooks)Hooks.off(event,id);}
  },{width:kind==="skill"?630:590,classes:["pneuma-roll-dialog"]});
  const refresh=(document:Actor|Item|ActiveEffect)=>{
    if(document!==actor&&document.parent!==actor&&document.parent?.parent!==actor)return;
    refreshCombatDialog(dialog, content());
  };
  for(const event of ["updateActor","createItem","updateItem","deleteItem","createActiveEffect","updateActiveEffect","deleteActiveEffect"] as const)
    hooks.push([event,Hooks.on(event,refresh)]);
  hooks.push(["updateUser",Hooks.on("updateUser",(user:User,changes)=>{if(user.id===game.user?.id&&!netCommandOnly(changes)){refreshCombatDialog(dialog, content());}})]);
  void dialog.render({force:true});
}
let closeRollFlyout: (()=>void) | undefined;
export function openManualRolls(anchor = document.querySelector<HTMLElement>("[data-pneuma-manual-rolls]")): void {
  if(closeRollFlyout){closeRollFlyout();return;}
  if(!anchor)return;
  const panel=document.createElement("div");panel.className="pneuma-roll-flyout";panel.setAttribute("role","menu");panel.setAttribute("aria-label","Cyberpunk Rolls");
  const heading=document.createElement("div");heading.className="pneuma-roll-flyout-title";heading.textContent="Cyberpunk Rolls";heading.setAttribute("aria-hidden","true");panel.append(heading);
  panel.tabIndex=-1;
  const events=new AbortController();
  const close=(focus=false)=>{events.abort();panel.remove();anchor.setAttribute("aria-expanded","false");closeRollFlyout=undefined;if(focus&&anchor.isConnected)anchor.focus();};
  closeRollFlyout=()=>close();anchor.setAttribute("aria-expanded","true");
  const sections:[string,string,string,(event:MouseEvent)=>Promise<void>][][]=[
    [["base","General Roll","fa-dice-d10",basePrompt]],
    [["skill","Skill / STAT Roll","fa-list",()=>characterRollPrompt("skill")],["role","Role Ability","fa-star",()=>characterRollPrompt("roleAbility")],["treatment","Treatment","fa-kit-medical",()=>openTreatment()]],
    [["damage","Damage","fa-burst",damagePrompt],["critical","Critical Injury","fa-heart-crack",criticalPrompt],["evasion","Evasion","fa-person-running",event=>manualEvasion(event.shiftKey)]]];
  if(game.user?.isGM)sections.push([["group","Group Check","fa-users",groupPrompt]]);
  const favorites=rollFavorites();
  if(favorites.length)sections.push(favorites.map((favorite,index)=>["favorite-"+index,favorite.name,"fa-star",async event=>{
    const selected=canvas!.tokens?.controlled??[];
    if(selected.length!==1||!selected[0]?.actor||["container", "blackIce", "demon"].includes(String(selected[0].actor.type)))throw Error("Select one character token first.");
    const actor=selected[0].actor;
    await rollFavorite(actor,favorite,event.shiftKey);
  }]));
  for(const choices of sections){
    const section=document.createElement("div");section.className="pneuma-roll-section";section.setAttribute("role","group");panel.append(section);
    for(const [id,label,icon,run] of choices){
    const button=document.createElement("button");button.type="button";button.dataset.rollChoice=id;button.setAttribute("role","menuitem");
    button.innerHTML='<i class="fas '+icon+'" aria-hidden="true"></i><span>'+label+'</span>'+(id==="group"?'<small>GM</small>':'');
    button.addEventListener("click",event=>{close();void run(event).catch(report);});
    if (id.startsWith("favorite-")) {
      const favorite = favorites[Number(id.slice("favorite-".length))]!;
      const row = document.createElement("div"); row.className = "pneuma-roll-favorite-row";
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "pneuma-roll-favorite-remove";
      remove.dataset.removeFavorite = id; remove.textContent = "×"; remove.title = "Remove favorite: " + favorite.name;
      remove.setAttribute("aria-label", remove.title); remove.setAttribute("role", "menuitem");
      remove.addEventListener("click", () => {
        remove.disabled = true;
        void removeRollFavorite(favorite).then(() => { row.remove(); panel.focus(); }).catch(report).finally(() => { remove.disabled = false; });
      });
      row.append(button, remove); section.append(row);
    } else section.append(button);
    }
  }
  document.body.append(panel);
  const rect=anchor.getBoundingClientRect(),bounds=panel.getBoundingClientRect();
  panel.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-bounds.width-8))+"px";
  panel.style.top=Math.max(8,Math.min(rect.top-bounds.height-6,window.innerHeight-bounds.height-8))+"px";
  panel.focus({preventScroll:true});
  document.addEventListener("pointerdown",event=>{if(!panel.contains(event.target as Node)&&!anchor.contains(event.target as Node))close();},{signal:events.signal});
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"){event.preventDefault();close(true);}
    else if(event.key==="Tab")close();
    else if(["ArrowDown","ArrowUp","Home","End"].includes(event.key)){
      event.preventDefault();const buttons=Array.from(panel.querySelectorAll("button")),index=buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:index<0?(event.key==="ArrowDown"?0:buttons.length-1):(index+(event.key==="ArrowDown"?1:-1)+buttons.length)%buttons.length;buttons[next]?.focus();
    }
  },{signal:events.signal});
  window.addEventListener("resize",()=>close(),{signal:events.signal});
}
function updateRollSparkles(icon: HTMLElement, enabled: boolean): void {
  const existing = icon.querySelector(".pneuma-roll-sparkles");
  if (!enabled) { existing?.remove(); return; }
  if (existing) return;
  const sparkles=document.createElement("span");sparkles.className="pneuma-roll-sparkles";sparkles.setAttribute("aria-hidden","true");
  icon.append(sparkles);
}
export function registerManualRolls(): void {
  game.keybindings!.register(M, "groupSkillCheck", {
    name: "GM Group Skill Check",
    hint: "Open the group skill check dialog to request rolls from player characters.",
    editable: [{key: "KeyZ", modifiers: ["ALT", "SHIFT"]}],
    restricted: true,
    repeat: false,
    onDown: () => {
      if (!game.user?.isGM) return false;
      void groupPrompt().catch(report);
      return true;
    },
  });
  game.settings!.register<boolean, typeof M, "showRollMenuSparkles">(M, "showRollMenuSparkles", {
    name: "Show roll menu sparkles",
    hint: "Show the sparkle effect around the chat roll menu button for your user.",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true,
    onChange: (enabled: boolean) => document.querySelectorAll<HTMLElement>("[data-pneuma-manual-rolls]").forEach(icon => updateRollSparkles(icon, enabled)),
  });
  // Foundry moves this toolbar between the sidebar, popout, and compact chat input.
  Hooks.on("renderChatInput", (_app: unknown, input: {"#chat-controls": HTMLElement}) => {
    const controls = input["#chat-controls"];
    closeRollFlyout?.();
    if (controls.querySelector("[data-pneuma-manual-rolls]")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ui-control icon fa-solid fa-dice-d20";
    button.dataset.pneumaManualRolls = "true";
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Cyberpunk Rolls");
    button.dataset.tooltip = "Cyberpunk Rolls";
    const actions = document.createElement("div");
    actions.className = "pneuma-chat-roll-actions";
    actions.append(button);
    if (game.user?.isGM) {
      const group = document.createElement("button");
      group.type = "button";
      group.className = "ui-control icon fa-solid fa-users";
      group.dataset.pneumaGroupCheck = "true";
      group.setAttribute("aria-label","Group Check");
      group.dataset.tooltip = "Group Check";
      group.addEventListener("click",event=>{
        event.stopPropagation();
        if (game.user?.isGM) void groupPrompt().catch(report);
      });
      actions.append(group);
    }
    controls.prepend(actions);
    updateRollSparkles(button, game.settings!.get(M, "showRollMenuSparkles") as boolean);
    button.addEventListener("click", event => { event.stopPropagation(); openManualRolls(button); });
  });
  Hooks.on("renderChatMessageHTML",(message:ChatMessage,html: HTMLElement)=>{bindManualCard(message,html);});
  Hooks.once("ready",()=>game.socket!.on(channel,(wire:Wire)=>{
    if(wire?.manualType==="request" && game.user!.id===authority()?.id){const next=queue.catch(()=>{}).then(()=>handleManualRequest(wire));queue=next;void next.then(()=>game.socket!.emit(channel,{...wire,manualType:"reply",gm:game.user!.id}),error=>game.socket!.emit(channel,{...wire,manualType:"reply",gm:game.user!.id,error:(error as Error).message}));}
    else if(wire?.manualType==="reply")requests.reply({...wire,gm:wire.gm??""},undefined);
  }));
}

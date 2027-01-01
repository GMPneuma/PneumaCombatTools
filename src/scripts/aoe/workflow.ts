import {eligibleSmartShot, rollSmartShot, smartChoice, smartRule, smartShot} from "../smart-ammo.js";
import {areaEvasionOffer, areaRound, recordAreaEvasion} from "./evasion.js";
import type {EvasionOffer} from "../evasion-rules.js";
import {consumeHazardAttack, markControlledHazardAttack} from "../hazard-attacks.js";
import {findNativeItem} from "../native-lookup.js";
import {attackTitle,attackHeading} from "../attack-title.js";
import {inlineRoll} from "../inline-roll.js";
import { primaryGM as gm, escapeHTML as esc } from "../shared.js";
import { PendingCardRefresh } from "../pending-card-refresh.js";
import {tokenEncounter,encounterRef,encounterEpoch,resolveEncounter,type EncounterRef} from "../encounter.js";
import {suppressionExpiry} from "../suppression.js";
import {attackCrossesSmoke} from "./smoke-obscuration.js";
import {damageCardOptions} from "../half-armor.js";
import {automaticNPCEvasion} from "../evasion-settings.js";
import {evasionBlocked} from "../injury-rules.js";
import {criticalInjuryRow, injuryResult, hasCriticalInjury} from "../critical-injury.js";
import {ammoProfile,instantId} from "../instant-catalog.js";
import {inherentDamageStatuses,renderDamageStatusPicker} from "../damage-status.js";
import {newInstant,instantContent,instantDone,handleInstant,bindInstantControls,arrangeAreaEffectControls,type InstantState,type InstantRequest} from "../instant-effects.js";
import {createSmoke,registerSmoke} from "./smoke.js";
import {clearAreaMarkers} from "./marker-cleanup.js";
import {scatterImpact} from "./scatter.js";
import {registerFootprintControl} from "./footprint-control.js";
import {isAccessPoint} from "./access-points.js";
import {masterStatuses} from "../status-catalog.js";
import {moveEvader,registerAreaMovement} from "./movement.js";
import { MODULE, areaSettings, registerAreaSettings, type AreaSettings } from "./settings.js";
import { isMolotov, areaKind, confirmAreaRoll, type AreaKind, type AreaWeapon } from "./weapon.js";
import { polygon, winsAreaDefense, type Area, type Point } from "./geometry.js";
import { placeArea, clippedPoints, areaGridPositions, templateData, areaCoverage, areaCells, coveredTokenDocuments } from "./placement.js";
import {publicAreaState as flag, fullAreaState, privateAreaRecord, detailFor, gmOnlyOriginal, gmRecipients, hiddenNow, writeAreaViews, writePublicView} from "./audience.js";
import {movePrivateAttachments} from "./private-attachments.js";
import { requireCombatSocket } from "../socket-health.js";
import {GMRequests} from "../gm-request.js";
import { applyEvasionModifier, evasionDialog, smokeAttackDialog, diceJSON, showSavedDice, messageDiceAudience, nativeCard, rollHidden, spendBonusLuck, type RollItem, type DiceAudience } from "../native-combat.js";
import { thrownRollItem, improvisedSource } from "../thrown-weapons.js";
import { getTable } from "../dv-hover.js";
import { tableResultDV } from "../dv-data.js";
import {refreshChatMessage,  bindCardAction, resolutionSection, rollOutcomeClass, canRenderCombatCard } from "../card-structure.js";
import {renderDamageEditor} from "../damage-editor.js";
import { canResetDamage, rollDamage, damageContent, handleDamage, damageEffectsLocked, applyFromCard, type DamageState, type DamageRequest } from "../damage-flow.js";
import {evasionWork, defenderKey} from "../combat-resolution.js";
import type { Exchange } from "../combat-resolution.js";
import { grappleWeaponBlocked } from "../grapple/state.js";
import { checkedLuck } from "../evasion-rules.js";
import { deviceOperatorLine, getDeviceAttack } from "../device-attack.js";

interface TargetRow {
  gmOnly?:boolean;
  instant?:InstantState; uuid:string; actor:string; name:string; img:string; eligible:boolean;
  state:"waiting"|"rolling"|"hit"|"miss"|"other"; total?:number; html?:string;
  claim?:{nonce:string;user:string;expires:number;offer?:EvasionOffer;round?:string}; coverProneId?:string; damage?:DamageState; moved?:boolean; coverUp?:boolean; moveCost?:number;
  responseReceipt?:{nonce:string;user:string};
}
export interface AreaAttack {
  gmDetailId?:string; gmRevision?:string; needsTargetCheck?:boolean; coverageCells?:number[][]; waitingForResponses?:boolean;
  effectsLocked?:boolean; ammoType?:string; smokeId?:string; scene:string; kind:AreaKind; area:Area; intended:Point; settings:AreaSettings; templateId?:string; aimTemplateId?:string;
  phase:"scatter"|"responses"; exchange:Exchange; rows:TargetRow[]; special:boolean; areaHidden?:boolean; resolutionComplete?:boolean; effectsResolved?:boolean; attackDiceRevealed?:boolean;
}
interface Request {
  aoeType:"request"; id:string; user:string; message:string; action:string; target?:string;
  instantRequest?:InstantRequest; nonce?:string; bonus?:number; total?:number; html?:string; area?:Area; damageRequest?:DamageRequest; hidden?:boolean; point?:Point;
}
interface Reply {aoeType:"reply";id:string;user:string;gm:string;error?:string}
const owns=(actor:Actor,user:User=game.user!)=>user.isGM||actor.testUserPermission(user,"OWNER");

const errors=(e:unknown)=>{console.error(MODULE,e);ui.notifications!.error((e as Error).message);};
async function actorAt(uuid:string) {const doc=await fromUuid(uuid) as TokenDocument|null;if(!doc?.actor)throw Error("Area attack token is unavailable.");return doc.actor;}
export function pixelsPerUnit() {
  const size=Number(canvas!.scene?.grid.size), distance=Number(canvas!.scene?.grid.distance);
  if(!(size>0&&distance>0))throw Error("Set a valid scene grid scale before using area attacks.");
  const units=String(canvas!.scene?.grid.units??"").trim().toLowerCase();
  const factor=["ft","feet","foot"].includes(units)?0.3048:1;
  return size/(distance*factor);
}
export function makeArea(kind:AreaKind, source:Token, point:Point, s:AreaSettings):Area {
  const scale=pixelsPerUnit(),direction=Math.atan2(point.y-source.center.y,point.x-source.center.x);
  const shape=kind==="shell"?s.shellShape:kind==="explosive"?s.blastShape:s.suppressionShape;
  if(kind==="explosive")return {shape:s.blastShape,origin:canvas!.grid!.getCenterPoint(point),direction:0,length:(s.blastShape==="circle"?s.blastRadius:s.blastSize)*scale,width:s.blastSize*scale};
  if(shape==="raw")return {shape:"circle",origin:source.center,direction:0,length:s.suppressionRange*scale,width:0};
  const size=(kind==="shell"?s.shellSize:s.suppressionSize)*scale;
  let origin:Point=source.center;
  if(kind==="shell") {
    const offset=Math.max(source.w,source.h)/2;
    origin={x:origin.x+Math.cos(direction)*offset,y:origin.y+Math.sin(direction)*offset};
  }
  if(shape==="square")return {shape:"square",origin:{x:origin.x+Math.cos(direction)*size/2,y:origin.y+Math.sin(direction)*size/2},
    wallOrigin:origin,direction,length:size,width:size};
  let length=(kind==="shell"?s.shellRange:s.suppressionRange)*scale;
  if(kind==="suppression"&&shape!=="cone")length=s.corridorMax>0?s.corridorMax*scale:Math.hypot(canvas!.dimensions!.width,canvas!.dimensions!.height);
  return {shape:shape==="cone"?"cone":"ray",origin,direction,length,
    width:(kind==="shell"?s.shellWidth:s.suppressionWidth)*Number(canvas!.scene!.grid.size),
    angle:kind==="shell"?s.shellAngle:s.suppressionAngle};
}
function areaResponse(data:AreaAttack, actor:Actor):Pick<TargetRow,"eligible"|"state"> {
  const eligible=data.kind==="suppression"||areaEvasionOffer(actor,data.settings,resolveEncounter(data.exchange)).allowed;
  if(data.kind==="shell" && data.exchange.total<=13)return {eligible,state:"miss"};
  const skip=data.kind!=="suppression" && !data.settings.coverUp && !eligible && game.settings?.get(MODULE,"skipIneligibleEvasion")===true;
  return {eligible,state:skip?"hit":"waiting"};
}
function targetRow(data:AreaAttack,token:TokenDocument):TargetRow {
  const actor=token.actor!, name=token.name??"";
  return {
    ...(token.hidden?{gmOnly:true}:{}),
    ...(instantId(data.ammoType)&&data.ammoType!=="incendiary"?{instant:newInstant(data.ammoType,actor.uuid,name,rowEncounter(data,token.uuid))}:{}),
    uuid:token.uuid,actor:actor.uuid,name,img:token.texture.src??"",...areaResponse(data,actor),
  };
}
function validTarget(data:AreaAttack,token:TokenDocument):boolean {
  return !!token.actor && !isAccessPoint(token) && !["container","blackIce","demon"].includes(String(token.actor.type))
    && (data.kind==="explosive"||token.uuid!==data.exchange.attacker);
}
function targets(data:AreaAttack,visibleOnly=false):TargetRow[] {
  if(canvas!.scene?.id!==data.scene)throw Error("Open the original scene to collect area targets.");
  if(data.ammoType==="smoke")return [];
  const covered=areaCoverage(data.area);
  return (canvas!.tokens?.placeables??[]).filter(t=>(!visibleOnly||!t.document.hidden) && validTarget(data,t.document)
    && covered({x:t.x,y:t.y,width:t.w,height:t.h})).map(t=>targetRow(data,t.document));
}
function rowEncounter(data:AreaAttack,_uuid:string):EncounterRef {
  return encounterRef(resolveEncounter(data.exchange),data.scene,[...(data.exchange.combatTokens ?? [data.exchange.attacker])]);
}
const btn=(action:string,icon:string,title:string,target="",label="")=>`<button type="button" data-aoe-action="${action}" data-aoe-target="${esc(target)}" title="${esc(title)}" aria-label="${esc(title)}"><i class="fas ${icon}" aria-hidden="true"></i>${label?" "+esc(label):""}</button>`;
function scatterControls():string {
  return '<div class="pneuma-aoe-reposition"><strong>Missed</strong></div>'
    +btn("scatter","fa-crosshairs","GM place new","","GM place new")
    +btn("scatterAny","fa-dice","Random square in the original blast footprint","","True random")
    +btn("scatterRandom","fa-dice","Scatter 1 square on a miss by 3 or less, otherwise 2 squares","","Near/far scatter");
}
const awaitingResponses=(data:AreaAttack)=>data.phase==="scatter"||data.needsTargetCheck||data.waitingForResponses||data.rows.some(r=>["waiting","rolling"].includes(r.state));
function canResetResponse(data:AreaAttack,row:TargetRow):boolean {
  return row.state!=="waiting" && !row.damage && !row.moved && !data.effectsResolved
    && (!row.instant || ["pending","failed","resisted","skipped"].includes(row.instant.state) && row.instant.damage===undefined);
}
export function areaContent(data:AreaAttack,privateView=false):string {
  const waiting=awaitingResponses(data),profile=ammoProfile(data.ammoType);
  let attackHTML="";
  if(!waiting){
    const native=new DOMParser().parseFromString(data.exchange.html,"text/html");
    native.querySelectorAll('[data-action="rollDamage"]').forEach(button=>button.remove());
    attackHTML=native.body.innerHTML;
  }
  const attack=waiting?"<p>Attack rolled — awaiting responses.</p>":`<div class="pneuma-aoe-attack">${attackHTML}</div>`;
  const rows=data.rows.map(r=>`<div role="listitem" class="pneuma-aoe-target" data-aoe-row="${esc(r.uuid)}" data-state="${r.state}" style="--pneuma-ammo-color:${profile?.color??"#d44a40"}">
    <img src="${esc(r.img)}" alt="" width="24" height="24"><span class="pneuma-aoe-name">${esc(r.name)}</span><div class="pneuma-aoe-response">
    ${inlineRoll(r.total,r.html?`<div class="pneuma-aoe-defense ${rollOutcomeClass(r.state==="miss")}">${r.html}</div>`:undefined,data.kind==="suppression"?"Concentration":"Evasion")}
    ${r.state==="waiting" ? (data.kind==="suppression"?btn("roll","fa-brain","Concentration",r.uuid):btn("roll","fa-person-running","Evade",r.uuid))
      +(data.settings.coverUp&&data.kind!=="suppression"?btn("other","fa-shield","Cover Up instead of Evasion: no roll; Prone, double SP and ablation",r.uuid):"")+(data.kind==="suppression"?"":btn("decline","fa-xmark","Don't Evade",r.uuid))
      : esc(r.state==="hit"?(data.kind==="suppression"||r.coverUp?"":"Hit"):r.state==="miss"?"Avoided":r.state==="rolling"?"Rolling…":"")}
    ${r.state==="waiting"&&!r.damage?btn("exclude","fa-user-slash","GM: exclude target (cover / not on foot)",r.uuid):""}

    ${r.state==="other"?btn("hit","fa-check","GM: affected",r.uuid)+btn("miss","fa-xmark","GM: unaffected",r.uuid):""}
    ${r.state==="rolling"||r.responseReceipt?btn("retryResponse","fa-rotate-right","Retry saved response",r.uuid):""}
    ${r.state!=="waiting"?btn("reset","fa-rotate-left","Reset Player Action",r.uuid):""}
    ${r.state==="miss"&&data.kind!=="suppression"&&r.total!==undefined&&!r.moved?btn("move","fa-person-walking","Move outside AoE",r.uuid):""}

    ${r.moved&&r.moveCost?`<span>Move: ${r.moveCost.toFixed(1)}m</span>`:""}</div>
    ${r.state==="hit"&&(r.coverUp||data.kind==="suppression")||r.state==="other"?`<span class="pneuma-aoe-response-description">${r.state==="other"?"Cover Up — GM review":data.kind==="suppression"?"Suppressed: Move to cover; Run if needed":"Cover Up · Prone · SP ×2 / ablation ×2"}</span>`:""}</div>

    `).join("");
  const applications=data.rows.filter(r=>r.state==="hit" && (data.exchange.damage?.result || r.damage?.applications?.length || r.instant || data.ammoType==="incendiary")).map(r=>`<div class="pneuma-aoe-resolution-target" data-aoe-row="${esc(r.uuid)}" data-aoe-actor="${esc(r.actor)}">
    <img src="${esc(r.img)}" alt="" width="24" height="24"><span class="pneuma-aoe-name" title="${esc(r.name)}">${esc(r.name)}</span><div class="pneuma-aoe-target-damage">
    ${data.exchange.damage?.result && !(r.damage?.recordedApplied&&r.damage.applications?.length) ? btn("apply","fa-bolt",r.damage?.recordedApplied?"Damage applied":"Apply damage (Shift: options)",r.uuid,r.damage?.recordedApplied?"Applied":"Apply Damage"):""}
    ${r.damage&&["review","applying"].includes(r.damage.status)?btn("damageResolved","fa-check-double","GM: mark resolved after checking damage",r.uuid):""}
    <div class="pneuma-damage-applications">${(r.damage?.applications??[]).join("")}</div></div><div class="pneuma-aoe-target-effects">
    ${r.instant?instantContent(r.instant,r.uuid,true):data.ammoType==="incendiary"?instantContent({...newInstant("incendiary",r.actor,r.name),state:"pending"},r.uuid,true):""}</div><div class="pneuma-aoe-target-gm"></div></div>`).join("");
  return `<section class="rollcard pneuma-aoe-card" data-state="${data.phase==="scatter"?"scatter":waiting?"waiting":"resolved"}"><div class="rollcard-top"><div class="cpr-block">${attackHeading(data.exchange.title)}</div></div>
    ${deviceOperatorLine(data.exchange.operatorName)}
    ${privateView?"<p><strong>GM only · Hidden targets</strong></p>":""}
    ${resolutionSection("attack",attack)}
    ${resolutionSection("result",data.phase==="scatter"?scatterControls(): `<div role="list" class="pneuma-aoe-targets">${rows||"<p>No visible targets in the area.</p>"}</div>`)}
    <div class="pneuma-aoe-actions">${btn("show",data.areaHidden?"fa-eye":"fa-eye-slash",data.areaHidden?"Show attack area":"Hide attack area")}${data.phase==="responses"?btn("add","fa-user-plus","GM: add selected token (manual coverage override)"):""}
    ${data.kind!=="suppression"&&data.phase!=="scatter"&&!data.special&&!data.exchange.damage?btn("damage","fa-droplet","Roll shared damage (click to roll immediately; Shift-click to modify)"):""}
    ${data.exchange.damage?.status==="rolling"?btn("damageReset","fa-unlock","GM: release unfinished damage roll"):""}</div>

    ${data.kind==="explosive"?"<p>GM resolves all aspects of cover and terrain.</p>":""}
    ${data.exchange.damage?damageContent(data.exchange,"roll"):""}
    ${applications?resolutionSection(data.exchange.damage?.result?"damage-apply":"effects",`<div class="pneuma-aoe-applications">${applications}</div>`):""}
    ${data.special&&!profile || data.ammoType==="smoke" ? resolutionSection("effects", ""
      +(data.special&&!profile&&!data.effectsResolved?btn("effectsResolved","fa-check-double","GM: mark manual effects resolved"):"")
      +(data.special&&!profile?"<p>Special ammunition: resolve its effects manually. Grenade-specific effects are not automated yet.</p>":"")
      +(data.ammoType==="smoke"?"<p>Smoke: 1 minute.</p>"+(data.smokeId?btn("removeSmoke","fa-cloud","GM: remove smoke"):""):"")) : ""}</section>`;
}
function rowExchange(data:AreaAttack,row:TargetRow):Exchange {
  return {...data.exchange,areaTarget:true,coverUp:!!row.coverUp,defender:row.uuid,defenderActor:row.actor,defenderName:row.name,hit:row.state==="hit",
    damage:row.damage??(data.exchange.damage?.result?{...data.exchange.damage,status:"rolled",applications:[],recordedApplied:false}:undefined)};
}
export function areaEffectsLocked(data:AreaAttack):boolean {
  return !!data.effectsLocked || damageEffectsLocked(data.exchange.damage) || data.rows.some(r=>damageEffectsLocked(r.damage) || !!r.instant && (r.instant.total!==undefined || ["rolling","applying","applied","resisted","skipped","review"].includes(r.instant.state)));
}
function complete(data:AreaAttack):boolean {
  if(data.phase!=="responses"||data.rows.some(r=>["waiting","rolling","other"].includes(r.state)))return false;
  if(data.exchange.damage?.status==="rolling")return false;
  return data.rows.every(r=>r.state==="miss"
    ? data.kind==="suppression"||r.total===undefined||!!r.moved
    : data.kind==="suppression"||(data.ammoType==="smoke"?!!data.smokeId:r.instant?(instantDone(r.instant)&& (data.ammoType!=="incendiary"||!!r.damage?.recordedApplied)):data.special?!!data.effectsResolved:r.damage?.status==="applied"&&!!r.damage.recordedApplied));
}
async function save(message:ChatMessage,data:AreaAttack) {
  if(data.ammoType==="smoke"&&data.phase==="responses"&&!data.smokeId) {
    const scene=game.scenes!.get(data.scene) as Scene|undefined;if(!scene)throw Error("Smoke scene unavailable.");
    data.smokeId=await createSmoke(scene,data.area,message.id!,resolveEncounter(data.exchange)??null);
  }
  const reveal=flag(message)?.attackDiceRevealed===false&&!awaitingResponses(data);
  if(reveal)data.attackDiceRevealed=true;
  const resolved=complete(data);
  const justResolved=resolved&&!data.resolutionComplete;
  if(justResolved){
    data.areaHidden=true;
    if(data.kind!=="shell")await syncTemplate(message,data);
  }
  data.resolutionComplete=resolved;
  globalThis.pneumaPerformance?.write(data,message,'aoe');
  await writeAreaViews(message,data,areaContent);
  // Remove only this attack's shell after the final receipt is durable.
  // The GM can still recreate its footprint with Show Area.
  if(justResolved && data.kind==="shell" && data.templateId){
    const scene=game.scenes?.get(data.scene);
    const template=scene?.templates.get(data.templateId);
    if(scene && template && foundry.utils.getProperty(template,"flags."+MODULE+".areaMessage")===message.id)
      await scene.deleteEmbeddedDocuments("MeasuredTemplate",[data.templateId]).catch(errors);
  }
  // Persist first: later saves and chat rerenders must never repeat the animation.
  if(reveal)void revealAttackDice(data,message).catch(error=>console.warn(MODULE,"Area attack dice display failed",error));
}
async function revealAttackDice(data:AreaAttack,message:ChatMessage):Promise<void> {
  await showSavedDice(data.exchange.dice,data.exchange.rollMode,data.exchange.roller,messageDiceAudience(message));
  await message.update({[`flags.${MODULE}.rollsRevealed`]:true} as Parameters<typeof message.update>[0]);
}
const requests=new GMRequests();

// A GM's self roll is adjudicated locally even when a different GM is elected for public actions.
function areaAuthority(message?:ChatMessage) {
  const author=message?.author;
  if(author?.isGM && message?.whisper?.length===1 && message.whisper[0]===author.id)return author;
  return gm();
}

// Only the elected GM adds concealed recipients. The attacker's coverage cells are
// sufficient to do this even when the GM has another scene open.
async function prepareAreaState(message:ChatMessage,persist=true) {
  const data=foundry.utils.deepClone(fullAreaState(message)!);
  delete data.waitingForResponses;
  const publicState=flag(message)!;
  if(data.gmRevision && data.gmRevision!==publicState.gmRevision){
    const reveal=data.attackDiceRevealed && publicState.attackDiceRevealed===false;
    await movePrivateAttachments(message,detailFor(message)!,data.rows.filter(row=>row.gmOnly));
    await writePublicView(message,data,areaContent);
    if(reveal)void revealAttackDice(data,message).catch(errors);
  }
  const permitted=gmRecipients(message).length>0;
  let changed=false;
  if(data.needsTargetCheck) {
    if(permitted && data.phase==="responses" && data.ammoType!=="smoke"){
      const scene=game.scenes?.get(data.scene);
      const hidden=canvas?.scene?.id===data.scene ? targets(data).filter(row=>row.gmOnly)
        : scene && data.coverageCells ? coveredTokenDocuments(scene,data.coverageCells)
          .filter(token=>token.hidden && validTarget(data,token)).map(token=>targetRow(data,token)) : [];
      const existing=new Set(data.rows.map(row=>row.uuid));
      data.rows.push(...hidden.filter(row=>!existing.has(row.uuid)));
    }
    data.needsTargetCheck=false;
    delete data.coverageCells;
    changed=true;
  }
  for(const row of data.rows) if(!row.gmOnly && hiddenNow(data.scene,row.uuid)){row.gmOnly=true;changed=true;}
  if(!permitted) data.rows=data.rows.filter(row=>!row.gmOnly);
  if(changed && persist) await writeAreaViews(message,data,areaContent);
  return data;
}

export async function handleAreaRequest(req:Request) {
  globalThis.pneumaPerformance?.handlerStart('aoeType',req.id,req.user);
  if(!game.user?.isGM)throw Error("An active GM is required.");
  const clicked=game.messages!.get(req.message), user=game.users!.get(req.user) as User|undefined;
  const privateRecord=clicked&&privateAreaRecord(clicked);
  const message=privateRecord?game.messages!.get(privateRecord.source):clicked;
  if(message && game.user.id!==areaAuthority(message)?.id)throw Error("An active GM is required.");
  const saved=message&&flag(message);
  if(!message||!saved||!user)throw Error("Area attack is unavailable.");
  if(privateRecord && (!user.isGM || detailFor(message)?.id!==clicked?.id))throw Error("Area attack is unavailable.");
  if(!user.isGM && ((message.whisper?.length && !message.whisper.includes(user.id!) && message.author?.id!==user.id) || message.blind))throw Error("Area attack is unavailable.");
  const data=await prepareAreaState(message);
  globalThis.pneumaPerformance?.bindWrite(data,req.id);
  resolveEncounter(data.exchange);

  const row=data.rows.find(r=>r.uuid===req.target);
  if(row?.gmOnly && (!user.isGM || !gmRecipients(message).includes(user.id!)))throw Error("Area target is unavailable.");
  const rowSource=row?.gmOnly && !gmOnlyOriginal(message)?detailFor(message):message;
  if(row?.gmOnly && !rowSource)throw Error("The GM's concealed target record is unavailable.");
  if(req.action==="instant") {
    if(!row?.instant||row.state!=="hit"||!req.instantRequest||data.phase!=="responses")throw Error("Instant effect unavailable.");
    row.instant.encounter=rowEncounter(data,row.uuid);
    row.instant.targetToken=row.uuid;
    row.instant.sourceMessage=rowSource!.id!;
    await handleInstant(row.instant,req.instantRequest,user,()=>{data.effectsLocked=true;return save(message,data);},data.exchange.rollMode,messageDiceAudience(rowSource!),rowSource);return;
  }
  if(req.action==="removeSmoke") {
    if(!user.isGM||data.ammoType!=="smoke")throw Error("GM only.");
    const scene=game.scenes!.get(data.scene) as Scene|undefined;
    const template=data.smokeId?scene?.templates.get(data.smokeId):undefined;
    if(!template)throw Error("Smoke has expired or was deleted.");
    if(typeof req.hidden!=="boolean")throw Error("Choose whether to remove or restore smoke.");
    await template.update({hidden:req.hidden});return;
  }
  if(req.action==="show") {
    if(!user.isGM)throw Error("Only the GM can show or hide the attack area.");
    if(typeof req.hidden!=="boolean")throw Error("Choose whether to show or hide the area.");
    data.areaHidden=req.hidden;
    // A deliberate reveal of a completed card must survive later saves.
    data.resolutionComplete=complete(data);
    await syncTemplate(message,data);await save(message,data);return;
  }
  if(req.action==="effectsResolved") {
    if(!user.isGM||!data.special||data.phase!=="responses"||data.rows.some(r=>["waiting","rolling","other"].includes(r.state)))throw Error("GM: resolve all responses first.");
    data.effectsResolved=true;await save(message,data);return;
  }
  if(req.action==="add") {
    if(!user.isGM||!req.target||data.phase==="scatter")throw Error("GM only.");
    const token=await fromUuid(req.target) as TokenDocument|null;
    if(!token?.actor||token.parent?.id!==data.scene)throw Error("Select a token in the attack scene.");
    if(isAccessPoint(token))throw Error("Access points cannot be area attack targets.");
    if(row)return;
    data.effectsResolved=false;
    if(token.hidden && !gmRecipients(message).length)throw Error("This roll has no GM recipient for concealed targets.");
    data.rows.push(targetRow(data,token));
    await save(message,data);return;
  }
  if(req.action==="scatter" || req.action==="scatterRandom" || req.action==="scatterAny"){
    if(!user.isGM || data.phase!=="scatter" || canvas!.scene?.id!==data.scene)throw Error("Only the GM can place a missed blast in its original scene.");
    let p:Point;
    if(req.action!=="scatter"){
      if(canvas!.grid!.type===CONST.GRID_TYPES.GRIDLESS)throw Error("Use GM place new on a gridless scene.");
      const impact=scatterImpact(data.area,req.action==="scatterAny"?"random":"margin",data.exchange.dv!-data.exchange.total);
      if(!impact)throw Error("No eligible landing square. Use GM place new.");
      p=impact;
    }else{
      if(!req.area)throw Error("Choose a new landing point.");
      p=req.area.origin;
      const half=data.settings.blastSize*pixelsPerUnit()/2;
      if(Math.abs(p.x-data.intended.x)>half||Math.abs(p.y-data.intended.y)>half)throw Error("Landing point must be inside the intended blast square.");
    }
    data.area={...data.area,origin:p,wallOrigin:p};data.phase="responses";data.rows=targets(data,!gmRecipients(message).length);await syncTemplate(message,data);await save(message,data);return;
  }
  if(req.action==="damage"){
    if(!req.damageRequest||data.kind==="suppression"||data.special||data.phase==="scatter")throw Error("Damage is unavailable.");
    if(req.target) {
      if(!row||row.state!=="hit"||!["damageApply","damageResolved","damageInjury","damageInjuryReroll"].includes(req.damageRequest.action))throw Error("Select an affected target.");
      if(req.damageRequest.targetUuid && req.damageRequest.targetUuid!==row.uuid)throw Error("Damage target changed.");
      const exchange=rowExchange(data,row);
      await handleDamage(req.damageRequest,user,exchange,async()=>{row.damage=exchange.damage;if(damageEffectsLocked(row.damage))data.effectsLocked=true;
        if(data.ammoType==="incendiary"&&row.damage?.recordedApplied&&!row.instant) {
          row.instant=newInstant("incendiary",row.actor,row.name,rowEncounter(data,row.uuid));
          if(!row.damage.penetrated){row.instant.state="skipped";row.instant.summary="No penetrating damage";}
        }
        await save(message,data);},rowSource);
    } else {
      if(!["damageClaim","damageRelease","damageCommit","damageArmor","damageBonus","damageReset","damageStatuses"].includes(req.damageRequest.action))throw Error("Invalid shared damage action.");
      if(["damageReset","damageArmor","damageBonus"].includes(req.damageRequest.action) && areaEffectsLocked(data))throw Error("A target has already started damage or effect resolution.");
      if(req.damageRequest.action==="damageStatuses"&&areaEffectsLocked(data))throw Error("Effect selection is locked because target resolution has started.");
      await handleDamage(req.damageRequest,user,data.exchange,()=>save(message,data),message);
    }
    return;
  }
  if(!row||data.phase!=="responses"||!owns(await actorAt(row.uuid),user))throw Error("Only this target's owner or GM can respond.");
  if(data.kind!=="suppression"&&["claim","commit","move"].includes(req.action)){
    const blocked=evasionBlocked(await actorAt(row.uuid));if(blocked)throw Error(blocked);
    row.eligible=areaEvasionOffer(await actorAt(row.uuid),data.settings,resolveEncounter(data.exchange)).allowed;
  }
  if(req.action==="move") {
    if(row.state!=="miss"||row.total===undefined||data.kind==="suppression")throw Error("Target did not evade.");
    if(row.moved)return;
    if(canvas!.scene?.id!==data.scene||!req.point||![req.point.x,req.point.y].every(Number.isFinite))throw Error("Open the attack scene and select a destination.");
    const token=canvas!.tokens!.placeables.find(t=>t.document.uuid===row.uuid);if(!token)throw Error("Target unavailable.");
    const point=canvas!.grid!.getCenterPoint(req.point);
    if(areaCoverage(data.area)({x:point.x-token.w/2,y:point.y-token.h/2,width:token.w,height:token.h}))throw Error("Move completely outside the affected area.");
    if(token.checkCollision(point,{origin:token.center,type:"move",mode:"any"}))throw Error("That move crosses a blocking wall.");
    row.moveCost=await moveEvader(token,point,!!data.settings.evadeMove,!!data.settings.evadeBorrow,message.id!+":"+row.uuid,rowEncounter(data,row.uuid));
    row.moved=true;await save(message,data);return;
  }
  if(req.action==="forcehit"){if(!user.isGM||row.state!=="miss"||row.damage||row.instant&&row.instant.state!=="pending")throw Error("GM only.");row.state="hit";data.effectsResolved=false;
  } else if(req.action==="exclude") { if(!user.isGM||!["waiting","hit"].includes(row.state)||row.damage||row.instant&&!["pending","failed"].includes(row.instant.state))throw Error("GM only; damage or effect already started.");row.state="miss";
  } else if(req.action==="reset"){
    if(!user.isGM)throw Error("GM only.");
    if(!canResetResponse(data,row))throw Error("Cannot reset after movement, damage or effect application has started.");
    if(row.coverProneId) {
      const actor=await actorAt(row.uuid);
      const effect=Array.from(actor.effects).find(e=>e.id===row.coverProneId && foundry.utils.getProperty(e,`flags.${MODULE}.coverSource`)===message.id+":"+row.uuid);
      if(effect)await actor.deleteEmbeddedDocuments("ActiveEffect",[effect.id!]);
    }
    row.state="waiting";
    delete row.claim;delete row.responseReceipt;delete row.total;delete row.html;delete row.coverUp;delete row.coverProneId;delete row.moveCost;
    if(row.instant)row.instant=newInstant(row.instant.id,row.actor,row.name,rowEncounter(data,row.uuid));
    data.effectsResolved=false;
    if(data.resolutionComplete){data.areaHidden=false;await syncTemplate(message,data);}
  } else if(["hit","miss"].includes(req.action)){
    if(!user.isGM||row.state!=="other")throw Error("GM review is required.");row.state=req.action as "hit"|"miss";
  } else if(req.action==="claim") {
    if(row.state==="rolling"&&row.claim&&row.claim.expires<Date.now()){row.state="waiting";delete row.claim;}
    if(row.state!=="waiting"||!req.nonce||data.kind!=="suppression"&&!row.eligible)throw Error("This response is unavailable.");
    const combat=resolveEncounter(data.exchange);
    const choice=data.kind==="suppression"?undefined:areaEvasionOffer(await actorAt(row.uuid),data.settings,combat);
    if(choice&&!choice.allowed)throw Error(choice.reason);
    row.state="rolling";row.claim={nonce:req.nonce,user:user.id!,expires:Date.now()+120000,offer:choice,round:areaRound(combat)};
  } else if(req.action==="release"||req.action==="commit") {
    if(req.action==="commit"&&row.responseReceipt?.nonce===req.nonce&&row.responseReceipt?.user===user.id){
      if(row.total!==req.total||row.html!==req.html)throw Error("Response reservation expired.");
      return;
    }
    if(row.claim?.nonce!==req.nonce||row.claim?.user!==user.id)throw Error("Response reservation expired.");
    if(req.action==="release"){row.state="waiting";delete row.claim;}
    else {
      if(!Number.isFinite(req.total)||typeof req.html!=="string")throw Error("Invalid defense roll.");
      if(data.kind!=="suppression") {
        const actor=await actorAt(row.uuid),combat=resolveEncounter(data.exchange);
        const receipt=message.id+":"+row.uuid+":"+req.nonce;
        const previous=foundry.utils.getProperty(combat??{},`flags.${MODULE}.areaEvasionUsage.${defenderKey(actor)}`) as {lastPayment?:string}|undefined;
        if(previous?.lastPayment!==receipt&&foundry.utils.getProperty(actor,`flags.${MODULE}.areaEvasionPayment`)!==receipt) {
          const current=areaEvasionOffer(actor,data.settings,combat),quoted=row.claim.offer;
          if(row.claim.round!==areaRound(combat)||!current.allowed||!quoted||current.penalty!==quoted.penalty||current.cost!==quoted.cost)
            throw Error("Evasion rules or round changed. Cancel this response and roll again.");
        }
        await recordAreaEvasion(actor,data.settings,combat,receipt,row.claim.round!,row.claim.offer?.cost??0,req.bonus??0);
      }
      row.total=req.total;row.html=req.html;
      row.responseReceipt={nonce:req.nonce!,user:user.id!};
      row.state=winsAreaDefense(req.total!,data.exchange.total,data.kind==="suppression"?true:data.kind==="shell"?true:false)?"miss":"hit";
      delete row.claim;
    }
  } else if(req.action==="other"||req.action==="decline") {
    if(row.state!=="waiting"||req.action==="other"&&(data.kind==="suppression"||!data.settings.coverUp||!areaSettings().coverUp)||req.action==="decline"&&data.kind==="suppression")throw Error("This response is unavailable.");
    if(req.action==="other") {
      const actor=await actorAt(row.uuid),prone=masterStatuses.find(s=>s.name==="Prone")!;
      if(!Array.from(actor.allApplicableEffects?.()??actor.effects).some(e=>!e.disabled&&!e.isSuppressed&&(e.statuses.has(prone.id)||e.name===prone.name))) {
        const created=await actor.createEmbeddedDocuments("ActiveEffect",[{description:"Created by Pneuma Combat Tools.", name:prone.name,img:prone.img,statuses:[prone.id],changes:[],flags:{[String(MODULE)]:{coverSource:message.id+":"+row.uuid}}}]);
        row.coverProneId=created?.[0]?.id??undefined;
      }
      row.coverUp=true;
    }
    row.state="hit";
  }
  else throw Error("Unknown area response.");
  if(data.kind==="suppression") {
    const actor=await actorAt(row.uuid),definition=masterStatuses.find(s=>s.name==="Suppressed")!;
    const source=message.id+":"+row.uuid;
    const own=Array.from(actor.effects).filter(e=>foundry.utils.getProperty(e,`flags.${MODULE}.suppressionSource`)===source);
    const external=Array.from(actor.allApplicableEffects?.()??actor.effects).some(e=>!e.disabled&&!e.isSuppressed &&
      !foundry.utils.getProperty(e,`flags.${MODULE}.suppressionSource`) && (e.statuses.has(definition.id)||e.name===definition.name));
    if(row.state==="hit"&&!external&&!own.some(e=>!e.disabled))
      await actor.createEmbeddedDocuments("ActiveEffect",[{description:"Created by Pneuma Combat Tools.", name:definition.name,img:definition.img,statuses:[definition.id],changes:[],flags:{[String(MODULE)]:{suppressionSource:source,suppressionExpiry:suppressionExpiry(resolveEncounter(data.exchange),row.uuid)}}}]);
    else if(row.state!=="hit"&&own.length)await actor.deleteEmbeddedDocuments("ActiveEffect",own.map(e=>e.id!));
  }
  await save(message,data);
}
function send(message:string,action:string,extra:Partial<Request>={}) {
  requireCombatSocket();const card=game.messages?.get(message),authority=areaAuthority(card);if(!authority)throw Error("This function does not work without an active GM logged in.");
  const req:Request={...extra,aoeType:"request",id:foundry.utils.randomID(),user:game.user!.id,message,action};
  if(authority.id===game.user!.id){const next=evasionWork(()=>handleAreaRequest(req));return next;}
  const state=card&&fullAreaState(card);
  if(game.user!.isGM && state && req.target && (hiddenNow(state.scene,req.target) || state.rows.some(r=>r.uuid===req.target && r.gmOnly))){
    // Native whispers keep a second GM's private defense HTML and token ID off the room socket.
    return requests.request(req.id,()=>{void ChatMessage.create({whisper:[authority.id!],blind:true,content:"GM area action",
      flags:{[MODULE]:{aoePrivateRequest:req}}} as never).then(result=>{
        if(!result)throw Error("GM area action was cancelled.");
      }).catch(error=>requests.reply({id:req.id,user:req.user,gm:authority.id!,error:String(error)},undefined));},30000,"GM area action was not confirmed.");
  }
  return requests.request(req.id,()=>game.socket!.emit(`module.${MODULE}`,req),30000,"Area response was not confirmed by the GM. Check the card before retrying.");
}
const starting=new Set<string>();
export async function startAreaAttack(source:Token,target:Token,itemId:string,mode:string,skipDialog=false) {
  if([source,target].some(token=>["container", "blackIce", "demon"].includes(String(token.actor?.type))))return;
  const actor=source.actor, original=actor?.items.get(itemId) as AreaWeapon|undefined;
  if(!actor||!original||!owns(actor)||starting.has(actor.uuid))return;
  const kind=areaKind(original,mode);if(!kind)return;
  requireCombatSocket();if(!gm())throw Error("This function does not work without an active GM logged in.");
  if(String(original.type)!=="ammo"&&grappleWeaponBlocked(actor,original))throw Error("Grappled characters cannot use weapons requiring two hands.");
  const molotov=isMolotov(original);
  const rule = smartRule(actor,original);
  const ammoType=rule==="improved"?"improvedSmart":molotov?"incendiary":String(String(original.type)==="ammo"?foundry.utils.getProperty(original,"system.type")??"":original._getLoadedAmmoProp?.("type")??"");
  const variety=String(original.type)==="ammo"||molotov?"grenade":String(original._getLoadedAmmoProp?.("variety")??(foundry.utils.getProperty(original,"system.weaponType")==="rocketLauncher"?"rocket":"grenade"));
  const profile=kind==="explosive"?ammoProfile(ammoType,variety):undefined;
  starting.add(actor.uuid);
  try {
    const attack=await getDeviceAttack(source.document);
    const operator=attack?.actor ?? actor;
    const scene=canvas!.scene!.id!,s=areaSettings();
    const combatTokens=[attack?.operatorTokenUuid ?? source.document.uuid];
    const combat=attack?.combat ?? tokenEncounter(scene,combatTokens);
    const encounter=encounterRef(combat,scene,combatTokens);
    const sourcePosition={x:source.x,y:source.y};
    let aimPoint:Point=target.center;
    const canAim=(p:Point)=>!source.checkCollision(canvas!.grid!.getCenterPoint(p),{origin:source.center,type:"sight",mode:"any"});
    const area=await placeArea(p=>{aimPoint=p;return makeArea(kind,source,p,ammoType==="smoke"?{...s,blastShape:"square",blastSize:10}:s);},target.center,
      kind==="shell"?"Aim the shell area in front of the attacker.":kind==="suppression"?"Aim suppressive fire.":"Place the blast center in line of sight.",profile?.color,canAim);
    if(!area||canvas!.scene?.id!==scene)return;
    const validate=()=>{if(!canAim(aimPoint))throw Error("The target square is outside the attacker’s line of sight.");resolveEncounter(encounter);};
    validate();
    let item:RollItem=original, thrownSource:object|undefined;
    if(String(original.type)==="ammo"||molotov){
      const snapshot=(molotov?original.toObject():await improvisedSource()) as {name:string;system:Record<string,unknown>};
      snapshot.name=original.name??"Grenade";snapshot.system={...snapshot.system,damage:molotov?"5d6":"6d6",
        dvTable:"DV Grenade Launcher",installedItems:{list:[original.id]},hasInstalled:true};
      thrownSource=snapshot;item=thrownRollItem(snapshot,actor);
    }
    let roll=item.createRoll(kind==="suppression"?"suppressive":"attack",operator);
    const ammoOK=()=>String(original.type)==="ammo"?Number(foundry.utils.getProperty(original,"system.amount"))>0:molotov||!item.hasAmmo||item.hasAmmo(roll);
    if(!ammoOK())throw Error(kind==="suppression"?"Not enough ammunition for Suppressive Fire.":"No ammunition available.");
    let dv:number|undefined=kind==="shell"?13:undefined;
    if(kind==="explosive"){
      const distance=canvas!.grid!.measurePath([source.center,area.origin],{}).distance * Number(canvas!.scene!.grid.size) / Number(canvas!.scene!.grid.distance) / pixelsPerUnit();
      if((String(original.type)==="ammo"||molotov)&&distance>25)throw Error("Thrown grenades have a maximum range of 25m/yd.");
      dv=tableResultDV((await getTable(String(foundry.utils.getProperty(item,"system.dvTable"))))?.getResultsForRoll(distance)[0]);
      if(dv===undefined)throw Error("No native ranged DV table is available for this distance.");
    }
    if(!await smokeAttackDialog(roll,operator,item,{ctrlKey:false,metaKey:false,type:"pneuma-area",shiftKey:skipDialog},rule!=="improved" && attackCrossesSmoke(source.center,kind==="explosive"?area.origin:target.center)))return;
    if(canvas!.scene?.id!==scene||source.x!==sourcePosition.x||source.y!==sourcePosition.y||!owns(actor)||actor.items.get(itemId)!==original||areaKind(original,mode)!==kind||!ammoOK())throw Error("The weapon, scene, ownership or ammunition changed.");
    if(String(original.type)!=="ammo"&&grappleWeaponBlocked(actor,original))throw Error("Grappled characters cannot use weapons requiring two hands.");
    checkedLuck(Number(foundry.utils.getProperty(operator,"system.stats.luck.value")),0,roll.luck);
    if (smartRule(actor,original)!==rule) throw Error("Ammunition changed during targeting. Start the attack again.");
    if (rule==="improved") roll.removeMod("heavilyObscured-coreBook");
    const currentAmmo=rule==="improved"?"improvedSmart":isMolotov(original)?"incendiary":String(String(original.type)==="ammo"?foundry.utils.getProperty(original,"system.type")??"":original._getLoadedAmmoProp?.("type")??"");
    if(currentAmmo!==ammoType)throw Error("Ammunition changed during targeting. Start the attack again.");
    const blastFormula=kind==="explosive"?item.createRoll("damage",actor,{damageType:"attack"}).formula:undefined;
    validate();
    if (attack) {
      await attack.commit();
      markControlledHazardAttack(roll);
    }
    else await consumeHazardAttack(actor,roll,source.document);
    roll=await confirmAreaRoll(item,roll);await spendBonusLuck(operator,roll.luck);
    if(String(original.type)==="ammo")await original.update({"system.amount":Number(foundry.utils.getProperty(original,"system.amount"))-1} as Parameters<Item["update"]>[0]);
    await rollHidden(roll);roll.entityData={actor:actor.id!,token:source.id!,item:itemId,tokens:[]};
    let firstAttackHTML="",firstAttackDice:string[]=[];
    const shot = rule && smartShot(rule,roll,kind==="suppression"?"suppressive":"attack");
    if (shot && eligibleSmartShot(shot,roll.resultTotal,dv)) {
      const luck = await smartChoice(shot,operator);
      if (luck !== null) {
        try {
          if (luck > Number(foundry.utils.getProperty(operator,"system.stats.luck.value"))) throw Error("Insufficient LUCK.");
          const retry = await rollSmartShot(shot,luck);
          const originalHTML = await nativeCard(roll), originalDice = diceJSON(roll);
          await spendBonusLuck(operator,luck);
          firstAttackHTML=originalHTML;firstAttackDice=originalDice;
          retry.entityData=roll.entityData;roll=retry;
        } catch (error) {
          ui.notifications!.warn("Second chance unavailable. Keeping the original attack: "+(error as Error).message);
        }
      }
    }
    const title=attackTitle(original,game.settings!.get(MODULE,"hideAttackWeapon") && !actor.hasPlayerOwner,roll.skillName,ammoType)+(kind==="suppression"?" — Suppressive Fire":"");
    roll.rollTitle=title;
    const exchange:Exchange={...encounter,attacker:source.document.uuid,attackerName:source.name??"",defender:source.document.uuid,defenderActor:actor.uuid,defenderName:source.name??"",
      ranged:true,category:"Ranged",title,total:roll.resultTotal,html:(firstAttackHTML?"<div class=\"pneuma-smart-first\">"+firstAttackHTML+"</div>":"")+await nativeCard(roll),dice:[...firstAttackDice,...diceJSON(roll)],dv,roller:game.user!.id!,
      state:"resolved",hit:true,weaponId:itemId,attackMode:"attack",weaponType:String(foundry.utils.getProperty(original,"system.weaponType")),
      criticalMethod:kind==="explosive"?(String(original.type)!=="ammo"&&foundry.utils.getProperty(original,"system.weaponType")==="rocketLauncher"?"Rocket":"Grenade"): "Ranged",
      location:"body",...(kind==="shell"?{damageFormula:"3d6"}:{}),rollMode:game.settings!.get("core","rollMode")??"roll",...(thrownSource?{thrownSource}: {}),
      ...(attack?{operatorName:attack.operatorName ?? operator.name}:{})};

    const data:AreaAttack={scene,kind,area,...(profile?{ammoType}:{}),intended:area.origin,settings:s,exchange,rows:[],attackDiceRevealed:false,
      phase:kind==="explosive"&&roll.resultTotal<=dv!?"scatter":"responses",
      special:kind==="explosive"&&(profile?!profile.damaging:!!ammoType&&!["basic","armorPiercing"].includes(ammoType))};
    if(kind==="explosive"){exchange.areaAmmo={type:ammoType,variety};exchange.damageFormula=blastFormula;}
    data.gmDetailId=foundry.utils.randomID();
    if(data.phase==="responses" && data.ammoType!=="smoke"){
      const isAuthority=game.user!.id===gm()?.id;
      const collected=targets(data,!isAuthority);
      data.rows=collected.filter(row=>!row.gmOnly);
      data.needsTargetCheck=!isAuthority || collected.some(row=>row.gmOnly);
      if(data.needsTargetCheck)data.coverageCells=areaCells(data.area);
    }
    const messageData={content:areaContent(data),speaker:ChatMessage.getSpeaker({actor,token:source.document}),flags:{[MODULE]:{aoe:data}}} as Parameters<typeof ChatMessage.applyRollMode>[0];
    ChatMessage.applyRollMode(messageData,exchange.rollMode as "roll");
    const message = await ChatMessage.create(messageData);
    if (!message) throw Error("Area attack card creation was cancelled after the attack roll. Check ammunition and the roll before retrying.");
    return message;
  } finally {starting.delete(actor.uuid);}
}
interface SavedAreaResponse {nonce:string;roll:ReturnType<RollItem["createRoll"]>;mode:string;roller:string;audience:DiceAudience}
const responseRetries=new Map<string,SavedAreaResponse>(),responding=new Set<string>();
function refreshResponseRetry(message:ChatMessage,row:TargetRow,key:string) {
  if(typeof document==="undefined")return;
  const display=row.gmOnly?detailFor(message)??message:message;
  for(const card of Array.from(document.querySelectorAll<HTMLElement>('[data-message-id="'+CSS.escape(display.id!)+'"]')))
    for(const button of Array.from(card.querySelectorAll<HTMLButtonElement>('[data-aoe-action="retryResponse"]')))if(button.dataset.aoeTarget===row.uuid) {
      if(responseRetries.has(key))button.disabled=false;
      else button.remove();
    }
}
async function commitAreaResponse(message:ChatMessage,row:TargetRow,key:string,saved:SavedAreaResponse) {
  await send(message.id!,"commit",{target:row.uuid,nonce:saved.nonce,total:saved.roll.resultTotal,html:await nativeCard(saved.roll),bonus:saved.roll.luck});
  responseRetries.delete(key);
  refreshResponseRetry(message,row,key);
  try{await showSavedDice(diceJSON(saved.roll),saved.mode,saved.roller,saved.audience);}
  catch(error){console.warn(MODULE,"Area defense dice display failed; result saved",error);ui.notifications!.warn("Defense result saved. Dice animation failed.");}
}
async function respond(message:ChatMessage,data:AreaAttack,row:TargetRow,automatic=false,skipDialog=false) {
  const key=game.user!.id+":"+message.id+":"+row.uuid;
  if(responding.has(key))return;
  responding.add(key);
  try{await respondArea(message,data,row,key,automatic,skipDialog);}
  finally{responding.delete(key);}
}
async function respondArea(message:ChatMessage,data:AreaAttack,row:TargetRow,key:string,automatic:boolean,skipDialog:boolean) {
  const previous=responseRetries.get(key);
  if(previous){await commitAreaResponse(message,row,key,previous);return;}
  const nonce=foundry.utils.randomID();await send(message.id!,"claim",{target:row.uuid,nonce});
  let committed=false;
  try {
    const actor=await actorAt(row.uuid), name=data.kind==="suppression"?"Concentration":"Evasion";
    const item=findNativeItem(actor.items,name) as RollItem|undefined;
    if(!item)throw Error(name+" skill is missing.");
    let roll=item.createRoll("skill",actor);
    const choice=data.kind==="suppression"?undefined:fullAreaState(message)?.rows.find(r=>r.uuid===row.uuid)?.claim?.offer;
    if(data.kind!=="suppression"&&!choice)throw Error("AoE evasion reservation is unavailable.");
    if(automatic){
      if(!automaticArea(actor,data)||!choice||choice.cost)return;
      applyEvasionModifier(roll,choice.penalty);
      roll.luck=0;
    }
    else if(choice ? !await evasionDialog(roll,actor,item,choice.penalty,choice.cost,skipDialog) : !await roll.handleRollDialog({ctrlKey:skipDialog,metaKey:false,type:"pneuma-area"},actor,item))return;
    checkedLuck(Number(foundry.utils.getProperty(actor,"system.stats.luck.value")),choice?.cost??0,roll.luck);
    if(data.kind!=="suppression"){const blocked=evasionBlocked(actor);if(blocked)throw Error(blocked);}
    roll=await item.confirmRoll(roll);if(data.kind==="suppression")await spendBonusLuck(actor,roll.luck);await rollHidden(roll);
    roll.entityData={actor:actor.id!,token:row.uuid.split(".").at(-1)!,item:item.id!,tokens:[]};
    const diceSource=row.gmOnly && !gmOnlyOriginal(message)?detailFor(message):message;
    if(!diceSource)throw Error("The GM's concealed target record is unavailable.");
    const saved={nonce,roll,mode:data.exchange.rollMode,roller:game.user!.id!,audience:messageDiceAudience(diceSource)};
    responseRetries.set(key,saved);
    refreshResponseRetry(message,row,key);
    await commitAreaResponse(message,row,key,saved);committed=true;
  } finally {if(!committed&&!responseRetries.has(key))await send(message.id!,"release",{target:row.uuid,nonce});}
}
async function moveOutside(message:ChatMessage,data:AreaAttack,row:TargetRow) {
  if(canvas!.scene?.id!==data.scene)throw Error("Open the attack scene first.");
  const token=canvas!.tokens!.placeables.find(t=>t.document.uuid===row.uuid);if(!token||!owns(token.actor!))return;
  const chosen=await placeArea(p=>({shape:"square",origin:canvas!.grid!.getCenterPoint(p),direction:0,length:token.w,width:token.h}),token.center,"Choose a position outside the blast.");
  if(!chosen)return;
  const box={x:chosen.origin.x-token.w/2,y:chosen.origin.y-token.h/2,width:token.w,height:token.h};
  if(areaCoverage(data.area)(box))throw Error("The entire token must be outside the blast.");
  if(token.checkCollision(chosen.origin,{origin:token.center,type:"move",mode:"any"}))throw Error("That move crosses a blocking wall.");
  await send(message.id!,"move",{target:row.uuid,point:chosen.origin});
}

async function syncTemplate(message:ChatMessage,data:AreaAttack) {
  const scene=game.scenes!.get(data.scene) as Scene|undefined;if(!scene)return;
  const areaCombat = data.exchange.combatId ?? null;
  if (areaCombat) {
    const combat = game.combats?.get(areaCombat);
    if (!combat?.started || encounterEpoch(combat) !== (data.exchange.combatEpoch ?? "")) return;
  }
  const values={...templateData(data.area,scene),fillColor:data.phase==="scatter"?"#737980":ammoProfile(data.ammoType)?.color??"#d44a40",borderColor:data.phase==="scatter"?"#737980":ammoProfile(data.ammoType)?.color??"#ffffff",hidden:!!data.areaHidden,user:message.author?.id??game.user!.id,
    flags:{[MODULE]:{areaMessage:message.id,areaShape:data.area,areaCombat,...(data.kind==="explosive"?{grenadeCombat:areaCombat}:{})}}};
  if(data.kind==="explosive") {
    const size=Number(scene.grid.size);
    const aim:Area={shape:"square",origin:data.intended,direction:0,length:size,width:size};
    const marker={...templateData(aim,scene),fillColor:"#ffbf47",borderColor:"#ffbf47",hidden:!!data.areaHidden,user:values.user,flags:{[MODULE]:{areaMessage:message.id,areaShape:aim,originalAim:true,areaCombat,grenadeCombat:areaCombat}}};
    const existing=data.aimTemplateId?scene.templates.get(data.aimTemplateId):undefined;
    if(existing)await existing.update(marker as never);
    else {const created=await scene.createEmbeddedDocuments("MeasuredTemplate",[marker as never]);data.aimTemplateId=created?.[0]?.id??undefined;}
  }
  const old=data.templateId?scene.templates.get(data.templateId):undefined;
  if(old)await old.update(values as Parameters<MeasuredTemplateDocument["update"]>[0]);
  else {
    const created=await scene.createEmbeddedDocuments("MeasuredTemplate",[values as never]);
    data.templateId=created?.[0]?.id??undefined;
  }
}

function automaticArea(actor:Actor,data:AreaAttack) {
  const s=data.settings;
  return automaticNPCEvasion(actor)&&data.kind!=="suppression"&&s.evade!=="none"&&!s.evadeMove&&!s.evadeBorrow&&!s.coverUp;
}
function syncAreaVisibility(template: MeasuredTemplate): void {
  if (!foundry.utils.getProperty(template.document, `flags.${MODULE}.areaShape`)) return;
  // Native GM visibility may be restored by refreshState after a hidden update.
  template.renderable = !template.document.hidden;
  template.visible = template.renderable && template.isVisible && !template.hasPreview;
  const highlight = canvas!.interface?.grid.getHighlightLayer(template.highlightId);
  if (highlight) { highlight.renderable = template.renderable; highlight.visible = template.visible; }
}
const autoRows=new Set<string>();
export async function automateArea(message:ChatMessage) {
  if(game.user?.id!==areaAuthority(message)?.id||autoRows.has(message.id!))return;
  const data=fullAreaState(message);if(!data||data.needsTargetCheck||data.phase!=="responses")return;
  autoRows.add(message.id!);
  try{
    for(const original of data.rows){
      const current=fullAreaState(message);const row=current?.rows.find(r=>r.uuid===original.uuid);
      if(!current||row?.state!=="waiting"||!row.eligible)continue;
      const actor=await actorAt(row.uuid);if(!automaticArea(actor,current))continue;
      const choice=areaEvasionOffer(actor,current.settings,resolveEncounter(current.exchange));
      if(!choice.allowed||choice.cost)continue;
      await respond(message,current,row,true);
    }
  }finally{autoRows.delete(message.id!);}
}
export function registerAreaAttacks() {
  registerFootprintControl(id => send(id, "show", {hidden:true}), errors);
  Hooks.once('ready',()=>{
    const module=game.modules!.get(MODULE) as unknown as {api?:Record<string,unknown>};
    module.api={...module.api,getAreaEffectCells:(messageId:string)=>{
      const candidate=game.messages?.get(messageId);
      const message=candidate,data=message&&flag(message);
      if(!message?.visible||message.isContentVisible===false||!data||data.scene!==canvas!.scene?.id||data.phase!=='responses'||!data.attackDiceRevealed)return [];
      return areaCells(data.area);
    }};
  });
  const finishMarkers=(combat:Combat)=>{
    // Run after any pending creation/update so cleanup cannot leave a late-created marker.
    const next=evasionWork(()=>clearAreaMarkers(combat));void next.catch(errors);
  };
  Hooks.on("updateCombat",(combat:Combat,changes:{round?:number|null})=>{if(changes.round!==undefined&&!combat.started)finishMarkers(combat);});
  Hooks.on("deleteCombat",finishMarkers);
  Hooks.on("updateChatMessage",(message:ChatMessage)=>{void automateArea(message).catch(errors);});
  registerAreaSettings();registerAreaMovement();registerSmoke();
  const displayedState=(message:ChatMessage)=>flag(message)??(game.user?.isGM?privateAreaRecord(message)?.state:undefined);
  const pendingCards = new PendingCardRefresh(message => refreshChatMessage(message), message => {
    const data = displayedState(message);
    if (data?.phase !== "responses") return;
    const actors = data.rows.filter(row => ["waiting", "rolling"].includes(row.state)).map(row => row.actor);
    return actors.length ? { actors, combat: data.exchange.combatId } : undefined;
  }, message => {
    const data = displayedState(message)!;
    return JSON.stringify(data.rows.map(row => {
      const actor = (fromUuidSync(row.uuid as TokenDocument["uuid"]) as TokenDocument | null)?.actor;
      if (!actor || !owns(actor)) return "hidden";
      if (row.state !== "waiting" || data.kind === "suppression") return "owned";
      try {
        const offer = areaEvasionOffer(actor, data.settings, resolveEncounter(data.exchange));
        return offer.allowed ? [offer.penalty, offer.cost] : offer.reason;
      } catch (error) { return String(error); }
    }));
  });
  // Index public target UUIDs while seeding pending cards, including completed chat history.
  const cardsByToken = new Map<string,Set<ChatMessage>>();
  const tokensByCard = new WeakMap<ChatMessage,Set<string>>();
  function indexTargets(message:ChatMessage, uuids:Set<string>) {
    const previous=tokensByCard.get(message);
    for(const uuid of previous??[])if(!uuids.has(uuid)){
      const cards=cardsByToken.get(uuid);
      cards?.delete(message);
      if(!cards?.size)cardsByToken.delete(uuid);
    }
    for(const uuid of uuids)if(!previous?.has(uuid)){
      let cards=cardsByToken.get(uuid);
      if(!cards)cardsByToken.set(uuid,cards=new Set());
      cards.add(message);
    }
    if(uuids.size)tokensByCard.set(message,uuids);
    else tokensByCard.delete(message);
  }
  function remember(message:ChatMessage) {
    pendingCards.remember(message);
    const state=flag(message);
    if(Array.isArray(state?.rows))indexTargets(message,new Set(state.rows.filter(row=>!row.gmOnly && row.uuid).map(row=>row.uuid)));
  }
  function reconcile(message:ChatMessage) {
    void evasionWork(async()=>{
      const state=flag(message);
      if(!state)return;
      if(!state.needsTargetCheck){
        // Updating chat privacy on an old attack must not recreate its markers, smoke, or rolls.
        await prepareAreaState(message);
        return;
      }
      const data=await prepareAreaState(message,false);
      if(!data.templateId && !(data.kind==="shell" && complete(data)))await syncTemplate(message,data);
      await save(message,data);
    }).catch(errors);
  }
  Hooks.once("ready",()=>{
    for(const message of game.messages??[]){
      remember(message);
      const state=flag(message);
      if(!Array.isArray(state?.rows) || game.user?.id!==areaAuthority(message)?.id)continue;
      const detail=detailFor(message);
      if(state.needsTargetCheck || (detail && privateAreaRecord(detail)!.state.gmRevision!==state.gmRevision)
        || state.rows.some(row=>!row.gmOnly && hiddenNow(state.scene,row.uuid)))reconcile(message);
    }
  });
  Hooks.on("updateToken",(token,changes)=>{
    if(changes.hidden===true && game.user?.isGM)
      for(const message of cardsByToken.get(token.uuid)??[])if(game.user.id===areaAuthority(message)?.id)reconcile(message);
  });
  for(const hook of ["createChatMessage","updateChatMessage"] as const)Hooks.on(hook,remember);
  Hooks.on("deleteChatMessage",(message:ChatMessage)=>{pendingCards.forget(message.id!);indexTargets(message,new Set());});
  Hooks.on("updateCombat", (combat:Combat) => pendingCards.refresh(undefined,combat.id!));
  Hooks.on("updateActor", (actor:Actor) => pendingCards.refresh(actor.uuid));
  for(const hook of ["createItem","updateItem","deleteItem","createActiveEffect","updateActiveEffect","deleteActiveEffect"] as const)Hooks.on(hook,(doc:Item|ActiveEffect)=>{
    const parent=doc.parent,actor=parent instanceof Actor?parent:parent?.parent instanceof Actor?parent.parent:undefined;
    if(actor)pendingCards.refresh(actor.uuid);
  });
  Hooks.on("refreshMeasuredTemplate",(template:MeasuredTemplate)=>{
    const area=foundry.utils.getProperty(template.document,`flags.${MODULE}.areaShape`) as Area|undefined;
    if(!area||!template.template)return;
    syncAreaVisibility(template);
    if(!template.visible)return;
    const originalAim=!!foundry.utils.getProperty(template.document,`flags.${MODULE}.originalAim`);
    if(originalAim&&template.ruler)template.ruler.text="Original target";
    const scenePoints=originalAim?polygon(area).flatMap(p=>[p.x,p.y]):clippedPoints(area);
    const points=scenePoints.map((n,i)=>n-(i%2?template.document.y:template.document.x));
    template.shape=new PIXI.Polygon(points);
    template.template.clear().lineStyle(2,Number(template.document.borderColor),0.8).beginFill(Number(template.document.fillColor),0).drawPolygon(points).endFill();
    if(originalAim || canvas!.grid!.type===CONST.GRID_TYPES.GRIDLESS)template.highlightGrid();
    else {
      const grid=canvas!.interface!.grid;
      grid.clearHighlightLayer(template.highlightId);
      for(const point of areaGridPositions(area,new PIXI.Polygon(scenePoints)))
        grid.highlightPosition(template.highlightId,{...point,color:template.document.fillColor,border:template.document.borderColor});
    }
    syncAreaVisibility(template);
  });
  Hooks.on("updateMeasuredTemplate", (document: MeasuredTemplateDocument) => {
    if (document.object) syncAreaVisibility(document.object);
  });
  Hooks.on("createChatMessage",(message:ChatMessage)=>{
    const request=foundry.utils.getProperty(message,`flags.${MODULE}.aoePrivateRequest`) as Request|undefined;
    if(request && game.user?.id===gm()?.id && message.author?.isGM && request.user===message.author.id && message.whisper.includes(game.user!.id!)){
      const reply=(failed:boolean)=>game.socket!.emit(`module.${MODULE}`,{aoeType:"reply",id:request.id,user:request.user,gm:game.user!.id,...(failed?{error:"GM area action failed. Check the private card."}:{})});
      void evasionWork(()=>handleAreaRequest(request)).then(()=>reply(false),()=>reply(true)).finally(()=>message.delete()).catch(errors);
      return;
    }
    const data=flag(message);if(!data||game.user?.id!==areaAuthority(message)?.id)return;
    const next=evasionWork(async()=>{const current=await prepareAreaState(message,false);await syncTemplate(message,current);await save(message,current);});void next.then(()=>automateArea(message)).catch(errors);
  });
  Hooks.on("deleteChatMessage",(message:ChatMessage)=>{
    const data=flag(message);if(!data||game.user?.id!==areaAuthority(message)?.id)return;
    const detail=detailFor(message);
    if(detail)void detail.delete().catch(errors);
    const scene=game.scenes!.get(data.scene) as Scene|undefined;
    const ids=[data.templateId,data.aimTemplateId].filter((id):id is string=>!!id&&!!scene?.templates.has(id));
    if(ids.length)void scene!.deleteEmbeddedDocuments("MeasuredTemplate",ids).catch(errors);
  });
  Hooks.on("preDeleteChatMessage",(message:ChatMessage)=>{
    const record=privateAreaRecord(message);
    if(record && game.messages?.get(record.source)){
      ui.notifications?.warn("Delete the original area attack to remove its GM target record.");
      return false;
    }
  });
  Hooks.once("ready",()=>game.socket!.on(`module.${MODULE}`,(p:Request|Reply)=>{
    if(!p||!["request","reply"].includes(p.aoeType))return;
    if(p.aoeType==="reply"){
      requests.reply(p,undefined);
    } else if(game.user!.id===gm()?.id) {
      const reply=(error?:string)=>game.socket!.emit(`module.${MODULE}`,{aoeType:"reply",id:p.id,user:p.user,gm:game.user!.id,error});
      const next=evasionWork(()=>handleAreaRequest(p));void next.then(()=>reply(),e=>reply((e as Error).message));
    }
  }));
  Hooks.on("renderChatMessageHTML",async(message:ChatMessage,html: HTMLElement)=>{
    if(!canRenderCombatCard(message))return;
    const clicked=message,record=privateAreaRecord(message);
    if(record){
      const source=game.messages?.get(record.source);
      if(!game.user?.isGM||!source||detailFor(source)?.id!==message.id)return;
      message=source;
    }
    const data=record?.state??flag(message);if(!data)return;
    pendingCards.recordDisplay(clicked);
    if(data.phase==="scatter"){
      const placement=html?.querySelector('.pneuma-resolution-result-body');
      if(placement?.querySelector('[data-aoe-action="scatter"]') && !placement.querySelector('[data-aoe-action="scatterAny"]'))placement.innerHTML=scatterControls();
    }
    if(game.user?.isGM && data.exchange.damage?.status==="rolled" && canResetDamage(data.exchange.damage) && !areaEffectsLocked(data)) {
      const actions=html?.querySelector(".pneuma-aoe-actions");
      if(actions && !actions.querySelector('[data-aoe-action="damageReset"]'))actions.insertAdjacentHTML("beforeend",btn("damageReset","fa-rotate-left","GM: reset unapplied damage roll"));
    }
    const effectsPicker=html.querySelector(".pneuma-aoe-effects-picker");
    if(effectsPicker)html.querySelector(".pneuma-resolution-damage-roll-body")?.append(effectsPicker);
    if (hasCriticalInjury(data.exchange)) {
      for (const slot of Array.from(html.querySelectorAll<HTMLElement>(".pneuma-aoe-resolution-target > .pneuma-aoe-target-effects"))) {
        const target = slot.parentElement?.dataset.aoeRow;
        const row = data.rows.find(candidate => candidate.uuid === target);
        if (row?.state !== "hit" || slot.querySelector(".pneuma-critical-row")) continue;
        slot.insertAdjacentHTML("beforeend", criticalInjuryRow(injuryResult(row.damage?.injuries,row.uuid),""));
        const button = slot.querySelector<HTMLButtonElement>(".pneuma-apply-critical");
        if (button) { button.dataset.aoeAction="injury"; button.dataset.aoeTarget=row.uuid; }
        const reroll = slot.querySelector<HTMLButtonElement>(".pneuma-critical-reroll");
        if (reroll) { reroll.dataset.aoeAction="injuryReroll"; reroll.dataset.aoeTarget=row.uuid; }
      }
    }
    for (const slot of Array.from(html.querySelectorAll<HTMLElement>(".pneuma-aoe-resolution-target > .pneuma-aoe-target-damage"))) {
      const controls = Array.from(slot.querySelectorAll<HTMLButtonElement>('[data-aoe-action="apply"]'));
      if (!controls.length) continue;
      let actions = slot.querySelector<HTMLElement>(".pneuma-aoe-damage-actions, .pneuma-damage-applied-row");
      if (!actions) {
        actions = document.createElement("div");
        actions.className = "pneuma-aoe-damage-actions";
        slot.append(actions);
      }
      actions.append(...controls);
    }
    const picker=html?.querySelector<HTMLElement>('.pneuma-aoe-effects-picker');
    if(picker && data.exchange.damage?.result) {
      const attacker=await actorAt(data.exchange.attacker).catch(()=>null);
      if(attacker && owns(attacker)) {
        const selected=(data.exchange.damage.statusEffects??inherentDamageStatuses(data.exchange.damage.result.ammoType)).slice(0,3);
        renderDamageStatusPicker(picker,selected,areaEffectsLocked(data),!["rolled","applied"].includes(data.exchange.damage.status),
          statusEffects=>send(message.id!,"damage",{damageRequest:{action:"damageStatuses",statusEffects}}));

      } else picker.replaceChildren();
      renderDamageEditor(html,message,data.exchange,picker,!!attacker && owns(attacker) && canResetDamage(data.exchange.damage) && !areaEffectsLocked(data),
        (action,extra)=>send(message.id!,"damage",{damageRequest:{...extra,action}}));
    }
    if(html)arrangeAreaEffectControls(html);
    if(html)await bindInstantControls(html,scope=>data.rows.find(r=>r.uuid===scope)?.instant,(scope,instantRequest)=>send(message.id!,"instant",{target:scope,instantRequest}),data.exchange.rollMode,messageDiceAudience(clicked));
    // Shared roll only: controls stay by targets; application results follow the roll.
    Array.from(html.querySelectorAll<HTMLElement>('.pneuma-aoe-card > .pneuma-damage-result > [data-pneuma-section="damage-apply"], .pneuma-aoe-card > .pneuma-damage-result > .pneuma-resolution-recovery-slot')).forEach(node=>node.remove());
    for(const button of Array.from(html.querySelectorAll<HTMLButtonElement>("[data-aoe-action]"))){
      const action=button.dataset.aoeAction!,row=data.rows.find(r=>r.uuid===button.dataset.aoeTarget);
      if(action==="damage"||action==="apply")button.innerHTML='<i class="fas '+(action==="damage"?"fa-droplet":"fa-bolt")+'" aria-hidden="true"></i>';
      if(action==="show") {
        if(!game.user!.isGM){button.remove();continue;}
        const label=data.areaHidden?"Show attack area":"Hide attack area";
        button.title=label;button.setAttribute("aria-label",label);
        button.dataset.aoeHidden = String(!!data.areaHidden);
        button.innerHTML='<i class="fas '+(data.areaHidden?"fa-eye":"fa-eye-slash")+'" aria-hidden="true"></i>';
      }
      if(action==="removeSmoke") {
        const template=data.smokeId?game.scenes?.get(data.scene)?.templates.get(data.smokeId):undefined;
        const label=!template?"Smoke expired":template.hidden?"Restore smoke":"Remove smoke";
        button.disabled=!template;button.title=label;button.setAttribute("aria-label",label);
        button.innerHTML='<i class="fas fa-cloud" aria-hidden="true"></i> '+label;
      }
      if(action==="other"&&!areaSettings().coverUp){button.remove();continue;}
      const actor=await actorAt(row?.uuid??data.exchange.attacker).catch(()=>null);
      const gmOnly=["removeSmoke","scatter","scatterRandom","scatterAny","hit","miss","exclude","forcehit","add","reset","damageReset","damageResolved","effectsResolved"].includes(action);
      if(action!=="show"&&(!actor||!owns(actor)||gmOnly&&!game.user!.isGM)){button.remove();continue;}
      if(action==="retryResponse"&&row&&!responseRetries.has(game.user!.id+":"+message.id+":"+row.uuid)) {
        if(row.state!=="rolling"){button.remove();continue;}
        button.disabled=true;button.title="Available on the rolling client's saved result after an interrupted response.";
      }
      if(action==="roll"&&data.kind!=="suppression"&&row){
        try {
          const choice=actor?areaEvasionOffer(actor,data.settings,resolveEncounter(data.exchange)):undefined;
          if(choice){button.disabled=!choice.allowed;button.title=choice.allowed?`Evade${choice.penalty?" at "+choice.penalty:""}${choice.cost?" for "+choice.cost+" LUCK":""}`:choice.reason;}
        } catch(error){button.disabled=true;button.title=(error as Error).message;}
      }
      if(action==="reset"&&row&&!canResetResponse(data,row)) {
        button.disabled=true;button.title="Cannot reset after movement, damage or effect application has started.";
      }
      if(action==="apply")button.dataset.chatState=row?.damage?.recordedApplied?"applied":"";
      if(action==="apply"&&(row?.damage?.recordedApplied||["review","applying"].includes(row?.damage?.status??"")))button.disabled=true;
      bindCardAction(button,async event=>{
        event.preventDefault();event.stopPropagation();if(button.disabled)return;button.disabled=true;
        try {
          if(action==="show")await send(message.id!,"show",{hidden:!data.areaHidden});
          else if(action==="removeSmoke") {
            const template=data.smokeId?game.scenes?.get(data.scene)?.templates.get(data.smokeId):undefined;
            if(!template)throw Error("Smoke has expired or was deleted.");
            await send(message.id!,"removeSmoke",{hidden:!template.hidden});
          }
          else if(action==="scatterRandom" || action==="scatterAny")await send(message.id!,action);
          else if(action==="scatter"){
            if(canvas!.scene?.id!==data.scene)throw Error("Open the attack scene first.");
            const area=await placeArea(p=>({...data.area,origin:canvas!.grid!.getCenterPoint(p),wallOrigin:canvas!.grid!.getCenterPoint(p)}),data.intended,"Choose a new center inside the gray area.",ammoProfile(data.ammoType)?.color);
            if(area)await send(message.id!,"scatter",{area});
          } else if(action==="add") {const selected=canvas!.tokens?.controlled??[];if(selected.length!==1)throw Error("Select exactly one token to add.");await send(message.id!,"add",{target:selected[0]!.document.uuid});}
          else if(action==="roll"&&row)await respond(message,data,row,false,event.shiftKey);
          else if(action==="retryResponse"&&row)await respond(message,data,row);
          else if(action==="move"&&row)await moveOutside(message,data,row);
          else if(action==="damage")await rollDamage(message.id!,data.exchange,(a,extra)=>send(message.id!,"damage",{damageRequest:{...extra,action:a}}),event.shiftKey);
          else if((action==="injury" || action==="injuryReroll") && row?.state==="hit")await send(message.id!,"damage",{target:row.uuid,damageRequest:{action:action==="injury"?"damageInjury":"damageInjuryReroll",targetUuid:row.uuid}});
          else if(action==="apply"&&row)await applyFromCard(rowExchange(data,row),(a,extra)=>send(message.id!,"damage",{target:row.uuid,damageRequest:{...extra,action:a}}),damageCardOptions(event));
          else if(action==="damageReset"||action==="damageResolved")await send(message.id!,"damage",{target:row?.uuid,damageRequest:{action,nonce:data.exchange.damage?.nonce}});
          else await send(message.id!,action,{target:row?.uuid});
        }catch(e){errors(e);}finally{button.disabled=false;}
      });
    }
    if(html)arrangeAreaEffectControls(html);
  });
}

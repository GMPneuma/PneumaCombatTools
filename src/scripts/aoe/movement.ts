import {createSerialQueue} from "../serial-queue.js";
import { primaryGM as electedGM } from "../shared.js";
import {sceneEncounter,displayedEncounter,type EncounterRef,resolveEncounter} from "../encounter.js";
import {areaSettings,MODULE} from "./settings.js";
import type {Point} from "./geometry.js";
import {isProne} from "../prone.js";
import {storedMovement,movementRound,isVehiclePlacement,sceneMeters,walkAllowance} from "../movement-rules.js";
interface Movement {turn:string;spent:number;debt:number;escape?:{id:string;cost:number;point:Point}}
const key="aoeMovement";
export const movementWork = createSerialQueue();
const authority=()=>electedGM()?.id===game.user?.id;
export function movementEntry(token:TokenDocument, combat:Combat|null|undefined=sceneEncounter(token.parent?.id)) {
  if(!combat?.started)return;
  const participant=combat.combatants.find(c=>c.token?.uuid===token.uuid);
  if(!participant)return;
  const turn=movementRound(combat,participant);
  const budget=walkAllowance(token.actor);
  const record=storedMovement(token,combat.id!,participant.id+":"+turn);
  const walking=record?record.onFoot-record.budgetExempt:0;
  const saved=foundry.utils.getProperty(participant,`flags.${MODULE}.${key}`) as Movement|undefined;
  const current:Movement=saved?.turn===turn?{...saved}:{turn,spent:Math.min(saved?.debt??0,budget),debt:Math.max(0,(saved?.debt??0)-budget)};
  return {participant,budget,current,remaining:Math.max(0,budget-Math.max(0,current.spent+walking))};
}
export function chargeMovement(remaining:number,debt:number,budget:number,distance:number,borrow:boolean) {
  const shortage=Math.max(0,distance-remaining);
  if(shortage>0.001&&!borrow)throw Error("Insufficient MOVE to reach that position.");
  if(shortage+debt>budget+0.001)throw Error("That escape exceeds available MOVE plus next turn's MOVE.");
  return {spent:Math.min(remaining,distance),debt:debt+shortage};
}
export function distanceMoved(a:Point,b:Point):number {
  return sceneMeters(canvas!.grid!.measurePath([a,b],{}).distance,canvas!.scene?.grid.units);
}
/** The caller validates coverage/walls; token movement and its receipt share one update. */
export async function moveEvader(token:Token,point:Point,costs:boolean,borrow:boolean,receipt:string, encounter?:Partial<EncounterRef>) {
  return movementWork(async()=>{
    if(token.actor&&isProne(token.actor))throw Error("Prone: Get Up before moving.");
    const entry=movementEntry(token.document,encounter?resolveEncounter(encounter)??null:sceneEncounter(token.document.parent?.id));
    // Outside-tracker targets can escape; turn-based MOVE spending applies only to participants.
    costs=costs&&!!entry;
    const prior=foundry.utils.getProperty(token.document,`flags.${MODULE}.aoeEscape`) as {id:string;cost:number}|undefined;
    if(prior?.id===receipt)return prior.cost;
    const reserved=entry?.current.escape?.id===receipt?entry.current.escape:undefined;
    const {x,y}=token.document._source;
    const distance=distanceMoved(token.document.getCenterPoint({x,y}),point);
    if(reserved && (reserved.point?.x!==point.x || reserved.point?.y!==point.y))
      throw Error("Retry the escape at its reserved destination.");
    const cost=reserved?.cost??(costs?distance:0);
    const previous={...entry?.current};
    if(entry&&costs&&!reserved){
      const charge=chargeMovement(entry.remaining,entry.current.debt,entry.budget,cost,borrow);
      entry.current.spent+=charge.spent;entry.current.debt=charge.debt;entry.current.escape={id:receipt,cost,point:{...point}};
      // Reserve first so an interrupted move cannot grant movement twice.
      await entry.participant.update({[`flags.${MODULE}.${key}`]:entry.current} as never);
      if(foundry.utils.getProperty(entry.participant,`flags.${MODULE}.${key}.escape.id`)!==receipt)
        throw Error("The escape MOVE reservation was cancelled.");
    }
    const destination={x:point.x-token.w/2,y:point.y-token.h/2};
    await token.document.update({...destination,[`flags.${MODULE}.aoeEscape`]:{id:receipt,cost}} as never,
      {pneumaAreaMove:true,pneumaAreaDistance:distance,pneumaEscapeDestination:destination} as never);
    if(foundry.utils.getProperty(token.document,`flags.${MODULE}.aoeEscape.id`)!==receipt){
      if(entry && costs && !reserved)
        await entry.participant.update({[`flags.${MODULE}.${key}`]:{...previous,escape:previous.escape??null}} as never);
      throw Error("Escape movement was cancelled.");
    }
    return cost;
  });
}
export function movementHUD(actor:Actor):{id:string;text:string;detail:string}[] {
  if(!areaSettings().evadeMove)return [];
  const participant=displayedEncounter()?.combatants.find(c=>c.actor?.uuid===actor.uuid);
  if(!participant?.token)return [];
  const entry=movementEntry(participant.token);if(!entry)return [];
  const n=(v:number)=>Math.round(v*100)/100;
  return [{id:"aoe-move",text:`MOVE: ${n(entry.remaining)}m remaining${entry.current.debt?` · Next turn −${n(entry.current.debt)}m`:""}`,detail:"AoE movement homebrew. Tracks ordinary token movement and evasion; does not change the MOVE stat."}];
}
export function registerAreaMovement(){
  Hooks.on("preUpdateToken",(doc:TokenDocument,changes:Record<string,unknown>,options:Record<string,unknown>)=>{
    const destination=options.pneumaEscapeDestination as Point|undefined;
    if(destination && ((changes.x??doc._source.x)!==destination.x || (changes.y??doc._source.y)!==destination.y))return false;
    if(!areaSettings().evadeMove || !("x" in changes || "y" in changes) || isVehiclePlacement(doc,changes,options) || options.pneumaAreaMove)return;
    // Retain the explicit ambiguous-encounter veto for optional movement accounting.
    try{sceneEncounter(doc.parent?.id);}catch(error){ui.notifications!.warn((error as Error).message);return false;}
  });
  Hooks.on("updateCombat",(combat:Combat,changes:Record<string,unknown>)=>{
    if(!authority()||!areaSettings().evadeMove||!("round" in changes||"turn" in changes))return;
    if(!combat.started){void movementWork(async()=>{for(const participant of combat.combatants)await participant.update({[`flags.${MODULE}.${key}`]:null} as never);}).catch(e=>ui.notifications!.error(String(e)));return;}
    if(!combat.combatant?.token)return;
    const token=combat.combatant.token;
    void movementWork(async()=>{const entry=movementEntry(token,combat);if(entry)await entry.participant.update({[`flags.${MODULE}.${key}`]:entry.current} as never);}).catch(e=>ui.notifications!.error(String(e)));
  });
}

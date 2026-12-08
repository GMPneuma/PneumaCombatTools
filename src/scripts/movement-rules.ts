/** A participant whose initiative is still ahead is spending their previous turn's MOVE. */
export function movementRound(combat:Combat, participant:Combatant, index=combat.turns.findIndex(c=>c.id===participant.id)):string {
  return String(Number(combat.round) - (Number(combat.turn) < index ? 1 : 0));
}
export interface MovePoint {x:number;y:number}
export interface MoveRecord {
  combat:string;turn:string;start:MovePoint & {elevation:number};hidden?:boolean;
  onFoot:number;resetAt:number;budgetExempt:number;resetExempt:number;
}
export function sceneMeters(distance:number, units:string|null|undefined):number {
  return distance*(["ft","feet","foot"].includes(String(units??"").toLowerCase())?0.3048:1);
}
export function metersPerSpace(doc:TokenDocument):number {
  return sceneMeters(doc.parent!.grid.distance, doc.parent!.grid.units);
}
export function walkAllowance(actor:Actor|null):number {
  const walk=actor && foundry.utils.getProperty(actor,"system.derivedStats.walk.value");
  return Math.max(0,walk!=null && Number.isFinite(Number(walk)) ? Number(walk) :
    Number(actor && foundry.utils.getProperty(actor,"system.stats.move.value"))*2||0);
}
export function storedMovement(doc:TokenDocument,combat:string,turn:string):MoveRecord|undefined {
  const saved=foundry.utils.getProperty(doc,"flags.pneuma-combattools.movement") as Partial<MoveRecord> & {spent?:number} | undefined;
  if(!saved || saved.combat!==combat || saved.turn!==turn || !saved.start)return;
  if(saved.resetAt!==undefined)return saved as MoveRecord;
  // Legacy combatant spending already includes the walking recorded before this upgrade.
  const resettable=(saved.spent??0)*metersPerSpace(doc);
  const onFoot=saved.onFoot??resettable;
  return {combat,turn,start:saved.start,hidden:saved.hidden,onFoot,resetAt:Math.max(0,onFoot-resettable),
    budgetExempt:onFoot,resetExempt:onFoot};
}
// A single update can contain distinct measured paths for several tokens.
const passedCosts=new WeakMap<object,Map<TokenDocument,number>>();
export function rememberPassedCost(doc:TokenDocument, movement:{passed:{cost:number}}, operation:object):void {
  let costs=passedCosts.get(operation);
  if(!costs)passedCosts.set(operation,costs=new Map());
  costs.set(doc,movement.passed.cost);
}
export function committedCost(doc:TokenDocument, operation:object, from:MovePoint, to:MovePoint):number {
  return passedCosts.get(operation)?.get(doc) ?? canvas!.grid!.measurePath([from,to],{}).cost;
}

export function isVehiclePlacement(doc:TokenDocument, changes:Record<string,unknown>, options:Record<string,unknown>):boolean {
  const flag="flags.pneuma-scenetools.vehicleSeat";
  return !!(options.vehicleSeats || foundry.utils.getProperty(doc,flag) || foundry.utils.getProperty(changes,flag) || changes[flag]);
}

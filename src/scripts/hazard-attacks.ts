import {cprModuleURL} from "./cpr-module-url.js";
import {sceneEncounter, encounterEpoch} from "./encounter.js";
import {primaryGM} from "./shared.js";
import {withActorMutation} from "./actor-mutation.js";
import {registerNativeWrapper} from "./native-wrappers.js";
import {sceneHazardCounter} from "./device-attack.js";

const path = "flags.pneuma-combattools.hazardAttack";
const paid = new WeakSet<object>();
export class HazardAttackSpentError extends Error {
  readonly code = "HAZARD_ATTACK_SPENT";
  constructor() {super("This hazard actor has already attacked this round.");}
}
const isHazard=(token:TokenDocument)=>{
  const flags=token?.flags as {"pneuma-scenetools"?:{hazardBody?:string}} | undefined;
  return !!flags?.["pneuma-scenetools"]?.hazardBody;
};
export function hazardUnderNetControl(token:TokenDocument):boolean {
  if (!isHazard(token)) return false;
  const net=game.modules?.get("pneuma-nettools") as {active?:boolean;api?:{hasDeviceControl?(token:TokenDocument):boolean}}|undefined;
  return !!net?.active && (net.api?.hasDeviceControl?.(token) ?? false);
}
export function hazardUnderManualControl(token:TokenDocument):boolean {
  return isHazard(token) && (sceneHazardCounter()?.hasControl?.(token) ?? false);
}
function hazardToken(actor: Actor): TokenDocument | undefined {
  const tokens = Array.from(game.scenes?.values() ?? []).flatMap(scene => Array.from(scene.tokens?.values() ?? [])).filter(token =>
    isHazard(token) &&
    (token.actor?.uuid === actor.uuid || !actor.isToken && token.actorId === actor.id));
  if (tokens.length > 1) throw Error("Use the specific hazard token's sheet to attack.");
  return tokens[0];
}
async function reserveHazardAttack(token:TokenDocument,apply:()=>Promise<void>,roll?:object) {
  const actor=token.actor;
  if (!actor) throw Error("The Hazard Actor is unavailable.");
  if (game.user?.id !== primaryGM()?.id) throw Error("The active GM must roll hazard attacks.");
  await withActorMutation(actor, async () => {
    if (roll && paid.has(roll)) return;
    if (roll && hazardUnderNetControl(token)) throw Error("This hazard is under NET control.");
    if (roll && hazardUnderManualControl(token)) throw Error("This hazard is being operated by a character.");
    const combat = sceneEncounter(token.parent?.id);
    const previous=foundry.utils.getProperty(actor,path);
    if (combat) {
      const key = `${combat.id}:${encounterEpoch(combat)}:${combat.round}`;
      if (previous === key) throw new HazardAttackSpentError();
      if (!await actor.update({[path]: key} as object)) throw Error("The hazard attack allowance could not be saved.");
    }
    try {
      await apply();
      if (roll) paid.add(roll);
    } catch (error) {
      if (combat) {
        const restore=previous===undefined ? {"flags.pneuma-combattools.-=hazardAttack":null} : {[path]:previous};
        if (!await actor.update(restore as object)) throw Error("Could not restore the hazard attack allowance.",{cause:error});
      }
      throw error;
    }
  });
}

/** Share the hazard's round allowance with the character controlling the device. */
export async function reserveControlledHazardAttack(token:TokenDocument,apply:()=>Promise<void>,operator?:TokenDocument) {
  if (!isHazard(token) ||
      !(Number(foundry.utils.getProperty(token.actor ?? {},"system.derivedStats.hp.value"))>0))
    throw Error("The hazard is unavailable or destroyed.");
  await reserveHazardAttack(token,async()=>{
    const combat=operator && sceneEncounter(token.parent?.id);
    if (combat && combat.combatant?.token?.uuid!==operator?.uuid)
      throw Error("Wait for the operator's turn to fire this hazard.");
    await apply();
  });
}

/** Device control has already reserved any hazard allowance on the GM. */
export function markControlledHazardAttack(roll:object) {
  paid.add(roll);
}

/** Consume only after dialogs, immediately before native attack confirmation/ammunition. */
export async function consumeHazardAttack(actor: Actor, roll: object, source?:TokenDocument): Promise<void> {
  if (paid.has(roll)) return;
  const token = source ? isHazard(source) ? source : undefined : hazardToken(actor);
  if (token?.actor) await reserveHazardAttack(token,async()=>{},roll);
  else if (source) paid.add(roll);
}
/** Native sheet attacks obey the same rule, even when sheet routing is disabled. */
export async function installHazardAttackGuard(): Promise<void> {
  const itemPath = cprModuleURL("modules/item/cpr-item.js");
  const rollsPath = cprModuleURL("modules/rolls/cpr-rolls.js");
  const [items, rolls] = await Promise.all([import(itemPath), import(rollsPath)]);
  registerNativeWrapper(items.default.prototype, "confirmRoll", async function(wrapped, roll) {
    if (this.parent && roll instanceof rolls.CPRAttackRoll) await consumeHazardAttack(this.parent, roll);
    return wrapped(roll);
  }, "MIXED");
}

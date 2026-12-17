import {escapeHTML} from "./shared.js";

interface DeviceAttack {
  actor?: Actor;
  combat?: Combat;
  operatorTokenUuid?: string;
  operatorName?: string;
  commit(): Promise<void>;
}

export function sceneHazardCounter() {
  const sceneTools=game.modules?.get("pneuma-scenetools") as {active?:boolean;api?:{hazardCounter?:{
    button?(source:TokenDocument|undefined,device:TokenDocument):{label:string;disabled?:boolean}|undefined;
    use?(source:TokenDocument|undefined,device:TokenDocument):Promise<string|undefined>;
    hasControl?(device:TokenDocument):boolean;
    getDeviceAttack?(device:TokenDocument):DeviceAttack|undefined;
  }}}|undefined;
  return sceneTools?.active ? sceneTools.api?.hazardCounter : undefined;
}

export async function getDeviceAttack(token: TokenDocument): Promise<DeviceAttack | undefined> {
  const nettools = game.modules?.get("pneuma-nettools") as { active?: boolean; api?: {
    getDeviceAttack?(token: TokenDocument): Promise<DeviceAttack | undefined>;
  } } | undefined;
  const net=nettools?.active ? await nettools.api?.getDeviceAttack?.(token) : undefined;
  return net ?? sceneHazardCounter()?.getDeviceAttack?.(token);
}

export function checkDeviceSight(source: Token, target: Token) {
  if (!target.isVisible || source.checkCollision(target.center, { origin: source.center, type: "sight", mode: "any" }))
    throw Error("The device does not have line of sight to the target.");
}
export function deviceOperatorLine(name?: string): string {
  return name ? '<p class="pneuma-device-operator">Operated by '+escapeHTML(name)+'</p>' : "";
}

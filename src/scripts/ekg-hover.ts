import {netCommandOnly} from "./update-path.js";
import {ekgPolicy,hoverEKGSize,registerEKGSettings,type EKGLevel} from "./ekg-settings.js";
import {createEKGTrace,vitalState} from "./biomonitor.js";
import {hasBiomonitor} from "./eye-hud.js";
const MODULE="pneuma-combattools";

export function isMedtech(actor:Actor|undefined):boolean {
  return !!actor?.items.some(item=>{
    if(String(item.type)!=="role"||!(Number(foundry.utils.getProperty(item,"system.rank"))>0))return false;
    const source=String(foundry.utils.getProperty(item,"_stats.compendiumSource")??"");
    return source.endsWith(".8wRoRsRQnpt3Je00")||item.name?.trim().toLowerCase()==="medtech"
      ||String(foundry.utils.getProperty(item,"system.roleName")??"").toLowerCase()==="medtech";
  });
}
function viewer():Actor|undefined {return game.user?.character??undefined;}
export function hoverEKGAccess(target:Token|undefined):EKGLevel {
 const actor=target?.actor,user=game.user;if(!actor||!user)return "none";
 const medtech=isMedtech(viewer()),row=user.isGM?"gm":medtech?"medtech":"player";
 const owned=(actor.getUserLevel(user)??0)>=CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
 const playerOwned=game.users?.some(player=>!player.isGM&&actor.testUserPermission(player,"OWNER"));
 const column=owned?"owned":playerOwned?"playerOwned":target.document.disposition===CONST.TOKEN_DISPOSITIONS.FRIENDLY?"friendly":"other";
 const policy=ekgPolicy(),level=policy.matrix[row+"_"+column]??"none";
 if(level==="hp"||level==="ekg")return level;
 return (policy.biomonitor==="anyone"||policy.biomonitor==="medtech"&&medtech)&&hasBiomonitor(actor)?"ekg":"none";
}
function tokenEKGPoint(token: Token, bounds: DOMRect): { x: number; y: number } {
  const below = token.nameplate?.visible ? Math.max(token.h, token.nameplate.y + token.nameplate.height) : token.h;
  const point = canvas!.stage!.toGlobal(new PIXI.Point(token.x + token.w / 2, token.y + below));
  return {
    x: bounds.left + point.x * bounds.width / canvas!.app!.screen.width,
    y: bounds.top + point.y * bounds.height / canvas!.app!.screen.height + 8,
  };
}

let hovered: Token | undefined;
let rosterPreview: { button: HTMLButtonElement; tokens: () => readonly (Token | undefined)[] } | undefined;
let rosterPinned = false;
const targets = new Map<Token, EKGLevel>();
const panels = new Map<Token, { element: HTMLDivElement; key: string }>();

function removePanel(token: Token): void {
  panels.get(token)?.element.remove();
  panels.delete(token);
}

function canShow(token: Token): boolean {
  return !!token.actor && !["container", "blackIce", "demon"].includes(String(token.actor.type))
    && !token.destroyed && token.isVisible && !token.isPreview
    && !!canvas?.stage && !!canvas.app && canvas.activeLayer === canvas.tokens;
}

function position(token: Token, panel: HTMLDivElement, bounds: DOMRect): void {
  const { x, y } = tokenEKGPoint(token, bounds);
  panel.style.left = `${Math.max(8, Math.min(x - panel.offsetWidth / 2, window.innerWidth - panel.offsetWidth - 8))}px`;
  panel.style.top = `${y}px`;
}

function canvasBounds(): DOMRect {
  return (canvas!.app!.view as HTMLCanvasElement).getBoundingClientRect();
}

function renderToken(token: Token, access: EKGLevel): void {
  if (access === "none" || !canShow(token)) {
    removePanel(token);
    return;
  }

  const hp = Number(foundry.utils.getProperty(token.actor!, "system.derivedStats.hp.value"));
  const max = Number(foundry.utils.getProperty(token.actor!, "system.derivedStats.hp.max"));
  const state = Number.isFinite(hp) && Number.isFinite(max) && max > 0 ? vitalState(hp, max) : "unknown";
  const key = JSON.stringify([state, access, access === "hp" ? hp : null, access === "hp" ? max : null]);
  let panel = panels.get(token);
  if (!panel) {
    const element = document.createElement("div");
    element.className = "pneuma-hover-ekg";
    element.setAttribute("role", "img");
    document.body.append(element);
    panel = { element, key: "" };
    panels.set(token, panel);
  }

  panel.element.dataset.size = hoverEKGSize();
  if (panel.key !== key) {
    const vitals = document.createElement("div");
    vitals.className = "pneuma-eye-vitals";
    vitals.dataset.state = state;
    vitals.append(createEKGTrace(state));
    if (access === "hp") {
      const label = document.createElement("span");
      label.className = "pneuma-hover-hp";
      label.textContent = state === "unknown" ? "HP unavailable" : `${hp} / ${max}`;
      vitals.append(label);
    }
    panel.element.replaceChildren(vitals);
    panel.element.setAttribute("aria-label", `EKG: ${state === "unknown" ? "HP unavailable" : state}${access === "hp" && state !== "unknown" ? `, ${hp} / ${max} HP` : ""}`);
    panel.key = key;
  }
  position(token, panel.element, canvasBounds());
}

function refresh(): void {
  const next = new Set<Token>();
  if (hovered) next.add(hovered);
  if (rosterPreview?.button.isConnected && game.user?.isGM && canvas?.scene) {
    for (const token of rosterPreview.tokens()) {
      if (token && token.document.parent?.id === canvas.scene.id) next.add(token);
    }
  }
  for (const token of targets.keys()) if (!next.has(token)) removePanel(token);
  targets.clear();
  for (const token of next) {
    const access = hoverEKGAccess(token);
    targets.set(token, access);
    renderToken(token, access);
  }
}

function positionPanels(): void {
  if (!canvas?.stage || !canvas.app) return;
  const bounds = canvasBounds();
  for (const [token, panel] of panels) position(token, panel.element, bounds);
}

export function clearRosterEKGPreview(): void {
  rosterPinned = false;
  rosterPreview?.button.setAttribute("aria-pressed", "false");
  rosterPreview?.button.classList.remove("active");
  rosterPreview = undefined;
  refresh();
}

export function bindRosterEKGPreview(button: HTMLButtonElement, tokens: () => readonly (Token | undefined)[]): void {
  let hovered = false;
  let focused = false;
  const sync = () => {
    if (!button.isConnected) return;
    button.setAttribute("aria-pressed", String(rosterPinned));
    button.classList.toggle("active", rosterPinned);
    if (!hovered && !focused && !rosterPinned) {
      if (rosterPreview?.button === button || !rosterPreview?.button.isConnected) {
        rosterPreview = undefined;
        refresh();
      }
      return;
    }
    rosterPreview = {button, tokens};
    refresh();
  };
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    hovered = true;
    sync();
  });
  button.addEventListener("pointerleave", () => { hovered = false; sync(); });
  // A pointer click should not keep the preview open after the pointer leaves.
  button.addEventListener("pointerdown", event => event.preventDefault());
  button.addEventListener("click", () => {
    if (!game.user?.isGM) return;
    rosterPinned = !rosterPinned;
    if (!rosterPinned) hovered = focused = false;
    sync();
  });
  button.addEventListener("focus", () => { focused = true; sync(); });
  button.addEventListener("blur", () => { focused = false; sync(); });
  button.addEventListener("keydown", event => {
    if (event.key === "Escape") { hovered = focused = false; clearRosterEKGPreview(); }
  });
  sync();
}

export function registerHoverEKG(): void {
  registerEKGSettings(refresh);
  Hooks.on("hoverToken", (token, entered) => {
    if (entered) hovered = token;
    else if (hovered === token) hovered = undefined;
    else return;
    refresh();
  });
  Hooks.on("controlToken", refresh);
  Hooks.on("updateUser", (_user, changes) => { if (!netCommandOnly(changes)) refresh(); });
  const refreshActor = (uuid: string | undefined) => {
    if (uuid && (uuid === viewer()?.uuid || [...targets.keys()].some(token => token.actor?.uuid === uuid))) refresh();
  };
  Hooks.on("updateActor", actor => refreshActor(actor.uuid));
  for (const hook of ["createItem", "updateItem", "deleteItem"] as const) {
    Hooks.on(hook, (item: Item) => refreshActor(item.parent?.uuid));
  }
  Hooks.on("updateToken", token => {
    if (token.actor?.uuid === viewer()?.uuid || [...targets.keys()].some(target => target.document === token)) refresh();
  });
  Hooks.on("refreshToken", token => {
    const access = targets.get(token);
    if (!access || access === "none") return;
    const panel = panels.get(token);
    if (panel && canShow(token)) position(token, panel.element, canvasBounds());
    else renderToken(token, access);
  });
  Hooks.on("deleteToken", doc => {
    if (hovered?.document === doc) hovered = undefined;
    for (const token of targets.keys()) {
      if (token.document !== doc) continue;
      removePanel(token);
      targets.delete(token);
    }
  });
  Hooks.on("canvasPan", positionPanels);
  Hooks.on("canvasTearDown", () => {
    hovered = undefined;
    clearRosterEKGPreview();
  });
  window.addEventListener("resize", positionPanels);
  window.addEventListener("blur", () => {
    hovered = undefined;
    if (!rosterPinned) clearRosterEKGPreview();
    else refresh();
  });
}

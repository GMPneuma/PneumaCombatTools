import type {NativeSettingScope} from "./user-scope.js";
import {onCombatSettingsRender} from "./combat-form.js";
import {netCommandOnly,tokenPositionOnly} from "./update-path.js";
import {playNotificationSound} from "./notification-sounds.js";
import {displayedEncounter} from "./encounter.js";
import {bindStatusActions, closeStatusActions} from "./neural-intrusion.js";
import {forceOutEntries} from "./quickhack/force-out.js";
import {injuryGuidance} from "./injury-notices.js";
import { collectHUDConditions, lastingDrugs } from "./hud-conditions.js";
import {movementHUD} from "./aoe/movement.js";
import { grappleHUD } from "./grapple/state.js";
import { registerHUDMessages, postHUDMessage, listHUDMessages, dismissHUDMessage, hudMessageKey } from "./hud-messages.js";
import { getItemMarkers } from "./item-markers.js";
import { ekgPaused, setEKGPaused, createEKGTrace, vitalState, indicatorState, signalExposure, clearRoundExposures, hasMonitorExposure, type LampId } from "./biomonitor.js";
const MODULE = "pneuma-combattools";
declare global { interface SettingConfig {
  "pneuma-combattools.biomonitorShowHP": boolean;
  "pneuma-combattools.eyeHUDMinimized": boolean;
  "pneuma-combattools.crewHUDIntegration": boolean;
  "pneuma-combattools.eyeHUDDock": string;
  "pneuma-combattools.biomonitorFlashSeconds": number;
  "pneuma-combattools.eyeHUD": boolean;
  "pneuma-combattools.eyeHUDAnimateMessages": boolean;
  "pneuma-combattools.forcePlayerHUDAnimations": boolean;
} }

function hudAnimationsEnabled(): boolean {
  return (!game.user?.isGM && game.settings!.get(MODULE, "forcePlayerHUDAnimations")) || game.settings!.get(MODULE, "eyeHUDAnimateMessages");
}
function syncAnimationSettingVisibility(scope: ParentNode = document): void {
  scope.querySelectorAll<HTMLElement>('[name="pneuma-combattools.forcePlayerHUDAnimations"]').forEach(control => { const row = control.closest<HTMLElement>(".form-group"); if (row) row.hidden = !game.user?.isGM; });
  const forced = !game.user?.isGM && game.settings!.get(MODULE, "forcePlayerHUDAnimations");
  scope.querySelectorAll<HTMLElement>('[name="pneuma-combattools.eyeHUDAnimateMessages"]').forEach(control => {
    const row = control.closest<HTMLElement>(".form-group");
    if (row) row.hidden = forced;
  });
}

const messageDurations = [[60, "60 Seconds"], [300, "5 Minutes"], [900, "15 Minutes"], [3600, "1 Hour"], [21600, "6 Hours"]] as const;
let hoveredHUDToken: Token | undefined;
let attachments: HTMLElement | undefined;
export function hasBiomonitor(actor: Actor): boolean {
  if (["container", "blackIce", "demon"].includes(String(actor.type))) return false;
  return Array.from(actor.items).some(item => {
    const system = item.system as unknown as { isInstalledInActor?: boolean; isInstalled?: boolean };
    const source = String(foundry.utils.getProperty(item, "_stats.compendiumSource") ?? "");
    return String(item.type) === "cyberware" && !!(system.isInstalledInActor ?? system.isInstalled)
      && (item.name?.trim().toLowerCase() === "biomonitor" || source.endsWith(".0d2bEozOFhfPgkUP"));
  });
}
export async function sendHUDMessage(text: string, recipient: string, seconds: number) {
  if (!game.user?.isGM) throw new Error("Only a GM can send HUD messages.");
  text = text.trim();
  if (!text || text.length > 200) throw new Error("Enter a message of 1–200 characters.");
  if (!messageDurations.some(([value]) => value === seconds)) throw new Error("Choose a valid duration.");
  const recipients = recipient === "all" ? game.users!.filter(user => user.active && !user.isGM).map(user => user.id!)
    : game.users!.get(recipient)?.active ? [recipient] : [];
  if (!recipients.length) throw new Error("No connected recipients.");
  postHUDMessage({ source: MODULE, text, recipients, mode: "timed", duration: seconds });
}
async function openHUDMessageDialog(): Promise<void> {
    if (!game.user?.isGM) return;
    const form = document.createElement("div");
    const users = document.createElement("select"); users.name = "recipient"; users.setAttribute("aria-label", "Recipient");
    users.append(new Option("All connected players", "all"));
    for (const user of game.users ?? []) if (user.active) users.append(new Option(user.name ?? "User", user.id!));
    const text = document.createElement("input"); text.name = "message"; text.required = true; text.maxLength = 200; text.placeholder = "HUD message"; text.setAttribute("aria-label", "Message");
    const duration = document.createElement("select"); duration.name = "duration"; duration.setAttribute("aria-label", "Duration");
    for (const [seconds, label] of messageDurations) duration.append(new Option(label, String(seconds), seconds === 60, seconds === 60));
    form.append(users, text, duration);
    const selection = await foundry.applications.api.DialogV2.input({
      window: {title: "Send HUD message"}, classes: ["pneuma-combat-dialog"], content: form.outerHTML,
      rejectClose: false, ok: {label: "Send"}, buttons: [{action: "cancel", label: "Cancel", callback: () => null}],
    });
    if (selection && typeof selection.message === "string" && typeof selection.recipient === "string")
      await sendHUDMessage(selection.message, selection.recipient, Number(selection.duration));
}

interface Notice { title: string; detail: string; icon?: string }
const guidance: Record<string, string> = {
  "Crushed Windpipe": "You cannot speak.",
  "Broken Arm": "Arm unusable. Drop what it was holding.",
  "Broken Jaw": "Speech actions are impaired.",
  "Spinal Injury": "Next turn: movement only.",
  "Broken Ribs": "Moving on foot may cause injury damage at turn end.",
  "Prone": "You are on the ground.",
};
let root: HTMLElement | undefined;
let hudBody: HTMLElement | undefined;
let medicalSignature = "";
let messageSignature = "";
let queued = false;
const ATTACK_NOTICE_SOURCE="pneuma-combattools.attack";
function actorInFocus(): Actor | undefined {
  const tokens = canvas!.tokens?.controlled ?? [];
  if (tokens.length === 1 && tokens[0]?.actor?.isOwner) return ["container", "blackIce", "demon"].includes(String(tokens[0].actor.type)) ? undefined : tokens[0].actor;
  if (game.user?.isGM) return;
  const assigned = game.user?.character;
  const character = ["container", "blackIce", "demon"].includes(String(assigned?.type)) ? undefined : assigned;
  const owned = (canvas!.tokens?.placeables ?? []).filter(token => token.actor?.isOwner && !["container", "blackIce", "demon"].includes(String(token.actor.type)));
  // Players with one owned scene token need not also configure a User Character.
  if (!character) return owned.length === 1 ? owned[0]!.actor ?? undefined : undefined;
  // Unlinked tokens carry their own HP, connections and attack recipient UUID.
  const matches = owned.filter(token => token.document.actorId === character.id || token.actor!.uuid === character.uuid);
  if (matches.length === 1) return matches[0]!.actor ?? character;
  // Do not choose an arbitrary synthetic actor when several copies are on the scene.
  return character;
}
type HUDConditions = ReturnType<typeof collectHUDConditions>;
export function eyeConditions(actor: Actor, data: HUDConditions = collectHUDConditions(actor)): Notice[] {
  return data.medical.map(row => ({...row, detail: injuryGuidance[row.title] ?? guidance[row.title] ?? "View actor sheet for details."}));
}
function displayedActor(): Actor | undefined {
  const token = hoveredHUDToken;
  return token?.isVisible && !token.isPreview && canvas!.activeLayer === canvas!.tokens && token.actor && hasBiomonitor(token.actor)
    ? token.actor : actorInFocus();
}
interface CrewShortcutAPI {
  version: number;
  isAvailable(): boolean;
  getBounds?(): DOMRect | undefined;
  getPopupPosition?(): { left: number; top: number } | undefined;
  subscribePopupLayout?(listener: () => void): () => void;
  register(id: string, content: HTMLElement): void;
  unregister(id: string): void;
  subscribe(listener: () => void): () => void;
}
let crewShortcuts: CrewShortcutAPI | undefined;
function biomonLeftDock(): boolean {
  return game.settings!.get(MODULE, "combatBarDock") === "top-right" || game.settings!.get(MODULE, "eyeHUDDock") === "left";
}
function leftAlignedMessages(): boolean {
  return integratedHUD() || biomonLeftDock();
}
function readHUDVitals(actor: Actor | undefined) {
  const hp = Number(foundry.utils.getProperty(actor ?? {}, "system.derivedStats.hp.value"));
  const max = Number(foundry.utils.getProperty(actor ?? {}, "system.derivedStats.hp.max"));
  const valid = Number.isFinite(hp) && Number.isFinite(max) && max > 0;
  const state = valid ? vitalState(hp, max) : "unknown" as const;
  return { hp, max, valid, state };
}
function integratedHUD(): boolean {
  return !!game.settings!.get(MODULE, "crewHUDIntegration") && !!crewShortcuts?.isAvailable();
}
let crewButton: HTMLButtonElement | undefined;
let crewBiomonitorRequest = 0;
function updateCrewButton(actor: Actor | undefined, alert: boolean, title: string, shared = false): void {
  if (!integratedHUD()) {
    if (crewButton) crewShortcuts?.unregister(MODULE);
    crewButton = undefined;
    return;
  }
  if (!crewButton) {
    crewButton = control("", async () => {
      const request = ++crewBiomonitorRequest;
      const enabled = game.settings!.get(MODULE, "eyeHUD");
      const open = enabled && !game.settings!.get(MODULE, "eyeHUDMinimized");
      if (!enabled) await game.settings!.set(MODULE, "eyeHUD", true);
      if (request === crewBiomonitorRequest)
        await game.settings!.set(MODULE, "eyeHUDMinimized", !!open);
    });
    crewButton.id = "pneuma-biomon-shortcut";
    crewButton.setAttribute("aria-controls", "pneuma-eye-hud");
    crewShortcuts!.register(MODULE, crewButton);
  }
  const open = game.settings!.get(MODULE, "eyeHUD") && !game.settings!.get(MODULE, "eyeHUDMinimized");
  if (crewButton.getAttribute("aria-expanded") !== String(!!open)) {
    if (open) document.dispatchEvent(new Event("pneumaCrewBiomonitorOpened"));
    crewButton.setAttribute("aria-expanded", String(!!open));
    crewButton.setAttribute("aria-label", open ? "Minimize Biomonitor" : "Open Biomonitor");
  }
  const { state } = readHUDVitals(actor);
  if (crewButton.dataset.state !== state) {
    const trace = createEKGTrace(state);
    trace.setAttribute("aria-hidden", "true");
    crewButton.replaceChildren(trace, element("span", "pneuma-eye-identity"));
    crewButton.dataset.state = state;
  }
  crewButton.firstElementChild?.classList.toggle("is-paused", ekgPaused);
  const token = hoveredHUDToken?.actor === actor ? hoveredHUDToken : canvas!.tokens?.controlled.find(t => t.actor === actor);
  const name = token?.name || actor?.token?.name || actor?.name || "";
  const identity = crewButton.lastElementChild!;
  if (identity.textContent !== name) identity.textContent = name;
  const tooltip = [name, shared ? "BIOMONITOR LINK" : "", title].filter(Boolean).join(" · ");
  if (crewButton.title !== tooltip) crewButton.title = tooltip;
  crewButton.classList.toggle("has-alert", alert);
}
function positionAttachments(anchor = root, origin?: { left:number; top:number }) {
  if (!anchor || !attachments) return;
  const bounds = anchor.getBoundingClientRect();
  const leftDock = leftAlignedMessages();
  const left = origin?.left ?? bounds.left;
  const width = Math.min(600, Math.max(0, leftDock ? window.innerWidth - left - 8 : bounds.right - 8));
  attachments.style.width = width + "px";
  attachments.style.left = Math.max(8, leftDock ? left : bounds.right - width) + "px";
  attachments.style.top = (origin?.top ?? bounds.bottom) + "px";
  const identity = attachments.querySelector<HTMLElement>(".pneuma-eye-identity");
  if (identity) {
    identity.style.marginLeft = Math.max(0, bounds.left - parseFloat(attachments.style.left)) + "px";
    identity.style.width = bounds.width + "px";
  }
}
function exchange(message: ChatMessage): Record<string, unknown> | undefined {
  return foundry.utils.getProperty(message, "flags." + MODULE + ".exchange") as Record<string, unknown> | undefined;
}
async function queueIncomingAttack(message: ChatMessage) {
  const data=exchange(message);
  if(!message.visible||!message.isContentVisible||data?.state!=="waiting"||typeof data.defenderActor!=="string")return;
  const actor=await fromUuid(data.defenderActor) as Actor|null;
  if(!actor?.isOwner||!message.visible||!message.isContentVisible||exchange(message)?.state!=="waiting")return;
  postHUDMessage({source:ATTACK_NOTICE_SOURCE,id:message.id!,text:"Incoming Attack",mode:"queued",actor:actor.uuid,chatMessage:message.id!});
}
function refreshChatNotice(message:ChatMessage) {
  const data=exchange(message);
  // Updates can retire an existing entry, never create or resurrect one.
  if(!message.visible||!message.isContentVisible||!["waiting","applying"].includes(String(data?.state)))dismissHUDMessage(ATTACK_NOTICE_SOURCE,message.id!);
  if(foundry.utils.getProperty(message,"flags.pneuma-combattools.quickhack"))schedule();
}
let medicalCache: {actor: Actor; data: HUDConditions; grapples: ReturnType<typeof grappleHUD>; disabled: {name: string; detail: string; item: Item}[]} | undefined;
function schedule() {
  medicalCache = undefined;
  schedulePosition();
}
function schedulePosition() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; render(); });
}
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); node.className = className;
  if (text) node.textContent = text;
  return node;
}
function biomonIcon(): HTMLElement {
  const icon = element("span", "pneuma-biomon-icon");
  icon.setAttribute("aria-hidden", "true");
  return icon;
}
function control(label: string, action: () => void) {
  const button = element("button", "pneuma-eye-button", label);
  button.type = "button"; button.addEventListener("click", action); return button;
}
function position(panel: HTMLElement, x: number, y: number) {
  panel.style.left = Math.max(8, Math.min(x, window.innerWidth - panel.offsetWidth - 8)) + "px";
  panel.style.top = Math.max(8, Math.min(y, window.innerHeight - panel.offsetHeight - 8)) + "px";
  positionAttachments();
}
let observedSidebar: HTMLElement | null = null;
let dockFrame = 0;
function scheduleDock(): void {
  if (!dockFrame) dockFrame = requestAnimationFrame(() => { dockFrame = 0; if (root) dockHUD(root); });
}
const sidebarResizeObserver = new ResizeObserver(scheduleDock);
const dockResizeObserver = new ResizeObserver(scheduleDock);
let observedCrew: HTMLElement | null = null;
let observedPopups: HTMLElement[] = [];
let shiftedNavigation: HTMLElement | null = null;

function nativeSceneNavigation() {
  return document.querySelector('#pneuma-crewtools-calendar [data-hud-action="maps"]') ? null : document.getElementById("scene-navigation");
}

function positionSceneNavigation(panel?: HTMLElement) {
  const navigation = panel?.checkVisibility() ? nativeSceneNavigation() : null;
  const offsetProperty = "--pneuma-biomonitor-navigation-offset";
  const widthProperty = "--pneuma-biomonitor-navigation-width";
  if (navigation !== shiftedNavigation) {
    shiftedNavigation?.classList.remove("pneuma-biomonitor-navigation-shifted");
    shiftedNavigation?.style.removeProperty(offsetProperty);
    shiftedNavigation?.style.removeProperty(widthProperty);
    shiftedNavigation = navigation;
  }
  if (!navigation || !panel) return;
  const zoom = navigation.currentCSSZoom || 1;
  const currentOffset = Math.max(parseFloat(navigation.style.getPropertyValue(offsetProperty)) || 0,
    parseFloat(navigation.style.getPropertyValue("--pnt-navigation-offset")) || 0);
  const nativeLeft = navigation.getBoundingClientRect().left - currentOffset * zoom;
  const offset = Math.max(0, Math.ceil((panel.getBoundingClientRect().right + 8 - nativeLeft) / zoom));
  const width = Math.max(0, Math.floor((sceneNavigationRight() - nativeLeft - 8) / zoom) - offset);
  for (const [property, length] of [[offsetProperty, offset], [widthProperty, width]] as const) {
    const value = length + "px";
    if (navigation.style.getPropertyValue(property) !== value) navigation.style.setProperty(property, value);
  }
  if (!navigation.classList.contains("pneuma-biomonitor-navigation-shifted"))
    navigation.classList.add("pneuma-biomonitor-navigation-shifted");
}

function sceneNavigationRight() {
  const sidebar = document.getElementById("sidebar");
  const bounds = sidebar?.checkVisibility() && sidebar.getBoundingClientRect();
  return bounds && bounds.width ? Math.min(window.innerWidth, bounds.left) : window.innerWidth;
}

function controlsRight(): number {
  const controls = document.querySelector<HTMLElement>("#scene-controls, #controls");
  const buttons = Array.from(controls?.querySelectorAll("button, .scene-control, .control-tool") ?? [])
    .map(button => button.getBoundingClientRect()).filter(bounds => bounds.width && bounds.height);
  return buttons.length ? Math.max(...buttons.map(bounds => bounds.right)) : controls?.getBoundingClientRect().right ?? 0;
}
function dockHUD(panel: HTMLElement) {
  const host = integratedHUD() ? crewButton?.closest<HTMLElement>("#pneuma-crewtools-calendar") ?? null : null;
  if (host !== observedCrew) {
    if (observedCrew) dockResizeObserver.unobserve(observedCrew);
    observedCrew = host;
    if (host) dockResizeObserver.observe(host);
  }
  if (host) {
    positionSceneNavigation();
    const minimized = panel.classList.contains("is-integrated-mini");
    if (minimized && !attachments?.querySelector(".pneuma-eye-notification")) return;
    const shared = crewShortcuts?.getPopupPosition?.();
    const left = shared?.left ?? Math.max(host.getBoundingClientRect().left, controlsRight() + 8);
    const top = shared?.top ?? host.getBoundingClientRect().bottom + 8;
    if (minimized) {
      const navigation = host.querySelector('[data-hud-action="maps"]') ? document.getElementById("scene-navigation") : null;
      const weather = document.getElementById("pneuma-crewtools-calendar-week");
      const netrunner = document.getElementById("pnt-net-action-hud");
      const panels = [navigation, weather, netrunner].filter((node): node is HTMLElement => !!node);
      for (const node of observedPopups) if (!panels.includes(node)) dockResizeObserver.unobserve(node);
      for (const node of panels) if (!observedPopups.includes(node)) dockResizeObserver.observe(node);
      observedPopups = panels;
      let messageTop = top;
      for (const node of panels) {
        const bounds = node.getBoundingClientRect();
        if (bounds.height && bounds.width && node.checkVisibility()) messageTop = Math.max(messageTop, bounds.bottom);
      }
      positionAttachments(host, {left, top:messageTop});
      return;
    }
    const zoom=panel.currentCSSZoom || 1;
    for (const [name, value] of Object.entries({"max-width":Math.max(0, window.innerWidth - left - 8)/zoom + "px",
      "max-height":Math.max(0, window.innerHeight - top - 8)/zoom + "px",left:left/zoom + "px",top:top/zoom + "px"})) {
      if (panel.style.getPropertyValue(name) !== value) panel.style.setProperty(name, value);
    }
    positionAttachments();
    return;
  }
  panel.style.removeProperty("max-height");
  const sidebar = document.getElementById("sidebar");
  if (sidebar !== observedSidebar) {
    sidebarResizeObserver.disconnect();
    observedSidebar = sidebar;
    if (sidebar) sidebarResizeObserver.observe(sidebar);
  }
  if (biomonLeftDock()) {
    const navigation = document.getElementById("navigation")?.getBoundingClientRect();
    const crew = crewShortcuts?.getBounds?.();
    const x = Math.max(8, crew ? crew.right + 8 : 0, (controlsRight() || 100) + 8);
    const y = Math.max(8, crew ? crew.bottom + 8 : navigation && navigation.height ? navigation.bottom + 8 : 80);
    const needsSpace = nativeSceneNavigation()?.checkVisibility();
    const available = Math.max(0, sceneNavigationRight() - x - 16);
    const width = needsSpace ? available - Math.min(180, available / 3) : window.innerWidth - x - 8;
    panel.style.maxWidth = Math.max(0, width) + "px";
    position(panel, x, y);
    positionSceneNavigation(panel);
    return;
  }
  positionSceneNavigation();
  const bounds = sidebar?.getBoundingClientRect();
  const edge = bounds && bounds.width > 0 ? Math.min(window.innerWidth, bounds.left) : window.innerWidth;
  panel.style.maxWidth = Math.max(0, edge - 16) + "px";
  position(panel, edge - 8 - panel.offsetWidth, 8);
}
function openCard(id: string) {
  const sidebar = ui.sidebar as unknown as {changeTab(tab: string, group: string): void};
  sidebar?.changeTab("chat", "primary");
  const card = document.querySelector<HTMLElement>('.chat-log [data-message-id="' + CSS.escape(id) + '"]');
  if (card) { card.scrollIntoView({ block: "center", behavior: "smooth" }); }
  else ui.notifications!.info("Open the pending Combat Tools resolution card in chat.");
}

let lampTimer: ReturnType<typeof setTimeout> | undefined;
function createEKG(state: ReturnType<typeof vitalState> | "unknown", compact = false) {
  const trace = createEKGTrace(state);
  trace.setAttribute("tabindex", "0"); trace.setAttribute("role", "button");
  const syncPlayback = () => {
    trace.classList.toggle("is-paused", ekgPaused);
    trace.setAttribute("aria-pressed", String(ekgPaused));
    trace.setAttribute("aria-label", (ekgPaused ? "Resume" : "Pause") + (compact ? " EKG animation." : " EKG animation. Focus or hover to reveal hit points."));
  };
  const togglePlayback = () => { setEKGPaused(!ekgPaused); if (compact) medicalSignature = ""; syncPlayback(); };
  trace.addEventListener("click", togglePlayback);
  trace.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); togglePlayback(); }
  });
  syncPlayback();
  return trace;
}
function vitals(actor: Actor | undefined, states: ReturnType<typeof indicatorState>, data: HUDConditions) {
  const box = element("div", "pneuma-eye-vitals");
  const { hp, max, valid, state } = readHUDVitals(actor);
  box.dataset.state = state;
  box.append(element("div", "pneuma-eye-medical-label", "Vitals"));
  const reading = element("div", "pneuma-eye-hp");
  reading.append(element("strong", "", valid ? String(hp) : "—"), element("span", "", valid ? " / " + max : " / —"));
  box.append(reading);
  box.classList.toggle("conceal-hp", !game.settings!.get(MODULE, "biomonitorShowHP"));
  const svg = createEKG(state);
  box.append(svg);
  const labels = { normal: "Normal", wounded: "Wounded", serious: "Seriously wounded", critical: "Critical", flatline: "Flatline", unknown: "HP unavailable" };
  box.append(element("div", "pneuma-eye-vital-state", labels[state]));
  const activeDrugs = new Set(data.drugs);
  const drugLights = element("div", "pneuma-eye-drug-lights");
  for (const drug of lastingDrugs.filter(drug => activeDrugs.has(drug.name))) {
    const light = element("span", "pneuma-eye-drug-light is-on");
    light.dataset.kind = drug.kind; light.dataset.effectKey = "drug:" + drug.name;
    light.title = drug.name;
    light.dataset.tooltip = light.title;
    light.setAttribute("role", "img"); light.setAttribute("aria-label", light.title);
    light.append(element("i", "fas " + drug.icon)); drugLights.append(light);
  }
  box.append(drugLights);
  const indicators = element("div", "pneuma-eye-lamps");
  let next = Infinity;
  for (const lamp of states.filter(lamp => lamp.on)) {
    const light = element("span", "pneuma-eye-lamp" + (lamp.on ? " is-on" : "") + (lamp.flashing ? " is-flashing" : ""));
    light.dataset.effectKey = "exposure:" + lamp.id;
    light.dataset.kind = lamp.id; light.title = lamp.name + (lamp.on ? " detected" : " inactive");
    light.setAttribute("role", "img"); light.setAttribute("aria-label", light.title);
    const icon = element("i", "fas " + lamp.icon); icon.setAttribute("aria-hidden", "true");
    light.append(icon, element("span", "", lamp.name)); indicators.append(light);
    if (lamp.id === "intrusion") {
      const bolt = element("i", "fas fa-bolt pneuma-intrusion-bolt"); bolt.setAttribute("aria-hidden", "true"); light.append(bolt);
    }
    if (actor?.isOwner && (lamp.id === "fire" || lamp.id === "intrusion")) {
      light.title += lamp.id === "fire" ? " · Right-click: Extinguish" : " · Right-click: Eject Netrunner";
      light.setAttribute("aria-label", light.title);
    }
    if (lamp.expires) next = Math.min(next, lamp.expires);
  }
  if (lampTimer) clearTimeout(lampTimer);
  if (Number.isFinite(next)) lampTimer = setTimeout(schedule, Math.max(10, next - Date.now() + 20));
  if (actor?.isOwner) bindStatusActions(indicators, actor, schedule);
  box.append(indicators);
  return box;
}

type EffectArrival = { key: string; name: string; icon: string; color: string };
let effectActor: string | undefined;
let previousEffects = new Set<string>();
const effectArrivals = new Map<string, { node: HTMLElement; animation: Animation }>();
let effectOverlay: HTMLElement | undefined;
function syncArrivalLights() {
  root?.querySelectorAll<HTMLElement>("[data-effect-key]").forEach(light => {
    light.classList.toggle("is-arriving", effectArrivals.has(light.dataset.effectKey!));
  });
}
function clearEffectArrivals() {
  for (const { node, animation } of effectArrivals.values()) { animation.cancel(); node.remove(); }
  effectArrivals.clear(); effectOverlay?.remove(); effectOverlay = undefined;
  syncArrivalLights();
}
function updateEffectArrivals(actor: Actor | undefined, data: HUDConditions) {
  const identity = actor?.uuid;
  const active: EffectArrival[] = lastingDrugs.filter(drug => (data?.drugs ?? []).includes(drug.name))
    .map(drug => ({key: "drug:" + drug.name, name: drug.name, icon: drug.icon, color: drug.kind === "drug" ? "#ff666b" : "#65e9a0"}));
  const colors = { poison: "#76ef69", radiation: "#ffe16b", biotoxin: "#d892ff", fire: "#ff853e", addict: "#ff666b", jacked: "#64f1df", intrusion: "#e1a0ff", unconscious: "#ead56c" };
  if (identity) for (const lamp of indicatorState(identity, data?.exposures ?? [], game.settings!.get(MODULE, "biomonitorFlashSeconds"), !!displayedEncounter())) {
    if (lamp.on) active.push({ key: "exposure:" + lamp.id, name: lamp.name, icon: lamp.icon, color: colors[lamp.id] });
  }
  const current = new Set(active.map(effect => effect.key));
  const enabled = hudAnimationsEnabled() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Opening or switching a monitor establishes a baseline; existing conditions are not new events.
  if (identity !== effectActor || !enabled) {
    clearEffectArrivals(); effectActor = identity; previousEffects = current; return;
  }
  for (const [key, arrival] of effectArrivals) if (!current.has(key)) {
    arrival.animation.cancel(); arrival.node.remove(); effectArrivals.delete(key);
  }
  for (const effect of active.filter(effect => !previousEffects.has(effect.key))) {
    const overlay = effectOverlay ??= element("div", "pneuma-eye-effect-arrivals");
    if (!overlay.isConnected) document.body.append(overlay);
    const node = element("div", "pneuma-eye-effect-arrival");
    node.dataset.effectKey = effect.key; node.style.color = effect.color;
    node.setAttribute("role", "img"); node.setAttribute("aria-label", effect.name + " detected");
    const glyph = element("i", "fas " + effect.icon); glyph.setAttribute("aria-hidden", "true");
    const beam = element("span", "pneuma-eye-effect-beam"); beam.setAttribute("aria-hidden", "true");
    node.append(glyph, beam); overlay.append(node);
    const animation = node.animate([
      {clipPath:"inset(0 0 100% 0)",opacity:1,offset:0},
      {clipPath:"inset(0)",opacity:1,offset:.22},
      {opacity:1,offset:.30,easing:"steps(1,end)"},
      {opacity:0,offset:.34,easing:"steps(1,end)"},
      {opacity:1,offset:.40,easing:"steps(1,end)"},
      {opacity:0,offset:.48,easing:"steps(1,end)"},
      {opacity:1,offset:.54,easing:"steps(1,end)"},
      {opacity:0,offset:.62,easing:"steps(1,end)"},
      {opacity:1,offset:.68},
      {clipPath:"inset(0)",opacity:1,offset:.9},
      {clipPath:"inset(49% 0)",opacity:0,offset:1}
    ], {duration:2400,easing:"linear"});
    effectArrivals.set(effect.key, {node, animation});
    animation.onfinish = () => {
      node.remove(); effectArrivals.delete(effect.key); syncArrivalLights();
      if (!effectArrivals.size) { effectOverlay?.remove(); effectOverlay = undefined; }
    };
  }
  previousEffects = current;
  if (!effectArrivals.size) { effectOverlay?.remove(); effectOverlay = undefined; }
  syncArrivalLights();
}

/** Flash-only notices have no queued row or dismiss button. */
const flashNotices = new Map<string, { row: HTMLElement; timer: ReturnType<typeof setTimeout> }>();
function removeFlashNotice(key: string): void {
  const notice = flashNotices.get(key);
  if (!notice) return;
  clearTimeout(notice.timer);
  notice.row.remove();
  flashNotices.delete(key);
  if (!flashNotices.size) document.getElementById("pneuma-hud-flashes")?.remove();
}
function showFlashNotice(notice: import("./hud-messages.js").HUDNotice, remove = false): void {
  const key = hudMessageKey(notice);
  removeFlashNotice(key);
  if (remove || (!game.settings!.get(MODULE, "eyeHUD") && notice.source !== "pneuma-turn-alert")) return;
  if(!notice.suppressDefaultSound)playNotificationSound("message");
  const row = element("div", "pneuma-hud-flash");
  row.setAttribute("role", "status");
  row.textContent = notice.text;
  let stack = document.getElementById("pneuma-hud-flashes");
  if (!stack) { stack = element("div", "pneuma-hud-flashes"); stack.id = "pneuma-hud-flashes"; document.body.append(stack); }
  stack.append(row);
  const animated = hudAnimationsEnabled() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animated) row.animate([
    { clipPath: "inset(0 0 100% 0)", opacity: 1, offset: 0 },
    { clipPath: "inset(0)", opacity: 1, offset: .18 },
    { clipPath: "inset(0)", opacity: 1, offset: .8 },
    { clipPath: "inset(49% 0)", opacity: 1, offset: .94 },
    { clipPath: "inset(50% 0)", opacity: 0, offset: 1 }
  ], { duration: 4000, fill: "forwards" });
  const timer = setTimeout(() => removeFlashNotice(key), 4000);
  flashNotices.set(key, { row, timer });
}

/** Animate the real text, retaining its layout slot and private recipient filtering. */
function animateIncomingMessages(rows: HTMLElement[]) {
  if(rows.some(row=>row.dataset.suppressDefaultSound!=="true"))playNotificationSound("message");
  if (!hudAnimationsEnabled() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const entries = rows.map(row => {
    const text = row.firstElementChild as HTMLElement;
    const bounds = text.getBoundingClientRect();
    const scale = Math.max(1, Math.min(3, (window.innerWidth - 48) / Math.max(1, bounds.width), window.innerHeight * .22 / Math.max(1, bounds.height)));
    return { text, bounds, scale, height: bounds.height * scale };
  });
  const totalHeight = entries.reduce((sum, entry) => sum + entry.height + 16, -16);
  let top = (window.innerHeight - totalHeight) / 2;
  for (const { text, bounds, scale, height } of entries) {
    const x = window.innerWidth / 2 - (bounds.left + bounds.width / 2);
    const y = top + height / 2 - (bounds.top + bounds.height / 2);
    top += height + 16;
    const center = `translate(${x}px, ${y}px) scale(${scale})`;
    const line = element("span", "pneuma-eye-scanline");
    line.setAttribute("aria-hidden", "true");
    text.append(line);
    const beam = line.animate([
      { top: "0%", opacity: 1, offset: 0 },
      { top: "100%", opacity: 1, offset: .07 },
      { top: "100%", opacity: 0, offset: .09 },
      { top: "50%", opacity: 0, offset: .70 },
      { top: "50%", opacity: 1, offset: .82 },
      { top: "50%", opacity: 1, offset: .85 },
      { top: "50%", opacity: 0, offset: .88 },
      { top: "0%", opacity: 1, offset: .90 },
      { top: "100%", opacity: 1, offset: .98 },
      { top: "100%", opacity: 0, offset: 1 }
    ], { duration: 6000, easing: "linear" });
    const arrival = text.animate([
      { transform: center, clipPath: "inset(0 0 100% 0)", opacity: 1, offset: 0 },
      { transform: center, clipPath: "inset(0)", opacity: 1, offset: .07 },
      { transform: center, clipPath: "inset(0)", opacity: 1, offset: .70 },
      { transform: center, clipPath: "inset(49% 0)", opacity: 1, offset: .82 },
      { transform: center, clipPath: "inset(49% 0)", opacity: 1, offset: .85 },
      { transform: center, clipPath: "inset(50% 0)", opacity: 0, offset: .88 },
      { transform: "none", clipPath: "inset(0 0 100% 0)", opacity: 0, offset: .89 },
      { transform: "none", clipPath: "inset(0 0 100% 0)", opacity: 1, offset: .90 },
      { transform: "none", clipPath: "inset(0)", opacity: 1, offset: .98 },
      { transform: "none", clipPath: "inset(0)", opacity: 1, offset: 1 }
    ], { duration: 6000, easing: "linear" });
    const cleanup = () => { beam.cancel(); line.remove(); };
    arrival.onfinish = cleanup;
    arrival.oncancel = cleanup;
  }
}

/** Read-only integration: Visual Tools owns optional screen effects. */
function neuralIntrusionActor(): string | undefined {
  const actor = actorInFocus();
  return actor?.isOwner && forceOutEntries(actor).length ? actor.uuid : undefined;
}
let publishedIntrusion: string | undefined;
function publishIntrusionState(): void {
  const actorUuid = neuralIntrusionActor();
  if (actorUuid === publishedIntrusion) return;
  publishedIntrusion = actorUuid;
  Hooks.callAll("pneumaCombatToolsNeuralIntrusionChanged", actorUuid);
}
function render() {
  publishIntrusionState();
  const incomingRows: HTMLElement[] = [];
  if (!game.settings!.get(MODULE, "eyeHUD")) {
    closeStatusActions();
    for (const key of flashNotices.keys()) removeFlashNotice(key);
    updateCrewButton(actorInFocus(), false, "Open Biomonitor");
    clearEffectArrivals(); effectActor = undefined; previousEffects.clear();
    sidebarResizeObserver.disconnect(); observedSidebar = null;
    positionSceneNavigation();
    if (root) dockResizeObserver.unobserve(root);
    attachments?.remove(); attachments = undefined;
    root?.remove(); root = undefined; hudBody = undefined; medicalSignature = messageSignature = "";
    if (lampTimer) clearTimeout(lampTimer);
    return;
  }
  const prefersMinimized = game.settings!.get(MODULE, "eyeHUDMinimized");
  const ownActor = actorInFocus();
  const actor = displayedActor();
  if (actor && medicalCache?.actor !== actor) {
    const disabled = Array.from(actor.items).flatMap(item => {
      if (String(item.type) !== "cyberware") return [];
      const markers = getItemMarkers(item);
      if (!markers.disabled && !markers.emp && !markers.cyberware) return [];
      return [{name: item.name ?? "Cyberware", detail: [markers.emp?.label, markers.cyberware?.label, markers.disabled?.description].filter(Boolean).join("; ") || "Disabled", item}];
    });
    medicalCache = {actor, data: collectHUDConditions(actor), grapples: grappleHUD(actor), disabled};
  }
  const data: HUDConditions = actor ? medicalCache!.data : { medical: [], situational: [], drugs: [], exposures: [] };
  const shared = !!actor && actor.uuid !== ownActor?.uuid;
  const monitor = !!actor;
  type AlertEntry = { suppressDefaultSound?:boolean; key: string; text: string; open?: () => void; clear: () => void };
  const messages: AlertEntry[] = [
    ...listHUDMessages().filter(message=>!message.actor||message.actor===ownActor?.uuid).map(message => ({ key: hudMessageKey(message), text: message.text, suppressDefaultSound:message.suppressDefaultSound, ...(message.chatMessage?{open:()=>openCard(message.chatMessage!)}:{}),clear: () => dismissHUDMessage(message.source, message.id) }))
  ];
  const minimized = prefersMinimized;
  const rows = minimized ? [] : monitor && actor ? eyeConditions(actor, data) : [];
  const panel = root ??= element("section", "pneuma-eye-hud");
  panel.id = "pneuma-eye-hud"; panel.setAttribute("aria-label", "Biomonitor · " + (actor?.name ?? "No character") + (shared ? " · Biomonitor link" : ""));
  const header = element("header", "pneuma-eye-header");
  panel.classList.toggle("is-shared", shared);
  panel.classList.add("is-docked");
  if (game.user?.isGM && !minimized) {
    const send = control("", () => { void openHUDMessageDialog().catch(error => ui.notifications!.error(String(error))); });
    send.append(element("i", "fas fa-envelope"));
    send.setAttribute("aria-label", "Send HUD Message");
    send.title = "Send a message to connected players";
    header.append(send);
  }
  delete panel.dataset.vitalState;
  if (minimized && monitor && actor && !integratedHUD()) {
    const mini = element("div", "pneuma-eye-vitals pneuma-eye-mini-vitals");
    const { state } = readHUDVitals(actor);
    mini.dataset.state = state;
    panel.dataset.vitalState = state;
    mini.append(createEKG(state, true));
    header.append(mini);
  }
  if (!(minimized && integratedHUD())) {
    const toggle = control(minimized ? "" : "−", async () => {
      await game.settings!.set(MODULE, "eyeHUDMinimized", !minimized);
      schedule();
    });
    toggle.setAttribute("aria-label", minimized ? "Expand status HUD" : "Minimize status HUD");
    toggle.title = minimized ? (messages[0]?.text ?? "Open status HUD") : "Minimize status HUD";
    if (minimized) { toggle.append(biomonIcon()); }
    header.append(toggle);
  }
  panel.classList.toggle("is-minimized", minimized);
  panel.classList.toggle("has-mini-vitals", minimized && monitor);
  panel.classList.toggle("has-alert", messages.length > 0);
  const body = hudBody ??= element("div", "pneuma-eye-body");
  const extras = attachments ??= element("div", "pneuma-eye-attachments");
  extras.id = "pneuma-eye-attachments";
  const identity = extras.querySelector(".pneuma-eye-identity");
  if (actor && !integratedHUD() && (game.user?.isGM || shared)) {
    const name = identity ?? element("div", "pneuma-eye-identity");
    name.textContent = actor.name + (shared ? " · BIOMONITOR LINK" : "");
    if (!identity) extras.prepend(name);
  } else identity?.remove();
  const nextMessages = JSON.stringify([ownActor?.name, messages.map(message => [message.key, message.text])]);
  if (nextMessages !== messageSignature) {
    const previouslyShown = new Map(Array.from(extras.querySelectorAll<HTMLElement>("[data-notice-key]")).map(row => [row.dataset.noticeKey, row]));
    const messageArea = element("div", "pneuma-eye-notifications");
    messageArea.setAttribute("aria-label", "Private notifications for " + (ownActor?.name ?? game.user?.name ?? "you"));
    for (const message of messages.slice(0, 3)) {
      const existing = previouslyShown.get(message.key);
      if (existing?.dataset.noticeText === message.text) {
        messageArea.append(existing);
        continue;
      }
      const row = element("div", "pneuma-eye-notification" + (message.open ? " is-attack" : ""));
      row.dataset.noticeKey = message.key; row.dataset.noticeText = message.text;
      row.dataset.suppressDefaultSound=String(!!message.suppressDefaultSound);
      incomingRows.push(row);
      const text = message.open ? control(message.text, message.open) : element("span", "", message.text);
      if (message.open) text.setAttribute("aria-label", "Incoming attack: open chat card");
      row.append(text);
      const clear = control("×", () => { message.clear(); messageSignature = ""; render(); });
      clear.setAttribute("aria-label", "Clear notification: " + message.text);
      row.append(clear); messageArea.append(row);
    }
    const previous = extras.querySelector(".pneuma-eye-notifications");
    if (previous) previous.replaceWith(messageArea); else extras.append(messageArea);
    messageSignature = nextMessages;
  }
  if (!minimized) {
    const disabled = actor ? medicalCache!.disabled : [];
    const lampStates = monitor ? indicatorState(actor!.uuid, data.exposures,
      game.settings!.get(MODULE, "biomonitorFlashSeconds"), !!displayedEncounter()) : [];
    const grappleRows = actor ? [...medicalCache!.grapples,...movementHUD(actor)] : [];
    const nextMedical = JSON.stringify([monitor, actor?.uuid, actor?.isOwner, grappleRows, data,
      actor && foundry.utils.getProperty(actor, "system.derivedStats.hp"), rows,
      disabled.map(entry => [entry.item?.id, entry.name, entry.detail]), lampStates, actor && forceOutEntries(actor),
      game.settings!.get(MODULE, "biomonitorShowHP")]);
    if (nextMedical !== medicalSignature) {
      closeStatusActions();
      const medical = element("div", "pneuma-eye-medical");
      const vitalColumn = element("div", "pneuma-eye-vitals-column");
      if (monitor) vitalColumn.append(vitals(actor, lampStates, data));
      medical.append(vitalColumn);
      const conditions = element("div", "pneuma-eye-conditions");
      conditions.append(element("div", "pneuma-eye-medical-label", "Biological Scan"));
      for (const notice of rows) {
        const text = notice.detail === "View actor sheet for details." ? notice.title : notice.title + " — " + notice.detail;
        const row = control("", () => { if (actor?.isOwner) actor.sheet?.render(true); });
        const glyph = element("span", "pneuma-eye-glyph", "+");
        glyph.setAttribute("aria-hidden", "true");
        if (notice.icon) { glyph.textContent = ""; const img = document.createElement("img"); img.src = notice.icon; img.alt = ""; glyph.append(img); }
        row.append(glyph, element("span", "pneuma-eye-condition-text", text));
        row.className = "pneuma-eye-condition"; row.title = text;
        conditions.append(row);
    }
    if (!rows.length) conditions.append(element("div", "pneuma-eye-condition-empty", "No Active Pathology"));
    if (monitor) medical.append(conditions);
    const cyber = element("div", "pneuma-eye-cyber");
    const cyberHeading = element("div", "pneuma-eye-cyber-heading");
    cyberHeading.append(element("div", "pneuma-eye-medical-label", "Implant Integrity"));
    cyber.append(cyberHeading);
    for (const entry of disabled) {
      const row = control(entry.name + (entry.detail === "Disabled — EMP" ? " — Disabled — EMP" : ""), () => { if (actor?.isOwner) entry.item?.sheet?.render(true); });
      row.className = "pneuma-eye-condition pneuma-eye-cyber-disabled";
      row.title = entry.name + " — " + (entry.detail || "Disabled");
      cyber.append(row);
  }
    if (!disabled.length) cyber.append(element("div", "pneuma-eye-condition-empty", "All Systems Normal"));
    if (monitor) medical.append(cyber);
    const previousMedical = body.querySelector(".pneuma-eye-medical");
    if (monitor || grappleRows.length) {
      if (previousMedical) previousMedical.replaceWith(medical); else body.prepend(medical);
    } else previousMedical?.remove();
    body.querySelector(".pneuma-eye-status-dock")?.remove();
    const statuses = [...data.situational, ...grappleRows.map(row => ({title: row.text, detail: row.detail}))];
    if (statuses.length) {
      const dock = element("div", "pneuma-eye-status-dock");
      dock.setAttribute("role", "group");
      dock.setAttribute("aria-label", "Statuses");
      for (const status of statuses) {
        const tile = element("span", "pneuma-eye-situation", status.title);
        tile.title = status.detail;
        dock.append(tile);
      }
      (monitor ? medical : body).append(dock);
    }
    medicalSignature = nextMedical;
  }
  }
  if (!minimized && body.parentElement !== panel) panel.append(body);
  else if (minimized) { closeStatusActions(); body.remove(); }
  // Expanded HUD has no header row. Controls share the Implant Integrity label.
  const previousControls = Array.from(panel.querySelectorAll(".pneuma-eye-header, .pneuma-eye-inline-controls"));
  const controlParent = minimized ? panel : panel.querySelector(".pneuma-eye-cyber-heading") ?? panel;
  header.className = minimized ? "pneuma-eye-header" : "pneuma-eye-inline-controls";
  header.removeAttribute("title"); header.removeAttribute("aria-label");
  if (previousControls.length !== 1 || previousControls[0]?.outerHTML !== header.outerHTML || previousControls[0]?.parentElement !== controlParent) {
    previousControls.forEach(controls => controls.remove()); controlParent.append(header);
  }
  panel.classList.toggle("is-integrated-mini", minimized && integratedHUD());
  updateCrewButton(actor, messages.length > 0, messages[0]?.text ?? "Biomonitor", shared);
  if (panel.parentElement !== document.body) {
    document.body.append(panel);
    dockResizeObserver.observe(panel);
  }
  extras.classList.toggle("is-minimized", minimized);
  extras.classList.toggle("is-integrated", leftAlignedMessages());
  if (!extras.isConnected) document.body.append(extras);
  dockHUD(panel);
  animateIncomingMessages(incomingRows);
  updateEffectArrivals(actor, data);
}
export function registerEyeHUD() {
  const closeCrewBiomonitor = () => {
    if (!integratedHUD()) return;
    ++crewBiomonitorRequest;
    if (game.settings!.get(MODULE, "eyeHUD") && !game.settings!.get(MODULE, "eyeHUDMinimized")) {
      root?.classList.add("is-integrated-mini");
      void game.settings!.set(MODULE, "eyeHUDMinimized", true);
    }
  };
  new MutationObserver(scheduleDock).observe(document.body, {attributeFilter:["data-pneuma-weather-open","data-pneuma-weather-ready"]});
  document.addEventListener("pneumaCrewMapOpened", closeCrewBiomonitor);
  document.addEventListener("pneumaCrewWeatherOpened", closeCrewBiomonitor);
  document.addEventListener("pneumaCrewNetrunnerOpened", () => { closeCrewBiomonitor(); scheduleDock(); });
  registerHUDMessages(schedule, showFlashNotice);
  const module = game.modules!.get(MODULE) as unknown as {api?: Record<string, unknown>};
  module.api = {...module.api, getNeuralIntrusionActor: neuralIntrusionActor, hasMonitorExposure, hasNeuralIntrusion:(actor:Actor)=>forceOutEntries(actor).length>0};
  const crewActive = !!game.modules?.get("pneuma-crewtools")?.active;
  game.settings!.register<boolean, typeof MODULE, "crewHUDIntegration">(MODULE, "crewHUDIntegration", { name: "Integrate with Pneuma’s Crew Tools HUD", hint: "Minimize Biomonitor into Crew Tools’ HUD. Falls back to the normal control when that HUD is unavailable.", scope: "user" as NativeSettingScope, config: crewActive, type: Boolean, default: true, onChange: schedule });
  game.settings!.register<string, typeof MODULE, "eyeHUDDock">(MODULE, "eyeHUDDock", { name: "Biomonitor position", hint: "Choose the top-left or top-right corner.", scope: "user" as NativeSettingScope, config: true, type: String, choices: { right: "Top right", left: "Top left" }, default: "left", onChange: schedule });
  Hooks.once("ready", () => {
    const entry = game.modules?.get("pneuma-crewtools");
    const api = (entry as unknown as { api?: { hudShortcuts?: CrewShortcutAPI } } | undefined)?.api?.hudShortcuts;
    if (entry?.active && api?.version === 1) {
      crewShortcuts = api;
      api.subscribe(schedule);
      api.subscribePopupLayout?.(scheduleDock);
    }
    for (const id of ["scene-controls", "controls", "navigation"]) { const node = document.getElementById(id); if (node) dockResizeObserver.observe(node); }
    schedule();
  });
  Hooks.on("renderSceneNavigation", schedule);
  Hooks.on("renderSceneControls", schedule);
  game.settings!.register<boolean, typeof MODULE, "biomonitorShowHP">(MODULE, "biomonitorShowHP", { name: "Show Biomonitor HP numbers", hint: "When off, hover over or focus the heartbeat animation to reveal current and maximum HP.", scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true, onChange: schedule });
  game.settings!.register<boolean, typeof MODULE, "forcePlayerHUDAnimations">(MODULE, "forcePlayerHUDAnimations", { name: "Force animated HUD messages for players", hint: "Hide the players’ animation setting and keep HUD message and effect animations enabled for them. GMs keep their own preference. Device reduced-motion preferences still apply.", scope: "world", config: true, type: Boolean, default: false, onChange: () => { syncAnimationSettingVisibility(); schedule(); } });
  onCombatSettingsRender(syncAnimationSettingVisibility);
  game.settings!.register<boolean, typeof MODULE, "eyeHUDAnimateMessages">(MODULE, "eyeHUDAnimateMessages", { name: "Animate HUD messages and effect icons", hint: "Briefly show new effects in center of screen", scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true, onChange: () => {
    clearEffectArrivals();
    attachments?.querySelectorAll<HTMLElement>(".pneuma-eye-notification > :first-child").forEach(text => text.getAnimations().forEach(animation => animation.cancel()));
    schedule();
  } });
  game.settings!.register<boolean, typeof MODULE, "eyeHUDMinimized">(MODULE, "eyeHUDMinimized", { scope: "user" as NativeSettingScope, config: false, type: Boolean, default: false, onChange: schedule });
  game.settings!.register<number, typeof MODULE, "biomonitorFlashSeconds">(MODULE, "biomonitorFlashSeconds", { name: "Biomonitor indicator flash duration", hint: "Seconds to flash a newly detected effect; ongoing conditions remain lit afterward. Zero disables flashing.", scope: "user" as NativeSettingScope, config: true, type: Number, default: 8, range: { min: 0, max: 60, step: 1 } });
  Hooks.on("pneumaCombatToolsExposure", (uuid: string, kind: LampId) => {
    signalExposure(uuid, kind, game.settings!.get(MODULE, "biomonitorFlashSeconds"), !!displayedEncounter());
    if(effectActor===uuid){const key="exposure:"+kind;previousEffects.delete(key);const arrival=effectArrivals.get(key);arrival?.animation.cancel();arrival?.node.remove();effectArrivals.delete(key);}
    schedule();
  });
  game.settings!.register<boolean, typeof MODULE, "eyeHUD">(MODULE, "eyeHUD", { name: "Show Biomonitor", hint: "Show your vitals, conditions, statuses and private notifications.", scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true, onChange: schedule });
  Hooks.on("pneumaCombatBarDockChanged", schedule);
  for (const hook of ["controlToken", "canvasReady", "createToken", "deleteToken"] as const) Hooks.on(hook, schedule);
  Hooks.on("updateUser", (user: User, changes) => { if (user.id === game.user?.id && !netCommandOnly(changes)) schedule(); });
  Hooks.on("updateToken", (token: TokenDocument, changes: Record<string, unknown>) => {
    if (hoveredHUDToken?.document !== token && !canvas!.tokens?.controlled.some(controlled => controlled.document === token) && (game.user?.isGM || !(token.actor?.isOwner || token.actorId === game.user?.character?.id))) return;
    if (tokenPositionOnly(changes)) schedulePosition();
    else schedule();
  });
  Hooks.on("hoverToken", (token: Token, entered: boolean) => {
    if (entered) hoveredHUDToken = token;
    else if (hoveredHUDToken === token) hoveredHUDToken = undefined;
    schedule();
  });
  Hooks.on("canvasTearDown", () => { hoveredHUDToken = undefined; schedule(); });
  Hooks.on("updateCombat", (combat: Combat, change) => {
    if (combat?.id === displayedEncounter()?.id && change?.round !== undefined) { clearRoundExposures(); schedule(); }
  });
  for (const hook of ["updateCombatant", "updateScene", "updateCombat", "deleteCombat", "deleteScene"] as const) Hooks.on(hook, schedule);
  for (const hook of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect", "updateActor"] as const) {
    Hooks.on(hook, (doc: Actor | Item | ActiveEffect) => {
      const changed = [doc.uuid, doc.parent?.uuid, doc.parent?.parent?.uuid];
      if ([actorInFocus(), displayedActor(), hoveredHUDToken?.actor].some(actor => actor && changed.includes(actor.uuid))) schedule();
    });
  }
  Hooks.on("createChatMessage", (message:ChatMessage)=>{void queueIncomingAttack(message).catch(error=>console.error(MODULE,"Incoming attack notice failed",error));if(foundry.utils.getProperty(message,"flags.pneuma-combattools.quickhack"))schedule();});
  Hooks.on("updateChatMessage", refreshChatNotice);
  Hooks.on("deleteChatMessage", (message: ChatMessage) => { dismissHUDMessage(ATTACK_NOTICE_SOURCE,message.id!);if(foundry.utils.getProperty(message,"flags.pneuma-combattools.quickhack")) schedule(); });
  for (const hook of ["renderSidebar", "collapseSidebar"] as const) Hooks.on(hook, scheduleDock);
  window.addEventListener("resize", scheduleDock);
}

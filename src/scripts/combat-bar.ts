import type {NativeSettingScope} from "./user-scope.js";
import {netCommandOnly,tokenPositionOnly,updateTouchesPath} from "./update-path.js";
import {openCombatBarSettings} from "./combat-bar-settings.js";
import {barCombat, barEntries, canEndTurn, netCombatContext, movementMode, MOVEMENT_MODES, registerBarMovement, validMode, type BarEntry} from "./combat-bar-state.js";
import {requestEndTurn,registerBarTurns} from "./combat-bar-turn.js";
import {vitalState} from "./biomonitor.js";
import {bindRosterEKGPreview, clearRosterEKGPreview} from "./ekg-hover.js";
import {showBarStatuses,showBarControls,showBarInitiative,closeBarFlyout,invalidateBarStatuses,leaveBarFlyout,navigateBarEntry} from "./combat-bar-flyout.js";

const DEFAULT_TURN_GLOW = "#ffcf33";
const MODULE = "pneuma-combattools";
interface SceneTokenArt {
  showDynamic?(image:HTMLImageElement, token:TokenDocument):boolean;
}

function showBarTokenArt(image:HTMLImageElement, token:TokenDocument):boolean {
  const sceneTools = game.modules?.get("pneuma-scenetools") as {active:boolean; api?:{tokenArt?:SceneTokenArt}} | undefined;
  if (!sceneTools?.active) return false;

  return sceneTools.api?.tokenArt?.showDynamic?.(image,token) === true;
}

const PORTRAIT_SIZES = {
  32: "Small (32 px)",
  40: "Medium (40 px)",
  48: "Large (48 px)",
  60: "Match native macro buttons (60 px)",
  64: "Extra large (64 px)",
  80: "Huge (80 px)",
  96: "Maximum (96 px)",
};
let root: HTMLElement | undefined;
let observer: ResizeObserver | undefined;
let players: HTMLElement | null = null;
let frame = 0;
let healthFrame = 0;
let displayedEntries:BarEntry[]=[];
const healthActors=new Set<string>();
function refreshActor(actor:Actor,changes:Record<string,unknown>):void {
  const structural=["name","img","ownership","type"].some(path=>updateTouchesPath(changes,path));
  if(!structural&&!updateTouchesPath(changes,"system"))return;
  const matches=(candidate:Actor|null|undefined)=>candidate?.uuid===actor.uuid;
  const combat=barCombat();
  const relevant=combat
    ? combat.turns.some(c=>matches(c.actor)||matches(c.token?.actor))
    : Array.from(game.users?.values()??[]).some(u=>(game.user?.isGM?u.active&&!u.isGM:u.id===game.user?.id)&&matches(u.character));
  if(!relevant)return;
  if(structural){refresh();return;}
  if(!root)return;
  healthActors.add(actor.uuid);
  if(!healthFrame)healthFrame=requestAnimationFrame(()=>{
    healthFrame=0;
    if(!frame&&root){
      const entries=new Map(displayedEntries.filter(entry=>healthActors.has((entry.token?.actor??entry.combatant?.actor??entry.actor)?.uuid??"")).map(entry=>[entry.id,entry]));
      root.querySelectorAll<HTMLElement>("li[data-entry-id]").forEach(row=>{const entry=entries.get(row.dataset.entryId!);if(entry)updateHealth(row,entry);});
    }
    healthActors.clear();
  });
}
let positionFrame = 0;
function schedulePosition(): void {
  if (!positionFrame) positionFrame = requestAnimationFrame(() => { positionFrame = 0; position(); });
}
let renderKey = "";
let turnPending = false;
let encounterPending = false;
let modePending = false;
let hold: {timer: number; pointer: number; x: number; y: number} | undefined;
let suppressClick = false;
const report = (error: unknown) => ui.notifications!.error(error instanceof Error ? error.message : String(error));

// Retain native application nodes and listeners, restoring their original slots on exit.
let bottomDock: HTMLElement | undefined;
let playersButton: HTMLButtonElement | undefined;
const nativeSlots = new Map<HTMLElement, Comment>();
let leftColumn: {element: HTMLElement; minWidth: string; priority: string} | undefined;
function restoreBottomDock(): void {
  document.body.classList.remove("pneuma-dock-full-width");
  document.body.style.removeProperty("--pneuma-dock-space");
  for (const [element, slot] of nativeSlots) {
    const current = element.isConnected ? element : document.getElementById(element.id);
    if (current && slot.parentNode) slot.replaceWith(current);
    else slot.remove();
  }
  nativeSlots.clear();
  if (leftColumn) {
    const {element, minWidth, priority} = leftColumn;
    if (minWidth) element.style.setProperty("min-width", minWidth, priority);
    else element.style.removeProperty("min-width");
    leftColumn = undefined;
  }
  if (root && bottomDock?.contains(root)) document.body.append(root);
  bottomDock?.remove(); bottomDock = undefined; playersButton = undefined;
}
function syncBottomDock(enabled: boolean, size: number): void {
  if (!enabled) {restoreBottomDock(); return;}
  if (!root) return;
  if (!bottomDock) {
    // Players contributes to the native left column width. Preserve it before
    // relocating the panel so scene navigation cannot slide over left-side HUDs.
    const column = document.getElementById("ui-left");
    if (column) {
      leftColumn = {element: column, minWidth: column.style.getPropertyValue("min-width"), priority: column.style.getPropertyPriority("min-width")};
      const width = getComputedStyle(column).width;
      if (Number.parseFloat(width) > 0) column.style.setProperty("min-width", width);
    }
    bottomDock = document.createElement("div");
    bottomDock.id = "pneuma-bottom-dock";
    bottomDock.className = "app";
    playersButton = button("", "Players", "players");
    playersButton.setAttribute("aria-controls", "players");
    playersButton.setAttribute("aria-expanded", "false");
    const icon = document.createElement("i");
    icon.className = "fas fa-users";
    playersButton.append(icon);
    playersButton.addEventListener("click", () => {
      const open = bottomDock!.classList.toggle("players-open");
      playersButton!.setAttribute("aria-expanded", String(open));
      if (open) {
        // players-control derives native filtering and the heading from this saved mode.
        void game.settings!.set(MODULE, "playersMode", "all")
          .catch(report);
      }
    });
    bottomDock.append(playersButton, root);
    document.body.append(bottomDock);
  }
  bottomDock.style.setProperty("--portrait-size", `${size}px`);
  bottomDock.classList.toggle("resize-macros", game.settings!.get(MODULE, "combatBarResizeMacros"));
  for (const [element, slot] of nativeSlots) {
    if (!element.isConnected) {
      nativeSlots.delete(element);
      const replacement = document.getElementById(element.id);
      if (replacement) nativeSlots.set(replacement, slot);
      else slot.remove();
    }
  }
  for (const id of ["players", "hotbar"]) {
    const element = document.getElementById(id);
    if (!element || element.parentElement === bottomDock) continue;
    if (!nativeSlots.has(element)) {
      const slot = document.createComment(`pneuma-${id}-slot`);
      element.before(slot); nativeSlots.set(element, slot);
    }
    bottomDock.append(element);
  }
  playersButton!.disabled = !document.getElementById("players");
  observer?.observe(bottomDock);
}
function closeDockPlayers(): void {
  bottomDock?.classList.remove("players-open");
  playersButton?.setAttribute("aria-expanded", "false");
}

function cancelHold(): void {
  if (hold) window.clearTimeout(hold.timer);
  hold = undefined;
}

function position(): void {
  if (!root) return;
  const sidebar = document.getElementById("sidebar")?.getBoundingClientRect();
  const edge = sidebar?.width ? sidebar.left : window.innerWidth;
  const controls = document.getElementById("controls");
  const layers: number[] = [];
  for (let node: HTMLElement | null = controls; node; node = node.parentElement) {
    const z = Number.parseInt(getComputedStyle(node).zIndex); if (Number.isFinite(z) && z > 0) layers.push(z);
  }
  root.style.zIndex = String(layers.length ? Math.max(0, Math.min(...layers) - 1) : 19);
  const dockSurface = root.closest<HTMLElement>("#pvt-bottom-dock, #pneuma-bottom-dock");
  if (dockSurface) {
    observer?.observe(dockSurface);
    root.style.setProperty("--pct-dock-popup-bottom", (window.innerHeight - dockSurface.getBoundingClientRect().top + 5) + "px");
  }
  if (root.parentElement?.id === "pvt-dock-combat") {
    for (const property of ["left","right","top","bottom","max-height","max-width"]) root.style.removeProperty(property);
    positionTurnIndicators(); return;
  }
  if (root.dataset.dock === "bottom-docked" && bottomDock) {
    const fullWidth = game.settings!.get(MODULE, "combatBarFullWidth");
    document.body.classList.toggle("pneuma-dock-full-width", fullWidth);
    bottomDock.style.zIndex = root.style.zIndex;
    bottomDock.style.right = (fullWidth ? 8 : Math.max(8, window.innerWidth - edge + 8)) + "px";
    const space = fullWidth ? `${Math.ceil(bottomDock.getBoundingClientRect().height) + 16}px` : "";
    if (document.body.style.getPropertyValue("--pneuma-dock-space") !== space) {
      if (space) document.body.style.setProperty("--pneuma-dock-space", space);
      else document.body.style.removeProperty("--pneuma-dock-space");
    }
    for (const property of ["left", "right", "top", "bottom", "max-height", "max-width"]) root.style.removeProperty(property);
    positionTurnIndicators(); return;
  }
  if (root.dataset.dock === "top-center") {
    const crew = document.getElementById("pneuma-crewtools-calendar")?.getBoundingClientRect();
    const start = crew?.width ? crew.right : 0;
    root.style.right = root.style.bottom = "auto";
    root.style.maxWidth = Math.max(0, edge - start - 16) + "px";
    const left = Math.max(start + 8, (start + edge - root.offsetWidth) / 2);
    root.style.left = left + "px";
    const nav = document.getElementById("navigation")?.getBoundingClientRect();
    const top = nav?.height && nav.top < 8 + root.offsetHeight && nav.right > left && nav.left < left + root.offsetWidth ? Math.max(8, nav.bottom + 8) : 8;
    root.style.top = top + "px";
    root.style.maxHeight = Math.max(0, window.innerHeight - top - 8) + "px";
    positionTurnIndicators(); return;
  }
  if (root.dataset.dock === "top-right") {
    root.style.left = "auto"; root.style.bottom = "auto"; root.style.top = "8px";
    root.style.right = Math.max(8, window.innerWidth - edge + 8) + "px";
    root.style.maxHeight = Math.max(100, window.innerHeight - 24) + "px";
    root.style.maxWidth = Math.max(150, edge - 24) + "px";
    positionTurnIndicators(); return;
  }
  root.style.top = "auto"; root.style.right = "auto";
  const anchor = players?.getBoundingClientRect();
  const visible = anchor && anchor.width > 0 && anchor.height > 0;
  let top = visible ? anchor.top : window.innerHeight - 12;
  // Horizontal portraits extend over the macro area when Players is collapsed.
  const hotbar = document.getElementById("hotbar");
  const macros = hotbar?.getBoundingClientRect();
  if (root.dataset.orientation === "horizontal" && macros && macros.width > 0 && macros.height > 0
      && getComputedStyle(hotbar!).visibility !== "hidden"
      && 15 + root.offsetWidth > macros.left && 15 < macros.right) {
    top = Math.min(top, macros.top);
  }
  root.style.left = "15px";
  root.style.bottom = String(window.innerHeight - top + 6) + "px";
  const mainControls = Array.from(controls?.querySelectorAll<HTMLElement>(":scope > ol.main-controls > li, :scope > ol > li.scene-control") ?? [])
    .map(button => button.getBoundingClientRect()).filter(bounds => bounds.width > 0 && bounds.height > 0);
  const controlsBottom = mainControls.length ? Math.max(...mainControls.map(bounds => bounds.bottom)) : controls?.getBoundingClientRect().bottom ?? 8;
  root.style.maxHeight = root.dataset.orientation === "vertical"
    ? Math.max(0, top - 6 - controlsBottom - 8) + "px"
    : Math.max(100, top - 16) + "px";
  root.style.maxWidth = `${Math.max(150, (sidebar?.width ? sidebar.left : window.innerWidth) - 30)}px`;
  positionTurnIndicators();
}

function positionTurnIndicators(): void {
  const end = root?.querySelector<HTMLElement>(".pneuma-bar-end");
  const active = root?.querySelector<HTMLElement>("li.active");
  const list = root?.querySelector("ol");
  const glow = root?.querySelector<HTMLElement>(".pneuma-turn-glow");
  if (!glow || !active || !list || !root) return;
  const row = active.getBoundingClientRect(), bounds = list.getBoundingClientRect();
  const horizontal = root.dataset.orientation === "horizontal";
  // Only the list's scrolling axis determines visibility. Themes and scrollbars can
  // make the portrait slightly wider/taller than the list on the other axis.
  glow.hidden = horizontal ? row.right <= bounds.left || row.left >= bounds.right
    : row.bottom <= bounds.top || row.top >= bounds.bottom;
  // Draw outside the scroll container, including for users without End Turn.
  if (!glow.hidden) {
    glow.style.left = row.left + "px";
    glow.style.top = row.top + "px";
    glow.style.width = row.width + "px";
    glow.style.height = row.height + "px";
  }
  if (!end) return;
  end.hidden = glow.hidden;
  const bar = root.getBoundingClientRect();
  const topRight = root.dataset.dock === "top-right";
  const x = horizontal ? row.left + (row.width - 56) / 2 : topRight ? bar.left - 60 : bar.right + 4;
  const topDock = topRight || root.dataset.dock === "top-center";
  const y = horizontal ? topDock ? bar.bottom + 4 : bar.top - 28 : row.top + (row.height - 24) / 2;
  // Viewport coordinates keep the control out of app/scroll clipping in themed HUDs.
  end.style.position = "fixed";
  end.style.left = Math.max(4, Math.min(window.innerWidth - 60, x)) + "px";
  end.style.top = Math.max(4, Math.min(window.innerHeight - 28, y)) + "px";
  end.style.right = end.style.bottom = "auto";
  if (root.closest("#pvt-bottom-dock, #pneuma-bottom-dock")) {
    end.style.top = "auto";
    end.style.bottom = "var(--pct-dock-popup-bottom)";
  }
}

function button(text: string, title: string, action: string): HTMLButtonElement {
  const control = document.createElement("button");
  control.type = "button";
  if (action !== "players") control.classList.add("ui-control");
  control.textContent = text;
  control.title = title;
  control.setAttribute("aria-label", title);
  control.dataset.action = action;
  return control;
}

function iconButton(glyph: string, title: string, action: string): HTMLButtonElement {
  const control = button("", title, action);
  control.classList.add("icon", "fa-solid", glyph);
  return control;
}

function barHealth(entry:BarEntry):{hp:number;max:number}|undefined {
 const actor=entry.token?.actor??entry.combatant?.actor??entry.actor;
 if(!actor||!game.user||(!game.user.isGM&&!actor.testUserPermission(game.user,"OWNER")))return;
 const hp=Number(foundry.utils.getProperty(actor,"system.derivedStats.hp.value")),max=Number(foundry.utils.getProperty(actor,"system.derivedStats.hp.max"));
 if(Number.isFinite(hp)&&Number.isFinite(max)&&max>0)return {hp,max};
}
function updateHealth(element:HTMLElement,entry:BarEntry):void {
 const health=barHealth(entry);let strip=element.querySelector<HTMLElement>(".pneuma-bar-health");
 if(!health){strip?.remove();return;}if(!strip){strip=document.createElement("div");strip.className="pneuma-bar-health";strip.append(document.createElement("span"));element.append(strip);}
 const {hp,max}=health;strip.style.setProperty("--health-fill",Math.max(0,Math.min(100,hp/max*100))+"%");strip.dataset.state=vitalState(hp,max);strip.title=hp+" / "+max+" HP";strip.setAttribute("role","meter");strip.setAttribute("aria-label","Hit points");strip.setAttribute("aria-valuemin","0");strip.setAttribute("aria-valuemax",String(max));strip.setAttribute("aria-valuenow",String(Math.max(0,Math.min(max,hp))));strip.setAttribute("aria-valuetext",strip.title);
}

function awaitingInitiative(entry: BarEntry): boolean {
  return !!entry.combatant && entry.combatant.initiative == null;
}

function row(entry: BarEntry): HTMLElement {
  const element = document.createElement("li");
  element.className = "combatant";
  element.dataset.entryId = entry.id;
  element.classList.toggle("active", entry.active);
  element.classList.toggle("is-hidden", entry.hidden);
  element.classList.toggle("defeated", entry.defeated);
  element.classList.toggle("controlled", !!entry.token?.controlled);
  if (entry.active) element.setAttribute("aria-current", "step");
  const title = game.settings!.get(MODULE, "combatBarNameOnly") ? entry.name
    : `${entry.name} — click to select; hold to ping; Shift-click to pan; double-click for sheet${game.user?.isGM ? "; Shift-hold to pan players" : ""}`;
  const portrait = button("", title, "token");
  portrait.className = "pneuma-bar-token";
  portrait.disabled = !entry.token && !entry.combatant?.actor && !entry.actor;
  function portraitMedia(src: string, fallback?: string): HTMLImageElement | HTMLVideoElement {
    const media = /\.(webm|mp4|m4v|ogv)(?:[?#]|$)/i.test(src) ? document.createElement("video") : document.createElement("img");
    if (media instanceof HTMLVideoElement) {
      media.muted = true;
      media.playsInline = true;
      media.preload = "metadata";
    } else media.alt = "";
    media.draggable = false;
    media.width = media.height = 40;
    if (src !== "icons/svg/mystery-man.svg") {
      media.addEventListener("error", () => media.replaceWith(portraitMedia(fallback || "icons/svg/mystery-man.svg")), {once:true});
    }
    const doc = entry.artworkToken;
    if (doc && src === doc.texture.src && media instanceof HTMLImageElement && showBarTokenArt(media,doc)) return media;
    media.src = src;
    return media;
  }
  portrait.append(portraitMedia(entry.img, entry.fallbackImg));
  if (awaitingInitiative(entry)) {
    const warning = document.createElement("span");
    warning.className = "pneuma-bar-initiative-warning fa-solid fa-triangle-exclamation";
    warning.setAttribute("aria-hidden", "true");
    portrait.setAttribute("aria-description", "Initiative not rolled");
    portrait.title = entry.name + " — Initiative not rolled" + title.slice(entry.name.length);
    portrait.append(warning);
  }
  element.append(portrait);
  updateHealth(element,entry);
  if (entry.hidden) {
    const hidden = document.createElement("i");
    hidden.className = "fas fa-eye-slash";
    hidden.title = "Hidden from players";
    hidden.setAttribute("aria-label", hidden.title);
    element.append(hidden);
  }
  return element;
}

function encounterForBegin(sceneId: string): Combat | undefined {
  const encounters = Array.from(game.combats?.values() ?? []).filter(combat =>
    combat.scene?.id === sceneId || (!combat.scene && combat.combatants.some(row => row.token?.parent?.id === sceneId)));
  return encounters.find(combat => combat.active && combat.started)
    ?? encounters.find(combat => combat.active)
    ?? encounters.find(combat => !combat.started)
    ?? encounters[0];
}

async function action(event: MouseEvent): Promise<void> {
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-action]");
  if (!target || target.disabled) return;
  event.preventDefault();
  event.stopPropagation();
  if (suppressClick && target.dataset.action === "token") {suppressClick = false; return;}
  if (target.dataset.action === "minimize") {
    await game.settings!.set(MODULE, "combatBarMinimized", !game.settings!.get(MODULE, "combatBarMinimized"));
    return;
  }
  if (target.dataset.action === "settings") {openCombatBarSettings();return;}
  if (target.dataset.action === "roster-ekg") return;
  if (target.dataset.action === "begin-encounter") {
    const scene = canvas?.scene?.id;
    if (!game.user?.isGM || !scene || scene !== target.dataset.sceneId || encounterPending || netCombatContext(canvas?.scene)) return;
    const existing = encounterForBegin(scene);
    if (existing?.started) return;
    encounterPending = true;
    refresh();
    try {
      const encounter = existing ?? await CONFIG.Combat.documentClass.create({ scene, active: true });
      if (!encounter || canvas?.scene?.id !== scene) return;
      if (!encounter.active) await encounter.activate();
      if (!encounter.started && canvas?.scene?.id === scene) await encounter.startCombat();
    } finally {
      encounterPending = false;
      refresh();
    }
    return;
  }
  const combat = barCombat();
  if (target.dataset.action === "token") {
    const id = target.closest<HTMLElement>("[data-entry-id]")?.dataset.entryId ?? "";
    if (event.shiftKey) {await navigateBarEntry(id, "pan"); return;}
    const token = barEntries().find(entry => entry.id === id)?.token;
    if (!canvas?.ready || !token?.visible) return;
    if (token.isOwner) {canvas!.tokens!.activate(); token.control({releaseOthers: true});}
    return;
  }
  if (target.dataset.action === "mode") {
    if (!game.user?.isGM || modePending) return;
    const mode = validMode(target.dataset.mode);
    if (mode === "combat" && !combat) return;
    modePending = true;
    refresh();
    try {
      await game.settings!.set(MODULE, "combatBarMovement", mode);
    } finally {modePending = false; refresh();}
    return;
  }
  if (!combat || turnPending) return;
  // A stale click must never advance a different turn or encounter after a rerender is queued.
  if (root?.dataset.turnKey !== `${combat.id}:${combat.round}:${combat.turn}`) return;
  if (target.dataset.action === "end-turn" ? !canEndTurn(combat) : !game.user?.isGM) return;
  turnPending = true;
  refresh();
  try {
    if (target.dataset.action === "previous-turn") await combat.previousTurn();
    else if (target.dataset.action === "end-turn") await requestEndTurn(combat);
    else await combat.nextTurn();
  } finally {turnPending = false; refresh();}
}

function bind(root: HTMLElement): void {
  root.addEventListener("click", event => {void action(event).catch(report);});
  root.addEventListener("dblclick", event => {
    const target=(event.target as HTMLElement).closest<HTMLElement>("[data-action=token]");
    if(!target)return;
    event.preventDefault();event.stopPropagation();cancelHold();
    const id=target.closest<HTMLElement>("[data-entry-id]")?.dataset.entryId;
    const entry=barEntries().find(entry=>entry.id===id);
    const actor=entry?.actor??entry?.combatant?.actor??entry?.token?.actor;
    // Same sheet-view permission used by Foundry v12's combat tracker.
    if(actor?.testUserPermission(game.user!,"OBSERVER")){
      closeBarFlyout();
      try{actor.sheet?.render(true);}catch(error){report(error);}
    }
  });
  root.addEventListener("pointerdown", event => {
    event.stopPropagation();
    cancelHold();
    suppressClick = false;
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-action=token]");
    if (!target || target.disabled || event.button !== 0 || (event.shiftKey && !game.user?.isGM)) return;
    const pull = event.shiftKey;
    const id = target.closest<HTMLElement>("[data-entry-id]")!.dataset.entryId!;
    hold = {pointer: event.pointerId, x: event.clientX, y: event.clientY, timer: window.setTimeout(() => {
      hold = undefined;
      suppressClick = true;
      if (game.user?.isGM || game.user?.hasPermission("PING_CANVAS")) void navigateBarEntry(id, pull ? "pull" : "ping").catch(report);
    }, MouseInteractionManager.LONG_PRESS_DURATION_MS)};
  });
  root.addEventListener("pointermove", event => {
    if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 8) {cancelHold(); suppressClick = true;}
  });
  root.addEventListener("pointerover", event => {
    const row=(event.target as HTMLElement).closest<HTMLElement>("li[data-entry-id]");
    if(row)showBarStatuses(root,row);
  });
  root.addEventListener("pointerleave", () => {cancelHold();leaveBarFlyout();});
  root.addEventListener("contextmenu", event => {
    event.preventDefault();event.stopPropagation();cancelHold();
    const row=(event.target as HTMLElement).closest<HTMLElement>("li[data-entry-id]");
    if(row)void showBarControls(root,row).catch(report);
  });
  root.addEventListener("dragstart", event => event.preventDefault());
}

function syncCombatBarTheme(): void {
  if (!root) return;
  const scheme = game.settings!.get("core", "uiConfig")?.colorScheme?.interface;
  const controlsTheme = document.querySelector("#scene-controls, #controls")
    ?.closest(".themed:is(.theme-dark, .theme-light)");
  const dark = scheme === "dark" || (scheme !== "light" &&
    (controlsTheme?.classList.contains("theme-dark") ?? window.matchMedia("(prefers-color-scheme: dark)").matches));
  root.classList.toggle("theme-dark", dark);
  root.classList.toggle("theme-light", !dark);
}

function render(): void {
  frame = 0;
  if (!canvas?.ready || !game.settings!.get(MODULE, "combatBar")) {remove(); return;}
  if (!root) {
    root = document.createElement("nav");
    root.id = "pneuma-combat-bar";
    root.className = "app themed";
    syncCombatBarTheme();
    root.setAttribute("aria-label", "Combat bar");
    bind(root);
    document.body.append(root);
    observer = new ResizeObserver(schedulePosition);
    observer.observe(root);
  }
  const anchor = document.getElementById("players");
  if (players !== anchor) {
    observer!.disconnect();
    observer!.observe(root);
    players = anchor;
    if (players) observer!.observe(players);
    const left = document.getElementById("ui-left");
    if (left) observer!.observe(left);
  }
  for (const id of ["sidebar", "hotbar", "controls", "navigation", "pneuma-crewtools-calendar"]) {
    const element = document.getElementById(id);
    if (element) observer!.observe(element);
  }
  position();
  const combat = barCombat();
  const entries = barEntries(combat);
  displayedEntries=entries;
  const mode = movementMode();
  const endTurn = canEndTurn(combat);
  const scene = canvas?.scene?.id;
  const beginScene = game.user?.isGM && scene && !netCombatContext(canvas?.scene) && !encounterForBegin(scene)?.started ? scene : undefined;
  const glow = game.settings!.get(MODULE, "combatBarTurnGlow");
  root.style.setProperty("--pct-turn-glow", /^#[0-9a-f]{6}$/i.test(glow) ? glow : DEFAULT_TURN_GLOW);
  const portraitSetting = game.settings!.get(MODULE, "combatBarSize");
  const size = Object.hasOwn(PORTRAIT_SIZES, portraitSetting) ? Number(portraitSetting) : 40;
  const host = document.getElementById("pvt-dock-combat");
  const preferred = game.settings!.get(MODULE, "combatBarDock");
  const dock = host ? "bottom-docked" : preferred === "bottom-docked" && document.documentElement.hasAttribute("data-pvt-dock-available") ? "bottom-left" : preferred;
  const docked = dock === "bottom-docked";
  const orientation = docked || dock === "top-center" ? "horizontal" : game.settings!.get(MODULE, "combatBarOrientation");
  const minimized = !docked && game.settings!.get(MODULE, "combatBarMinimized");
  syncBottomDock(docked && !host, size);
  if (host && root.parentElement !== host) host.append(root);
  position();
  const key = JSON.stringify([size, orientation, dock, !!host, minimized, game.settings!.get(MODULE, "combatBarNameOnly"), combat?.id, combat?.started, combat?.round, combat?.turn, game.user?.isGM, mode, endTurn, turnPending, modePending, beginScene, encounterPending,
    entries.map(entry => [entry.id, entry.name, entry.img, entry.fallbackImg, entry.artworkToken?.uuid, entry.active, entry.hidden, entry.defeated, awaitingInitiative(entry), !!entry.token])]);
  if (key === renderKey) {const byId=new Map(entries.map(entry=>[entry.id,entry]));root.querySelectorAll<HTMLElement>("li[data-entry-id]").forEach(element=>{const entry=byId.get(element.dataset.entryId!);if(entry)updateHealth(element,entry);});return;}
  renderKey = key;
  cancelHold();
  closeBarFlyout();
  const scroll = root.querySelector("ol")?.scrollTop ?? 0;
  const scrollLeft = root.querySelector("ol")?.scrollLeft ?? 0;
  const turnKey = combat ? `${combat.id}:${combat.round}:${combat.turn}` : "";
  const revealActive = root.dataset.turnKey !== turnKey || root.classList.contains("is-minimized") && !minimized || root.dataset.orientation !== orientation || root.dataset.dock !== dock;
  if (!game.user?.isGM) clearRosterEKGPreview();
  root.replaceChildren();
  root.dataset.orientation = orientation;
  root.dataset.dock = dock;
  root.classList.toggle("is-minimized", minimized);
  root.classList.toggle("is-gm", !!game.user?.isGM);
  root.style.setProperty("--portrait-size", `${size}px`);
  root.dataset.turnKey = turnKey;
  root.hidden = !docked && !entries.length && !game.user?.isGM;
  if (!host) {
    const toolbar = document.createElement("div");
    toolbar.className = "pneuma-bar-display";
    const collapse = iconButton(minimized ? "fa-plus" : "fa-minus", minimized ? "Restore combat bar" : "Minimize combat bar", "minimize");
    collapse.setAttribute("aria-expanded", String(!minimized));
    if (!docked) toolbar.append(collapse);
    toolbar.append(iconButton("fa-cog", "Combat Bar settings", "settings"));
    root.append(toolbar);
  }
  if (beginScene) {
    const begin = button("", "Begin Encounter", "begin-encounter");
    begin.classList.add("pneuma-bar-begin", "icon");
    begin.dataset.sceneId = beginScene;
    begin.disabled = encounterPending;
    root.append(begin);
  }
  if (!minimized) {
    if (combat) {
      const header = document.createElement("header");
      if (game.user?.isGM && combat.started) {
        const previous = iconButton("fa-arrow-left", "Previous turn", "previous-turn");
        const next = iconButton("fa-arrow-right", "Next turn", "next-turn");
        previous.disabled = next.disabled = turnPending;
        header.append(previous, next);
      }
      const round = document.createElement("span");
      round.textContent = combat.started ? `R ${combat.round}` : "Initiative";
      round.title = combat.started ? `Round ${combat.round}` : "Waiting for initiative";
      if(game.user?.isGM){
        round.tabIndex=0;
        round.setAttribute("aria-label",`${round.title}: initiative controls`);
        round.addEventListener("pointerenter",()=>showBarInitiative(root!,round));
        round.addEventListener("focus",()=>showBarInitiative(root!,round));
      }
      header.append(round);
      root.append(header);
    }
    const list = document.createElement("ol");
    list.setAttribute("aria-label", combat ? "Combatants" : "Player characters");
    for (const entry of entries) list.append(row(entry));
    list.addEventListener("wheel", event => {
      if (root?.dataset.orientation === "horizontal" && list.scrollWidth > list.clientWidth && event.deltaY && !event.ctrlKey) {
        event.preventDefault(); list.scrollLeft += event.deltaY;
      }
    }, {passive:false});
    list.addEventListener("scroll", () => {positionTurnIndicators();closeBarFlyout();});
    root.append(list);
    list.scrollTop = scroll;
    list.scrollLeft = scrollLeft;
    root.hidden = !docked && !entries.length && !game.user?.isGM;
    const hasActive = entries.some(entry => entry.active);
    if (hasActive) {
      const glow = document.createElement("span");
      glow.className = "pneuma-turn-glow";
      glow.setAttribute("aria-hidden", "true");
      root.append(glow);
    }
    if (endTurn && hasActive) {
      const end = button("End Turn", "End Turn", "end-turn");
      end.classList.add("pneuma-bar-end");
      end.disabled = turnPending;
      root.append(end);
    }
  }
  if (game.user?.isGM) {
    const footer = document.createElement("footer");
    footer.setAttribute("aria-label", "Player movement");
    for (const [value, label] of Object.entries(MOVEMENT_MODES)) {
      const glyph = {default: "fa-person-walking", none: "fa-hand", combat: "fa-hourglass-half"}[value]!;
      const control = iconButton(glyph, label, "mode");
      control.dataset.mode = value;
      control.setAttribute("aria-pressed", String(value === mode));
      control.classList.toggle("active", value === mode);
      control.disabled = modePending || (value === "combat" && !combat?.started);
      footer.append(control);
    }
    const ekg = iconButton("fa-heart-pulse", "Preview roster EKGs on the map", "roster-ekg");
    footer.append(ekg);
    root.append(footer);
    bindRosterEKGPreview(ekg, () => displayedEntries.map(entry => entry.token));
  }
  position();
  if (revealActive && !minimized) {
    const list = root.querySelector("ol"), active = list?.querySelector<HTMLElement>("li.active");
    if (list && active) {
      const bounds = list.getBoundingClientRect(), row = active.getBoundingClientRect();
      if (orientation === "horizontal") {
        if (row.left < bounds.left || row.right > bounds.right) list.scrollLeft += row.left - bounds.left - (bounds.width - row.width) / 2;
      } else if (row.top < bounds.top || row.bottom > bounds.bottom) list.scrollTop += row.top - bounds.top - (bounds.height - row.height) / 2;
    }
  }
  position();
}

function refresh(): void {if (!frame) frame = requestAnimationFrame(render);}
function remove(): void {
  clearRosterEKGPreview();
  cancelAnimationFrame(healthFrame);healthFrame=0;healthActors.clear();displayedEntries=[];
  cancelHold();
  closeBarFlyout();
  observer?.disconnect();
  observer = undefined;
  cancelAnimationFrame(positionFrame); positionFrame = 0;
  restoreBottomDock();
  root?.remove();
  root = undefined;
  players = null;
  renderKey = "";
}

export function registerCombatBar(): void {
  registerBarMovement(refresh);
  registerBarTurns();
  Hooks.on("pvtBottomDockChanged", refresh);
  game.settings!.register<boolean, typeof MODULE, "combatBar">(MODULE, "combatBar", {
    name: "Show combat bar", hint: "Square portraits at the selected dock, with token selection, ping and pan. Movement rules still apply when this display is hidden.",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true, onChange: refresh,
  });
  game.settings!.register<string, typeof MODULE, "combatBarDock">(MODULE, "combatBarDock", {
    name: "Combat bar position", hint: "Choose where the combat bar appears.",
    scope: "user" as NativeSettingScope, config: true, type: String, default: "bottom-left", choices: {"bottom-left":"Bottom left", "top-right":"Top right", "bottom-docked":"Bottom-Docked", "top-center":"Top center"},
    onChange: () => { refresh(); Hooks.callAll("pneumaCombatBarDockChanged"); },
  });
  game.settings!.register<boolean, typeof MODULE, "combatBarResizeMacros">(MODULE, "combatBarResizeMacros", {
    name: "Resize Macro Bar to match Combat Bar", hint: "Bottom-Docked only: match native macro slots to the combat portraits. Disable to retain native macro sizing.",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true, onChange: refresh,
  });
  game.settings!.register<boolean, typeof MODULE, "combatBarFullWidth">(MODULE, "combatBarFullWidth", {
    name: "Use full screen width", hint: "Bottom-Docked only: extend beneath the sidebar and shorten it to leave room for the dock.",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: false, onChange: refresh,
  });
  game.settings!.register<"actor" | "token", typeof MODULE, "combatBarArtwork">(MODULE, "combatBarArtwork", {
    name: "Combat Bar artwork", hint: "Choose which artwork to show. If unavailable, the other artwork is used.",
    scope: "user" as NativeSettingScope, config: false, type: String, default: "actor",
    choices: { actor: "Actor", token: "Token" }, onChange: refresh,
  });
  game.settings!.register<boolean, typeof MODULE, "combatBarUnlinkedTokenArt">(MODULE, "combatBarUnlinkedTokenArt", {
    name: "For unlinked tokens, show token artwork.",
    scope: "user" as NativeSettingScope, config: false, type: Boolean, default: false, onChange: refresh,
  });
  game.settings!.register<string, typeof MODULE, "combatBarSize">(MODULE, "combatBarSize", {
    name: "Combat bar portrait size", hint: "Square portrait size for your user. Bottom-Docked also sizes the Players button and native macro slots.",
    scope: "user" as NativeSettingScope, config: true, type: String, default: "40",
    choices: PORTRAIT_SIZES, onChange: refresh,
  });
  game.settings!.register<string, typeof MODULE, "combatBarTurnGlow">(MODULE, "combatBarTurnGlow", {
    name: "Current turn glow", hint: "Light up the area around the active portrait and End Turn.",
    scope: "user" as NativeSettingScope, config: false, type: String, default: DEFAULT_TURN_GLOW, onChange: refresh,
  });
  game.settings!.register<string, typeof MODULE, "combatBarOrientation">(MODULE, "combatBarOrientation", {
    name: "Combat bar layout", hint: "Display actors vertically or horizontally from the selected dock.",
    scope: "user" as NativeSettingScope, config: true, type: String, default: "vertical",
    choices: {vertical: "Vertical", horizontal: "Horizontal"}, onChange: refresh,
  });
  game.settings!.register<boolean, typeof MODULE, "combatBarMinimized">(MODULE, "combatBarMinimized", {
    name: "Combat bar minimized", scope: "user" as NativeSettingScope, config: false, type: Boolean, default: false, onChange: refresh,
  });
  game.settings!.register<boolean, typeof MODULE, "combatBarNameOnly">(MODULE, "combatBarNameOnly", {
    name: "Hide combat bar tooltip instructions", hint: "Show only the actor's name in combat bar portrait tooltips, without click instructions.",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: false, onChange: refresh,
  });
  // Keep portrait nodes stable between the two clicks; a selection rerender would swallow dblclick.
  Hooks.on("controlToken", () => {
    const entries=barEntries();
    root?.querySelectorAll<HTMLElement>("li[data-entry-id]").forEach(row=>{
      row.classList.toggle("controlled",!!entries.find(entry=>entry.id===row.dataset.entryId)?.token?.controlled);
    });
  });
  for (const hook of ["ready", "canvasReady", "renderPlayers", "renderSceneNavigation", "renderSceneControls", "collapseSidebar", "renderSidebar", "renderCombatTracker", "createToken", "deleteToken",
    "userConnected", "createCombat", "updateCombat", "deleteCombat", "createCombatant", "updateCombatant", "deleteCombatant"] as const)
    Hooks.on(hook, refresh);
  Hooks.on("updateUser", (_user, changes) => { if (!netCommandOnly(changes)) refresh(); });
  Hooks.on("updateScene", (scene: Scene, changes: Record<string, unknown>) => {
    if (scene.id === canvas?.scene?.id && updateTouchesPath(changes, "flags.pneuma-nettools")) refresh();
  });
  Hooks.on("updateActor",refreshActor);
  const visibility = new WeakMap<Token, boolean>();
  Hooks.on("refreshToken", (token: Token) => {
    const before = visibility.get(token); visibility.set(token, token.isVisible);
    if (before !== token.isVisible) refresh();
  });
  Hooks.on("updateToken", (_token: TokenDocument, changes: Record<string, unknown>) => {
    if (tokenPositionOnly(changes)) return;
    // Editing a ring or crop changes the rendered portrait without changing texture.src.
    if (displayedEntries.some(entry=>entry.artworkToken === _token) &&
        ["flags.pneuma-scenetools.creator","flags.pneuma-scenetools.artEnabled","flags.pneuma-visualtools.creator",
          "flags.pneuma-visualtools.artEnabled","ring.enabled"].some(path=>updateTouchesPath(changes,path))) renderKey = "";
    refresh();
  });
  Hooks.on("canvasTearDown", () => {cancelAnimationFrame(frame); frame = 0; remove();});
  Hooks.on("renderHotbar", refresh);
  Hooks.on("clientSettingChanged", (key: string) => {
    if (key === "core.uiConfig") syncCombatBarTheme();
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncCombatBarTheme);
  window.addEventListener("resize", schedulePosition);
  window.addEventListener("pointerup", cancelHold);
  window.addEventListener("pointercancel", cancelHold);
  window.addEventListener("blur", cancelHold);
  window.addEventListener("pointerdown", event => {if(root&&!root.contains(event.target as Node)){closeBarFlyout();}if(bottomDock&&!bottomDock.contains(event.target as Node))closeDockPlayers();});
  window.addEventListener("keydown", event => {if(event.key==="Escape"){closeBarFlyout();closeDockPlayers();}});
  for(const hook of ["createActiveEffect","updateActiveEffect","deleteActiveEffect"] as const)Hooks.on(hook,invalidateBarStatuses);
}

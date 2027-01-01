import {onCombatSettingsRender} from "./combat-form.js";
const MODULE = "pneuma-combattools";
export const COMBAT_BAR_SETTING_KEYS = ["combatBarDock", "combatBarFullWidth","combatBarResizeMacros", "combatBarArtwork", "combatBarUnlinkedTokenArt", "combatBarSize", "combatBarTurnGlow", "combatBarOrientation", "combatBarNameOnly", "combatBarDefaultMovement"] as const;
/** Order existing native rows; settings remain registered under their original keys/scopes. */
const groups = [
  { id: "tutorial", title: "Getting Started", keys: ["playerTutorial"] },
  { id: "combat", title: "Attack & Damage Cards", keys: ["routeSheetAttacks", "hideAttackWeapon", "chatResultDelay", "reportWeaponReloads"] },
  { id: "evasion", title: "Combat Rules", keys: ["evasionEligibility", "configureEvasion", "skipIneligibleEvasion", "npcAutoEvasion", "areaSettingsMenu", "closeArmorMenu", "unarmedDamageMenu", "smartAmmoHomebrew", "ablateBlockedHits", "empBehaviorMenu"] },
  { id: "movement", title: "Movement & Initiative", keys: ["movementTracking", "pneumaHomebrew", "rerollRoundInitiative"] },
  { id: "turn-marker", title: "Turn Indicator", keys: ["turnMarkerEnabled", "turnMarkerSettings", "turnIndicatorOptions"] },
  { id: "injuries", title: "Injuries & Effects", keys: ["enableStabilization", "deathSaveAutomation", "homebrewMenu", "criticalInjuries", "injuryTurnEndReminder", "customStatusesMenu"] },
  { id: "quickhack", title: "QuickHack", keys: ["quickhackEnabled", "quickhackMode", "quickhackMessages", "customQuickhackMenu"] },
  { id: "combat-bar", title: "Combat Bar", keys: ["combatBar", ...COMBAT_BAR_SETTING_KEYS,"combatBarSettings"] },
  { id: "token-hud", title: "Token HUD & Targeting", keys: ["tokenHUDSettings", "hoverDV", "hoverDVEncounterOnly", "ekgVisibilitySettings", "hoverEKGSize"] },
  { id: "status-hud", title: "Biomonitor", keys: ["eyeHUD", "biomonitorSettings", "eyeHUDDock", "crewHUDIntegration", "biomonitorShowHP", "forcePlayerHUDAnimations", "eyeHUDAnimateMessages", "biomonitorFlashSeconds"] },
  { id: "diagnostics", title: "Diagnostics", keys: ["performanceRecorder", "statusCleanup"] },
] as const;

/** Keep native saved fields and submission behavior; present their paired values as one choice. */
export function combatBarPositionControls(root: HTMLElement): void {
  const dock = root.querySelector<HTMLSelectElement>(`select[name="${MODULE}.combatBarDock"]`);
  const orientation = root.querySelector<HTMLSelectElement>(`select[name="${MODULE}.combatBarOrientation"]`);
  if (!dock || !orientation) return;
  const dockRow = dock.closest<HTMLElement>(".form-group")!;
  const orientationRow = orientation.closest<HTMLElement>(".form-group")!;
  const dockOnlyRows = ["combatBarFullWidth", "combatBarResizeMacros"].map(key => root.querySelector('[name="'+MODULE+'.'+key+'"]')?.closest<HTMLElement>(".form-group"));
  dockRow.classList.add("pneuma-bar-position-row");
  let options = dockRow.querySelector<HTMLElement>(".pneuma-bar-dock-options");
  if (!options) {
    options = document.createElement("div");
    options.className = "pneuma-bar-dock-options";
    dockRow.append(options);
  }
  // Reattach native setting rows after repeated Module Settings grouping.
  for (const row of dockOnlyRows) if (row) {row.hidden = false; options.append(row);}
  const updateFullWidth = () => {
    const visible = dock.value === "bottom-docked";
    options.hidden = !visible;
  };
  updateFullWidth();
  if (!dockRow.querySelector(".pneuma-bar-positions")) dock.addEventListener("change", updateFullWidth);
  dock.hidden = true;
  const nativeFields = dock.closest<HTMLElement>(".form-fields");
  if (nativeFields) nativeFields.hidden = true;
  orientationRow.hidden = true;
  if (dockRow.querySelector(".pneuma-bar-positions")) return;
  const choices = document.createElement("div");
  choices.className = "pneuma-bar-positions";
  choices.setAttribute("role", "radiogroup");
  choices.setAttribute("aria-label", "Combat bar position");
  const radios: HTMLInputElement[] = [];
  for (const [position, direction, title] of [
    ["bottom-left", "horizontal", "Bottom left horizontal"],
    ["bottom-left", "vertical", "Bottom left vertical"],
    ["top-right", "horizontal", "Top right horizontal"],
    ["top-right", "vertical", "Top right vertical"],
    ["bottom-docked", "horizontal", "Bottom-Docked"],
    ["top-center", "horizontal", "Top center"],
  ] as const) {
    if (position === "bottom-docked" && document.documentElement.hasAttribute("data-pvt-dock-available")) continue;
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    // Unnamed presentation controls never enter Foundry's settings submission.
    const displayedDock = dock.value === "bottom-docked" && document.documentElement.hasAttribute("data-pvt-dock-available") ? "bottom-left" : dock.value;
    radio.checked = displayedDock === position && (position === "bottom-docked" || position === "top-center" || orientation.value === direction);
    radio.tabIndex = radio.checked ? 0 : -1;
    radio.addEventListener("change", () => {
      for (const sibling of radios) { sibling.checked = sibling === radio; sibling.tabIndex = sibling === radio ? 0 : -1; }
      for (const [select, value] of [[dock, position], [orientation, direction]] as const) {
        if (select.value === value) continue;
        select.value = value;
        select.dispatchEvent(new Event("change", {bubbles:true}));
      }
    });
    radio.addEventListener("keydown", event => {
      const step = ["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = radios[(radios.indexOf(radio) + step + radios.length) % radios.length]!;
      next.focus(); next.click();
    });
    radios.push(radio);
    label.append(radio, document.createTextNode(title));
    choices.append(label);
  }
  dockRow.append(choices);
}


function markHomebrewSetting(row: HTMLElement, key: string): void {
  const mug = key === "ablateBlockedHits" || key === "rerollRoundInitiative" || key === "homebrewMenu";
  if (!mug && !["closeArmorMenu", "unarmedDamageMenu", "maNoAblation", "pneumaHomebrew", "smartAmmoHomebrew"].includes(key)) return;
  const label = row.querySelector(":scope > label");
  if (!label || label.querySelector(".pneuma-homebrew-badge, .pneuma-homebrew-rule-icon")) return;
  if (mug) {
    const icon = document.createElement("i");
    icon.className = "fas fa-beer-mug-empty pneuma-homebrew-rule-icon";
    icon.title = "Homebrew rule";
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", icon.title);
    label.append(" ", icon);
  } else {
    const image = document.createElement("img");
    image.className = "pneuma-homebrew-badge";
    image.src = foundry.utils.getRoute("modules/pneuma-combattools/styles/pneuma-homebrew.png");
    image.alt = "Pneuma's Homebrew";
    image.tabIndex = 0;
    image.dataset.tooltipClass = "pneuma-homebrew-tooltip";
    image.dataset.tooltipHtml = `<div class="pneuma-homebrew-preview"><img src="${image.src}" alt=""><strong>Pneuma's Homebrew</strong></div>`;
    image.addEventListener("focus", () => game.tooltip?.activate(image));
    image.addEventListener("blur", () => game.tooltip?.deactivate());
    image.addEventListener("keydown", event => { if (event.key === "Escape") game.tooltip?.deactivate(); });
    image.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); });
    label.append(image);
  }
}

export function groupModuleSettings(root: HTMLElement): void {
  const rows = new Map<HTMLElement, string>();
  root.querySelectorAll<HTMLElement>(`[name^="${MODULE}."], button[data-key^="${MODULE}."]`).forEach(control => {
    const row = control.closest<HTMLElement>(".form-group");
    const key = (control.getAttribute("name") ?? control.dataset.key ?? "").slice(MODULE.length + 1);
    if (row && !rows.has(row)) {
      rows.set(row, key);
      markHomebrewSetting(row, key);
    }
  });
  if (!rows.size) return;
  let wrapper = root.querySelector<HTMLElement>(".pneuma-combat-settings");
  if (!wrapper) {
    wrapper = document.createElement("div");
    wrapper.className = "pneuma-combat-settings";
    rows.keys().next().value!.before(wrapper);
  }
  // Move, never clone: retain native listeners, draft values, menus and permission filtering.
  for (const row of rows.keys()) row.remove();
  wrapper.replaceChildren();
  const appendGroup = (id: string, title: string, entries: HTMLElement[]) => {
    if (!entries.length) return;
    const group = document.createElement("fieldset");
    group.dataset.combatSettingsGroup = id;
    const legend = document.createElement("legend");
    legend.textContent = title;
    group.append(legend, ...entries);
    wrapper!.insertBefore(group, wrapper!.querySelector('[data-combat-settings-group="diagnostics"]'));
  };
  for (const group of groups) {
    const ordered: HTMLElement[] = [];
    for (const key of group.keys) for (const [row, rowKey] of rows) if (rowKey === key) {
      ordered.push(row);
      rows.delete(row);
    }
    appendGroup(group.id, group.title, ordered);
  }
  // Future settings stay accessible instead of disappearing when their group is not yet assigned.
  appendGroup("other", "Other Settings", [...rows.keys()]);
  combatBarPositionControls(root);
  for (const [id, key] of [["turn-marker", "turnMarkerEnabled"], ["quickhack", "quickhackEnabled"], ["combat-bar", "combatBar"]]) {
    const group = root.querySelector<HTMLElement>(`[data-combat-settings-group="${id}"]`);
    if (group) masterSettingControls(group, key!);
  }
  for (const section of Array.from(wrapper.querySelectorAll<HTMLFieldSetElement>(":scope > fieldset"))) {
    const syncVisibility = () => {
      const rows = section.querySelectorAll<HTMLElement>(":scope > .form-group");
      section.hidden = !Array.from(rows).some(row => !row.hidden && !row.classList.contains("hidden") && row.style.display !== "none");
    };
    syncVisibility();
    // Foundry filters existing rows in place. Keep the observer with the section when settings are rebuilt.
    const observer = new MutationObserver(changes => {
      if (changes.some(change => change.type === "childList" ? change.target === section : change.target.parentElement === section)) {
        syncVisibility();
      }
    });
    observer.observe(section, { subtree: true, childList: true, attributeFilter: ["class", "hidden", "style"] });
  }
}

export function registerSettingsLayout(): void {
  onCombatSettingsRender(groupModuleSettings);
}

/** Inert rows preserve native submission values while preventing edits and menu activation. */
export function masterSettingControls(root: HTMLElement, key: string): void {
  const master = root.querySelector<HTMLInputElement>(`[name="${MODULE}.${key}"]`);
  if (!master) return;
  const masterRow = master.closest<HTMLElement>(".form-group");
  const sync = () => root.querySelectorAll<HTMLElement>(".form-group").forEach(row => {
    if (row === masterRow) return;
    if (key === "combatBar" || key === "turnMarkerEnabled") {
      const configure = row.querySelector<HTMLButtonElement>('button[data-key]');
      if (configure) configure.disabled = !master.checked;
    }
    row.inert = !master.checked;
    row.classList.toggle("pneuma-setting-disabled", !master.checked);
    row.setAttribute("aria-disabled", String(!master.checked));
  });
  // Regrouping creates a new parent, so bind to the current root rather than a detached fieldset.
  root.onchange = sync;
  sync();
}

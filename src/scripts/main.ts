import {empDisabled} from "./emp-rules.js";
import {opposedCards} from "./card-structure.js";
import {registerExpiryIndex} from "./expiry-index.js";
import {registerDeathSaves} from "./death-saves.js";
import type {NativeSettingScope} from "./user-scope.js";
import {cprModuleURL} from "./cpr-module-url.js";
import {registerRoundInitiative} from "./round-initiative.js";
import {registerLegacyCleanup} from "./legacy-cleanup.js";
import {tokenHUD, bindHUDControls, updateTokenHUDHealthVisibility, type CombatHUD, type NativeTokenHUD, type HUDContext} from "./hud-v13.js";
import {sceneHazardCounter} from "./device-attack.js";
import {hudRailRows} from "./hud-rail.js";
import {registerPerformanceRecorder} from "./performance-settings.js";
import {medicalMenuGroups} from "./medical-menu.js";
import {registerSelfChatKey} from "./self-chat-key.js";
import {registerSceneEffects} from "./scene-effects.js";
import {registerDamageStatusPicker} from "./damage-status.js";
import {registerCombatSummary} from "./combat-summary.js";
import {registerMedical,medicalEntries,performMedical} from "./medical.js";
import {registerDamageReversal} from "./damage-reversal.js";
import {registerChatResultDelay} from "./chat-result-delay.js";
import {installChatRenderGuard} from "./chat-render-guard.js";
import {registerStatusCleanup} from "./status-cleanup.js";
import {selfIce} from "./quickhack/self-ice.js";
import {overrideBreach} from "./quickhack/connections.js";
import {selfActions,performSelfAction} from "./self-actions.js";
import {registerNotificationSounds} from "./notification-sounds.js";
import {registerTurnAlerts} from "./turn-alerts.js";
import {registerSheetAttacks} from "./sheet-attacks.js";
import {canWake,wakeUsingAction,registerWake} from "./wake.js";
import {registerDisplaySettings} from "./display-settings.js";
import {PlayerTutorial} from "./player-tutorial.js";
import {registerCombatBarSettings} from "./combat-bar-settings.js";
import {registerChatButtons} from "./chat-buttons.js";
import {registerCloseArmor} from "./close-armor-settings.js";
import {registerUnarmedDamage} from "./unarmed-damage.js";
import {registerHalfArmor} from "./half-armor.js";
import {registerManualRolls} from "./manual-rolls.js";
import {registerInjuryNotices} from "./injury-notices.js";
import {registerPlayersControl} from "./players-control.js";
import {openTurnMarkerSettings,registerTurnMarkerSettings} from "./turn-marker-settings.js";
import {registerTurnMarker} from "./turn-marker.js";
import {registerSuppression} from "./suppression.js";
import { registerCombatBar } from "./combat-bar.js";
import {registerInjuryMechanics} from "./injury-mechanics.js";
import {registerNativeEffectIntegration} from "./native-effect-integration.js";
import {registerInstantEffects} from "./instant-effects.js";
import { registerSelfCTH, isSelfCTH, selfInitiativeControl, rerollSelfInitiative } from "./self-cth.js";
import { registerHoverEKG } from "./ekg-hover.js";
import { registerMovement, refreshMovementHUDScale } from "./movement.js";
import { bindWeaponAmmo, refreshWeaponAmmo } from "./weapon-ammo.js";
import { registerAmmoChat } from "./ammo-chat.js";
import { DEFAULT_ICON_COLOR, installIconColorNormalization } from "./icon-color.js";
import { registerEmp } from "./emp.js";
import { registerAreaAttacks } from "./aoe/workflow.js";
import { isAccessPoint } from "./aoe/access-points.js";
import { registerSocketHealth } from "./socket-health.js";
import { registerResolutionScroll } from "./resolution-scroll.js";
import { registerGrapple, useGrapple } from "./grapple/workflow.js";
import { grappleMenu, grappleWeaponBlocked } from "./grapple/state.js";
import { registerQuickhack } from "./quickhack/integration.js";
import { registerSettingsLayout } from "./settings-layout.js";
import { enabled as quickhackEnabled } from "./quickhack/settings.js";
import { quickhackTargetVisible } from "./quickhack/availability.js";
import { actorQuickhacks, executeQuickhack, quickhackBudget } from "./quickhack/workflow.js";
import { connectionFor, trackingCombat, jackOut } from "./quickhack/connections.js";
import { hasQuickhackSight } from "./quickhack/sight.js";
import { registerCyberpunkStatuses } from "./status-settings.js";
import { correctStatusChoices } from "./status-hud.js";
import { registerEyeHUD } from "./eye-hud.js";
import { registerItemMarkers, decorateItemList } from "./item-markers.js";
import { registerCriticalSettings } from "./critical-settings.js";
import { registerCombatResolution } from "./combat-resolution.js";
import { registerArmorShortcut } from "./armor-shortcut.js";
import { canShowQuickhack, refreshAttackAmmoLabels, attackEntries, thrownEntries, grenadeEntries, attackFromHUD, type MenuWeapon, type AttackMode } from "./attack-menu.js";
import { registerHoverDV } from "./dv-hover.js";
import { registerEvasionSettings } from "./evasion-settings.js";

declare global {
interface SettingConfig {
  "pneuma-combattools.maNoAblation": boolean;
  "pneuma-combattools.ablateBlockedHits": boolean;
  "pneuma-combattools.targetedRightClick": boolean;
  "pneuma-combattools.tightHUD": boolean;
  "pneuma-combattools.iconColor": string | null;
  "pneuma-combattools.hudScale": number;
  "pneuma-combattools.statusIconScale": number;
}
}

const MODULE_ID = "pneuma-combattools";
const TEMPLATE = `modules/${MODULE_ID}/templates/combat-hud.hbs`;
const label = (key: string) => game.i18n!.localize(`PNEUMA_COMBAT_TOOLS.${key}`);
type RunnerAction = {label:string; reason?:string; execute:()=>Promise<unknown>};
type RunnerInterface = RunnerAction & {jackOut?:RunnerAction};
function netHud() {
  const module = game.modules?.get("pneuma-nettools") as {active?:boolean;api?:{
    claimsTokenHud?:(scene:Scene|null)=>boolean;
    runnerInterface?:(body:TokenDocument)=>RunnerInterface|undefined;
  }} | undefined;
  return module?.active ? module.api : undefined;
}
const usesNetHud = (token?: Token | null) => !!token && !!netHud()?.claimsTokenHud?.(token.document.parent);
let selection: { target: Token; attacker: Token | undefined; combatOnly?: boolean; anchor: { x: number; y: number } } | undefined;
const isStandalone = (token: Token) => !!token?.actor && !["container", "blackIce", "demon"].includes(String(token.actor.type)) && !isSelfCTH(token, selection?.target === token ? selection.attacker : selectedAttacker()) && (!!game.user?.isGM || !token.isOwner || (selection?.target === token && !!selection.combatOnly));
const selectedAttacker = () => {
  const tokens = canvas!.tokens!.controlled.filter(token => token.actor?.isOwner && !["container", "blackIce", "demon"].includes(String(token.actor.type)));
  return tokens.length === 1 ? tokens[0] : undefined;
};

Hooks.once("init", () => {
  if (game.system!.id !== "cyberpunk-red-core") return;
  // RED has already applied passive and default-on bonuses when it asks for
  // situational modifiers. Override only the inherited initiative dialog.
  // Both modules can be enabled together or used independently.
  void import(cprModuleURL("modules/rolls/cpr-rolls.js")).then(({CPRInitiative})=>{
    const proto=CPRInitiative?.prototype;
    if (proto && !Object.hasOwn(proto,"handleRollDialog"))
      Object.defineProperty(proto,"handleRollDialog",{configurable:true,writable:true,value:async()=>true});
  }).catch(error=>console.error("Automatic initiative unavailable",error));
  const module = game.modules?.get(MODULE_ID) as {api?:Record<string,unknown>} | undefined;
  if (module) module.api = {...module.api,empDisabled,interfaceHud:true,opposedCards,registerExpiryIndex,
    hudRailRows,hudScale:()=>game.settings!.get(MODULE_ID,"hudScale")};
  registerLegacyCleanup();
  registerPerformanceRecorder();
  registerSocketHealth();
  registerSelfChatKey();
  registerChatResultDelay();
  Hooks.once("ready",()=>installChatRenderGuard(Object.getPrototypeOf(ui.chat!)));
  registerAmmoChat();
  registerSheetAttacks();
  registerSceneEffects();
  registerManualRolls();
  registerHalfArmor();
  registerCloseArmor();
  registerUnarmedDamage();
  registerChatButtons();
  registerDamageReversal();
  registerCombatSummary();
  registerStatusCleanup();
  registerMedical();
  registerDeathSaves();
  registerSelfCTH();
  registerRoundInitiative();
  registerQuickhack(() => { const target = tokenHUD()?.object ?? undefined; const source = selection && selection.target === target ? selection.attacker : selectedAttacker(); return {source, target, self:isSelfCTH(target,source)}; });
  registerGrapple();
  registerResolutionScroll();
  registerCyberpunkStatuses();
  registerDamageStatusPicker();
  registerEyeHUD();
  registerHoverDV();
  registerHoverEKG();
  registerArmorShortcut();
  registerItemMarkers();
  registerEvasionSettings();
  registerCombatResolution();
  registerCombatBar();
  registerTurnMarker();
  registerNotificationSounds();
  registerTurnAlerts();
  registerTurnMarkerSettings();
  registerSuppression();
  registerPlayersControl();
  registerMovement();
  registerInjuryMechanics();
  registerInjuryNotices();
  registerEmp();
  registerInstantEffects();
  registerNativeEffectIntegration();
  registerAreaAttacks();
  registerWake();
  registerCriticalSettings();
  registerSettingsLayout();
  game.settings!.register<boolean, typeof MODULE_ID, "maNoAblation">(MODULE_ID, "maNoAblation", {
    name: "MA does not ablate armor", hint: "Martial Arts retains half SP, but does not ablate armor when applying damage from a resolution card.",
    scope: "world", config: false, type: Boolean, default: false,
  });
  game.settings!.register<boolean, typeof MODULE_ID, "ablateBlockedHits">(MODULE_ID, "ablateBlockedHits", {
    name: "Ablate Armor even if hit doesn't penetrate.",
    hint: "Hits ablate armor even if target takes no damage",
    scope: "world", config: true, type: Boolean, default: false, onChange: () => ui.chat?.render(false),
  });
  game.settings!.register<boolean, typeof MODULE_ID, "targetedRightClick">(MODULE_ID, "targetedRightClick", {
    name: "PNEUMA_COMBAT_TOOLS.TargetedRightClickName",
    hint: "PNEUMA_COMBAT_TOOLS.TargetedRightClickHint",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: true,
  });
  game.settings!.register<boolean, typeof MODULE_ID, "tightHUD">(MODULE_ID, "tightHUD", {
    name: "PNEUMA_COMBAT_TOOLS.TightHUDName", hint: "PNEUMA_COMBAT_TOOLS.TightHUDHint",
    scope: "user" as NativeSettingScope, config: true, type: Boolean, default: false, onChange: refreshHUDPosition,
  });
  const iconColorField = new foundry.data.fields.ColorField();
  game.settings!.register<typeof iconColorField, typeof MODULE_ID, "iconColor">(MODULE_ID, "iconColor", {
    name: "PNEUMA_COMBAT_TOOLS.IconColorName", hint: "PNEUMA_COMBAT_TOOLS.IconColorHint",
    scope: "world", config: true, default: DEFAULT_ICON_COLOR,
    type: iconColorField,
    onChange: refreshHUDPosition,
  });
  Hooks.once("setup", () => installIconColorNormalization(game.settings!));
  for (const key of ["hudScale", "statusIconScale"] as const) {
    game.settings!.register<number, typeof MODULE_ID, typeof key>(MODULE_ID, key, {
      name: `PNEUMA_COMBAT_TOOLS.${key}Name`, hint: `PNEUMA_COMBAT_TOOLS.${key}Hint`,
      scope: "user" as NativeSettingScope, config: true, type: Number, default: 1,
      range: { min: 0.5, max: 2, step: 0.1 }, onChange: refreshHUDPosition,
    });
  }
  game.settings!.registerMenu(MODULE_ID, "playerTutorial", {
    name: "Player Tutorial", label: "Learn Combat", icon: "fas fa-graduation-cap",
    hint: "Follow a guided attack from token selection through defense and damage. Private examples only.",
    type: PlayerTutorial, restricted: false,
  });
  registerDisplaySettings();
  registerCombatBarSettings();
  // Use Foundry's click/unclick handlers so combat clicks never call Token.control().
  type TokenPointer = Parameters<Token["_onClickRight"]>[0];
  CONFIG.Token.objectClass = class CombatToken extends CONFIG.Token.objectClass {
    private combatClick = false;

    private canOpenCombatMenu(event: TokenPointer) {
      if (usesNetHud(this) || canvas!.activeLayer !== canvas!.tokens || !this.isVisible || this.isPreview || !this.actor
        || ["container", "blackIce", "demon"].includes(String(this.actor.type))) return false;
      return !canvas!.controls?.ruler?.active && !(CONFIG.Canvas.rulerClass.canMeasure && event.type === "pointerdown");
    }

    private useCombatMenu(event: TokenPointer) {
      const pointer = event as TokenPointer & PIXI.FederatedPointerEvent;
      return this.canOpenCombatMenu(event) && ((game.user?.isGM && !this.controlled) || !this.isOwner || pointer.shiftKey
        || (this.isTargeted && !!game.settings!.get(MODULE_ID, "targetedRightClick")));
    }

    protected override _canHUD(user: User, event?: TokenPointer) {
      if (!this.actor) return false;
      return super._canHUD(user, event) || (!!event && this.useCombatMenu(event));
    }

    protected override _onClickRight(event: TokenPointer) {
      if (!this.actor) { this.combatClick = false; return false; }
      if (usesNetHud(this)) {
        this.combatClick = false;
        selection = undefined;
        return super._onClickRight(event);
      }
      this.combatClick = this.useCombatMenu(event);
      const pointer = event as TokenPointer & PIXI.FederatedPointerEvent;
      selection = { target: this, attacker: selectedAttacker(), combatOnly: this.combatClick && pointer.shiftKey, anchor: pointer.getLocalPosition(canvas!.stage!) };
      if (!this.combatClick) return super._onClickRight(event);
      event.stopPropagation();
    }

    protected override _onUnclickRight(event: TokenPointer) {
      if (!this.actor) { this.combatClick = false; return false; }
      if (!this.combatClick) return super._onUnclickRight(event);
      this.combatClick = false;
      event.stopPropagation();
      // Native MouseInteractionManager only emits unclick for clicks, never completed drags.
      if (!this.canOpenCombatMenu(event)) return;
      const hud = tokenHUD();
      if (!hud) return;
      if (hud.object === this) void hud.render();
      else hud.bind(this);
    }

    protected override _onClickRight2(event: TokenPointer) {
      if (!this.useCombatMenu(event)) return super._onClickRight2(event);
      // A combat double-click must not open token configuration or change targets.
      event.stopPropagation();
    }
  };
  // Extend the configured HUD: retain native positioning, lifecycle, and renderTokenHUD hooks.
  const ConfiguredHUD = CONFIG.Token.hudClass as unknown as typeof NativeTokenHUD;
  CONFIG.Token.hudClass = class CombatTokenHUD extends ConfiguredHUD {
    protected override _getStatusEffectChoices() {
      return correctStatusChoices(super._getStatusEffectChoices(),this.object?.actor);
    }
    override async bind(object: Token) {
      if (!object.actor) {
        if (this.object === object) await this.close();
        return;
      }
      await super.bind(object);
    }
    protected override _configureRenderParts(options: Parameters<NativeTokenHUD["_configureRenderParts"]>[0]) {
      const parts = super._configureRenderParts(options);
      if (this.object && !usesNetHud(this.object) && isStandalone(this.object) && parts.hud) parts.hud.template = TEMPLATE;
      return parts;
    }
    protected override _updatePosition(position: Parameters<NativeTokenHUD["_updatePosition"]>[0]) {
      const next = super._updatePosition(position);
      const token = this.object;
      if (!token?.actor) return next;
      const netSpace = usesNetHud(token);
      const accessPoint = isAccessPoint(token.document);
      if (!accessPoint && !netSpace && ["container", "blackIce", "demon"].includes(String(token.actor.type))) return next;
      const oneByOne = token.document.width === 1 && token.document.height === 1;
      const anchor = !accessPoint && !netSpace && !oneByOne && selection?.target === token ? selection.anchor : token.center;
      const scale = game.settings!.get(MODULE_ID, "hudScale") / canvas!.stage!.scale.x;
      return Object.assign(next, {width: 100, height: 100, left: anchor.x - 50 * scale, top: anchor.y - 50 * scale, scale});
    }
    protected override _onPosition(...args: Parameters<NativeTokenHUD["_onPosition"]>) {
      super._onPosition(...args);
      const element = this.element;
      const actor = this.object?.actor;
      if (!element || !actor) return;
      if (usesNetHud(this.object)) {
        element.classList.remove("pneuma-readable-hud", "pneuma-tight-hud");
        element.style.removeProperty("--pneuma-cth-icon-color");
        element.style.removeProperty("--pneuma-status-icon-size");
        return;
      }
      if (["container", "blackIce", "demon"].includes(String(actor.type))) return;
      element.style.setProperty("--pneuma-cth-icon-color", game.settings!.get(MODULE_ID, "iconColor") || DEFAULT_ICON_COLOR);
      element.style.setProperty("--pneuma-status-icon-size", `${36 * game.settings!.get(MODULE_ID, "statusIconScale")}px`);
      element.classList.remove("large");
      element.classList.add("pneuma-readable-hud");
      element.classList.toggle("pneuma-tight-hud", game.settings!.get(MODULE_ID, "tightHUD"));
    }
    protected override async _prepareContext(options: Parameters<NativeTokenHUD["_prepareContext"]>[0]) {
      const native = await super._prepareContext(options);
      if (!this.object?.actor || usesNetHud(this.object) || ["container", "blackIce", "demon"].includes(String(this.object.actor.type))) return native;
      const candidate = selection && selection.target === this.object ? selection.attacker : selectedAttacker();
      const attacker = candidate?.actor?.isOwner ? candidate : undefined;
      const selfCTH = isSelfCTH(this.object ?? undefined, attacker);
      const body = selfCTH ? this.object : attacker;
      const netEntry = body && netHud()?.runnerInterface?.(body.document);
      const selfGrapple = selfCTH ? grappleMenu(this.object ?? undefined, this.object ?? undefined) : [];
      const medical = medicalEntries(attacker?.actor??(selfCTH?this.object?.actor??undefined:undefined),this.object?.actor??undefined);
      const wake = !selfCTH && canWake(attacker,this.object??undefined);
      if (selfCTH) return {...native, netEntry, standalone: false, selfCTH: true, medicalAvailable:medical.length>0, medicalQuickFix:medicalMenuGroups(medical.filter(row=>row.action==="quickFix")), medical:medicalMenuGroups(medical.filter(row=>row.action!=="quickFix")), grappleActions:selfGrapple.filter(row=>row.action!=="escape"), selfEscapes:selfGrapple.filter(row=>row.action==="escape"), selfInitiative: selfInitiativeControl(this.object!), selfActions:selfActions(this.object!.actor!), selfThrown:[...thrownEntries(Array.from(this.object!.actor!.items) as unknown as MenuWeapon[]),...grenadeEntries(Array.from(this.object!.actor!.items) as unknown as MenuWeapon[])]};
      const connection = attacker?.actor && this.object?.actor ? connectionFor(attacker.actor, this.object.actor.uuid) : undefined;
      const ice = selfIce(this.object?.actor ?? undefined, connection?.breachCleared ?? 0);
      const sight = !!attacker && !!this.object && quickhackEnabled() && hasQuickhackSight(attacker, this.object);
      const netAction = sight && attacker ? quickhackBudget(attacker.document) : undefined;
      const offensiveQuickhacks = !!attacker?.actor && attacker.actor.uuid !== this.object?.actor?.uuid
        && quickhackTargetVisible(this.object?.actor?.items ?? [], game.settings!.get(MODULE_ID, "quickhackRequireNeuroport"))
        && quickhackEnabled() && canShowQuickhack(Array.from(attacker.actor.items) as unknown as MenuWeapon[]);
      return {
        ...native,
        medicalAvailable: medical.length>0||wake,
        medicalQuickFix: medicalMenuGroups(medical.filter(row=>row.action==="quickFix")),
        medical: medicalMenuGroups(medical.filter(row=>row.action!=="quickFix")),
        canWake: wake,
        netEntry, offensiveQuickhacks,
        selfIce: connection?.state === "active" && ice.walls ? ice : undefined,
        netAction,
        canBreach: sight && connection?.state === "active" && ice.blocked,
        gmBreach: game.user?.isGM && connection?.state === "active" && ice.walls > 0,
        standalone: isStandalone(this.object!),
        attackTitle: game.user!.isGM && attacker ? game.i18n!.format("PNEUMA_COMBAT_TOOLS.AttackAs", { name: attacker.name }) : label("Attack"),
        weapons: attacker ? [...attackEntries(Array.from(attacker.actor!.items) as unknown as MenuWeapon[]), ...thrownEntries(Array.from(attacker.actor!.items) as unknown as MenuWeapon[])].map(row => ({...row, deferred: ("deferred" in row && row.deferred) || grappleWeaponBlocked(attacker.actor!, attacker.actor!.items.get(row.id!)!)})) : [],
        grappleActions: grappleMenu(attacker, this.object ?? undefined),
        grenades: attacker ? grenadeEntries(Array.from(attacker.actor!.items) as unknown as MenuWeapon[]) : [],
        weaponEmpty: label(attacker ? "NoEquippedWeapons" : "SelectAttacker"),
        quickhacks: attacker?.actor && quickhackEnabled() ? actorQuickhacks(attacker.actor) : [],
        quickhackConnected: !netAction?.reason && sight && connection?.state === "active" && !ice.blocked,
        quickhackJackInDisabled: connection?.state === "ejected" || (connection?.state !== "active" && !sight),
        quickhackJackAction: connection?.state === "active" ? "jack-out" : "jack-in",
        quickhackStatus: connection?.state === "active" ? "Jacked-In" : connection?.state === "ejected" ? "Ejected" : "Not Jacked-In",
        quickhackNote: (!trackingCombat() ? "Quickhacking only works with an active combat" : "") + (sight ? "" : " — No line of sight"),
        controls: [
          { action: "attack", icon: "fa-gun", title: label("Attack") },
          { action: "melee", icon: "", title: label("CloseCombat") },
          { action: "thrown", icon: "fa-bomb", title: label("Thrown") },
          { action: "quickhacks", icon: "fa-microchip", title: "Interface" },
        ].filter(control => (control.action !== "quickhacks" || offensiveQuickhacks || !!netEntry)),
      };
    }

    protected override async _onRender(context: Parameters<NativeTokenHUD["_onRender"]>[0], options: object) {
      await super._onRender(context, options);
      if (!this.element || usesNetHud(this.object)) return;
      if (this.object) updateTokenHUDHealthVisibility(this.element, this.object.document);
      await bindCombatHUD(this, this.element, context);
    }
  } as unknown as typeof CONFIG.Token.hudClass;
});

const boundCombatColumns = new WeakSet<HTMLElement>();
async function bindCombatHUD(hud: CombatHUD, root: HTMLElement, data: Partial<HUDContext>): Promise<void> {
  const token = hud.object;
  if (game.system!.id !== "cyberpunk-red-core" || !token?.actor || ["container", "blackIce", "demon"].includes(String(token.actor.type))) return;
  if (!data.standalone) {
    const controls = await foundry.applications.handlebars.renderTemplate(TEMPLATE, data);
    if (hud.object !== token || hud.element !== root || !root.querySelector(".col.right")) return;
    const column = root.querySelector(".col.right")!;
    column.querySelector(".pneuma-combat-column")?.remove();
    column.insertAdjacentHTML("beforeend", controls);
  }
  const html = root.querySelector<HTMLElement>(".pneuma-combat-column");
  if (!html || boundCombatColumns.has(html)) return;
  boundCombatColumns.add(html);
  Hooks.callAll("pneumaCombatToolsRenderCTH", hud, root, data);
  const medicalSource=(selection?.target===token?selection.attacker:selectedAttacker())??(data.selfCTH?token:undefined);
  const counter=sceneHazardCounter();
  const wrench=counter?.button?.(medicalSource?.document,token.document);
  if (wrench && counter?.use) {
    const button=document.createElement("button");
    button.type="button";
    button.className="control-icon";
    button.dataset.hazardCounter="";
    button.disabled=!!wrench.disabled;
    button.title=wrench.label;
    button.setAttribute("aria-label",wrench.label);
    button.innerHTML='<i class="fas fa-wrench" aria-hidden="true"></i>';
    html.append(button);
    bindHUDControls<HTMLButtonElement>(html,"[data-hazard-counter]",async(control,event)=>{
      event.preventDefault();event.stopPropagation();
      if (control.disabled) return;
      control.disabled=true;
      try {
        const result=await counter.use?.(medicalSource?.document,token.document);
        if (result) ui.notifications?.info(result);
      } catch (error) {ui.notifications?.warn(error instanceof Error ? error.message : String(error));}
      finally {if (hud.object===token) void hud.render({force:true});}
    });
  }
  const select = <T extends HTMLElement = HTMLElement>(selector: string) => html.querySelector<T>(selector);
  const toggle = (control: HTMLElement, open: boolean) => {
    control.classList.toggle("active", open);
    control.setAttribute("aria-expanded", String(open));
  };
  const hideMedical = () => {
    const medical = select("[data-medical-menu]");
    if (medical) medical.hidden = true;
    const control = select("[data-medical-toggle]");
    if (control) toggle(control, false);
  };
  const closeSelfMenus = () => {
    html.querySelectorAll<HTMLElement>(".pneuma-self-menu").forEach(panel => { panel.hidden = true; });
    html.querySelectorAll<HTMLElement>("[data-self-interface-toggle], [data-self-settings-toggle], [data-self-close-toggle], [data-self-thrown-toggle], [data-self-actions-toggle]").forEach(control => toggle(control, false));
  };
  bindHUDControls(html, "[data-medical-toggle]", (control, event) => {
    event.preventDefault(); event.stopPropagation();
    const panel = select("[data-medical-menu]");
    if (!panel) return;
    const open = panel.hidden;
    closeSelfMenus();
    select(".pneuma-target-menu")?.classList.remove("active");
    html.querySelectorAll<HTMLElement>("[data-combat-control]").forEach(button => toggle(button, false));
    panel.hidden = !open;
    toggle(control, open);
  });
  bindHUDControls<HTMLButtonElement>(html, "[data-medical-action]", async (control, event) => {
    event.preventDefault();event.stopPropagation();const button=control;if(button.disabled||!medicalSource)return;button.disabled=true;
    try{await performMedical(medicalSource,token,button.dataset.medicalAction!,button.dataset.medicalItem||undefined,!!event.shiftKey,button.dataset.medicalSkill||undefined);}
    catch(error){ui.notifications!.error((error as Error).message);}finally{if(hud.object===token)void hud.render({force:true});}
  });
  bindHUDControls<HTMLButtonElement>(html,"[data-net-entry]",async (button,event)=>{
    event.preventDefault();
    event.stopPropagation();
    const body = data.selfCTH ? token : medicalSource;
    const entry = body && netHud()?.runnerInterface?.(body.document);
    const leaving = button.dataset.netEntry === "jack-out";
    const action = leaving ? entry?.jackOut : entry;
    if (button.disabled || !action) return;
    if (action.reason) { ui.notifications?.warn(action.reason); return; }
    button.disabled=true;
    try {
      await action.execute();
      if (leaving && hud.object===token) void hud.render({force:true});
    }
    catch (error) { ui.notifications?.error(error instanceof Error ? error.message : String(error)); }
    finally { button.disabled=false; }
  });
  if (data.selfCTH) {
    const menus = ["interface", "settings", "close", "thrown", "actions"];
    const closeMenus = () => { hideMedical(); closeSelfMenus(); };
    for (const name of menus) bindHUDControls(html, `[data-self-${name}-toggle]`, (control, event) => {
      event.preventDefault(); event.stopPropagation();
      const panel = select(`[data-self-${name}-menu]`);
      if (!panel) return;
      const open = panel.hidden;
      closeMenus(); panel.hidden = !open;
      toggle(control, open);
    });
    bindHUDControls(html, "[data-turn-animation]", (control, event) => {
      event.preventDefault();event.stopPropagation();openTurnMarkerSettings(token.document);
      closeMenus();
    });
    bindHUDControls<HTMLButtonElement>(html, "[data-self-grapple]", async (control, event) => {
      event.preventDefault();event.stopPropagation();if(control.disabled)return;
      await hud.close();
      await useGrapple(token,token,control.dataset.selfGrapple!,!!event.shiftKey);
      if(hud.object===token)void hud.render({force:true});
    });
    bindHUDControls<HTMLButtonElement>(html, "[data-self-throw]", async (control, event) => {
      event.preventDefault();event.stopPropagation();const button=control;if(button.disabled)return;button.disabled=true;
      try{
        const id=button.dataset.selfThrow!;
        const grenade=grenadeEntries(Array.from(token.actor!.items) as unknown as MenuWeapon[]).some(item=>item.id===id);
        if(grenade){await hud.close();const {startAreaAttack}=await import("./aoe/workflow.js");await startAreaAttack(token,token,id,"attack",!!event.shiftKey);}
        else {const targets=[...game.user!.targets].filter(target=>target!==token);if(targets.length!==1)throw Error("Target one other token for a thrown weapon. Grenades use ground placement.");await hud.close();await attackFromHUD(token,targets[0]!,id,"attack",event);}
      }catch(error){ui.notifications!.error((error as Error).message);}finally{button.disabled=false;}
    });
    bindHUDControls<HTMLButtonElement>(html, "[data-self-action]", async (control, event) => {
      event.preventDefault();event.stopPropagation();const button=control;if(button.disabled)return;button.disabled=true;
      try{await performSelfAction(token.actor!,button.dataset.selfAction!,button.dataset.message,!!event.shiftKey);}
      catch(error){ui.notifications!.error((error as Error).message);}
      finally{if(hud.object===token)void hud.render({force:true});}
    });
    bindHUDControls<HTMLButtonElement>(html, "[data-self-initiative]", async (control, event) => {
        event.preventDefault();event.stopPropagation();const button=control;
      if(button.disabled)return;
      button.disabled=true;
      try{await rerollSelfInitiative(token);}
      catch(error){ui.notifications!.error(error instanceof Error?error.message:String(error));}
      finally{if(hud.object===token)void hud.render({force:true});}
    });
    return;
  }
  const attacker = selection?.target === token ? selection.attacker : selectedAttacker();
  bindHUDControls<HTMLButtonElement>(html, "[data-wake-action]", async (control, event) => {
    event.preventDefault();event.stopPropagation();const button=control;if(button.disabled||!attacker)return;button.disabled=true;
    try{await wakeUsingAction(attacker,token);await hud.close();}
    catch(error){ui.notifications!.error(error instanceof Error?error.message:String(error));}
    finally{button.disabled=false;}
  });
  if (attacker?.actor ) {bindWeaponAmmo(html, attacker.actor);refreshAttackAmmoLabels(html, attacker.actor);}
  if (attacker?.actor ) decorateItemList(html, attacker.actor);
  bindHUDControls<HTMLButtonElement>(html, "[data-grapple-action]", async (control, event) => {
    event.preventDefault(); event.stopPropagation();
    if (attacker&&!control.disabled) {await hud.close();await useGrapple(attacker, token, control.dataset.grappleAction!,!!event.shiftKey);}
  });
  bindHUDControls<HTMLButtonElement>(html, "[data-breach-override]", async (control, event) => {
    event.preventDefault(); event.stopPropagation();
    if (!game.user?.isGM || !attacker?.actor || !token.actor) return;
    const connection = connectionFor(attacker.actor, token.actor.uuid);
    const ice = selfIce(token.actor, connection?.breachCleared ?? 0);
    const selection = await foundry.applications.api.DialogV2.input({
      window: {title: "Self-ICE: cleared Passwalls"}, classes: ["pneuma-combat-dialog","dialog","pneuma-combat-save-dialog"],
      content: `<label>Cleared <input name="cleared" type="number" min="0" max="${ice.walls}" step="1" value="${ice.cleared}"></label>`,
      ok: {label: "Apply"}, rejectClose: false,
    });
    if (selection?.cleared == null) return;
    const cleared = Number(selection.cleared);
    try {
      if (connectionFor(attacker.actor, token.actor.uuid)?.id !== connection?.id) throw Error("The connection changed.");
      await overrideBreach(attacker.actor, token.actor, cleared);
      if (hud.object === token) void hud.render({force:true});
    } catch (error) { ui.notifications!.error((error as Error).message); }
  });
  bindHUDControls<HTMLButtonElement>(html, "[data-quickhack-id]", async (control, event) => {
    event.preventDefault(); event.stopPropagation();
    const button = control;
    if (!attacker?.actor || !token.actor || !quickhackEnabled() || button.disabled) return;
    button.disabled = true;
    await hud.close();
    try {
      if (button.dataset.quickhackId === "jack-out") await jackOut(attacker.actor, token.actor.uuid);
      else await executeQuickhack(attacker, token, button.dataset.quickhackId!,!!event.shiftKey);
    } catch (error) { ui.notifications!.error(error instanceof Error ? error.message : "Jack Out failed."); }
    finally { if (hud.object === token) void hud.render({force:true}); }
  });
  bindHUDControls<HTMLButtonElement>(html, "[data-attack-mode]", async (control, event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!attacker) return ui.notifications!.warn(label("SelectAttacker"));
    const button = control;
    if (button.disabled || button.getAttribute("aria-disabled") === "true") return;
    const itemId=button.dataset.itemId!,mode=button.dataset.attackMode as AttackMode,count=Number(button.dataset.attackCount??1);
    await hud.close();
    try {
      await attackFromHUD(attacker, token, itemId, mode, event, count);
    } catch (error) {
      console.error(MODULE_ID, error);
      ui.notifications!.error(error instanceof Error && error.message
        ? error.message : label("AttackFailed"));
    }
  });
  bindHUDControls(html, "[data-combat-action]", (control, event) => {
    event.preventDefault(); event.stopPropagation();
    const action = control.dataset.combatAction;
    const panel = select(".pneuma-target-menu");
    if (!panel || !action || !["attack", "melee", "thrown", "quickhacks"].includes(action)) return;
    hideMedical();
    const open = panel.dataset.open !== action || !panel.classList.contains("active");
    panel.dataset.open = action; panel.classList.toggle("active", open);
    html.querySelectorAll<HTMLElement>("[data-combat-control]").forEach(button => toggle(button, false));
    toggle(control, open);
    const heading = panel.querySelector(".combat-heading");
    if (heading) heading.textContent = (action === "quickhacks" ? "Interface" : action === "attack" ? data.attackTitle : control.title) ?? "";
    const weaponPanel = action !== "quickhacks";
    const hacks = select(".combat-quickhacks"), weapons = select(".combat-weapons");
    if (hacks) hacks.hidden = weaponPanel;
    if (weapons) weapons.hidden = !weaponPanel;
    const rows = Array.from(panel.querySelectorAll<HTMLElement>("[data-attack-category]"));
    for (const row of rows) row.hidden = action === "melee" ? !["melee", "brawling"].includes(row.dataset.attackCategory ?? "") : row.dataset.attackCategory !== action;
    const empty = weapons?.querySelector<HTMLElement>(".combat-empty"), description = select(".combat-description");
    if (empty) empty.hidden = rows.some(row => !row.hidden);
    if (description) description.hidden = true;
  });
}

Hooks.on("canvasTearDown", () => {
  selection = undefined;
});

function refreshQuickhackBudget() {
  const hud = tokenHUD();
  if (hud?.object && hud.element?.querySelector("[data-quickhack-id]") && netHud()) void hud.render({force:true});
}
Hooks.on("updateCombat", (_combat, changes) => {
  if ("turn" in changes || "round" in changes) refreshQuickhackBudget();
});
Hooks.on("updateCombatant", (_row, changes) => {
  if (Object.keys(changes).some(key => key === "flags" || key.startsWith("flags.pneuma-nettools."))) refreshQuickhackBudget();
});

Hooks.on("deleteActor", (actor: Actor) => {
  const hud = tokenHUD();
  if ([hud?.object, selection?.target, selection?.attacker].some(token => token && (token.document.actorId === actor.id || token.actor === actor))) {
    selection = undefined;
    void hud?.close();
  }
});

for (const hook of ["createItem", "updateItem", "deleteItem"] as const) Hooks.on(hook, (item: Item) => {
  const hud = tokenHUD(), token = hud?.object;
  const attacker = selection?.target === token ? selection?.attacker : selectedAttacker();
  if (item.parent?.uuid === token?.actor?.uuid && hud?.element
    && game.settings!.get(MODULE_ID, "quickhackRequireNeuroport")) void hud.render({force:true});
  if (attacker?.actor && item.parent?.uuid === attacker.actor.uuid && hud?.element) {
    refreshWeaponAmmo(hud.element, attacker.actor);
    refreshAttackAmmoLabels(hud.element, attacker.actor);
  }
});

// Reposition only the open HUD; no token redraws or canvas-wide work on zoom.
function refreshHUDPosition() {
  if (game.system?.id !== "cyberpunk-red-core") return;
  refreshMovementHUDScale();
  const hud = tokenHUD();
  if (hud?.object && hud.rendered) hud.setPosition();
}
Hooks.on("canvasPan", refreshHUDPosition);

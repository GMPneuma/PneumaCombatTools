import type { CombatSummarySnapshot } from "./combat-summary.js";
import type { HUDContext, CombatHUD } from "./hud-v13.js";
import type { CPRRollApplication } from "./native-combat.js";
import type { LampId } from "./biomonitor.js";

// The pinned Foundry declarations omit the v13 UI theme setting and hook.
declare global {
  interface SettingConfig {
    "core.uiConfig": { colorScheme?: { interface?: string } };
    "cyberpunk-red-core.theme": string;
  }
}

declare module "fvtt-v13-types/configuration" {
  namespace Hooks {
    interface HookConfig {
      clientSettingChanged: (key: string) => void;
      preMoveToken: (document: TokenDocument, movement: TokenDocument.PreMovementOptions, operation: object) => boolean | void;
      recordToken: (document: TokenDocument) => void;
      getSceneControlButtons: (controls: Record<string, foundry.applications.ui.SceneControls.Control>) => void;
      renderChatInput: (app: unknown, input: {"#chat-controls": HTMLElement}) => void;
      renderCPRItemSheet: (app:{item:Item;isEditable:boolean},html:HTMLElement) => void;
      renderCPRRoleRollDialog: (app: CPRRollApplication, html: HTMLElement) => void;
      renderCPRRollDialog: (app: CPRRollApplication, html: HTMLElement) => void;
      pvtBottomDockChanged: () => void;
      pneumaCombatBarDockChanged: () => void;
      pneumaCombatToolsExposure: (actorUuid: string, kind: LampId) => void;
      pneumaCombatToolsNeuralIntrusionChanged: (actorUuid: string | undefined) => void;
      pneumaCombatToolsFlashbangChanged: () => void;
      pneumaCombatToolsRenderCTH: (hud: CombatHUD, root: HTMLElement, context: Partial<HUDContext>) => void;
      pneumaCombatCleanupFinished: (combat: Combat, actors: string[], summary?: CombatSummarySnapshot) => void;
    }
  }
}

# Settings reference

Historical source-generated registration inventory for Combat Tools 0.8.0, reviewed 2026-09-23. For the current user-facing layout, labels and scope, use the [settings handbook](handbook/Combat%20Tools%20-%20Settings%20Reference.md). The tables below retain older registration values and visibility, including the former null icon-color default; they are not the current settings UI. Dynamic homebrew subfields are configured through their parent forms. Existing saved world values can differ from source defaults.

## Organization and use

Module Settings groups: Attack & Damage Cards; Combat Rules; Movement & Initiative; Injuries & Effects; QuickHack; Combat Bar; Token HUD & Targeting; Status HUD & Biomonitor. World settings are GM campaign rules; client settings are personal preferences.

- Combat-bar dock/layout become four radio choices; the original stored keys are retained.
- Top-right combat bar temporarily forces Biomonitor left without changing its saved preference.
- Crew HUD integration appears only when Crew Tools is active.
- Show armor controls on normal damage cards defaults off; ad-hoc damage always shows them.
- BL-020 (implemented locally, 2026-10-28): **Ablate Armor even if hit doesn't penetrate.** is a GM world setting under Attack & Damage Cards beside **MA does not ablate armor**, disabled by default and marked with the red homebrew beer mug. Positive damage stopped by armor applies the attack's normal ablation amount. Armor bypass, zero-ablation attacks and shield-only hits are excluded; Cover Up retains its existing double ablation without an extra application. Live Foundry verification remains pending.
- Automatic NPC evasion supports RAW and Homebrew for actors without player owners. The GM decides on LUCK costs, area MOVE costs, borrowing and Cover Up.
- Homebrew Evasion, area profiles, EMP behavior, custom statuses and QuickHack audiences have dedicated subforms.
- The combat-resolution master switch and Test status HUD are removed.
- Neural Intrusion screen-effect preferences belong to Visual Tools, not this module.

## Visible registrations and menus

| Setting key | Label | Scope | Default / menu button | Registration |
| --- | --- | --- | --- | --- |
| `combatBarDefaultMovement` | Combat bar: movement for new combats | world | default | [combat-bar-state.ts:89](../src/scripts/combat-bar-state.ts) |
| `combatBar` | Show combat bar | user | true | [combat-bar.ts:363](../src/scripts/combat-bar.ts) |
| `combatBarDock` | Combat bar position | user | bottom-left | [combat-bar.ts:367](../src/scripts/combat-bar.ts) |
| `combatBarArtwork` | Combat Bar artwork | user | actor | [combat-bar.ts:651](../src/scripts/combat-bar.ts) |
| `combatBarUnlinkedTokenArt` | For unlinked tokens, show token artwork. | user | false | [combat-bar.ts:656](../src/scripts/combat-bar.ts) |
| `combatBarSize` | Combat bar portrait size | user | 40 | [combat-bar.ts:372](../src/scripts/combat-bar.ts) |
| `combatBarOrientation` | Combat bar layout | user | vertical | [combat-bar.ts:377](../src/scripts/combat-bar.ts) |
| `combatBarNameOnly` | Show name only | user | false | [combat-bar.ts:385](../src/scripts/combat-bar.ts) |
| `criticalInjuries` | Critical injuries | GM menu | Configure damage types | [critical-settings.ts:39](../src/scripts/critical-settings.ts) |
| `alwaysShowEKG` | Always show EKG | world | false | [ekg-hover.ts:46](../src/scripts/ekg-hover.ts) |
| `empBehaviorMenu` | EMP Effect behavior | GM menu | Configure | [emp-settings.ts:44](../src/scripts/emp-settings.ts) |
| `npcAutoEvasion` | Automatic NPC evasion | world | false | [evasion-settings.ts:88](../src/scripts/evasion-settings.ts) |
| `evasionEligibility` | Ranged Evasion | world | raw | [evasion-settings.ts:116](../src/scripts/evasion-settings.ts) |
| `configureEvasion` | Configure homebrew | GM menu | Homebrew | [evasion-settings.ts:126](../src/scripts/evasion-settings.ts) |
| `crewHUDIntegration` | Integrate with Pneuma’s Crew Tools HUD | user | true | [eye-hud.ts:663](../src/scripts/eye-hud.ts) |
| `eyeHUDDock` | Biomon position | user | left | [eye-hud.ts:664](../src/scripts/eye-hud.ts) |
| `biomonitorShowHP` | Show Biomonitor HP numbers | user | true | [eye-hud.ts:674](../src/scripts/eye-hud.ts) |
| `forcePlayerHUDAnimations` | Force animated HUD messages for players | world | false | [eye-hud.ts:675](../src/scripts/eye-hud.ts) |
| `eyeHUDAnimateMessages` | Animate HUD messages and effect icons | user | true | [eye-hud.ts:677](../src/scripts/eye-hud.ts) |
| `biomonitorFlashSeconds` | Biomonitor indicator flash duration | user | 8 | [eye-hud.ts:683](../src/scripts/eye-hud.ts) |
| `eyeHUD` | Status HUD | user | true | [eye-hud.ts:690](../src/scripts/eye-hud.ts) |
| `showArmorControls` | Show armor controls on normal damage cards | world | false | [half-armor.ts:47](../src/scripts/half-armor.ts) |
| `injuryTurnEndReminder` | Injury damage: turn-end HUD reminder | world | true | [injury-notices.ts:54](../src/scripts/injury-notices.ts) |
| `maNoAblation` | MA does not ablate armor | world | false | [main.ts:86](../src/scripts/main.ts) |
| `ablateBlockedHits` | Ablate Armor even if hit doesn't penetrate. | world | false | [main.ts](../src/scripts/main.ts) (added 2026-10-28) |
| `targetedRightClick` | Open Combat Tools when right-clicking an owned target | user | true | [main.ts:90](../src/scripts/main.ts) |
| `tightHUD` | Tight HUD | user | false | [main.ts:95](../src/scripts/main.ts) |
| `iconColor` | Combat Tools icon color | world | null | [main.ts:99](../src/scripts/main.ts) |
| `movementTracking` | Enable movement counters | world | true | [movement.ts:105](../src/scripts/movement.ts) |
| `pneumaHomebrew` | Speedware allows Rerolling Initiative | world | false | [self-cth.ts:41](../src/scripts/self-cth.ts) |
| `customStatusesMenu` | Custom Cyberpunk statuses | GM menu | Edit custom statuses | [status-settings.ts:81](../src/scripts/status-settings.ts) |
| `areaSettingsMenu` | Area Attacks & Suppressive Fire | GM menu | Configure | [aoe/settings.ts:79](../src/scripts/aoe/settings.ts) |
| `quickhackEnabled` | Enable QuickHack | world | true | [quickhack/settings.ts:55](../src/scripts/quickhack/settings.ts) |
| `quickhackMode` | QuickHack rules mode | world | raw | [quickhack/settings.ts:57](../src/scripts/quickhack/settings.ts) |
| `quickhackMessages` | QuickHack message settings | GM menu | Configure messages | [quickhack/settings.ts:62](../src/scripts/quickhack/settings.ts) |

## Internal state and compatibility registrations

These are stored state, subform payloads or older compatibility settings, not an additional list of normal user controls. Do not edit them to imitate workflow actions.

| Setting key | Label | Scope | Default / menu button | Registration |
| --- | --- | --- | --- | --- |
| `combatBarMovement` | — | world | default | [combat-bar-state.ts:86](../src/scripts/combat-bar-state.ts) |
| `combatBarMinimized` | Combat bar minimized | user | false | [combat-bar.ts:382](../src/scripts/combat-bar.ts) |
| `empBehavior` | — | world | normalizeEmpBehavior({}) | [emp-settings.ts:41](../src/scripts/emp-settings.ts) |
| `empImmunity` | EMP: immune items | world |  | [emp.ts:89](../src/scripts/emp.ts) |
| `evasionHomebrew` | — | world | null | [evasion-settings.ts:121](../src/scripts/evasion-settings.ts) |
| `evasionLuckCost` | — | world | 1 | [evasion-settings.ts:135](../src/scripts/evasion-settings.ts) |
| `eyeHUDMinimized` | — | user | false | [eye-hud.ts:682](../src/scripts/eye-hud.ts) |
| `eyeHUDMessage` | — | world | null | [eye-hud.ts:689](../src/scripts/eye-hud.ts) |
| `eyeHUDPosition` | — | user | null | [eye-hud.ts:692](../src/scripts/eye-hud.ts) |
| `playersMode` | — | user | online | [players-control.ts:41](../src/scripts/players-control.ts) |
| `customStatuses` | — | world | null | [status-settings.ts:80](../src/scripts/status-settings.ts) |
| `areaSettings` | — | world | defaults | [aoe/settings.ts:76](../src/scripts/aoe/settings.ts) |
| `quickhackRouting` | — | world | DEFAULT_ROUTING_CONFIG | [quickhack/settings.ts:59](../src/scripts/quickhack/settings.ts) |

The exact grouping code is [settings-layout.ts](../src/scripts/settings-layout.ts). Related instructions: [evasion](evasion-rules.md), [area attacks](area-attacks.md), [EMP](emp.md), [QuickHack](quickhack.md), [combat bar](combat-bar.md), [HUD](cybereye-hud.md).

## Registrations made through loops

| Key(s) | Scope and default | Purpose / source |
| --- | --- | --- |
| hudScale, statusIconScale | Client; 1, range 0.5–2 | HUD and status icon size; [main.ts](../src/scripts/main.ts). |
| hoverDVEncounterOnly | Client; true | Only show hover DVs during an active, started encounter on the current scene. |
| hoverDV | Client; true | DV hover includes Autofire rows for capable weapons; [dv-hover.ts](../src/scripts/dv-hover.ts). |
| critical-method keys | World; true except Quickhack | Per-method injury eligibility; [critical-settings.ts](../src/scripts/critical-settings.ts), method names in [critical-injury.ts](../src/scripts/critical-injury.ts). |
| evasionReflex, evasionCoprocessor | World/internal; free | Older qualifier compatibility defaults. |
| evasionSolo, evasionAllowance | World/internal; disabled / unlimited | Older homebrew compatibility fields. |
| evasionFlatPenalty, evasionCumulativePenalty | World/internal; false | Older penalty compatibility fields. |

The authoritative homebrew payload is saved by its subform; these compatibility defaults do not add extra visible controls.

When blocked-hit ablation is enabled, every damage card shows a default-on **Always Ablate** toggle, even when normal armor controls are hidden. Turn it off to use normal ablation rules; penetrating hits still ablate armor. Native, attack, manual and AoE damage paths honor the choice; Cover Up retains its normal doubled SP and ablation.

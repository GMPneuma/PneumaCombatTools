# Changelog

## 2.1.1 - 2027-01-01

- Minor font adjustment only. Ranged Evasion and Status Cleanup headings now use the surrounding interface font.

## 2.1.0 - 2027-01-01

- The active combatant now has a gold outer glow that extends around End Turn. Use Current turn glow in the Combat Bar settings to choose your own color.
- Attacks with NET-controlled weapons use the operator's combatant entry so evasion and damage resolve in the correct encounter. The attack still uses the device's position and weapon.

## 2.0.16 - 2026-12-29

- Status effect icons use the configured Foundry file picker so hosting providers can offer their asset libraries.

## 2.0.15 - 2026-12-28

- GMs can set minimum BODY values for 2d6, 3d6 and 4d6 under Combat Rules → Brawling & Martial Arts Damage. The defaults remain 5, 7 and 11. Manual damage and the cyberarm minimum for Brawling are preserved.

## 2.0.14 - 2026-12-27

- Add a private, illustrated combat walkthrough with clickable examples and per-player completion for Crew Tools.
- Count confirmed QuickHacks and Passwall attempts against available NET Actions with NET Tools.
- Restore damage reversal targets, grapple outcomes and GM effect controls on older chat cards.
- Improve round initiative recovery during GM handoffs, clear completed shotgun areas and skip unnecessary smoke checks.

## 2.0.13 - 2026-12-26

- The Combat Bar automatically displays dynamic Scene Tools token art, including ring and crop edits, whenever it shows token artwork.

## 2.0.12 - 2026-12-24

- Choose actor or token artwork on the Combat Bar. In actor mode, optionally use token art for unlinked tokens.
- Fix settings saves when a click handler cancels submission. Report hidden validation errors and confirm Status Effects saves.

## 2.0.11 - 2026-12-24

- Automatic NPC evasion now supports Homebrew. Free and penalized rolls respect round limits. The GM chooses when LUCK, area movement costs or Cover Up are involved. Players keep control of their actors.
- Save custom quickhacks even when the list is filtered. Failed saves keep edits open.
- Movement Reset returns a grappler and held token together and restores the starting elevation. Injury MOVE modifiers apply on startup.
- Keep the token HUD usable when an actor is missing. Combat Bar controls use the Canvas Controls theme and clearer portrait outlines.
- Skip unnecessary movement, HUD and Combat Bar refreshes during NET activity.

## 2.0.10 - 2026-12-20

- Remove leftover shotgun, flamethrower, and Suppressive Fire templates when combat ends, including hidden templates.
- Rename the GM cleanup window to **Artifact Cleanup** and add **Effects** and **Scenes** tabs, with group selection by character or scene.
- Review Combat Tools attack and smoke templates created during or outside combat. Protect templates linked to active combat and exclude NetSpace scenes and artifacts created by other sources.

## 2.0.9 - 2026-12-19

- Move Foundry's scene selector to the right of the standalone top-left Biomonitor. Coordinate with the NET Tools HUD so the selector clears both panels.

## 2.0.8 - 2026-12-18

- Automatically roll initiative for players and NPCs when **Reroll Initiative every round** is enabled. Roll Black ICE and Demons after regular combatants.
- Use default initiative modifiers without a confirmation or Luck prompt. Preserve the acting combatant if the turn advances during rerolls.

## 2.0.7 - 2026-12-18

- Add **0d6 (effects only)** to Cyberpunk Rolls → Damage. Apply up to three effects without rolling damage or changing HP, armor or shields.
- Place Group Check below the dice button in compact chat. Keep both buttons side by side in the Chat tab and popout.

## 2.0.6 - 2026-12-16

- Route attacks from NET-controlled devices through the runner’s attack stats and the device’s weapons and line of sight. Spend the NET Action when the player confirms the attack.
- Show an Electronics/Security Tech wrench on eligible Scene Tools hazards. Attacks after a physical counter use the hazard’s own stats and check the operator’s turn.
- Close the biomonitor when the Netrunner panel opens and keep shared HUD panels aligned at different UI scales.

## 2.0.5 - 2026-12-16

- Place held tokens one step behind the grappler’s committed movement path, including multi-square drags. GMs can reposition a held token during an active grapple.
- Reduce chat card styling work by tagging card sections and controls. Custom themes can use those selectors and scoped native selectors in place of the former `.pneuma-chat-element*` classes.

## 2.0.4 - 2026-12-12

- Include cyberdecks in EMP and Microwaver targeting. Hardened Circuitry protects decks against direct and cascading EMP effects.
- Share EMP disablement and token HUD layout with NETTools. Hide the duplicate NET Actions readout when NETTools docks it separately.
- Keep the newest resolution card visible as it grows or the chat pane resizes, including in popouts.

## 2.0.3 - 2026-12-10

- Simplify Death Save cards to one heading, a smaller Success or Failure label, and a clear outcome. Keep the native dice and GM adjustment visible.

## 2.0.2 - 2026-12-10

- Declare verified compatibility with Foundry VTT 13 so the Setup screen displays the correct version badge.

## 2.0.1 - 2026-12-10

- Add Death Save Automation with owner prompts, GM penalty adjustments, stabilization deadlines with signed BODY modifiers, and optional Blaze of Glory. The world switch also governs pending cards and timers.
- Add a GM Group Check shortcut to chat and a 60 px combat portrait size to match native macro buttons.
- Respect Sanctum SOF-45 weapon-specific burst costs for Autofire and Suppressive Fire.
- Show NET Actions on the token HUD and linked encounters awaiting initiative on the Combat Bar. Share opposed-card controls and effect tracking with companion modules.

## 1.0.5 - 2026-11-25

- Show actor names in Group Roll result rows and roll-detail labels, including on existing cards when chat reloads.

## 1.0.4 - 2026-11-25

- Add Online, Skill, and Base columns to Group Skill Check. Skill and Base update when the selected skill changes.
- Start with Only Default Actor, Online Only, and Only current scene enabled. Clear the filters to expand the roster.
- List each eligible actor once, skip Scene Tools vehicles, and let the GM choose which eligible player receives a shared actor's roll request.
- Stack Skill, DV, and Hide DV from players on the left and four Favorites on the right. Keep scrolling inside the actor list, with room for ten actors at normal height.

## 1.0.3 - 2026-11-25

- Align Save and Apply at the bottom right in Combat Tools settings and prompts, including Status Effects, Quickhacks, EMP, and Self-ICE.
- Move group skill shortcuts to the lower right of the Request Group Check form.

## 1.0.2 - 2026-11-22

- Update empty settings groups inside the settings window when search results change. This removes a CSS rule that added browser work while panning the canvas.
- Register the docked Biomonitor shortcut once and update its labels only when they change. The minimized Biomonitor measures the Crew HUD only when it needs to position a notification.

## 1.0.1 - 2026-11-20

- Adds a client-local Performance Recorder for players and GMs under Combat Tools settings. Mark a hitch with Alt+Shift+L to freeze the last minute of detailed events alongside session-wide trends. Export a readable summary or full JSON.
- Captures browser and canvas frame times, chat redraws, document activity, measured module work, and player requests handled by the GM. Install Visual Tools 1.0.1 for its detailed timings.
- Each recording offers an unchecked option to send the full report to Pneuma's report inbox when stopped or marked. Uploads include Foundry display names and IDs. The recorder shows a receipt or a retry option.
- Pending attack, area-response, injury and Sleep cards skip redraws when the controls shown to the viewer are unchanged.

## 1.0.0 - 2026-11-18

- Add a world setting on the Custom User Statuses tab to place custom statuses directly below General in the token status effect menu. It defaults to off.
- Track actors eligible for timed effects and Quick Fix expiry, including off-scene token actors. At startup, check linked actors once and re-prepare actors with movement-floor injuries.

## 0.9.42 - 2026-11-16

- Fix Broken Leg and other colored token statuses displaying as solid squares. Matching effects now use transparent catalog glyphs before recoloring.
- Preserve original artwork when a suitable glyph is unavailable, and retain effect documents, overlay opacity, dimensions and other sprite filters.
- Add pixel-level browser regression coverage for transparent glyphs, opaque artwork and fallback behavior. Live Foundry verification remains pending.

## 0.9.41 - 2026-11-16

- Fix Foundry settings search hiding matching module settings after they are organized into groups. Preserve the native category identifier on each row's immediate container, including nested groups.
- Add regression coverage using Foundry v12's native search method for labels, hints, clearing search and retaining draft controls. Original layouts reproduce the bug; corrected layouts pass. Live Foundry verification remains pending.

## 0.9.40 - 2026-11-16

- Include the completed status-menu work omitted from v0.9.38 and v0.9.39: four status tabs, effect summaries and native-effect viewing, automation descriptions, custom effect editing, and section/per-status icon colors.
- Include status activation fixes: serialized toggles, fresh effect durations, correct active HUD highlighting, and Combat Tools effect attribution/removal while retaining native effects.
- Retain the AoE evasion changes and layout correction from the preceding releases.

Validation: automated status and browser regressions; live Foundry verification remains pending.

## 0.9.39 - 2026-11-15

- Fix Allow Cover Up overflowing its settings panel and overlapping expanded Rule details. Grid layout prevents native form-note flex sizing from stretching the panel contents.
- Add browser regression checks for panel containment at 720, 900 and 1100px.

Validation: reproduced the overlap before the fix; focused browser checks and build pass after the fix. Live Foundry verification remains pending.

## 0.9.38 - 2026-11-15

- Group AoE evasion and movement controls with a wider eligibility dropdown.
- Include installed, functional Reflex Co-Processors in RAW AoE evasion.
- Add Follow Homebrew Evasion, sharing ranged qualifiers, free attempts, penalties and LUCK costs.
- Add an optional one-AoE-evasion-per-round limit; completed successful and failed attempts count. Cover Up and suppressive fire remain separate.

Validation: build, functional regression suite and focused browser form checks passed. Live Foundry verification remains pending; the broader AoE browser fixture retains its documented resistance-popup assertion failure.

## 0.9.37 - 2026-11-15

- Ignore unrelated actor changes when refreshing the combat bar. Batch HP-strip updates without rebuilding portraits or measuring dock layout.

Validation: builds and relevant automated regression checks passed. Live Foundry verification remains pending.

## 0.9.36 - 2026-11-14

- Index pending chat cards by actor and combat, batch repeated invalidations, and prevent overlapping renders. Reuse indexes for unfinished defense payments and turn-end injury reminders.
- Cache damage-receipt formatting and construct armor/bonus controls when the damage editor opens. Keep recipient labels readable in narrow cards with older markup.
- Combine passive status/injury refreshes, avoid scanning unrelated item effects, and share quickhack catalog/inventory lookups per operation.
- Reuse injury documents during duplicate rerolls and yield during long retries while preserving native table draws.
- Track individual grenade-template changes for Hide Grenade Footprints and batch combat-bar/biomonitor positioning.

Validation: build, automated tests, and focused browser regressions. Live Foundry verification remains pending.

## 0.9.35 - 2026-11-12

- Restricted the extra actor-sheet trash icon supplied by Combat Tools to GMs. Players retain CPR's native controls on manual effects.

## 0.9.34 - 2026-11-12

- Added a top-center Combat Bar layout, top-aligned controls, labeled status lists, top-aligned portrait cropping, and a confirmed End Combat action.
- Integrated the biomonitor with the Crew Tools HUD. Updated token and actor status synchronization to use native effects and identify removable Combat Tools markers on the actor sheet.

## 0.9.33 - 2026-11-12

- Added Halve Armor to Damage Modification on ordinary and shared area damage cards. It starts from the roll’s armor setting and can be toggled before applying damage.

## 0.9.32 - 2026-11-12

- Shortened the armor control label to Interact w/armor. Damage-editor armor toggles now show a small checkmark when enabled and an empty box when disabled.

## 0.9.31 - 2026-11-11

### Grenades and evasion

- Missed grenades and rockets give the GM three placement choices: GM place new, True random within the original footprint, or Near/far scatter (one square on a miss by 3 or less, two on a larger miss).
- Hide grenade footprints in Token Controls clears visible blast and aim markers on the current scene. Individual cards can show their markers again. Smoke retains its own timer.
- Skip ineligible evasion is enabled by default. Cover Up and suppression responses remain available when applicable.

### Damage and armor

- Use the pencil on an ordinary or shared damage roll to change armor interaction, ablation, Always Ablate, flat bonus damage, or up to three effects. Armor toggles show ON or OFF.
- Set flat bonus damage after seeing the roll. The GM can reset a damage roll before application starts for any recipient.
- Close Combat Armor Rules offers separate Half Armor and Ablate Armor defaults for melee weapons, brawling, and martial arts. Existing Martial Arts no-ablation preferences carry forward.
- Native damage cards expose armor settings under Armor options. Removed the redundant visibility setting.

### Custom quickhacks

- Manage custom quickhacks in a searchable settings window with name, DV, description, and optional icon. Successful cards show the description for manual resolution.
- RAW lists all saved quickhacks. Purchase mode requires a matching Program, and loaded mode requires that Program in an equipped cyberdeck.

### Chat and HUD

- Hit and miss summaries omit repeated names. GM recovery controls omit the Recovery heading.
- Base-skin pop-up alerts use 18px text, and notifications beneath the biomonitor use 14px text.

## 0.9.30 - 2026-11-01

- Keep critical-injury rolls and results in normal attack and AoE cards, with retry and GM-controlled reroll actions.
- Align normal-attack target names, damage actions, and critical-injury actions in shared rows.
- Place each saved critical injury directly beneath the matching token damage output using application IDs and token UUIDs.
- Preserve native left-column width when Players moves into the bottom dock.

Validation: production build, 674 automated tests passed (15 skipped), and damage-flow and bottom-dock browser checks passed. The AoE browser suite passes the injury checks but stops on a resistance-popup assertion with VisualTools. Live Foundry multiplayer verification remains pending.


## 0.9.29 - 2026-10-29

- Rename the per-application armor toggle to Always Ablate. Checked adds ablation for blocked hits; unchecked restores normal ablation while preserving penetrating hits, Martial Arts exemptions and Cover Up.
- Route hidden attack dice and Self Chat through one shared libWrapper handler, removing the direct replacement that caused a module self-conflict warning.

Validation: production build, 671 automated tests passed (15 skipped), and the armor-control browser fixture passed. Live Foundry verification remains pending.


## 0.9.28 - 2026-10-29

- Add Bottom-Docked Combat Bar: Players popup, movement/settings, combatants and turn controls, followed by the right-aligned native macro bar. Turn controls stay beside the final combatant.
- Always open docked Players in All mode, including offline users, through the native three-state integration.
- Add optional full-screen width with automatic sidebar height adjustment, and an enabled-by-default option to resize macros with combat portraits.
- Place position radios below their label with dock-only options alongside them, preserving window height when switching positions. Restore native widgets when leaving the dock.
- Add GM-configurable hover EKG visibility and HP display, Biomonitor access rules, and compact combat portrait health strips.
- Add an Ablate Armor toggle when blocked-hit ablation is enabled, allowing individual damage applications to preserve armor while retaining SP protection; retain native damage and Undo behavior.

Validation: strict production build, automated tests and focused browser fixtures. Live Foundry/theme/multiplayer verification remains pending.

## 0.9.27 - 2026-10-28

- Fix Self capture startup on Foundry v12: use CPR's roll-card renderer and the CombatTools card helper instead of attempting to wrap the non-configurable global renderTemplate function.
- Capture Self visibility per native roll at initiation/Confirm, preserving it through delayed dice and new card creation after ALT is released. Persist captured attack/AoE visibility and retain QuickHack dice audiences.
- Add Hold for SELF chat, defaulting to either ALT key and configurable in native controls. Native rolls confirmed while held retain Self visibility after release. Existing shared cards keep their audience; arbitrary third-party delayed actions are not universally captured.
- Enlarge the Self indicator and reuse the GM chat-button skin with a SELF badge and current theme colors.
- Clarify the missing-combat-participant warning and align its regression checks.
- Add the optional GM setting **Ablate Armor even if hit doesn't penetrate.**, disabled by default. Armor-blocked hits use their native ablation amount, preserving armor bypass, shield-only hits, MA no-ablation, Cover Up and native Undo.

Validation: production build, automated runtime/native-method checks and settings/damage browser fixtures. Live Foundry verification remains pending.

## 0.9.26 - 2026-10-28

- Clear ended grapple encounter records even when the chat card is missing or its update fails.
- Record the deferred native damage integration refactor and remove obsolete standalone release notes.

Validation: production build and automated checks. Live Foundry multiplayer verification remains pending.

## 0.9.25 - 2026-10-28

- Show the explicit active-GM-required notification instead of a generic attack failure, and use consistent wording across GM-dependent workflows.
- Always halve armor for Combat Boomerang, Utility Tomahawk and Mono-Star throws. Clear Combat Boomerang Used markers when combat advances to the next round, without a Targeting Scope check; keep double attack unavailable.
- Add red beer-mug homebrew icons to the selected evasion, AoE, critical damage type, EMP and QuickHack rules settings.

Validation: production build and automated checks. Live Foundry multiplayer verification remains pending.

## 0.9.24 - 2026-10-28

- Guard CombatTools HUD paths against tokens with missing Actors; clear stale controls on orphan-token clicks and Actor deletion, and recheck cached attackers before rendering.
- Respect proximity windows and threshold attenuation in Jack-In and QuickHack sight checks using Foundry's native sight polygon.
- Exclude SceneTools access points from automatic AoE target collection and manual Add target, including access points using non-container Actor types.
- Reorganize Area Attacks & Suppressive Fire settings with shared Evasion & Cover Up controls above a left-side attack-type picklist and right-side settings panel. Preserve drafts when switching types.
- Compact shared settings into two columns: eligibility, modifier and Cover Up on the left; Evasion requires MOVE and Borrow from next turn on the right. Collapse detailed rule explanations and reduce default dialog height.
- Rename reload reporting to Weapon Reloads shown in chat.
- Clarify the QuickHack HUD note: Quickhacking only works with an active combat.

Validation: production build/type checks; 651 automated tests passed, 10 optional checks skipped; focused settings/HUD browser fixtures passed. Live Foundry window, orphan-token and multiplayer verification remains pending. The broader AoE browser fixture has a separate resistance-card hover-popup assertion failure.

## 0.9.23 - 2026-10-23

- Reduce token-movement overhead by caching hover EKG eligibility and Biomonitor medical, disabled-cyberware, and grapple data.
- Skip combat-bar and turn-marker recalculation for position-only updates; preserve visibility, permissions, health, and profile changes.
- Index movement-injury cards by actor, encounter, turn, and epoch instead of repeatedly searching chat history.
- Read each encounter once when collecting actor grapples and skip smoke-expiry scans on unrelated combat updates.

Validation: strict TypeScript/module builds and automated runtime/browser regression fixtures. Live Foundry performance and multiplayer verification remain pending.

## 0.9.22 - 2026-10-21

- Add an optional GM-controlled world setting to hide the target QuickHack menu unless the target has installed Neuroport cyberware. The setting defaults off.
- Recognize renamed foundational Neuroports, exclude accessories alone, and refresh open HUDs when the setting or target inventory changes. Macros and existing connections retain their behavior.

Validation: strict TypeScript checks, production build and automated runtime regressions. Live Foundry/multiplayer verification remains pending.

## 0.9.21 - 2026-10-17

- Restrict automatic Needs Stabilization to HP loss by Actors/tokens participating in an active, started combat. Preparation edits and unrelated Actors no longer trigger the condition. Recheck combat eligibility before queued effect creation.
- Preserve the optional setting, existing stabilization conditions, and medical treatment actions. Update the setting hint to explain combat-only marking.
- Integrate hazard damage cards with the standard Combat Tools damage flow, including attached effects and resistance after damage, while retaining native armor handling.
- Improve hazard card layout integration and shared chat-button styling for hazard attack message links.

Validation: production build, automated runtime tests, medical regressions, and targeted hazard/chat browser fixtures. Live Foundry/multiplayer verification remains separate.


## 0.9.20 - 2026-10-14

- Show loaded ammo type and current/capacity counts while hovering the Ranged HUD heading; restore attack and reload controls on pointer exit.
- Simplify weapon-name tooltips and add Right click to reload for loadable weapons.
- Prevent duplicate rendered chat cards when updates arrive before initial rendering finishes. Serialize updates separately for the chat sidebar and popout, including delayed results and failed renders.

Validation: strict TypeScript/build, automated regressions and the ammunition HUD browser fixture. Live Foundry/multiplayer verification remains pending.

## 0.9.19 - 2026-10-14

- Close the Combat Tools HUD when selecting weapon attacks, throws, grapple actions or quickhacks.
- Add an x2 button beside Aimed Shot for ROF 2 weapons, starting two separate ordinary attacks against the same target.
- Stop the sequence on cancellation and recheck ammunition, equipment, ownership, ROF and token presence before the second attack.
- Await native ammunition discharge before proceeding to the next attack.

Validation: strict TypeScript/build checks, automated regressions and the self-CTH browser fixture. Live Foundry verification remains pending.

## 0.9.18 - 2026-10-14

- Add Alt+Shift+Z to open the existing GM Group Skill Check dialog.
- Register the shortcut as a GM-only, non-repeating keybinding editable in Foundry Configure Controls.

Validation: strict TypeScript/build checks, automated regressions and the roll-menu browser fixture. Live Foundry verification remains pending.

## 0.9.17 - 2026-10-14

- Add SceneTools hazard attack integration through the existing native attack, defense and AoE workflows, returning a chat-card ID or cancellation.
- Enforce one native weapon attack per hazard Actor per combat round across API, HUD and native sheet attacks. Report an already-spent allowance separately from uncertain attack failures.
- Add grouped scene-effect cards with shared amounts, individual application, and condition-spawn results.
- Add player-owned skill/DV avoidance using native CPR dialogs, modifiers and Luck. Successful checks automatically skip the effect; failed checks permit GM application.
- Expose sceneEffects API v3 avoidance-result queries and the categorized status picker for SceneTools integrations.
- Exclude vehicle boarding, exiting and passenger placement from walking and optional AoE MOVE expenditure. Prevent movement reset while seated and expose a CTH integration hook for vehicle controls.
- Recognize renamed Speedheal stacks with suffixes, including split stacks lacking compendium metadata.
- Add a per-client Show roll menu sparkles setting, applied immediately.
- Report post-roll chat-card creation failures for GM review rather than as cancellation.

Validation: strict TypeScript/build checks, automated regressions and focused browser checks. Live Foundry/multiplayer verification remains pending. Interrupted avoidance recovery and automatic invalidation of obsolete effect-card controls remain follow-up work; deactivation does not cancel existing cards.

## 0.9.16 - 2026-10-10

- Synchronize the native EMP token icon with actual EMP and Microwaver item disablements. Clear the owned marker when the last matching cause ends; preserve manually applied EMP markers and avoid marking pending/resisted selections or unrelated QuickHack disablements.
- Match native CPR LUCK bonus behavior: allow the selected bonus above the current pool and consume only available LUCK, down to zero. Mandatory homebrew Evasion costs remain eligibility checks.
- Count defeated/dead participants by actor identity instead of display names. Avoid phantom casualties from token/actor name differences while retaining distinct actors with identical names and removed participants.
- Remove Iron Grip and Asphyxiating from the status catalog.
- Remove invalid Blue Glass native-effect bindings that caused unavailable-effect errors. Keep primary/addiction as independent manually managed markers without altering inventory or inventing mechanics.
- Polish Roll-menu dialogs with compact panels, clearer controls and tables, native Cyberpunk theme classes/colors, and consistent Treatment layouts.
- Expose read-only revealed AoE effect cells for Visual Tools using native highlighted cells and wall clipping. Combat Tools retains resolution-based marker visibility.

Validation: production build, strict TypeScript checks and automated regressions; Roll-menu/Treatment browser checks. Live Foundry/multiplayer verification remains pending. The AoE visual bridge requires compatible Visual Tools support.


## 0.9.15 - 2026-10-09

- Allow all AoE attacks to affect scene tokens outside the combat tracker, including damage, special grenade responses, attached effects and evasion relocation. Retain attacker membership, ownership, scene and originating-encounter validation.
- Skip optional turn-based MOVE spending and borrowing for outside-tracker tokens. Their turn-specific fire damage and suppression expiry require manual handling.
- Fix shared AoE damage cancellation and GM reset retaining a saved reservation, preventing subsequent damage rolls.
- Display Autofire ×N in the Hit/Miss result bar, capped by the native weapon maximum and calculated against DV or Evasion. Misses display ×0. Older hit cards without a saved maximum omit it.
- Roll damage immediately on ordinary click; Shift-click opens the native modifier dialog. Update single-target and shared AoE tooltips.

Validation: production build, strict TypeScript checks, 605 automated tests passed (four optional native geometry checks skipped), and damage-flow browser checks. Live Foundry/multiplayer verification remains pending.

## 0.9.14 - 2026-10-09

- Group normal/custom token statuses under General, expanded by default and collapsible; split nine primary drug statuses and nine addiction statuses into separate Drugs and Addiction sections.
- Allow suppressive-fire targets outside the combat tracker to respond. Their Suppressed condition requires manual clearance because they have no next turn for automatic expiry.
- Retain removed encounter participants in combat-end reports while their actors still exist.
- Show a compact combat-end chat summary with player HP, injury counts and urgent conditions; exclude passive equipment modifiers. Add Copy to paste in Discord for the detailed saved snapshot.
- Await QuickFix restoration before producing the combat-end report.
- Add Halves Armor SP (round up) to manual damage rolls; disable it when armor interaction is off.
- Synchronize Blue Glass primary and addiction effects independently using the installed native compendium item.
- Expose read-only poison, EMP and neural-intrusion state for Visual Tools. Persist combat poison/biotoxin exposure through refresh with encounter and next-turn expiry.
- Report Flashbang and Tear Gas visuals separately with native duration; preserve combat records through refresh and broadcast temporary noncombat events.

Validation: production build, strict TypeScript checks, automated suite and focused browser fixtures. Live Foundry/multiplayer verification remains pending.

## 0.9.13 - 2026-10-07

- Replace the delayed single gray sparkle on the chat Roll icon with five small gold sparkles distributed around the button.
- Animate a three-second burst every 15 seconds, leaving 12 seconds quiet between bursts.
- Keep decorative particles click-through, avoid duplicates on repeated chat rendering, and disable the animation while the roll menu is open or reduced motion is enabled.

Validation: production build, strict type checks, automated tests and the native manual-roll browser fixture. Browser checks verify five particles on the actual Roll icon, burst/repeat timing, click passthrough, repeated rendering and existing roll/menu controls. Live Foundry verification remains pending.


## 0.9.12 - 2026-10-07

- Add "Only show Hover DVs during active encounter", enabled by default. Require an active, started encounter on the current scene while enabled.
- Route Molotov Cocktails through the incendiary grenade area workflow with 5d6 damage, scatter, evasion and armor-penetration-dependent fire application.
- Distinguish duplicate CTH ranged weapons by loaded ammunition type; show magazine counts when types match and refresh after reload/load.
- Add a public combat-end summary with round reached, player/NPC counts, player critical injuries, defeated/dead participants and observed cleanup results. Keep the cleanup button and mutations GM-only. Mark mid-encounter injury tracking as partial.
- Group eligible First Aid/Paramedic choices into small click-to-expand Stabilize and QuickFix submenus. Show applicable DVs and skill + STAT bases; keep single-skill choices directly clickable.
- Exclude the docs directory from the installed module package while retaining it in the repository.
- Add a subtle, occasional sparkle above the chat Roll button. Respect reduced motion and stop the cue while its menu is open.

Validation: production build, strict type checks, automated regressions and relevant browser fixtures passed; four native geometry tests skipped. Live Foundry/multiplayer verification remains pending.


## 0.9.11 - 2026-10-05

- Reorganize damage and attached effects into clear sections with compact recipient rows, visible GM controls, improved glyph contrast and independently expandable calculation details. Preserve native damage receipts, Undo and original dice artwork for Visual Tools.
- Preselect known ammunition effects, consolidate duplicate fire/EMP choices and lock effect selection when application begins. Retain per-target resistance and effect application.
- Allow eligible non-Medtech characters to use QuickFix; strengthen interrupted QuickFix, SpeedHeal and stabilization recovery without duplicate resources or healing.
- Serialize module HP changes and concurrent LUCK spending; share GM request confirmation and preserve saved AoE defenses through animation failures and retry without rerolling.
- Share medical and effect-lifetime rules; protect Addiction, Dead and Needs Stabilization. Clear participant On Fire and encounter grenade markers at combat end/reset/deletion.
- Restrict movement counters to the current-turn token and GM-selected tokens, with zero-movement display and matching start-marker visibility.
- Reduce card scanning and redundant refreshes; preserve unchanged HUD status menus and combat-bar control menus.
- Put the Turn Indicator master switch first. Grey out and prevent interaction with dependent Turn Indicator, QuickHack and Combat Bar settings when disabled. Add the Pneuma Homebrew badge to EMP Internal Frame Consequences.
- Outside encounters, show the player's assigned character or online players' assigned characters for GMs, even without scene tokens. Deduplicate shared assignments and retain minimize; no new setting.

Validation: strict production build, 580 automated tests passed (four native geometry checks skipped), and relevant settings, EMP and combat-bar browser checks. Additional audit/card browser evidence is documented in the feature inventory. Live Foundry/multiplayer verification remains pending.


## 0.9.10 - 2026-10-03

- Standardize damage-added effects: Apply Effect or GM-only Unaffected, with resistance checks where required. Damage no longer automatically ignites targets or applies added statuses.
- Add penalty-free Needs Stabilization and optional automatic application after character/token HP loss. Preserve it after combat; Stabilize appears only while the status exists.
- Add a context-sensitive Medical menu with Stabilize, SpeedHeal, QuickFix and Wake Using Action. Hide Medical when its menu is empty.
- SpeedHeal consumes a dose, heals BODY + WILL and applies Speed Heal status to block reuse until combat cleanup. Remove the world-time cooldown.
- Show separate First Aid/Paramedic QuickFix choices with DVs, including zero-rank attempts and patients at full HP. Permanently remove injuries treated by QuickFix; restore other temporarily suppressed injuries at combat end (24 world hours outside combat).
- Combine Skill and STAT rolls in one window and add a live skill-name filter.
- Add a compact Treatment roll reference: stabilization table plus horizontal Body/Head Crit selectors and grouped QuickFix/Treatment DV buttons. Disable unavailable choices and prevent horizontal overflow.
- Add a patient picker for player-owned scene tokens and typed names. Produce styled DV Success/Fail cards with native rollcard structure and exact participant metadata for downstream Visual Tools rendering.

Validation: production build, strict type checks, automated regressions and browser fixtures. Live Foundry integration remains pending. Treatment reference checks do not apply patient effects; Medical actions apply their supported effects.


## 0.9.9 - 2026-10-02

- Add Berserker, Prime Time, Sixgun and Timewarp under Drugs, and Sedative and Veritas under Pharmaceuticals. Reuse native primary effects where available; Berserker and Sedative are status markers.
- Add native addiction controls for Berserker, Prime Time, Sixgun and Timewarp; alphabetize entries in every status subsection. Use the native white Berserker status icon and red addiction icon.
- Preserve addiction effects during automatic combat cleanup, stale-encounter reconciliation, expiry and manual cleanup, including addiction-primary variants and renamed markers.
- Mark attack, AoE and grapple cards as rollsRevealed after saved dice playback; mark QuickHack result cards for dice-reveal compatibility.

Validation: production build, strict type checks, automated suite and status-menu browser regression. Live Foundry verification remains pending.


## 0.9.8 - 2026-10-01

- Restrict Reverse Damage to GMs. Hide the button from players, including target owners, and deny player reversal requests. Keep reversal status visible and preserve once-per-application protection.
- Clear native and module Prone from participants when combat ends, resets or is deleted, regardless of when Prone was applied. Actors still in another started encounter retain existing cleanup protection.

Validation: production build and strict type checks; automated suite and damage-reversal browser regression. Live Foundry verification remains pending.


## 0.9.7 - 2026-10-01

- Fix missing Dice So Nice playback for Grab, Escape and Break Grapple; replay both saved opposed rolls, including critical dice, after resolution.
- Match dice playback to chat-card visibility across attacks, area responses, QuickHacks, resistance, effects and damage. Preserve original roller styles and private/self-roll recipients. Jack-In WILL defense and intentionally hidden NPC rolls remain hidden.
- Replay saved damage and Group Check dice after successful commit retries without rerolling or spending LUCK again.
- Prevent duplicate Jack-In card rendering during connection updates.
- Add the disabled-by-default Anyone Can Dodge Bullets homebrew qualifier with configurable qualification, free evasion and stacking.
- Present active grapple explanations as a separate bulleted section.

Validation: production build and strict type checks; 504 automated tests passed, four skipped. Five browser fixtures passed. Live Foundry multiplayer and actual DSN rendering remain unverified.


## 0.9.6 - 2026-09-29

- Fix dice-handler lookup on Forge to target CPR's loaded CDN instance, preventing native dice animations from escaping Combat Tools suppression before saved-result replay.
- Keep long weapon names within chat cards so dice totals remain visible; retain full-name tooltips.
- Fix dice-style test synchronization on Node 22 in GitHub CI.

Validation: production build and strict type checks; 489 automated tests passed, four skipped. Browser regression checks cover long weapon names. Live Forge dice-animation verification remains pending. The reported Forge sound-path issue is not addressed in this release.

## 0.9.5 - 2026-09-29

- Add a GM-controlled chat result delay from 0–5 seconds in half-second increments, disabled by default. Existing card controls remain clickable during the pause.
- Submit attack and evasion dice animations together for Dice So Nice simultaneous playback. Preserve the original roller's dice style when the GM replays attacks, AoE attacks, and evasion responses.
- Keep damage-added effects, resistance results, and linked EMP/QuickHack controls on the originating card, with independent per-target state.
- Limit Reverse Damage to once per application and show a persistent Damage reversed indicator.
- Restrict weapon-name hiding to NPC attackers; player-owned attackers retain their weapon names.
- Compact AoE Reset to the GM badge and reset icon.
- Add Get Up for prone characters without Martial Arts and fix native Prone status removal. Block player movement while prone, retain spent movement, and preserve GM repositioning.
- Add GM status cleanup after combat and through module settings, including expired effects, equipment disablements, and orphaned grapples, with protections for active encounters and permanent conditions.
- Exclude containers from the Combat Bar and retain participant identities on grapple follow-up cards for Visual Tools portraits.
- Update the feature inventory, card documentation, and backlog.

Validation: production build and strict type checks; 485 automated tests passed, four skipped. Targeted browser fixtures cover chat delay, damage/reversal, AoE, EMP, movement, status cleanup, and settings. Live Foundry multiplayer and DSN rendering remain unverified. Automated Animations integration is not included.

## 0.9.4 - 2026-09-28

- Fix native ranged DV table lookup under translation, including thrown grenades, using verified document IDs while preserving custom/world table overrides.
- Prefer source identities for supported skills, Netrunner, Targeting Scope, and native critical-injury tables/packs, retaining name fallbacks.
- Exclude Containers, Black ICE, and Demons from Combat Tools token interactions, hover displays, movement tracking, turn indicators/alerts, roll shortcuts, and attack/QuickHack routing. Native controls remain available.
- Move grab Escape into Self Actions. Hide MA Recovery unless prone and trained; show initiative reroll only when its homebrew and token requirements are met.
- Report successful Extinguish actions to chat, respecting roll visibility and preventing duplicate/no-op reports.

Validation: production build and strict type checks; 456 automated tests passed, four skipped; CTH and EKG browser checks passed for all three excluded actor types. Live Foundry multiplayer and Babele verification remain pending.

Automated Animations integration is not included in this release.


## 0.9.3 - 2026-09-28

- Add Self-ICE Passwalls: native Interface breach checks at DV6/8/10, per-connection progress, blocked QuickHacks until cleared, and a GM progress override. Reconnecting resets progress. Requires installed functional cyberware named Self-ICE; Net Actions are manually spent.
- Add Self Actions for speedware initiative rerolls, Extinguish, Eject Netrunner and Martial Arts Recovery against DV13. Recovery reports whether getting up costs an Action.
- Correct GM/player self-versus-target HUD routing, remove target-side self controls, unify flyout headers, prevent overlapping self menus, and remove the self-HUD Alert toggle.
- Add subtle concentric next-turn rings and popup-only current/next-turn notices.
- Ship two original notification sounds with GM file/volume controls and local Play previews. General alerts are configured in Biomonitor; the current-turn thunk is configured in Turn Indicator and plays only for the receiving player. HUD messages support suppressDefaultSound.
- Add Shift-click direct rolls across combat workflows while retaining required selection/placement steps. Normal damage-roll clicks open options; damage-application options still use Shift-click.
- Skip ineligible single-target evasion prompts, show a cannot-evade notice, and provide a styled GM override. AoE evasion bypass/override remains deferred.
- Add manual Evasion, three personal skill/role favorites using the selected token, independent favorite removal, and three GM Group Check skill shortcuts below the dropdown.
- Restore Speed Heal to the status picker and track combat-applied statuses for cleanup when combat ends, resets or is deleted.
- Add per-target AoE Reset Player Action before movement, damage or effect application; preserve other responses and shared rolls. Spent LUCK is not refunded.
- Correct Cover Up double ablation across equipped head/body armor and refine attack titles, AoE descriptions, damage controls and critical-injury icons.
- Fix QuickHack LUCK deduction, stale breach-dialog validation and unavailable favorites occupying saved slots.

Validation: production build and strict type checks; 451 automated tests passed, four skipped; targeted HUD/favorite browser checks. Live Foundry multiplayer verification remains pending.


## 0.9.2 - 2026-09-26

- Add **Route character-sheet attacks through Combat Tools** under **Attack & Damage Cards**. This optional world setting is **off by default**.
- Preserve native attack fire modes and use the existing defense, damage and effect workflows. Area weapons and suppressive fire open placement, including when no token is targeted; hand grenades retain their HUD flow.
- Resolve explicit token sheets and unambiguous controlled/scene tokens. Keep native behavior when routing is disabled or the required context is missing, ambiguous or unsupported.
- Prevent native roll replay after routed cancellation or errors; reuse existing duplicate-click and ammunition checks.
- Update flow diagrams and include the player/GM handbook and documentation corrections.

Validation: 427 automated tests passed, four skipped; production build, strict type checks, settings browser fixture and 15 Mermaid diagrams passed. Live Foundry multiplayer verification remains pending.


## 0.9.1 - 2026-09-26

- Standardize GM-only chat controls with red outlines and GM badges, with charcoal hover styling. Add consistent CSS hooks for card customization.
- Show group results and pending actions inline; click a roll total to expand its native roll details. Simplify resistance controls and cover/terrain wording.
- Hide the Token HUD during grenade placement, label the replacement target control, and fix lingering scattered blast displays.
- Let the GM remove and restore smoke. Removed smoke stops applying attack penalties; restored smoke resumes them without resetting its duration.
- Add **Wake using action** to the target HUD for unconscious characters, preserving Prone.
- Synchronize personal and hover EKG pause behavior. Rename the indicator setting to **Indicator Scale**.
- Repair temporary eye/ear status synchronization and clean up linked temporary injuries when their timer or originating encounter ends.
- Refresh condition and movement-injury cards when their underlying state changes; reject stale actions.
- Consolidate shared helpers, remove dead code, and reduce redundant AoE/EMP card refresh work. Improve active-GM selection.
- Audit chat-card flows and styling, update the documentation, and regenerate all 15 Mermaid diagrams.

QuickHack recovery changes remain deferred. Automated Animations compatibility is not included.

Validation: production build, automated regressions and targeted browser fixtures. Live Foundry multiplayer verification remains pending.

## 0.9.0 - 2026-09-26

- Add 16 lightweight Animated Turn Indicator styles, including role-specific designs, configurable color, thickness, distance, opacity and speed.
- Support GM world defaults, player-local defaults, shared My Indicator profiles and per-token GM overrides. Preview edits locally outside combat; follow token selection while editing.
- Consolidate Combat Bar, Biomonitor, Token HUD and QuickHack settings, combine hover DV choices and clarify labels. Preserve existing saved settings and rule placement.
- Apply Suppressed after suppression and remove it at the end of the target's next turn. Apply Choking and clear it when the grapple ends.
- Make incoming attack alerts use the shared HUD queue so dismissed alerts do not reappear from attack cards.
- Reorganize Manual Rolls and provide skill/role lists with current values and View/Roll controls. Remove automatic wound states and instant effects from the manual status picker.
- Improve hover EKG contrast and scale, scope Combat Tools menus to avoid other-module styling conflicts, and adjust the Biomonitor alert icon.

Validation: strict production build, automated regressions and targeted browser/PIXI fixtures. Live Foundry multiplayer verification remains pending.


## 0.8.6 - 2026-09-25

- Default the HUD icon color to amber (`#ffc36a`) and normalize cleared color values before native validation, preventing blank color input from interrupting GM settings saves.

## 0.8.5 - 2026-09-25

- Right-click a gun name in the targeted combat HUD to swap attack-mode icons for native Reload and Change Ammo controls. Empty guns show ammunition controls automatically; loaded guns can toggle back to attack icons.
- Disable Autofire and Suppressive Fire below 10 rounds and prevent empty-gun attacks. Preserve the existing bow loading workflow.
- Add the GM world setting **Report player weapon reloads**, enabled by default. During active combat, successful reloads and ammunition changes for player-owned characters post a plain chat message, including when the GM performs the action.
- Observe native CPR reload/load methods so character-sheet, CTH and native-method macro actions are covered. Exclude bows, characters without player owners, cancelled/no-op actions and manual ammo edits; nested ammo-change/reload calls report once.

Validation: production build, automated regressions and targeted browser fixture. Live Foundry multiplayer verification remains pending.

## 0.8.4 - 2026-09-24

- Fix grapple chat rendering before the full record is saved, preventing missing-token errors.
- Correct failed Escape and Break Grapple wording and confirmation instructions.
- Prompt for compatible inventory ammunition when attacking with an empty bow/crossbow; load through the native system before the attack roll and remember the attached ammunition type.
- Disable damage on missed attacks unless the GM enables Allow damage on miss.
- Require line of sight for initial AoE targeting, hide invalid previews, and retain an original-target marker for explosives after scatter.
- Clarify Cover Up as a no-roll alternative alongside Evasion; mechanics are unchanged.
- Streamline EMP settings with grouped selection controls, collapsible protection/frame options, and conditional numeric fields while preserving saved settings.

Validation: production build, automated regressions and targeted browser fixtures. Live Foundry multiplayer verification remains pending. Outside-combat QuickHack changes are not included.

## 0.8.3 - 2026-09-24

- Fix the compressed Homebrew settings button. Default Biomon to top-left and enable Crew Tools integration by default while retaining saved preferences and standalone fallback.

## 0.8.2 - 2026-09-24

- Keep area-placement instructions visible until placement/cancel and preserve the preview color.

- Clear newly applied damage statuses, incendiary fire, and sleep Prone when their originating encounter ends or resets; preserve preexisting conditions, critical injuries, Dead, and other encounters.

- Use active scene encounters consistently; preserve originating encounter context across responses and GM requests, reject ambiguity/reset contexts, and bind effect durations to the correct clock. Add shared and workflow regression coverage plus CI test execution.

- Fix active leg-injury overlap, display-only Disabled labels, derived penalty synchronization and redundant frame markers; retain native CPR metadata repairs.

- Remove redundant disabled-limb tracking effects, retain item/combat tracking and the single MOVE penalty, and clean up legacy markers.

- Include and repair native CPR metadata on disabled cyberleg, internal-frame and QuickHack movement penalty effects to prevent sheet/skill modifier errors.

## 0.8.1 - 2026-09-23

- Apply a native −4 smoke modifier to attacks crossing active module smoke, with a per-roll override.

- Clear timed cyberware disablements when their combat ends, resets or is deleted; repair stranded causes on startup.

- Regenerate the current guides, complete feature inventory and consolidated backlog against 0.8.0 source; retain earlier records in a labeled archive.
- Add a posting-ready major/minor feature list, settings inventory and expanded HUD messaging API examples.
- Refresh all twelve current Mermaid workflow diagrams and provide a standalone rendered version.
- Fix self-HUD Close Combat and thrown menus: compact flyouts, readable inherited text, one-line labels, matching headers and icons, shared hover highlighting and stable icon-column layout.

## 0.8.0 - 2026-09-23

- Keep player HUD vitals, incoming attacks and Neural Intrusion active without token selection: use the assigned character's unique scene token, or the single owned scene token when no Character is assigned.
- Extend queued HUD message animations to six seconds, with a fast initial reveal and a longer center-screen hold.
- Replace the Jacked In wall-plug icon with a diagonal audio-style neural connector and curved cable.
- Move optional Neural Intrusion screen glitches into PneumaVisualTools, using a read-only Combat Tools state API and change hook.
- Keep Neural Intrusion status and ejection controls in Combat Tools; screen-effect preferences now belong to Visual Tools.
- Add a Manual Rolls menu header and remove automatic first-item highlighting while retaining keyboard navigation.
- Fix combat bar initiative icon contrast and keep settings buttons compact, single-line and aligned with their labels.

Validation: production build, automated regressions and browser fixtures. Live multiplayer verification remains separate. Jack-In tracking requires a started combat. Screen glitches require the separate Visual Tools module.

## 0.7.0 - 2026-09-23

- Expand combat bar docking, portrait sizes, scrolling, native initiative controls, and shared settings; add minimized Players-list mode.
- Refine Biomonitor placement, Crew Tools HUD integration, notifications, and status actions. Add detected Neural Intrusion, netrunner ejection, and prominent optional screen glitches for visual tuning.
- Add configurable EMP selection, cyberware disablement, hardened/BioWare eligibility, and internal-frame behavior.
- Connect additional QuickHack effects and injury workflows; add self-HUD grapple actions and injury reminders.
- Add manual damage, critical injury, group skill, STAT, standard Cyberpunk, and custom dice rolls through the chat-roll menu.
- Unify damage application controls and persistent selected-target receipts; add armor interaction and half-SP controls.
- Organize Add Effects into collapsible categories, excluding addictions and wounded statuses; standardize chat buttons.
- Reorganize module settings and improve native attack dialogs, custom statuses, and QuickHack message configuration. Remove the HUD test mode.
- Reduce duplicate validation and status refreshes; keep connection awareness on encounter state and scope timed-effect expiration to turn/round boundaries.

Validation: production build, automated regressions, and browser fixtures. Live Foundry multiplayer verification remains separate. Jack-In tracking requires a started combat. Screen glitches remain deliberately amplified pending visual tuning.

## 0.5.5 - 2026-09-21

- Add a compact floating combat bar above Players with square actor artwork, native combatant visibility and active-turn highlighting.
- Add per-user 32/40/48px portraits, vertical/horizontal layouts, minimize/restore and optional name-only tooltips. Minimized GM bars retain movement controls.
- Support token selection, permission-checked double-click sheets, hold-to-ping, Shift-click pan and GM Shift-long-click native pull pings. Player navigation uses native visibility checks; GM navigation ignores token visibility on the current scene.
- Add owner End Turn through the active GM, GM previous/next turns, status-effect hover flyouts and native per-combatant context controls.
- Add Default, No Movement, Combat Move and Free-Move modes, a configurable combat-start default and throttled movement warnings.
- Anchor movement-origin outlines to the scene so token animation cannot carry them away from the starting position.
- Fix duplicate libWrapper registrations when injury, EMP and other integrations share native methods.
- Set manifest verified compatibility to Foundry VTT 12.343, retaining the v12-only support range.
- Reorganize feature documentation and add player/GM guides.

Validation: TypeScript/build, automated regressions and browser fixtures. Live Foundry multiplayer verification remains pending; existing limitations remain documented in the feature guides.


## 0.5.0 - 2026-09-21

- Make the compact Eye HUD available to all players; installed Biomonitor sharing exposes hovered vitals while keeping messages private.
- Pin the HUD beside the Foundry sidebar, retain the compact minimized view and name placement, and move orange notifications outside the HUD.
- Add active-only drug/pharma indicators, larger exposure lights, floating situational statuses, and optional per-player scanline message/effect animations.
- Integrate native poison, biotoxin and incendiary damage with HUD warnings; restore native fire status end-turn damage.
- Use native Active Effect durations where numeric durations are available. One minute becomes 20 combat rounds; timed effects end with combat, including manually applied effects, while critical injuries persist.
- Block Evasion for Dismembered Leg and disabled installed Cyberlegs across single-target, area and native skill-roll workflows.
- Warn when Broken Ribs movement exceeds 4m/yd on foot, with a manual Apply 5 damage button, reset handling and duplicate-application protection.
- Document status/critical-injury automation gaps and remaining cleanup candidates.

Known limitations: live Foundry multiplayer verification is pending. The previously reported missing residual smoke still needs live confirmation. Drug effects whose native data has no numeric duration are not automatically assigned a timer from their description; remaining mechanics are listed in docs/status-mechanics-audit.md.

## 0.4.0 - 2026-09-20

- Known issue: residual smoke was reported missing in a live Foundry scene despite the server serving the current smoke implementation. Cause and live fix remain under investigation.

- Add reusable Instant Effects, core grenade/rocket ammunition resolution, ammunition colors and persistent animated smoke.
- Reuse native resistance rolls, injury items and damage application; retain combat-end EMP duration. Add exact timing investigation to the backlog.
- Include instant effects in Add effects; smoke attack penalties remain deferred.


## 0.3.5 - 2026-09-20

- Streamline AoE configuration into collapsible profiles with current shape summaries and separate evasion controls.
- Reveal the stored AoE attack Dice So Nice roll after all evasion responses finish, without rerolling or replaying on later updates.
- Restrict attack-area show/hide controls to GMs.
- Exclude installed speedware marked Disabled or disabled by EMP from initiative rerolls; remove the generic EMP HUD button.

- Collect AoE applied-damage results below the shared damage roll, keeping apply buttons beside targets.

- Place self controls in the standard CTH button column with shared icon color/sizing; remove the separate Self panel.

- Add an always-available Toggle Alert HUD bell to self CTH. Rename the speedware world setting to Speedware allows Rerolling Initiative and apply the Pneuma Homebrew badge; the initiative action retains its D10 icon.

- Recognize Sandevistan/Kerenzikov anywhere in installed cyberware names for initiative rerolls.

- Remove the redundant bottom Apply Damage section from AoE cards; keep shared dice below and per-target application inline.

- Match AoE roll/apply damage icons to normal damage and remove the native damage shortcut that bypasses shared resolution.

- Remove empty action-column spacing from thrown-weapon rows so names use the full list width.

- Hide a token's movement UI and start marker after Reset until it moves again.

- Keep HUD item icons/names on one row with markers below; flatten grenades into the thrown-weapon list.

Jack-In and QuickHack combine the native Interface dice and outcome into one chat card with scoped QuickHack header, roll, result, effect and action containers. Result visibility governs the combined card. Private NPC dice remain a separate GM-only message when the result is shared with players. No existing chat messages are migrated.

Jack-In and QuickHack require wall-based line of sight from the attacker center to at least one of nine inset target points. QuickHack requires an active tracked connection. Losing sight blocks actions but never ejects the connection; restored sight permits actions again. Outside combat, Jack-In remains roll/chat-only and QuickHack is blocked because no connection is tracked. No migrations are added.

QuickHack program items use `Quickhack: <name>` in world and actor inventories, when newly created. The Booster class is unchanged.

Create the CombatTools QuickHack folder layout, initialize all eleven program items, and connect the launcher weapon to the existing Jack In / QuickHack workflow.

## 0.3.0 - 2026-09-20

- Require libWrapper for EMP suppression/roll guards and persistent damage-summary capture. Add a separate v13 integration verification checklist.

- Reduce QuickHack chat/HUD refreshes and movement redraws with event filtering and frame batching. Retain hover DV panels and cache tables with edit/configuration invalidation.

- Replace own-token combat actions with self CTH while retaining native controls. Add default-off **Pneuma HomeBrew** and a native speedware initiative reroll D10 labelled as costing an Action. See [Self CTH](docs/self-cth.md).

- Implement grappling with native opposed Brawling, Hold/Take, Choke, Throw, Release, Escape and third-party Break Grapple.
- Track encounter Grab/Grapple metadata on Combat documents and show both grapple and choke roles/counters directly beneath Vitals.
- Add native grapple penalties, two-handed weapon restrictions, direct HP handling, combat cleanup and duplicate-application protection.

- Organize module settings into six functional groups within Foundry's native settings window.

- Integrate QuickHack with master enable, RAW / owned / equipped-Cyberdeck modes and all prior GM message-routing options.
- Add native program content. One-time item and settings migrations were removed; initialization only creates missing content.
- Track Jack-In connections and ejections on Combat documents; ejection prevents re-Jack-In for that encounter. Outside combat, retain untracked roll/chat workflows.
- Reuse Combat Tools native roll helpers, target HUD and resolution sections; preserve prior guided/manual effects.

## 0.2.0 - 2026-09-19

- Add native Token HUD combat controls, target-preserving right-click behavior, sizing settings and ranged hover DVs.
- Add paired attack/Evasion resolution for ranged, melee, unarmed, Martial Arts and thrown weapons, including configurable homebrew ranged evasion.
- Add in-card native damage rolls and application, Shift-click options, compact recipient results, three status slots and critical-injury controls.
- Check ammunition before starting attacks; support optional Martial Arts no-ablation and attacker-selected improvised damage (1d6–6d6).
- Add Used/Disabled item markers and a documented marker API.
- Add the persistent cybereye HUD and optional Biomonitor: Vitals with animated EKG, Biological Scan and Implant Integrity.
- Preserve the last dragged HUD position across resizing; minimize to an EKG on the left and notification icon on the right when a Biomonitor is available.
- Add EKG pause/resume, optional HP concealment, active-only effect lights and alerts that scroll three times before centering.
- Add GM messaging from the HUD, message navigation and individual clearing, duration presets and a documented public HUD messaging API.
- Batch and target pending-card refreshes; preserve unchanged Biomonitor content instead of rebuilding it for unrelated events.
- Document chat-card styling hooks, current features and deferred work. General chat cosmetics remain in Pneuma Visual Tools.

Known limitations: live multi-client compatibility remains unverified. Concurrent attack LUCK spending, native critical-injury completion, simultaneous status-picker edits and replay of older selected-target damage requests need further hardening; see [audit](docs/audit-2026-09-19.md). Native status synchronization, ongoing status mechanics, grenade/rocket resolution, Grapple and Quickhack execution remain deferred.

## 0.1.2 - 2026-09-17

- Migrate runtime source to strict TypeScript with Foundry v12 types, a pnpm lockfile, and dependency-aware CI. Keep output directly in dist.

- Show the currently selected actor's equipped weapon names and icons in the Attack panel for evaluation; no attack rolls yet.

- Open the player Combat HUD through canvas pointer input on visible, unowned tokens; ignore drags and retain native owned-token controls.

- Anchor the Combat Tools controls to the clicked token in Foundry's canvas HUD container instead of the screen edge.

## 0.1.1 - 2026-09-17

- Write module files directly into dist and remove the extra module subfolder.
- Update manual installation instructions. Combat HUD behavior is unchanged.

## 0.1.0 - 2026-09-17

- Initialize the Foundry VTT v12 / Cyberpunk RED module scaffold.
- Add lifecycle entry point, style and translation files, validation, and a distribution build.
- Add a native-style combat HUD with working target toggling and placeholder Attack, Thrown Weapon, and Quickhacks panels.
- Add player access on unowned tokens and a Combat Tools button in the native HUD for owned tokens and GMs.

- Add the native Cyberpunk status list, collapsed head/body injury groups, custom-status editor with In Jail, and synchronization with native injury/drug effects. Preserve existing custom Condition Lab entries and IDs.

- Implemented: existing Pharmaceuticals and Drugs (including addiction statuses) have separate collapsed token-HUD sections. Section headings now use light HUD text for dark-background readability; missing drug/pharma statuses are not created.

- Removed the duplicate Combat Tools target toggle; use the normal token HUD for targeting.

- Implemented: opening the native status picker temporarily hides the Combat Tools controls and their menu. Closing the picker restores them; native HUD controls remain available.

- Close Combat now combines melee weapons, Unarmed, Martial Arts and the existing disabled Grapple placeholder under the combat-knife button. Supersedes separate melee and fist buttons; Ranged, Thrown and conditional Quickhack remain separate. Attack mechanics and equipment eligibility are unchanged.

- Close Combat now uses the approved two-sparring-figures icon, replacing the combat knife. It inherits the configured CTH icon color and existing button sizing.

- Main CTH icons default to white; the existing icon-color setting supplies all coloration, including the sparring SVG via currentColor. Supersedes the unset theme-color fallback.

- Fix grappling cards overwriting modified chat dice after other modules decorated the native rolls. Preserve roll nodes and update only status/controls.

- Apply the existing winner/loser styling to opposed Brawling results, including ties and grapple-breaking attempts, without replacing rendered dice.

- Standardize Combat Tools card scope, outcome helpers, visibility and growth scrolling across attack/Evasion, grapple and QuickHack. Fix grapple cards failing to reveal their expanded results/controls. Preserve modified dice and existing selectors.

### Movement and EMP (unreleased)

- Added square-grid combat movement origin, native-style MOVE counter, reset, wall-aware adjacent-diagonal accounting and AoE movement-ledger integration.
- Added combat-scoped EMP selection, eligibility/weighting policies, native effect suppression and item-roll restrictions, temporary cyberlimb markers and Biomonitor entries, with end-of-combat cleanup.

### Movement control follow-up (unreleased)

- Replaced the token-child reset arrow with a native HUD-style Reset box below the larger spent/maximum counter; removed the MOVE prefix.
- Reset clicks now bypass token hit-area clipping, return to the saved starting position, and clear movement spent. Browser pointer tests cover the reported missed-click failure and corrected behavior.

### Movement visibility follow-up (unreleased)

- Players can see all visible player-owned token counters. NPC counters/start markers are GM-only; Reset remains owner/GM-only.

### Run movement colors (unreleased)

- Normal movement is green, Move + Run is yellow with `run` above the counter, and movement beyond double the normal allowance is red. Run reminds the player that the additional movement uses their Action.

### Hover EKG (unreleased)

- Added hovered-token EKG below the token for Medtech viewers, with a default-off GM world Always show EKG override. Shared Biomonitor animations reflect target health without displaying numeric HP.

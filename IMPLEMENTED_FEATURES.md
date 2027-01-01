# Combat Tools feature inventory

- Status icon selection uses the configured Foundry file picker, including hosting-provider asset tabs.

- Done on the last tutorial step records completion on the player's User document. Crew Tools uses this flag to hide the Learn Combat shortcut. Closing early leaves completion unchanged.

- Round initiative retries missing scores once and restores available previous scores on repeated failure. A connected GM taking over during round opening resumes missing scores. Completed shotgun attacks clear their area after the final response or application. Smoke expiry skips scenes without smoke.
- Player Tutorial under Getting Started explains combat in 14 steps using 15 local browser screenshots. Light and dark layouts draw hover and keyboard focus outlines separately from invisible buttons so the underlying controls remain visible. Follow the highlights or use Next, Back and the topic list. Private examples show defense, damage, blast responses and turn changes without posting chat, rolling dice or changing documents.

- Settings Save buttons submit through Foundry even if another listener cancels the click. Hidden invalid fields trigger an error, and Status Effects reports the save result.

- NET requests and replies alone skip movement, Combat Bar, turn marker, EKG, HUD and manual roll refreshes. Other changes in the same user update still take effect.

- A weapon attack made from a NET Tools Control Node's linked Meatspace token uses the controlling runner's attack stat, skill, and Luck. The device supplies the position, line of sight, weapon, and ammunition. Confirming the shot spends the runner's NET Action and records the node's activation.
- A Hazard Actor controlled through a Scene Tools Electronics/Security Tech counter uses its own attack stats, skills, and Luck. Combat Tools checks the operator's turn and spends the hazard's attack allowance.

- Combat chat cards apply styling classes to card sections and controls. Ordinary descendants use their existing HTML and Cyberpunk RED selectors.

- Combat Tools shares opposed roll sections, damage controls and token HUD menu styling with NETTools. Its timed-effect index also tracks NET effect candidates across scenes and GM handoffs.

- The meatspace token HUD groups NetArch entry and target quickhacks under Interface. NET Tools handles entry, returning to a connected runner’s NetSpace, and the NetSpace right-click HUD.

- Foundry v13 saves personal Combat Tools preferences per user in the world, including combat bar and Biomonitor visibility.

- With v13 Visual Tools enabled, its Bottom Dock Bar hosts the combat bar and shares the portrait size setting, including a 60 px option to match native macro buttons. Turning off Show combat bar leaves players and macros in the dock. Standalone Combat Tools retains its Bottom-Docked position.

- **Reroll Initiative every round** is an optional world setting under Movement & Initiative. From round 2 the active GM automatically rolls players and NPCs, followed by Black ICE and Demons. The highest eligible roll opens the round. Later rolls preserve the acting combatant once turns advance. RED initiative rolls use automatic and default-on modifiers without prompting or spending Luck. Other checks retain their dialogs.

- The Damage Editor uses four equal-size armor buttons in a two-column grid, with Bonus and Effects together below.

- **Integrated Biomonitor (v13 development)** shares the Crew Tools HUD pop-up position with Weather and Maps. Opening either minimizes Biomonitor. Standalone positioning remains available through the Biomonitor settings.

- **Chat card skinning (v13 development)** uses public card, section, element, and action classes on rendered Combat Tools chat. Edit Damage armor toggles use the shared button palette. See [chat-card-styling.md](docs/chat-card-styling.md).

- Foundry v13 grenade re-placement uses native template containment for the highlighted cells shared by True Random scatter, near/far scatter, and manual placement.

- The v13 release builds with a single v13 TypeScript configuration. Simple prompts and file fields use native v13 controls. Encounter-wide flyout actions use the Combat document API. Chat relies on the native render queue and retains the duplicate-card check.

- Foundry v13 chat and HUD. Managed chat cards use the HTML render hook. A dedicated Manual Rolls button sits beside roll privacy. The native Token HUD, Players control, and Combat Tracker actions power existing Combat Tools menus and the bottom dock. Combat right-click respects Foundry v13 ruler activity and keeps the selected attacker when opening a target menu. The outer column uses native HUD buttons and an 8px gap from the native controls.

- Foundry v13 settings and prompts use AppV2 and DialogV2. Settings, status tools, and diagnostics retain their in-form layouts with padded bottom actions outside the scroll area. Combat Bar, Biomonitor and Token HUD settings use native fields. Settings categories and Homebrew indicators remain in the native settings window.

- Foundry v13 roll and damage migration (2.0.0). Managed cards use CPR’s native roll factories, display evaluated Foundry dice, and use card recipients when playing deferred Dice So Nice animations. Damage options use CPR’s DialogV2 prompt. Range DVs read the RollTable result description and document-based critical injuries resolve by UUID. Live test-world validation is pending.

- Group Skill Check shows player connection state, skill level, and base for the selected skill. The online, default-actor, and current-scene filters start enabled. Clear the default-actor filter to include other owned characters and mooks. Clear the current-scene filter to use world actors. The roster shows each skill-capable actor once, skips Scene Tools vehicles, and offers a player picker when multiple eligible owners share an actor. The picker initially prefers the assigned player. The dialog offers four Favorites slots and keeps scrolling within the actor list. Group roll result rows show actor names.

- Save and Apply actions in Combat Tools forms and prompts are aligned at the bottom right.

- Performance Recorder (1.0.1). Players and GMs can record session-wide minute totals, freeze the last minute of detailed events at a hitch, review a summary, and download JSON or plain text from Combat Tools settings. It covers local frame intervals, chat and document activity, measured Combat and Visual Tools handlers, and player requests observed by the GM.
- Each recording has an optional, initially unchecked upload to Pneuma's report inbox for analysis. Opted-in captures send the full JSON when stopped or marked, including via the lag hotkey. The recorder displays the receipt or offers a manual retry. Uploads retain Foundry display names and IDs.

Status icon colors (2026-11-15, local/unreleased): In Jail is a prepopulated, editable/removable example in User effects. Each of the four tabs has a saved default icon color; user entries can override it or use the section default. Red addiction icons retain their original artwork. Configuration previews use contrasting wells for light/dark visibility; token-menu icons retain native backgrounds. Saved colors redraw token effects and overlays without modifying effect documents or modifiers. Automated verification is separate from live Foundry validation.

- Status configuration displays each status name once, without the redundant source-name subtitle. Effect-presence labels and modifier counts remain visible.

- Status configuration rows explicitly identify **No effect**, **Has effect — system/custom**, or an unavailable/missing source, with modifier counts. Existing system effects offer **View effect** only, in a display-only dialog with no saves or document creation. User-added supplemental effects remain editable. The earlier native Item replacement path is removed; legacy Item overrides are ignored without deleting world Items or changing existing Actor effects.

- Status editor layout fix: overrides Foundry v12's full-basis form notes inside the vertical form and confines scrolling to the status panels. Browser regression includes the confirmed native CSS rule and 29 rows, checking visible tabs, nonzero content height, footer placement, scrolling and narrower widths. Updated build still requires copying to the live server.

- Local/unreleased: **Configure status effects** replaces the custom-only editor with four tabs: System effects, System statuses without effects, Combat Tools, and User effects. Categories inspect registered statuses and installed source Items each time the window opens. Native effect variants are view-only. Effectless native injuries may receive supplemental modifiers on their existing Item, and Reset disconnects added templates without deleting copies or changing Actor effects. Build/unit and browser-fixture checks pass; live Foundry verification pending.

- Local/unreleased: status toggles inspect current Actor and owned-item effects by status ID, then localized name, preserving existing modifiers and disabling effects instead of deleting them. Custom statuses can create reusable world-Item templates through CPR's `createEffect` method and open the registered native effect editor. Applying a template copies its current modifiers and flags; existing Actor instances are not overwritten. Intoxicated uses Font Awesome's face-dizzy icon, with no assumed penalty. Live Foundry verification pending.

- Combat bar actor updates ignore unrelated actors and fields; relevant system changes batch HP-strip updates without rebuilding entries or measuring dock layout. Name, portrait, type and ownership changes retain full refreshes. Live Foundry verification pending.

- Damage-recipient labels and action buttons occupy explicit grid cells, preserving readable names on narrow cards with either current label-first markup or older action-first markup. Browser checks cover both orders at 260/300/400px; live Foundry verification pending.

- Pending attack, area-response, injury and Sleep cards compare their displayed controls with current eligibility and ownership before redrawing. Unrelated inventory or encounter edits leave mounted cards in place. Actor/combat indexes batch refresh requests, prevent overlapping renders and support unfinished defense-payment and injury-reminder lookups. Initial index hydration reads existing messages once per index.

- Damage receipts reuse a bounded HTML cache; collapsed damage editors build armor and bonus controls when opened. Injury duplicate rerolls reuse loaded documents and yield during long retries while retaining native table draws and saved application receipts. Passive status synchronization and injury checks coalesce document-event bursts; injury matching skips unrelated item effects. Quickhack menus share one catalog snapshot and inventory lookup per opening.

- Hide Grenade Footprints tracks individual template changes instead of rescanning every scene template on each hook. Explicit hide clicks still inspect current templates. Combat bar and biomonitor resize notifications coalesce per frame; unchanged shared-dock positioning styles are not rewritten.

- Status synchronization (v0.9.34) uses native item effects for bound conditions. Actor-owned fallback markers identify Combat Tools in their description and can be deleted from the Effects tab. Removing a sync marker preserves the injury item.

- Newly created Combat Tools actor effects include “Created by Pneuma Combat Tools.” in their description, including statuses supplied through the token HUD.

- Critical injury results replace the pending row label with the total and injury name. A GM-only Allow re-roll control enables one replacement roll, replacing only the injury item created by that card. UUID-safe receipt keys preserve results through Foundry flag updates and read older dotted-path results.

- Qualifying attack and AoE damage cards show a Critical Injury row per recipient. Rolling saves the total, injury name and expandable native roll/details on the original card and applies the native injury item and effects. Native duplicate settings apply. Serialized GM requests and item receipts prevent repeat application on retries. No separate injury chat message is created. Local implementation; live Foundry validation pending.

- Bottom-Docked preserves the native left column width while relocating Players, preventing scene navigation from shifting over left-side HUDs. Original sizing is restored on exit. Live Foundry/theme verification pending.

- Hidden attack dice and Self Chat now share one libWrapper registration for the native dice handler, preventing the module self-conflict warning. Automated coverage checks both installation orders, hidden rolls, replay and Self audience; live Foundry verification pending.

- Per-application armor ablation (local/unreleased): enabling blocked-hit armor ablation adds a default-on Always Ablate toggle to native and managed damage cards. Turning it off restores normal ablation rules: blocked hits do not receive extra ablation, while penetrating hits and Cover Up retain their normal behavior. Zero-ablation attacks remain zero. Live Foundry verification pending.

- Hover EKG visibility (local/unreleased): GM-only 3 × 4 matrix controls no display, EKG, or EKG with current/max HP overlay. HP text inherits the waveform color. The compact settings matrix includes a single-line Biomonitor label with a fixed-width dropdown. Assigned-character Medtech rank determines the MedTech Player row. Optional installed-Biomonitor grants add EKG only. Combat-bar segmented health strips appear for GMs and owners, update in place, and use the same health thresholds and colors as Hover EKG. Live Foundry verification pending.

- Self capture compatibility correction: no wrapper is installed on Foundry's non-configurable global `renderTemplate`. Captured native rolls use CPR's template and chat setup through its roll-card renderer; CombatTools applies the recipient marker in its own native-card helper. Uncaptured native rolls delegate normally.
- Self visibility capture at native confirmation: CPR skill, attack and other roll objects retain the initiating/Confirm Self recipient through asynchronous evaluation, critical dice and card rendering. Captured new cards retain Self after ALT release, including saved attack/AoE/manual visibility; QuickHack dice use the captured audience. Separate overlapping rolls do not share a pending flag. Existing shared-card updates retain their audience; unrelated third-party asynchronous operations are not universally covered.
- Self chat held indicator: enlarged to 56px minimum height and 20px text, using the shared GM chat-button skin with a SELF badge. Copies public button theme tokens from a rendered chat card on each press so card-scoped skins apply to the body-level overlay. Remains informational and ignores pointer input.
- Hold for SELF chat (BL-026, local/unreleased): configurable native keybinding, default left/right ALT. While held, new messages created by the local client use Self and value reads of the roll mode return Self. Foundry’s Settings save can still read the original setting documents. A visible held indicator clears on release, blur or hidden tab. Creation-time audience is captured across asynchronous message processing; existing shared-card updates, remote-client output and actions that wait until after release are outside this initial override. Hold through confirmation/output. Local Dice So Nice calls respect the held override. Automated checks passed; live Foundry verification pending.

- BL-020 armor ablation on blocked hits (local/unreleased, 2026-10-28): **Ablate Armor even if hit doesn't penetrate.** is an optional GM world setting under Attack & Damage Cards, off by default and tagged with the red homebrew beer mug. Positive damage stopped by equipped head/body armor applies the attack's native ablation amount (normally 1 SP, AP 2 SP) through CPR, including native cards and CombatTools ordinary, AoE, manual and scene damage. Native HP/critical bonus damage, half SP, armor layers and Undo remain intact. Zero damage, zero-ablation attacks, armor bypass, brain damage and shield-only hits receive no additional ablation. Existing MA no-ablation and Cover Up rules are preserved. Blocked receipts identify the homebrew rule and retain native ablation/Undo data. Build and automated native-method checks passed; live Foundry verification pending.

- Ended grapples leave encounter active-state flags even when the original chat card is missing or a chat write fails. Native effect and token-placement cleanup remains intact. v0.9.26; live Foundry verification pending.

- General homebrew marker (local/unreleased): small red beer-mug icons replace the AoE Configure, ranged-evasion Homebrew, Configure damage types and EMP Configure button icons, and appear beside QuickHack Rules mode. Settings templates and scoped settings CSS supply the static markers; the illustrated Pneuma Homebrew badge remains separate. No rule or setting values change.

Release status (2026-10-28): the CombatTools changes listed in CHANGELOG.md for 0.9.24 are released in v0.9.24. Earlier local/unreleased labels describe implementation history. Live Foundry verification remains pending; planned TODOs remain unimplemented.

- Missing-actor HUD guards: tokens without actors decline single right-clicks before Foundry starts the HUD interaction. A rejected click or binding request leaves any open HUD for another token alone. Double-right-click still opens native token configuration. Deleting an actor clears an affected HUD or selection, and cached attackers are rechecked before building controls.

- QuickHack window sight (local/unreleased): Jack-In and QuickHack use the native sight polygon with proximity thresholds and threshold attenuation before sampling the target. The source remains the attacking token; visibility, range and mid-dialog rechecks remain. Actual Foundry window verification remains pending.

- SceneTools access points are excluded from new AoE target collection and rejected by manual Add target, including APs using non-container Actor types. Recognition uses AP token, Actor-template and prototype-token flags, not names. Existing saved cards are unchanged. Build and focused classification checks passed; live Foundry verification pending.

- Evasion settings grouping: eligibility, modifier and Cover Up are in the left column; "Evasion requires MOVE" and "Borrow from next turn" are in the right column. Existing movement rules and borrowing dependency are unchanged.

- Compact area settings (local/unreleased, 2026-10-28): shared Evasion & Cover Up controls use two columns, full explanations remain under a collapsed Rule details disclosure, and tighter spacing reduces the default dialog height from 720 to 560 pixels. The left AoE picklist and right settings panel remain. Build and focused browser checks passed; live theme verification pending.

- Reload reporting setting label: "Weapon Reloads shown in chat". Existing behavior and saved setting are unchanged.

- Area settings layout (BL-027, local/unreleased, 2026-10-28): Evasion & Cover Up controls appear first, followed by a left-side attack-type picklist and the selected type's settings on the right. Switching types retains unsaved values; native form saving and dependent controls remain. TypeScript/build and browser fixture checks pass; live Foundry/theme verification remains pending.

CTH attack selection (0.9.19): selecting a weapon attack, throw, grapple action or quickhack clears the native Token HUD before opening its workflow. ROF 2 weapons show an `x2` button immediately after Aimed Shot. It creates two sequential ordinary attacks against the captured target, each with its own native modifier dialog, roll, defense and damage card. Canceling an attack stops the sequence. Ammunition, ownership, equipment, ROF and token presence are rechecked before the second attack. Native discharge writes complete before the next attack. Automated checks are separate from live Foundry verification.

- Shared hazard status picker (local/unreleased): exposes `game.modules.get("pneuma-combattools").api.statusPicker` version 1, with `choose(selected, slot, {allowedIds})`. It reuses the existing grouped icon picker and returns selected IDs or null on cancellation; callers may restrict choices to effects they can resolve. No effects are applied by the picker. Existing CT callers retain their full choices. Unit/API and damage-flow browser checks pass; live integration retest is pending.

- Scene hazard actor integration (0.9.17): `api.sceneAttack` v2 exposes GM-only native weapon attacks and AoE with explicit created-card or cancellation results. SceneTools hazards require compatible CombatTools; no standalone attack fallback is implied.

- Audit follow-ups 1–4 (unreleased, 2026-10-04): Slow saves its MOVE penalty before optional DSN playback; animation failures do not block application. Concurrent module LUCK spends on one client share the actor mutation queue and recheck the current balance. Completed fire receipts no longer subscribe to condition refresh; indexed card refreshes only update mounted chat entries. Eye HUD status menus survive unchanged refreshes, closing when their content/anchor changes; combat-bar effect hooks invalidate only the affected actor's status tooltip, preserving native control menus. Automated regression checks cover these cases; live Foundry/multiplayer verification remains pending.

- Shared medical rules (unreleased, 2026-10-04): Medical patient actions and the Treatment reference use one source for stabilization states/DVs, native First Aid/Paramedic/Surgery eligibility, injury DVs, and permanent QuickFix classification. Zero-rank native skills remain eligible; reference rolls remain separate from patient mutations.
- Shared effect lifetime policies (unreleased, 2026-10-04): automatic expiry, combat cleanup and GM cleanup use common persistent/combat/duration/turn/equipment policies. Addiction, Dead and Needs Stabilization are protected even with stale duration/combat metadata; Prone clears for combat participants and Speed Heal lasts until combat cleanup. Equipment restoration, native durations, suppression timing and QuickFix's existing 24-hour fallback remain. The cleanup window explains lifetime/protection decisions.
- Shared GM request confirmation (unreleased, 2026-10-04): Medical, grapple, AoE and manual cards share pending-request/reply/timer handling. Replies must match the requesting client and elected GM; socket emission failures release the waiter. Timeouts retain review-before-retry guidance and never automatically retry or imply cancellation. Workflow validation, serialization, saved rolls, receipts, claims and wire formats remain local. Automated checks cover late replies, GM changes, duplicate pending IDs, rejection and socket failure; live multiplayer verification remains pending.

- Resolved attacks, AoE, grapple, and netrunning messages publish `rollsRevealed` after their awaited dice display completes, allowing Visual Tools to delay procedural visuals and sounds until roll reveal finishes.

Forge dice-handler lookup (released in 0.9.6): resolve CPR's dice handler from the running system script URL, falling back to recorded resource URLs and then the standard local path. This targets the same handler instance on Forge's CDN so native-animation suppression applies before Combat Tools replays saved results. Automated checks cover separate CDN/local instances, critical dice, replay, unrelated rolls, and missing resource history; live Forge verification remains pending.

Long weapon-name layout (released in 0.9.6): constrain native roll-card grid tracks inside Combat Tools messages so long titles truncate within the card instead of pushing dice totals outside it. Existing full-name tooltips remain. Browser regression checks cover spaced and unbroken names at narrow and wide chat widths.

Roller-specific DSN styles (released in 0.9.5): saved attack rolls (including AoE) and evasion responses retain the initiating user's ID. GM replay passes that user to Dice So Nice for appearance while leaving CPR's audience, blind-roll and synchronization arguments intact. Simultaneous attack/evasion dice retain independent styles. GM-made rolls use the GM style; old cards and missing users fall back to native playback. Non-DSN integrations retain native behavior. Automated identity and visibility-argument checks pass; live DSN rendering remains unverified.

Concurrent exchange dice playback (released in 0.9.5): attack and evasion dice animations are submitted together, allowing Dice So Nice's simultaneous-roll setting to combine them. Already-revealed attacks are not replayed. Combat resolution remains independent of animation completion, with playback errors still reported. Automated coverage verifies concurrent submission, original faces/roll mode, and no duplicate playback; live DSN verification remains pending.

Chat result delay (released in 0.9.5): GM-controlled world dropdown under Attack & Damage Cards, from 0–5 seconds in 0.5-second steps, default disabled. Every client pauses new module-rendered roll results while retaining the previous card with controls remaining clickable. Repeated renders and non-roll changes do not restart the delay; saved history is immediate. Includes module attack/defense, damage, group, critical, custom, quickhack and attached effect roll HTML; directly delegated native sheet rolls remain native. This fixed pause does not depend on Dice So Nice or guarantee animation completion. Automated timing checks cover overlap, history, attached effects, privacy and failure cleanup; live multiplayer verification remains pending.

Damage reversal indicator (released in 0.9.5): a check icon and Damage reversed label remain visible on the compact damage application row after successful reversal, including after rerender/reload. Pending and interrupted reversals have separate status labels; the breakdown need not be expanded.

Once-only Reverse Damage (released in 0.9.5): each compact damage application can be reversed once. A persisted message flag is claimed by the serialized active-GM handler before calling CPR's native reversal, blocking repeated clicks, competing clients, and repeats after rerender/reload. Other damage applications retain their own reversal. Interrupted reversals remain disabled for manual GM review to avoid restoring HP or armor twice. Existing compact receipts use their saved breakdown ID; new receipts also store the exact actor UUID. Native standalone CPR cards are unchanged.

NPC weapon-name hiding (released in 0.9.5): Hide attack weapon names for NPCs applies only to attackers without a player owner. Player-owned attackers retain visible weapon names even when the setting is enabled, including when rolled by the GM. Applies to single-target and area attacks. Existing saved setting values are preserved.

Attached effect resolution (released in 0.9.5): effects added through damage rolls, including Poison and Biotoxin, keep per-target resistance controls, rolls, damage, and results on their originating chat card. Microwaver resistance and linked EMP/QuickHack item-selection controls also stay on the source card. Effect state is stored separately from the parent attack/damage state so rerenders preserve it. Original roll visibility, owner/GM permissions, and native EMP chooser dialogs remain. Standalone effect API calls without a source still create standalone cards; existing separate cards remain usable. Automated verification is separate from live Foundry multiplayer acceptance.

Compact AoE Reset (released in 0.9.5): the per-target reset button displays only the shared GM badge and reset icon. Its Reset Player Action tooltip, accessible label, permissions, and behavior remain unchanged.

Non-character actor exclusion (released in 0.9.4, 2026-09-28): native container, Black ICE, and Demon actors bypass Combat Tools CTH menus and HUD positioning, EKG/DV hover, Biomonitor focus, movement tracking, turn indicators/alerts, character roll shortcuts, and attack/quickhack entry points. AoE target collection already excludes these types. Native controls remain available. Automated checks cover all three excluded actor types for hover and GM/player right-click behavior; live Foundry verification remains pending.

Translation-safe native lookups (released in 0.9.4, 2026-09-28): native ranged DV tables, including thrown grenades, resolve by verified CPR v0.92.4 document IDs before English table names. World tables and configured custom compendiums retain precedence, and DV caching remains. Evasion, Concentration, Brawling, Cybertech, Resist Torture/Drugs, Netrunner, and Targeting Scope use compendium source identity with name fallbacks; supported skills also accept system-localized names. Native critical-injury tables and injury pack selection use stable identities. Custom tables retain their existing name-based behavior. Self-ICE and other unverified/custom item names remain unchanged. Automated lookup and HUD checks pass; live Babele/Foundry verification remains pending.

AoE Reset Player Action (2026-09-28, released in 0.9.3): after a target responds, the row replaces its GM exclude/affected override with a labeled GM reset. Reset clears the response roll/reservation and Cover Up selection, recreates untouched instant choices, and restores the original response controls. It removes only Prone created by this row and uses existing suppression-source cleanup. Other targets and shared attack/damage rolls remain unchanged. Reset is blocked after movement, per-target damage, or effect application begins. Previously spent Luck is not refunded; reset is not a resource rollback.

Speed Heal status restored to the native token status picker under Pharmaceuticals (2026-09-27, released in 0.9.3). Uses the existing status ID and icon.

Optional character-sheet attack routing (released in 0.9.2): **Apply Combat Tools to attacks made from character sheet**, under Attack & Damage Cards, is a world setting and defaults ON. Supported native weapon attack clicks preserve fire mode and use the existing dispatcher. Explicit token sheets retain their token; actor-directory sheets use one controlled matching token or one unambiguous scene token. Ordinary attacks require one visible target; area weapons can open placement without a target. Disabled routing, unsupported actions, absent GM, or ambiguous context retain native behavior. Once routed, cancellation/errors never replay a native attack. Hand grenades retain their HUD flow. Automated routing tests pass; live multiplayer verification remains pending.

The indicator size control is labeled “Indicator Scale” (previously “Indicator distance”); existing profiles retain their values.

Grenade placement (released in 0.9.3): area placement clears the native Token HUD. Hidden blast/aim templates and grid highlights remain non-rendering for GMs; manual Show restores them. Missed attacks use one brief instruction and a labeled “Place New Target Center” button. Browser fixtures cover HUD clearing, GM visibility, preview cleanup, and the labeled card; live Foundry verification remains pending.

Explosive area cards use the concise notice: “GM resolves all aspects of cover and terrain.”

Cleanup and refresh efficiency (unreleased, 2026-09-26): EMP refreshes track affected actors and combine queued changes; unrelated combat updates no longer scan world actors or refresh every EMP card. AoE refreshes use an event-maintained pending-card index rather than scanning chat history. HTML escaping, GM election, and actor enumeration are shared. Obsolete helpers/settings/translations are removed; the active flat -4 evasion rule and legacy readers remain. Targeted automated regression coverage is separate from live Foundry multiplayer verification.

Animated Turn Indicator (released in 0.9.3): 16 animated styles, including all ten roles. Self-CTH gear → Animated Turn Indicator provides Default Indicator and My Indicator buttons. Default appearance is stored in world settings and edited by the GM; NPCs and players without token or personal overrides inherit it. GM-only This Token overrides are stored on the scene TokenDocument, with priority over the player profile; Use inherited settings removes the token override. My Indicator stores a complete shared profile on the user document, so all viewers see the current character owner’s selected style, color, thickness, distance, opacity and speed. Assigned character user takes priority, then a stable non-GM owner; offline status does not change selection. Use Default Indicator removes the personal override. Animated/Static/Off display remains a client-only preference. Inputs auto-save; rapid slider changes are coalesced. Native active-scene, visibility, parenting and teardown behavior remain. Shared profile selection, permissions and browser form flows are tested; live multiplayer acceptance remains pending.

Biomonitor composite icon: shifted the heart and its crack 3 SVG units right; bell position and icon dimensions are unchanged.

Combat menu ownership (released in 0.9.3): targeted menus use their own pneuma-target-menu class instead of the native status-effects class, with explicit positioning, visibility and pointer behavior. They retain 230px width without module-specific exceptions. Native status pickers are unaffected.

## Hover EKG contrast (released in 0.9.3)

The 105×30 hover EKG has a 65% black backing and subtle dark waveform shadow for bright maps. Existing health colors, placement, animation and visibility rules are preserved.

## Blank icon color save fix (0.8.6)

The world icon-color setting defaults to amber (`#ffc36a`). Saving null, empty or whitespace-only values normalizes to `#ffc36a` before Foundry v12 validates the ColorField, preventing a cleared color textbox from interrupting the GM's settings save. Valid custom colors and unrelated settings retain native behavior. Regression tests cover normalization and subsequent Autofire/HP preference saves; live Foundry confirmation remains pending.

## Weapon ammunition controls (0.8.5)

The GM world setting **Report player weapon reloads** (on by default, under Attack & Damage Cards) reports successful player-owned character gun reloads and ammunition changes during the acting character's active scene encounter. Plain chat text uses the character's name and weapon name, including when the GM performs the action. Eligibility uses native actor.hasPlayerOwner. Native sheet, CTH and macro calls to CPR's reload/load methods are covered; bows, characters without player owners, cancelled/no-op actions and manual ammunition edits are excluded. Nested ammo-change/reload calls produce one message. Automated coverage is not live Foundry verification.

Targeted weapon rows use the weapon's `flags.world.bulletsAutofire` override for the Autofire and Suppressive Fire buttons, tooltips and attack checks when Sanctum SOF-45 is active. The HUD requires 10 rounds if Sanctum is inactive or the override is missing or invalid. CPR handles final ammunition validation and deduction. Empty guns automatically replace the three attack-mode icons with Reload (circular arrow) and Change Ammo (opposing arrows) in the same row. Right-click the weapon name (or Shift+F10) toggles these icon sets on loaded guns. Finishing an ammo action restores attack icons if ammunition is loaded. Reload uses CPR's native reload, Change Ammo uses its native selector, and full magazines or depleted selected-ammo reserves disable Reload with an explanation. Item updates refresh ammunition availability. Reloading does not start an attack. Bows retain their existing loading workflow.

Cover Up clarification (0.8.4): explicitly a no-roll alternative to Evasion, available without evasion eligibility. Settings separate its effects from Evasion roll rules; behavior is unchanged.

## Area targeting (0.8.4)

Initial AoE aim squares must have sight-wall line of sight from the attacker. Invalid squares hide the preview and cannot be placed; sight is rechecked before ammunition consumption. Explosives retain a labeled amber one-square original-target marker after GM scatter, sharing area visibility and chat-deletion cleanup. GM scatter remains manual.

## Damage on misses (0.8.4)

Missed attacks disable the damage drop. A GM-only Allow damage on miss button enables damage for that exchange without changing its miss outcome. The coordinator also rejects unapproved damage requests.

## Bow loading (0.8.4)

Targeted attacks with an empty native bow/crossbow prompt for compatible in-stock ammunition and quantity before the attack roll. The currently attached ammo is preselected while available. Native installation/reload handles inventory; loaded bows bypass selection, canceling selection does nothing, and canceling the subsequent attack retains the loaded arrow.

## Grapple fixes (0.8.4)

Grapple chat rendering ignores incomplete creation references until the full record is saved, preventing missing-token errors.

Failed escape and third-party break attempts identify the attempted action instead of reporting Grab failed. Break/escape confirmation no longer uses Grab instructions.

## Cyberpunk RED theme shortcut

Shift+Alt+X toggles the Cyberpunk RED system theme between Light and Dark on this client. The system applies the selected theme to Foundry when its own setting for that behavior is enabled. Rebind the shortcut in Configure Controls under Combat Tools. Visual Tools is optional.

## Settings defaults (0.8.3)

Biomon defaults to top-left and Crew Tools integration defaults on, with standalone fallback when unavailable. Saved client preferences are preserved. The Homebrew settings button reserves its full label width beside the evasion dropdown.

## Encounter consistency (0.8.2)

Damage-applied conditions without timers now carry encounter cleanup ownership. End/reset removes newly activated conditions from that encounter, including incendiary fire and sleep Prone. Preexisting Prone and On Fire also clear for ending-combat participants; unrelated conditions, critical injuries and Dead remain.

Active scene encounter selection is shared across attacks, grapples, QuickHack, movement, EMP and effect durations. Saved actions retain their original encounter across tracker/scene changes; ambiguous encounters and reset contexts fail clearly. Clean-environment implementation; no new card migration. See [encounter selection](docs/encounters.md).

Current source: release 0.8.3, reviewed 2026-09-24. “Implemented” means present in source and covered to varying degrees by automated checks; it does not imply live multiplayer certification. Historical drafts are in [the archive](docs/history/pre-0.8.0-refresh/IMPLEMENTED_FEATURES.md).

## Combat and damage

- Target-aware ranged, aimed, Autofire, melee, unarmed, martial-arts and thrown attacks reuse CPR rolls and equipment data.
- Native attack results are calculated once and visually withheld until defense decisions resolve; existing dice are revealed without rerolling.
- Evade / Don't Evade, unaware-defender handling, RAW eligibility, disabled ranged evasion, and configurable homebrew evasion.
- Optional automatic NPC evasion supports RAW and Homebrew, applies penalties and respects round limits. Player-owned actors retain control. The GM chooses when LUCK, area MOVE costs, borrowing or Cover Up are involved.
- Shared damage roll/application UI, native damage roll options on normal click and direct rolls on Shift-click (damage application options remain Shift-click), named target and selected-target application, and persistent Applied to receipts.
- Three Add Effects slots; collapsible Attack Effects, Body Crits, Head Crits, Drugs, Pharma and Misc. Addictions and wounded-state entries are excluded from this picker.
- Interact With Armor and Half Armor SP (round up); optional on normal/native damage cards, always shown on ad-hoc damage cards. Armor bypass disables ablation for that application.
- Native critical-injury tables/items, damage-method configuration, duplicate-injury handling and captured native damage details/undo where available.
- Interrupted-roll/payment/application recovery controls; uncertain application is marked for GM review rather than blindly repeated.

## Areas and effects

- Grenade, rocket and shotgun-shell placement, wall-clipped recipient coverage, native ammo handling, GM scatter placement and target-list corrections.
- Individual evasion and relocation; optional MOVE costs, debt and Cover Up homebrew.
- One shared damage roll with per-target application; results below the shared roll; GM Show/Hide attack area and automatic completion hiding.
- Suppressive fire with native attack and individual Concentration checks; failed checks apply Suppressed. Each new combat suppression clears at the end of the affected character's next turn (next round if currently their turn), using its originating encounter and combatant identity. Reset/deletion or combatant removal also clears timed markers; expiry catches up on reconnect. GM exclusion/reset removes only that response's marker. Cover movement and outside-combat clearing remain manual.
- Armor-Piercing and Smart ammunition handling; reusable Poison, Biotoxin, EMP (including Microwaver source rules), Flashbang, On Fire, Sleep, Teargas and Smoke flows.
- Native fire recognition and once-per-ended-turn damage at strongest severity; Extinguish, Sleep wake-on-damage/touch, temporary sensory injuries and timed cleanup.
- Persistent scene smoke independent of its attack marker/card; footprint and expiry saved. Smoke penalties and sensory interaction remain manual.

## Grapples, QuickHack and EMP

- Opposed Grab, Hold Target / Take Held Object, Escape and third-party Break Grapple.
- Self-HUD Close Combat controls identify the other participant. Choke/Throw/Release unlock after the establishing turn in combat; Choke has a once-per-round guard.
- Choke applies Choking 1 then Choking 2 to the defender. Unconscious replaces the managed stage; skipped rounds clear managed choking markers. Release, successful escape/break, throw and other grapple-end cleanup remove all Choking 1/2 markers from participants, including manual ones. Unconscious and unrelated conditions remain.
- The token status menu omits Lightly/Seriously/Mortally Wounded, Speed Heal and Quick Fix; their catalog definitions and automated effects remain intact.
- Separate follow-up results preserve the original grapple card. Combat Tools manages grapple penalties, held-token scale and cleanup. The held token moves to the previous step of the grappler's committed movement path. GMs can reposition the held token directly during an active grapple. Held-object transfer remains manual.
- Jack-In, detection, connection tracking, Jack Out, eleven QuickHacks, Force Out and encounter-long ejection.
- Configurable QuickHack availability and result audiences; native Interface/Concentration rolls, range/wall sight and installed-program checks.
- Optional target Neuroport filter (0.9.22): QuickHack settings includes “Hide QuickHack menu without installed Neuroport”, a GM-controlled world checkbox, default off. When enabled, target QuickHack controls require installed Neuroport cyberware; renamed foundational Neuroport items are recognized by native type. Neuroport accessories alone do not qualify. Open HUDs refresh on setting and target inventory changes. Automated checks are separate from live Foundry verification.
- Neural Intrusion and Jacked In indicators; multiple detected incoming connections have separate ejection choices. Connection awareness survives chat deletion.
- Implemented QuickHack condition/damage/disablement handling; Puppet, Lure and Shard Ejection outcomes require table adjudication. See [coverage](docs/quickhack.md).
- Shared EMP/Short Circuit/Cyberware Malfunction/Microwaver disablement, source-specific durations, overlapping causes and restoration.
- Manual/random/limited-shortlist selection; Fashionware/BioWare/foundational eligibility, foundational weights, hardened behavior, overlap avoidance and optional Internal Frame consequences.
- Disabled cyberware excluded from supported native rolls, attacks, DV previews and speedware eligibility; limb/frame consequences and Biomonitor reporting.

## HUD, combat bar and movement

- When Pneuma's NETTools links a NET scene, runners and spectators see the same meatspace initiative order. The current actor's owner and the GM can use End Turn from either view.
- The MeatSpace **Interface** menu offers **View NetSpace** and **Jack Out** for the connected runner. Jack Out uses NETTools' existing turn, action-budget, and effect checks.
- In Combat Move, the runner's linked NET avatar uses the body's initiative slot for movement permission. Its movement leaves the body's distance tracker in meatspace.

- **Begin Encounter** is a crossed-swords GM control. It starts the current scene's encounter, creating one if needed, and leaves the selected sidebar tab in place.

- Combat Bar action buttons and portraits use the selected Canvas Controls palette. Outside the Visual Tools dock, the bar also uses that palette for its panel background, border, and text, with Foundry control colors as the fallback. Inside the Visual Tools dock, the bar shares the dock's surface. Themes can set `--pneuma-combat-bar-background` and `--pneuma-combat-dock-background`.
- Each portrait has one outline, highlighted for the current turn, selected tokens, and keyboard focus. The health strip sits flush inside that outline.

- Combat bar at bottom left or top right, horizontal or vertical; 32–96 px portraits, scrolling, active-turn following, minimize and name-only tooltips.
- A gold glow surrounds the active portrait and extends around End Turn when available. Use the Combat Bar gear and choose **Current turn glow** to change the color for your user.

- Choose **Actor** (default) or **Token** under **Combat Bar artwork**. With Actor selected, enable **For unlinked tokens, show token artwork.** to use placed artwork for unlinked tokens only. Each user saves this preference independently. If the preferred artwork is unavailable, the other source is used. Token portraits automatically use dynamic Scene Tools artwork when available, including the unlinked override and token fallback. Changes to the ring or crop refresh the portrait even when the image path stays the same. Actor portraits retain their original artwork.
- Container actors never appear in the Combat Bar, either in encounter order or the outside-combat assigned-character list, for players or GMs.
- Fixed movement controls at the selected dock; turn controls at the opposite end, side-by-side left/right arrows, native initiative actions and owner End Turn.
- Native combatant visibility, right-click controls, sheet opening, pan/ping and GM pull-ping behavior.
- Default, No Movement and Combat Move modes, with a configurable mode for new combats. Saved Free-Move values resolve to Default.
- **Hover EKG size** is a client setting for token hover and Combat Bar EKGs. Small is the default. Large uses the original dimensions.
- Hover over the GM Combat Bar EKG button to show the standard Hover EKG for its visible tokens on the current map. Click to keep them visible or hide them. Hover EKG visibility settings determine which traces and HP numbers appear.
- Players heading cycles Online / All / Minimized.
- On square grids, a compact box centered above the token shows cumulative movement spent and the walk allowance in whole grid spaces. The counter text is green through the walk allowance, yellow through twice that allowance, and red when movement exceeds it. The row below uses smaller Reset and Run labels, with Run shown when the walk allowance is exceeded. The reserved Run slot keeps the layout steady. Fractional costs round down and allowances round up. Foundry measures the route, applies the scene's movement costs and draws the trail and grid highlights. The optional AoE evasion and injury workflows retain their movement accounting.
- The Token HUD hides fields linked to Cyberpunk RED HP. Other configured attributes remain visible.
- The current-turn token and tokens selected on the GM's client show the overhead MOVE readout and use a label-free token ruler. These tokens retain the scene-space start marker and owner Reset. Reset teleports the token to its stored starting position and elevation. On success, it clears the native movement history and hides the marker until movement resumes.
- Broken Ribs and both Foreign Object injuries have separate movement-damage cards and optional turn-end reminders.
- Native injury modifiers plus MOVE floor, Evasion restrictions and Combat Tools Cracked Skull headshot correction. Action/speech/limb restrictions are advisory; no general action economy.
- Biomonitor vitals/EKG, medical guidance, active drugs/pharma, cyberware and situational states; private incoming-attack and API messages. Incoming Attack uses the shared session queue, created only when a new waiting attack arrives for an owned actor. Entries retain actor scope and a chat-card navigation link. Dismissal removes the queue entry; card updates and reconnecting never recreate it. Resolved/deleted cards retire remaining entries. No pending-card scan or separate attack alert store remains.
- Player focus follows an owned selected token, assigned character's unique scene token, or a single owned token when no character is assigned. GM focus remains selection-based.
- Left/right HUD docking; top-right combat bar temporarily forces HUD left without overwriting the preference.
- Optional Crew Tools integration widens the Crew HUD to show a clickable EKG with the token name beneath the trace. Activate the trace to open or minimize the full Biomonitor below the Crew HUD and to the right of Foundry’s scene controls. Minimized notices anchor directly to the Crew HUD. The standalone Biomonitor retains its own dock setting.
- Opening the Crew HUD map list minimizes the integrated Biomonitor. Expanding the integrated Biomonitor closes the Crew HUD map list on that client.
- The standalone top-left Biomonitor makes room for Foundry's scene selector on its right. With NET Tools active, the selector clears both panels.
- Minimized EKG/name and notifications, hidden HP reveal on hover/focus, per-client animations and optional GM animation enforcement; reduced motion respected.
- Six-second queued message arrival with fast reveal; separate four-second flash messages.
- Hover EKG gated by Medtech, target Biomonitor or GM Always show EKG option; no numeric HP.

## Small controls and integrations

- Shift-click native head/body armor-ablation arrows to restore one SP through CPR's reverse-ablation path.
- Optional Martial Arts no-ablation rule retains half SP; generic attack-name display can hide weapon names.
- Native attack dialogs include clearer modifier presentation and space for unaware/improvised-damage fields.
- GM combat-bar hover status flyouts and native combatant visibility/defeated controls.

- Native token HUD retained; self/target routing, compact flyouts, targeted right-click, HUD sizing and icon color controls.
- Self-HUD alert toggle, thrown weapons/grenades and optional speedware initiative reroll.
- Ranged DV hover with elevation and Autofire for capable weapons; installed functional weapon/attachment filtering.
- Manual Rolls has three sections: General Roll; STAT Roll, Skill Roll, Role Ability; Damage, Critical Injury. GM Group Check is retained separately. General Roll keeps the Cyberpunk/custom dice UI; STAT keeps its existing roll-under behavior. Skill/Role lists require one owned selected token. Skills show Level, Mod and Base using the native sheet's modifier helper/formula; roles show Rank and Mod. Values refresh on actor/item/effect changes. Each row has View (native item sheet) and Roll (native CPR sheet handler, including modifiers, LUCK, dice and chat); Roll is disabled for nonrolling abilities. No menu entry is initially selected. Verified with build and rendered browser fixtures, not live multiplayer.
- Group DV optional/hidden, per-player Roll buttons, green/red outcomes and click-total details with modifiers expanded.
- Positive-label Show armor controls setting, off by default; compact settings editor and four combat-bar position radios.
- Native status/injury/drug synchronization, custom status names/icons, and declarative native timed effects.
- Persistent item Used/Disabled badges without renaming items; marker API for other integrations.
- Shared chat button skin variables; stable hover/focus/selected/busy geometry and native card framing.
- The newest visible resolution card follows the bottom of the chat sidebar or popout as its content grows or the pane resizes. Older card updates scroll into view within the message history.
- HUD messaging API v2, instant-effect and item-marker APIs, plus read-only Neural Intrusion API/hook for Visual Tools.

## Boundaries

Foundry selects the active GM for coordinated writes, preferring a full GM over an assistant. Actor status synchronization falls back to an active owner when no GM is connected. Ordinary sheet/macro attacks are not converted wholesale into Combat Tools defense exchanges. Combat/action spending, held-object transfers, treatment, terrain destruction and conditional sensory rulings remain table responsibilities. Screen glitch rendering was moved to Visual Tools; the fire-screen experiment was canceled. See [backlog](BACKLOG.md) for remaining work and superseded requests.

Self-HUD Close Combat and thrown actions use compact readable flyouts without expanding the icon column.

Combat-bound cyberware disablements now clear on combat end/reset/deletion, including timed Microwaver and QuickHack causes. Startup cleanup removes stranded causes from ended/deleted encounters. Other ongoing combat causes and native disabled states are preserved. Automated regression coverage; live Foundry verification pending.

V13 self, medical and targeted HUD menus use flat action rows on the shared Combat Tools panel surface. Visual Tools can style the surface through the `--pneuma-hud-menu-*` properties on `.pneuma-combat-menu`. Empty weapon rows remain focusable for the reload shortcut and expose their unavailable attack state through `aria-disabled`.

Automatic smoke obscuration: Combat Tools attacks check the attacker-center to target-center line against active saved smoke footprints; blast attacks use the chosen impact point. Crossing smoke adds the native −4 obscured-task modifier once. The attack dialog offers “Ignore smoke” for equipment or GM rulings, and native roll details retain the modifier. This runs at attack preparation, not continuously; it does not infer vision-equipment capabilities or vertical smoke volume.

Unreleased fix: cyberleg/internal-frame and QuickHack movement penalties now include native CPR per-change metadata; existing module penalty effects repair during reconciliation. This prevents the native modifier reader from failing on missing `changes` flags. Live affected-character verification pending.

Disabled cyberlimbs derive their state from combat/item disablement records. Only the mechanical MOVE penalty appears as an actor effect; redundant no-modifier limb effects from older versions are removed during reconciliation without clearing item causes or unrelated effects.

AoE re-placement: missed aim templates are gray and inactive while waiting for the GM landing point. `.pneuma-aoe-reposition` explains the state and placement bounds; the existing scatter action now reads “Place landing point.” A pointer-transparent `.pneuma-area-placement` status panel keeps placement/cancel instructions visible. The moving preview retains its color; accepting replaces the original template at the actual landing point.

Disablement audit fixes: active native leg-injury modifiers (including renamed native items) offset the cyberleg penalty; disabled/suppressed effects do not. Generic Disabled labels are display-only, including for evasion. Module-owned aggregate limb/frame penalties restore automatically while their item/combat causes remain active, including after manual effect deletion or disabling. Internal-frame policies derive from combat requests and item causes; legacy empty frame markers are removed. CPR modifier metadata repairs also cover Slow and Impair Movement.

- EMP settings streamlined: grouped selection controls, collapsible protection and frame options (open when configured), and conditional numeric fields. Existing behavior and saved values retained.

Animated Turn Indicator expansion (released in 0.9.3): 16 selectable styles: Segmented HUD, Scanner, Glitch Frame, Signal Echo, Data Stream, Arc Discharge, Rockerboy — Soundwave, Solo — Fire Control, Netrunner — Quadrant Circuit, Tech — Toolworks, Medtech — Trauma Scan, Media — Live Feed, Exec — Command Grid, Lawman — Dispatch, Fixer — Eurobuck Flow, and Nomad — Redline. Role styles are manual choices, not automatic actor-role assignment. The existing appearance controls and saved circuit key are retained in the Default/My settings. All effects honor the resolved owner/default color (Dispatch always uses blue/red; Nomad’s arc uses green/yellow/orange/red; Media’s recording dot is red), thickness, distance, opacity and speed; static/off and reduced-motion behavior remain. Cached paths use pulses, moving packets, transforms, gauge rotation or alternating prebuilt filaments, without per-frame geometry rebuilds, filters or particles. All 16 tested in PIXI on dark/light backgrounds and at thickness extremes; low-end hardware and live Foundry acceptance remain unverified.

Indicator viewer switches: User Turn indicator is a client master switch (default on); disabling it destroys the active indicator and removes its ticker. Override Custom indicators with default (default off) bypasses all personal profiles, including the viewer’s own, and renders the shared world default. Neither switch edits anyone’s profile or changes another viewer’s display. Both are available above Default/My in the live editor and in Module Settings.

Role indicator refinements: Media has a blinking red recording dot at upper right; Medtech uses a medical cross and two restrained scanning brackets instead of an EKG; Solo has expanding/contracting targeting brackets and a vertically scanning aim line. Lawman uses fixed blue and red for its frame and alternating bars, independent of selected color. Nomad’s speed arc and ticks progress clockwise from green at the upper end through yellow and orange to the redline at the lower end, following the needle’s increasing-RPM direction; its needle and road dashes retain chosen color. Colors and arc geometry are cached; local static/off and speed controls still apply.

Indicator Distance is limited to 0–50 in Default/My controls and runtime profile normalization; older saved values above 50 render at 50.

Arc Discharge redesigned: six small contacts close to the token perimeter, with brief jagged arcs and short forks jumping between neighboring contacts in an irregular sequence. Long radial spokes and continuously visible wires are removed. Three prebuilt routes per gap are reused; frames change only alpha, without particles or redraws. Distance, thickness, color, opacity, speed and local static/off still apply.

Indicator Speed is limited to 0–2; Opacity is limited to 50–100% and displayed as a percentage in the live editor. Default/personal values outside these ranges are clamped when read and rendered.

Fixer Eurobuck Flow replaces the contact-node network with a vector Eurobuck (€$) display below the token and six moving banknotes along side transaction rails. Currency and bill geometry are cached; per-frame changes are position/alpha only. Existing fixer profile selections and user controls remain compatible.

Role simplification: Medtech is reduced to three graphics: the cross and two slow scanning brackets, removing the surrounding badge, ticks, circuit corners and segmented arcs. Tech Toolworks replaces its network-like routes with two counter-rotating toothed gears and an open-ended wrench below the portrait. Cached geometry and saved style keys are retained.

Netrunner now uses the four-quadrant circuit design with traveling packets. The old Packet Route drawing and duplicate standalone Quadrant Circuit option are removed, leaving 16 styles. Legacy circuit profiles resolve to netrunner; a GM ready hook upgrades the world default key when needed.

Configure Settings now includes Animated Turn Indicator → Configure for both players and GMs. It opens the same complete Default/My editor and viewer switches as Self-CTH. World-default editing remains GM-only; existing inline settings and the HUD shortcut remain available.

Per-token indicator overrides: GMs can open This Token from an owned token’s Self-CTH settings menu or a targeted token’s gear shortcut. Configure Settings also captures a single selected token when opening. Token context stays fixed while editing; its name is displayed. Separate scene tokens sharing an actor can have different settings. Priority is viewer master/force-default, then token override, owner profile, world default. Only GMs can write/reset token overrides; deleted tokens reject writes. Native updateToken refreshes all viewers. Tests cover precedence, independent NPCs, inheritance reset, permissions and HUD/editor access; live multiplayer verification remains pending.

### Local indicator editor preview
- Opening Animated Turn Indicator previews the active Default/My/This Token profile on the opening token, selected owned token, or assigned character token. No combat or current turn is required.
- Preview is local rendering only; no preview flags or combat state are written. Appearance edits still save normally. Closing the editor restores the real turn indicator; scene teardown and token destruction clean up the preview.
- Master off, display Off/Static and token visibility remain respected. The editor previews the selected profile even with Override Custom indicators with default enabled; normal viewing resumes on close.
- Verified by strict build, runtime lifecycle tests and editor browser fixture; not yet verified in a live multiplayer session.

### Indicator settings separation and selection tracking
- Main Configure Settings contains only Use Turn Indicator, Override Custom indicators with default, Disable all animation of turn indicators, and the Configure button. Appearance settings remain registered with existing saved values but are hidden from the main list.
- Configure contains Default Indicator / My Indicator and GM-only This Token profiles; no duplicate client controls. The GM token tab is disabled until a token is available.
- The open editor follows newly controlled tokens, updates the override name/profile and local preview, and keeps queued writes bound to the original token. Its native controlToken listener is removed on close.
- Verified by strict build, 402 passing tests (4 skipped), and a browser fixture covering selection changes and correct-token saves; live Foundry verification remains pending.

### Player-local default indicator
- Players can now edit Default Indicator in Configure. This saves a separate User flag `pneuma-combattools.turnIndicatorDefault`; it only changes that user's rendered fallback. It neither changes the GM world default nor becomes the player's shared My Indicator.
- Rendering chooses token override, character owner's My Indicator, then viewing user's default (falling back to GM world default). Override Custom indicators with default bypasses both custom layers and uses the viewing user's default.
- Use GM Default removes the player's local default and resumes following world changes. GM Default Indicator editing continues to change the world default. Main settings remain the same three display preferences plus Configure.
- Validated with runtime viewer-switch tests, profile isolation/reset tests and browser editor tests; live multiplayer verification remains pending.

### My Indicator inherits the player's default
- Use My Default Indicator clears the separate personal override and follows that player's Default Indicator, falling back to the GM default only when the player has none. Preview, initial customization and other viewers' rendering resolve the same owner default.
- Player default changes propagate to their inherited My Indicator; explicit personal and token overrides remain independent. Other viewers can still use their own Override Custom indicators with default preference.
- Supersedes the earlier direct GM-default fallback for My Indicator. Regression checks cover distinct viewer/owner defaults, reset, preview and customization seeded from the player's default.

- The v13 client checkbox stops current and next turn indicator animations, including the indicator preview. Existing Animated and Static preferences carry over. Legacy client Off selections migrate on ready to master disabled plus a motion-appropriate display mode, preserving hidden indicators until the user enables the master switch. Build and automated migration checks cover the change.

### Settings cleanup: approved submenu layout
- Combat Bar keeps its visibility switch and existing movement setting in main settings; a Configure entry opens the existing editor for position, size, layout and tooltip preferences. Hidden appearance settings are still rendered with native v12 settings row metadata and retain their saved keys/scopes.
- Biomonitor keeps Show Biomonitor + Configure; position, Crew integration, HP numbers, GM animation forcing, local animations and flash duration live inside. Token HUD has Configure for right-click behavior, Compact Token HUD (4px between side controls and from the token edge when enabled, native spacing when disabled), sizing and the existing GM icon color.
- Hover Weapon DVs uses a single client checkbox. Hover EKG size follows Hover EKG visibility under Token HUD & Targeting.
- QuickHack keeps Enable + Configure; its existing routing window now also edits rules mode.
- Unified visible Biomonitor naming; corrected tooltip, EKG access and amber-default wording. Position descriptions are concise; conflict notes appear only for top-right combat bar plus a saved top-right Biomonitor preference.
- Movement and combat rule placements remain unchanged. No separate display/world categories or house-rules group added.
- Strict build, automated permission/save checks and browser fixtures cover controls, Hover DV state, integrations and conflict visibility. Browser fixtures are not live Foundry multiplayer verification.

### Indicator visual revision
- Glitch Frame is completely replaced by Vector Wake: three orbital arrowheads and curved fading tails. Existing `glitch` selections resolve to the new effect without losing settings.
- Rockerboy side meters use fixed green-to-yellow-to-red colors from bottom to top; red peak segments now illuminate during high levels.
- TECH uses a workshop gantry, moving piston jaws, opposing gears and a ratcheting wrench. MedTech uses filling treatment cartridges, scanning brackets and a medical shield, without reusing the EKG.
- Media has a recording dot twice its former radius and fixed red vector LIVE lettering inside the lower-left frame. Exec has a corporate inbox, arriving envelope and mini organization chart with dispatch packets.
- Cached geometry only; animation modifies transforms/alpha. Verified all 16 styles on dark/light maps, object-count stability, moving elements, color ordering and thickness extremes with PIXI browser fixtures plus runtime tests. Live Foundry visual review remains pending.

### TECH diagnostics and corporate authority revision
- TECH now uses four mounting brackets, an asymmetric calibration rail with moving cursor, three sequential component checks and a stepped repair-progress strip. Removed the gears, piston jaws and wrench silhouette.
- MedTech medical cross is fixed red independently of the selected profile color.
- Exec is redesigned as Corporate Authority: stepped skyscraper crest, angular side framing, outward-moving command signals and three rank chevrons. Removed the inbox and org chart.
- All styles retain cached geometry. Strict build, 407 passing tests (4 skipped), and PIXI dark/light animation fixtures pass; live Foundry visual review remains pending.

- Implemented: compact resistance rows (e.g. Poison DV13) with a shield Resist icon; all GM-only chat actions and explicit overrides share a normal background, red outline and GM badge, and black action text; hover/focus switches to charcoal with light action text across combat, damage, area effects, instant effects, grapple, EMP, and manual/group checks. Existing permissions remain unchanged. Build/browser fixtures verify presentation; live Foundry validation remains pending.

- Implemented: GM Remove smoke / Restore smoke toggles the saved smoke template visibility and attack obscuration together. Hidden smoke imposes no automatic attack penalty; restored, unexpired smoke does. The original lifetime continues while removed; expired/deleted smoke cannot be restored.

- Implemented: other-token right-click HUD offers Wake using action when the selected owned character is conscious and the target is Unconscious. The GM applies native Unconscious removal; Prone remains. Touching range and action expenditure remain player/GM adjudicated.

- Implemented: personal EKG pause/resume also controls the viewer's hover EKG, including an already visible trace, newly hovered tokens, and health-state redraws. The existing session-local preference remains local to the viewer.

- Implemented: per-target resistance, Evasion/Concentration, and instant damage rolls show compact clickable totals beside their outcome/pending action. Native roll HTML is retained inside a collapsed disclosure. Manual group checks already retain clickable totals.

- Fixed: combat end/reset/deletion clears temporary injury items and their status markers (Teargas Damaged Eye, Flashbang Eye/Ear, Sonic Shock Ear), while permanent injuries and other encounters remain. Existing native round/time expiry remains. Reapplication also repairs a missing marker for a pre-existing permanent injury. Biomonitor condition checks verify affected-actor display and cleanup; live verification pending.

- Implemented audit F1/F3/F4: condition-aware Wake/Extinguish controls and stale-request rejection; current-injury/combat-epoch availability for movement warnings with batched card refresh; scoped reload notice, injury-kind and QuickHack error identifiers. Historical results and native card styling remain. QuickHack recovery (F2) explicitly deferred by user; its behavior is unchanged.

AoE reset presentation: icon plus **Reset**, inline in the original player-response controls; tooltip/accessible label remains **Reset Player Action**.

AoE long response descriptions (Cover Up and suppression) use a full-width `.pneuma-aoe-response-description` below the player line so they cannot push Reset onto a separate line.

Cover Up homebrew: double ablation applies to all equipped head and body armor, including blocked hits. Settings and the damage receipt state this explicitly; shields retain native damage handling.

AoE headings use the weapon/item name alone, retaining only the Suppressive Fire suffix. Automatic Blast, Shells and ammunition-effect heading labels are removed; effect mechanics and per-target details are unchanged.

Attack titles: hidden names use weapon/melee type, Martial Arts, Grenade or Rocket. Visible names use the weapon name, actual martial-arts roll skill, or grenade ammunition type. Suppressive Fire retains its suffix. `.pneuma-attack-name` truncates visually with a full-title hover tooltip.

Critical Injury application buttons use the cracked-heart icon (`fa-heart-crack`) instead of dice; tooltip and action remain unchanged.

Damage-recipient rows place damage and critical-injury buttons together before `.pneuma-damage-recipient-label`. The alternate recipient label is **token** (formerly “to selected target”); action tooltips retain precise selected-token wording.

Ranged evasion bypass (released in 0.9.3): ineligible PCs and NPCs resolve immediately against range DV, with a small "Target cannot evade" note and the eligibility reason in its tooltip. Existing REF, installed/enabled Reflex Co-Processor, injury and homebrew checks are reused. GMs can select "Allow evasion" before damage or follow-up effects begin to reopen that attack's defense choice, using native Evasion. A disallowed offer becomes a no-fee/no-penalty GM exception for this attack; currently valid homebrew costs remain. The attack result has already been revealed. Eligible targets and melee retain their existing choices. Automated checks are not live Foundry verification.

Shift-click direct rolls (released in 0.9.3): roll buttons pass Shift through targeted attacks, area attacks and Smart ammunition retries, Evasion/suppression responses, damage, Brawling/escape, instant-effect resistance, group skill rolls, manual skill/role rows, Jack-In/QuickHack, and Force Out (including Biomonitor Eject). Uses CPR v0.92.4's native handleRollDialog skip path with a non-click event, independent of the invert-Ctrl preference. Native modifiers, costs, permissions and confirmation processing remain. Normal damage clicks now show roll options; Shift rolls immediately. Required setup (area placement, skill/hack selection, manual formulas and improvised damage) remains. Damage application is not a roll and retains Shift-click options. A remote Force Out opponent retains their own dialog.

GM evasion override styling correction (released in 0.9.3): the single-target Allow evasion control now participates in the shared chat-button decorator, including its GM badge, GM color tokens, hover/focus and busy states, plus an Evasion icon. AoE's per-target evasion bypass/override is not implemented; its Shift-click direct-roll support is implemented.

Manual Evasion fallback (released in 0.9.3): Manual Rolls includes Evasion in the Damage/Critical Injury section for players and GMs. Select exactly one owned character token. Normal click opens its native Evasion skill dialog; Shift-click rolls directly. The native sheet handles modifiers, LUCK, dice and chat. This standalone roll does not update pending attack/AoE cards or bypass native injury restrictions; the GM adjudicates the result manually.

Personal roll favorites (released in 0.9.3): Skill Roll and Role Ability forms have a leftmost Favorite star column. Each user can save at most three combined skill/role favorites. These are user flags, not actor/token settings. Favorites appear after all other Manual Rolls entries and roll using the currently selected owned token, resolved when the shortcut is clicked. Normal click opens native options; Shift-click rolls directly. Nonrolling role abilities cannot be favorited. Native ownership, modifiers and LUCK handling remain in effect.

Favorite presentation correction (released in 0.9.3): role abilities without a native roll show an empty Favorite cell instead of a disabled star button. Main-menu favorite shortcuts use the standard yellow (#ffdc70) star instead of the default blue icon color.

GM Group Check shortcuts (released in 0.9.3): three compact vertically stacked slots below the Skill dropdown. Select a skill and click an empty + to save it; click its name later to select that skill immediately. The adjacent × clears a slot. Saved per GM user, separate from personal roll favorites. Skill shortcuts preserve the current DV, hidden-DV choice and player selection; Request rolls still sends the check.

Group Check shortcut polish: yellow stars, highlighted selected skill, labeled empty slots, and compact remove controls. Browser fixture verified select/save/clear and selected-state updates; live Foundry theme remains unverified.

Combat Speedheal cleanup (released in 0.9.3): Speed Heal statuses created or enabled on a participant during a uniquely matching active combat are recorded by effect UUID on that Combat document. Ending/resetting or deleting the combat removes those exact statuses. Speedheal applied outside combat is not enrolled. Cleanup uses the existing elected-GM lifecycle queue and does not depend on the GM's viewed scene.

Next-turn alerts (released in 0.9.3): a subtle amber ring marks the next visible combatant with a slow five-second opacity pulse; respects native turn ordering, skip-defeated, round wraparound, client indicator master and static-display settings. Client settings: Next-turn indicator (on), Turn popups (on), Play a sound on your turn (off). Player owners receive "It's your turn!" or "Your turn is next" via the existing animated flash-only text, never the HUD list, including with the Biomonitor hidden. The optional sound is local only. Unrelated updates and reload initialization do not repeat alerts; hidden/secret combatants and GM clients do not produce player alerts. Live Foundry verification pending.

Two notification sounds (released in 0.9.3): original generated WAV defaults are shipped under sounds/: message-alert.wav (short vibration pulses and a quiet beep) and your-turn.wav (short low thunk). GM world settings provide each file path and volume; blank path or zero volume mutes. Flash popup recipients hear the message cue, including next-turn notices. Current-turn recipients hear only the distinct thunk, locally; GM clients and other players do not receive the turn sound. The earlier client turn-sound checkbox is superseded by these GM settings. No extra sound categories were added. Source generator: scripts/generate-notification-sounds.mjs.

Turn Indicator settings organization (released in 0.9.3): renamed Animated Turn Indicator to Turn Indicator, grouped next-turn marker and popup preferences in that section, and moved the two sound paths/volumes into its GM-only Configure Sounds submenu. Each sound has a native audio file picker and a Play preview using the current unsaved path/volume, locally only. Save persists the GM world settings; existing saved choices are retained.

Popup sound scope/settings correction (released in 0.9.3): the message cue now covers both flash-only popups and new Biomonitor queued/timed message arrivals, once per incoming batch rather than rerendering existing entries. Message sound path, volume, file picker and Play preview are inside Biomonitor > Configure (GM-only controls). Turn Indicator's sound submenu contains only the current-turn thunk. Existing stored sound settings are preserved.

HUD API adds optional suppressDefaultSound for every notice mode and remote recipients. Current-turn popups set it and play their separate local thunk. All other incoming popup/message types default to the Biomonitor message cue, including queued and legacy messages; suppressDefaultSound does not change visibility or queue behavior.

Next-turn marker refinement (released in 0.9.3): three concentric amber rings expand outward and fade in staggered five-second cycles, with low opacity. Static display keeps three spaced rings. Geometry is cached; animation changes only scale/opacity. Visibility and combat cleanup rules are unchanged.

Self CTH Self Actions (released in 0.9.3): the former initiative-die icon is replaced by a person icon opening Self Actions. Re-roll Initiative retains existing speedware/homebrew/combat requirements. Extinguish appears only while burning; Eject Netrunner appears per incoming active intrusion and supports Shift-click. MA Recovery appears with any native Martial Art skill level 1+, is enabled while prone, and removes Prone without a roll. Existing native/status/QuickHack actions are reused and eligibility is checked again on click.

MA Recovery rule correction (released in 0.9.3): uses the highest trained native Martial Art skill for the Special Move Resolution against DV13. Total >13 gets up without spending an Action; total <=13 still gets up but costs the Get Up Action. Posts the native roll and explicit action-cost result, then removes Prone. Canceling leaves Prone intact; Shift-click skips the roll dialog. Action expenditure is reported, not automatically tracked.

GM right-click routing correction (released in 0.9.3): GM self CTH requires the right-clicked token to already be controlled. Right-clicking an unselected token preserves the selected attacker and opens standalone target actions, preventing native target-self controls from mixing into the menu. Players retain self CTH whenever right-clicking an owned token, even unselected.

Self/target HUD correction (released in 0.9.3): target menus no longer expose Turn Indicator settings or the target's Eject Netrunner action. Offensive QuickHacks require the selected attacker to be a Netrunner. Self flyouts share the target header treatment, reflect active/expanded state, and close the previous flyout when another opens.

With compatible NETTools active and the runner jacked into a combat run, each confirmed QuickHack or Passwall breach spends one NET Action, including failures. Canceling the dialog costs nothing. The target HUD disables these actions when the runner has none left. Outside a combat run, action tracking remains manual. QuickHack target Jack-In and Jack Out are unchanged.

Self-ICE (released in 0.9.3): installed, functional cyberware named Self-ICE supplies up to three Passwalls at DV6/8/10. Breach uses native Interface checks (Shift-click skips options), one NET Action per attempt. QuickHacks are blocked until all walls clear; failed rolls retain progress and do not add awareness/ejection. Progress is per combat connection and resets on reconnect. The target menu shows progress, Breach, and a GM cleared-wall override. Renamed Self-ICE is not automatically detected.

Self CTH cleanup (released in 0.9.3): removed the Toggle Alert HUD bell button and its click handler. Biomonitor visibility remains controlled through its existing settings.

Review corrections (released in 0.9.3): QuickHack/Jack-In/Breach rolls validate and deduct selected LUCK through the shared native-roll helper; cancelled or stale dialogs do not spend it. Breach validation captures original connection ID and cleared-wall count before rolling. Every ROLL-menu favorite has a compact remove control independent of the selected actor, including deleted, renamed or non-rollable abilities.

Self Actions placement (released in 0.9.4): Escape from a grab now appears in Self Actions. Other grapple actions remain in Close Combat; its self-HUD icon is omitted when empty. Escape retains its existing roll, Shift-click and permission behavior.

Self Actions visibility (released in 0.9.4): MA Recovery is shown only while prone with a trained Martial Art. Re-roll Initiative is shown only with the homebrew enabled, owned token, functional installed speedware, and an existing initiative in a started scene encounter.

Prone Self Actions fallback: prone characters with a native Martial Art skill level 1+ see MA Recovery; other prone characters see Get Up. Get Up removes Prone without a roll and posts a native chat report stating that the character uses their Action. Action expenditure remains manual. Neither option appears while standing.

Prone removal compatibility: Get Up and MA Recovery only call native status removal for Prone IDs registered in `CONFIG.statusEffects`, avoiding an invalid `prone` ID error when the module's catalog ID is installed.

GM Artifact Cleanup: the combat-end chat button opens both tabs scoped to the encounter's actors and tagged templates. Module Settings → Combat Tools → Diagnostics → Artifact Cleanup has an Effects tab grouped by character and a Scenes tab for Combat Tools attack and smoke templates, grouped by scene and including hidden and out-of-combat templates. Groups with multiple entries offer Select all for eligible rows. Selections from both tabs are submitted together. NETTools NetSpace scenes and their scene-only actors are excluded. The footer shows the live selection count, Deselect all, Refresh list, and Remove selected. Manual selections persist through refresh and changes to the permanent injury option. Ended-encounter templates and expired smoke are preselected. Combat Tools templates without a recorded encounter require manual selection unless their smoke has expired. Templates linked to a started encounter are blocked. Status cleanup preselects ended or expired effects and orphaned grapple markers. Permanent critical injuries require explicit inclusion. Injury cleanup removes source items and linked markers, and timed item effects are disabled while retaining their items. Dead, addictions, active grapples, and actors in any started encounter are protected. Equipment cleanup reconciles expired or ended disablement sources and derived penalties. Each apply rescans current state and reports partial failures. Live Foundry verification is pending.

Saved grapples belonging to ended encounters are offered as a single workflow cleanup for both participants, using the existing release routine to restore penalties and token scale. A started encounter for either participant blocks that cleanup. End notices wait for queued timed-effect, EMP and grapple cleanup; an encounter restarted before queued cleanup runs is skipped.

Prone movement: player token position/elevation updates are blocked while Prone, including Reset, regardless of the movement-counter setting or grid type. Active encounter counters show `0/0` and hide Reset/Run while Prone, preserving prior spent movement for standing up. AoE escape movement rejects Prone before charging movement. GM repositioning remains available for corrections and moving held tokens.

Self-action reporting (released in 0.9.4): successful Extinguish posts a concise actor-attributed chat message from Self Actions or Biomonitor controls, respecting the current chat roll mode. Repeated/no-op clicks and failed clears do not post a success report. Existing roll cards and grapple action reports remain the reports for those actions.
- Grapple release/choke/throw follow-up cards retain participant UUIDs in presentation-only `grappleParticipants` metadata, allowing Visual Tools to resolve defender portraits without reactivating grapple controls.

### Anyone Can Dodge Bullets qualifier
- Homebrew ranged evasion includes an unrestricted Anyone Can Dodge Bullets row using the existing Qualifies / One Free Evasion / Stacks controls.
- After free evasions, GMs can choose a cumulative -1 or -2 penalty per additional evasion that round. Ranged attacks and area attacks set to Follow Homebrew Evasion share the same count.
- Qualifies plus One Free Evasion grants anyone one free attempt per combat round regardless of REF, Co-Processor or Solo ability; non-stacking grants share an allowance. The configured additional-evasion rule applies afterward.
- Off by default, including existing saved configurations. RAW/disabled modes and other workflow restrictions remain unchanged.

Jack-In chat-render correction (released in 0.9.7): connection tracking uses the encounter's saved result ID instead of a redundant connectionRecorded message update. Connection/control refreshes do not insert cards whose native initial rendering is still pending. Existing legacy receipt flags remain respected. Delayed-insertion regression and QuickHack workflow/browser checks pass; live Foundry verification pending.

Combat Tools owns the active-grapple explanation as a separate bulleted section and updates it during native card rendering. Visual Tools only positions the existing section; its note observer and content adapter have been removed.

### Dice playback corrections (released in 0.9.7)
- Grab, Escape and Break Grapple save native Brawling main/critical dice and replay both opposed results together after the response is accepted. Waiting attacks stay withheld; card refreshes, Hold, Take Object, Choke, Throw and Release do not replay those rolls. Older cards without saved dice do not invent rolls.
- Dice playback follows the originating card's exact whisper/blind audience. GM replay preserves player self-roll recipients and each roller's Dice So Nice style. AoE Evasion/Concentration, QuickHack/Breach/ejection, attached resistance/damage and Slow use card visibility rather than the responding client's current core roll mode.
- Damage and Group Check commit retries retain the evaluated dice and original audience, then animate once after a successful commit without rolling or spending LUCK again.
- Jack-In WILL defense, hidden NPC QuickHack/Interface rolls and automatic/NPC QuickHack damage remain animation-free. Cancelled dialogs do not animate.
- Build, automated regressions and browser fixtures verify these paths; live Foundry multiplayer and DSN rendering remain pending.

Reverse Damage (released in 0.9.8): only GMs see and can use the native undo control in `.pneuma-damage-applied [data-action="reverseDamage"]`. Player owners are denied by the action handler and GM request processor. Saved reversal status remains visible to card viewers; once-per-application protection is retained.

Prone cleanup (released in 0.9.8): ending, resetting or deleting an encounter clears participant Prone, including native CPR and module statuses, regardless of when it was applied. Other active encounters retain their existing cleanup protection.

Hornet’s Pharmacy statuses (released in 0.9.9): Berserker, Prime Time, Sixgun and Timewarp appear under Drugs; Sedative and Veritas under Pharmaceuticals. Prime Time, Sixgun, Timewarp and Veritas reuse native CPR compendium effects. Berserker and Sedative are status markers because the native items provide no primary mechanical effect. No drug formulas or addiction mechanics are added.

Addiction cleanup protection (released in 0.9.9): automatic encounter end/reset/delete, stale-encounter reconciliation and expiry preserve addiction effects and markers, including native addiction-primary variants. Manual cleanup uses the same protection. Addiction treatment remains deliberate.

Drug menu completion (released in 0.9.9): Berserker, Prime Time, Sixgun and Timewarp now have separate native addiction controls, alongside the existing drug/addiction pairs. Every status subsection, including the general/custom grid, sorts by status name. Native nodes and click/right-click handlers are retained. Pharmaceuticals remain separate.

Berserker icon correction (released in 0.9.9): the primary status uses CPR’s white `status/beserker.svg` icon; its addiction uses the native red addiction icon.

Manual effect confirmation (released in 0.9.10): damage applies HP/armor only. Incendiary ammunition and added status effects remain on the originating card for Apply Effect or GM-only Unaffected. Resistance effects retain Resist before Apply Effect; resolved effects remove Apply/Unaffected and retain relevant condition actions. Ordinary statuses and instant effects share the saved-state handler.

Medical actions (released in 0.9.10): optional automatic Needs Stabilization after character/token HP loss, with no penalties and preserved after combat. The setting defaults off and only affects automatic marking. Medical appears only when its menu contains an action. Stabilize requires the status and uses wound-state First Aid/Paramedic DVs. Wake Using Action is grouped under Medical.

SpeedHeal (released in 0.9.10): consumes carried Medtech stock, heals BODY + WILL up to maximum HP, excludes mortally wounded patients and applies Speed Heal to block reuse until combat cleanup. No world-time cooldown.

Speedheal name recognition (unreleased): Drug items beginning with Speedheal followed by a separator also qualify, ignoring case and surrounding whitespace, including renamed split stacks without compendium metadata. Source identity recognition remains supported. Other item matching remains exact; the generic Pharma prefix does not qualify. Live Foundry verification remains pending.

QuickFix (released in 0.9.10): compact heading with separate First Aid/Paramedic choices and native DVs; zero skill ranks and full patient HP do not hide choices. Native Treatment type Quick Fix permanently removes the injury. Other fixes suppress penalties temporarily, restoring them at combat end or after 24 world hours outside combat.

Skill / STAT rolls (released in 0.9.10): one window with current-stat roll-under controls above a live case-insensitive skill filter. Native skill rolls, modifiers and favorites are retained.

Treatment reference (released in 0.9.10): medical-icon roll-menu entry, three-state stabilization table, horizontal Body/Head Crit dropdowns and grouped QuickFix/Treatment DV buttons. Unavailable actions are disabled; controls fit without horizontal scrolling. Patient dropdown lists visible player-owned scene tokens and allows typed names. Reference checks do not alter patient effects.

Treatment/Medical cards (released in 0.9.10): native top-level rollcard structure, styled DV Success/Fail and saved source/target identity in medicalParticipants flags. Typed patients carry names only. Visual Tools receives native markup and metadata; Treatment-specific rail recognition remains owned by Visual Tools.

Validation: production build, 528 automated checks passed (4 skipped), and Treatment/Medical browser fixtures. Live Foundry integration remains pending.

Medical access correction (unreleased): QuickFix actions are available to all characters with the native applicable skill, regardless of Medtech role. SpeedHeal remains Medtech-only. The Treatment roll-menu entry remains available to all players.

Code-sweep corrections (unreleased): ordinary added-status Apply/Unaffected requests now use the real dispatcher successfully. Module HP read/write operations share an actor queue across instant damage, fire, movement injury damage, grapple damage, medical healing, native damage capture/corrections and reversal. Queued damage marking records the accepted HP decrease before later healing.

Medical recovery (unreleased): QuickFix expiry retains its recovery record through restoration and continues other injuries after failure. Interrupted SpeedHeal resumes the original dose without duplicate stock consumption or healing. Medical checks GM/socket availability before resource spending, posts paid rolls before patient changes and retries retained results. A changed stabilization DV requires review instead of silently applying the previous check against a different DV.

AoE defense recovery (unreleased): persist defense before DSN animation; playback failure leaves the saved outcome intact. Interrupted commit can retry the same roll/nonce through Retry saved response, without rerolling or spending more LUCK. Duplicate acknowledgements accept only the original result. Restricted/blind audiences remain controlled by the originating card.

Correction validation: strict production build; 542 automated tests passed, four native geometry tests skipped; 36 browser fixtures passed with configured local dependencies. Thirteen new regression cases cover the audit defects and recovery behavior. Live Foundry/multiplayer verification remains pending.

## Standard damage/effect presentation

Attack-resolution target controls stay above damage. Damage application and target receipts follow the roll, then effect selection/resistance/application/results and condition actions. AoE groups application and effects into separate lower target sections. Standalone/manual damage uses the same Effects section. Effect-generated damage precedes effect result/actions. Quickhack summaries use a lower Effects section; native brain damage retains its existing separate message/audience. Direct HP workflows without dice retain their native summaries.

Attack ammunition pre-populates known damage-effect selections on commit, with display fallback for older cards. Incendiary selects existing On Fire (Mild); penetration remains required and AoE retains one target ignition path. The picker consolidates Ignite and EMP/Microwaver duplicates, preserves distinct fire severities and accepts legacy saved identifiers without losing Microwaver duration. Resistance, Sleep waking, temporary native injuries, smoke areas, permissions, undo and recovery remain owned by existing workflows.

## Combined damage box and area recipient rows

Compact effect labels are contained within their recipient row, including native chat without Visual Tools. This prevents hidden labels from creating outer-tab overflow that moves the chat input upward. Browser regression verifies labels scroll with the row and the composer remains at the bottom.

Effect-selection slots mount inside the damage-roll body, below dice/armor controls. `.pneuma-damage-effects-slot` holds single/manual selection; `.pneuma-aoe-effects-picker` holds shared area selection. Single-target attached results mount in `.pneuma-damage-effect-results`; its empty semantic Effects section is hidden.

AoE lower content uses one `.pneuma-aoe-resolution-target` per affected target: mini-portrait, name, `.pneuma-aoe-target-damage`, and `.pneuma-aoe-target-effects`. The first line holds the portrait, target name, damage application/receipt and damage GM override. Each effect occupies its own named row underneath with a matching colored left border, Resist when applicable, Apply/status and its own GM override. Resist is replaced by its result; completed actions use status icons. Apply Effect remains disabled until resistance/eligibility is satisfied. Effects added through damage record their target token and mount in the matching row. Effect-only attacks omit damage application and keep the same target row. GM visibility, native roll disclosures, receipts, undo and target notes remain. Legacy `.pneuma-aoe-damage-target` / `.pneuma-aoe-effect-target` nodes are merged at render time; current markup no longer emits those separate rows.

- Treatment: On Fire / Extinguish (Action) allows a conscious controlled character to extinguish themselves or another visible burning patient, including NPCs, without a medical skill roll. Uses the active GM request path; clears all native and legacy fire severities. Live verification pending.


Effect selection locks when the first target starts damage application; effect-only AoE locks on the first resistance/application/GM resolution. The GM request handlers enforce the same lock, including manual damage and legacy applied/review cards. Locked selections are plain `.pneuma-damage-status-locked` icons with no add/change buttons. Per-target resistance and Apply Effect remain actionable after selection locks.

Compact effects retain their native status glyph or specific effect glyph in `.pneuma-effect-apply`, labeled Apply; the pending-resistance button is disabled with an explanation. Completion replaces it with `.pneuma-effect-complete[data-effect-state]`, preserving the glyph and distinguishing applied, resisted and unaffected results. Applied effects show the glyph alone, without a checkmark; their title and accessible label retain the applied state. Resistance and unaffected indicators remain. Resistance stays in `.pneuma-effect-resistance`; application stays in `.pneuma-effect-application`. Each target uses `.pneuma-aoe-target-gm` on the damage line when damage overrides are available; empty GM groups occupy no space. Each effect retains its own `.pneuma-effect-gm-slot` and `.pneuma-effect-gm-controls` group with directly visible GM buttons. Existing GM buttons are moved intact, retaining permissions and handlers. No magic-wand substitution or Extinguish control is emitted on attack/effect cards; Treatment and self actions retain extinguishing. Legacy Extinguish buttons are removed during binding. Wake remains available on standalone Sleep cards.
## Grenade marker cleanup (unreleased, 2026-10-04)

GMs can use **Token Controls → Hide grenade footprints** when a grenade blast or aim marker is visible on the viewed scene. One click hides the scene’s grenade markers. Each surviving grenade chat card can restore its own markers with **Show attack area**. Active smoke keeps its own visibility and timer.

Ending, resetting, or deleting an encounter removes its area attack templates, including hidden shotgun, flamethrower, suppressive-fire, blast, and original-target markers. The active GM uses the encounter reference stored on new templates, the original grenade marker flag, or the surviving source card for older templates. Smoke follows its own duration. Cleanup preserves native templates, out-of-combat markers, and markers from other encounters. Cleanup waits for queued area-template work. Live Foundry verification is pending.

Target effect rows (unreleased, 2026-10-04) supersede the previous all-controls-on-one-line layout. The existing .pneuma-aoe-resolution-target groups a damage line and a full-width .pneuma-aoe-target-effects stack. Each .pneuma-aoe-inline-effect shows its name and effect-colored border; Resist is omitted for skill-less effects. Native roll disclosures, per-effect data-instant-scope, permissions, lock rules, receipt notes and undo remain. Completed effects retain named status rows. Single/manual attached effects group by actor or target token in .pneuma-attached-target, with one recipient heading and separate rows. No selectors or native dice nodes are removed. Extinguish remains in Treatment/self actions. Build and browser verification recorded separately; live Foundry verification pending.

Direct GM actions and effect icon contrast (2026-10-04, unreleased): damage/response and effect overrides appear directly on their own rows, without a disclosure or submenu. Existing GM buttons retain scopes, permissions, tooltips and handlers; saved Combat Tools and Visual Tools menu wrappers are flattened at render time. The .pneuma-effect-gm-controls selector now identifies a span rather than details. Effect glyphs and selected/locked status images use --pneuma-effect-icon-filter (dark by default); Visual Tools supplies dark glyphs for Minimal and a contrasting cyan tint for Hub. Font symbols use --pneuma-effect-symbol-color. No original icon assets or native actor status catalogs change. Live Foundry verification pending.

Resistance expansion (2026-10-04, unreleased): .pneuma-aoe-inline-effect keeps the resistance total in its action column. Opening the native .pneuma-effect-resistance details places .pneuma-inline-roll-details across the full effect grid beneath that row (beneath the effect line when it also has generated damage). The saved native skill/calculation/modifier text stays intact; images, large total panels and decorative frames are suppressed only inside resistance breakdowns. Visual Tools excludes these summaries from hover-popover conversion, preserving native expansion and collapse. Other roll cards/disclosures and all combat state/permissions remain unchanged. Example selector: .pneuma-aoe-inline-effect > .pneuma-inline-roll-details (the region is now a full-width sibling; see the styling contract). Builds and browser checks pass for both skins at 260/300/400 px, including independent target expansion, collapse, native text visibility and sidebar scrolling; live Foundry verification pending.

Applied-damage expansion and completed-row cleanup (unreleased, 2026-10-04): clicking `.pneuma-applied-number` keeps CPR's native `toggleVisibility` action and uniquely scoped breakdown. In AoE, `.pneuma-aoe-target-damage`, its application container and each receipt share the target columns through `subgrid`, keeping receipt ancestry and an independently growing disclosure area; `.pneuma-applied-details` spans every column below the portrait/name/total line, before effects. Native Undo stays beside the total inside its receipt, retaining reversal identity and permissions. Cover Up/injury notes remain with their recipient. Example selector: `.pneuma-aoe-target-damage .pneuma-applied-details`. Visual Tools excludes applied totals and compact effect rolls from hover conversion. Effect rows use content-sized resistance/application/GM columns; absent controls collapse; completed resistance totals include a small Resist label. Effect-generated damage now follows its named compact effect as an Effect damage line, with click-to-expand text beneath that line. Standalone instant-card ordering remains unchanged. Target separators distinguish recipients. No effect mechanics or participant-rail dimensions change; live Foundry verification remains pending.
Validation: builds and browser checks cover full-width independent receipt expansion/collapse, stable portrait/name lines, effect ordering and status alignment at 260/300/400 px in both skins, direct Undo, and sidebar scrolling. Live Foundry verification remains pending.

Right-aligned resolution actions (unreleased, 2026-10-04): `.pneuma-aoe-resolution-target` and `.pneuma-aoe-inline-effect` use content-sized action columns. `.pneuma-effect-gm-slot:not(:has(button))` and empty `.pneuma-aoe-target-gm` groups are hidden without reserved tracks. Visible GM buttons are right-most; when absent, Apply or completion/progress icons reach the right edge. Empty resistance groups also collapse. Effect-generated damage totals have no GM-column inset. Existing receipt/inline-roll classes, full-width expansion, permissions, saved-state selectors and native handlers remain intact. Example selector: `.pneuma-aoe-inline-effect:has(> .pneuma-effect-gm-slot button)`. This supersedes the reserved columns in the earlier layout. Browser checks cover pending/completed states, native plus both skins at 260/300/400 px, GM removal for players, retained handlers and sidebar scrolling. Live Foundry verification pending.

Effect selection glyph correction (unreleased, 2026-10-04): `.pneuma-damage-status-slot img` has a transparent background, no border and no shadow, so `--pneuma-effect-icon-filter` tints only the glyph. The selection button uses the ordinary themed chat-button surface/color/border instead of the dark icon-well tokens. This prevents the nested image well from becoming a solid black rectangle in Minimal/native cards; Hub retains its contrasting glyph tint. Existing native status assets, selection handlers, lock state and slot footprint remain. Picker-dialog wells remain native. Example selector: `.pneuma-combat-message .pneuma-damage-status-slot img`. Browser checks cover native, Minimal and Hub with a loaded transparent SVG; live Foundry verification pending.

Card-code cleanup (2026-10-04, unreleased): one shared normal/manual/AoE effect selector and one instant-effect renderer, including inert pending incendiary rows. Repeated render replaces selector slots and prior action listeners rather than accumulating them. Consolidated card CSS retains right-most GM actions, full-width disclosures and glyph-only applied states without off-screen labels. Combat mechanics and native receipt/undo identity remain unchanged. See docs/audits/2026-10-04-card-cleanup.md for scope and validation; live Foundry verification pending.


## Remaining audit follow-ups 5–17 (unreleased, 2026-10-04)

Implemented targeted/coalesced suppression, QuickFix, movement and next-turn-marker refreshes; eligible-card-only button observers with changed-subtree processing; zero result scanning while result delay is disabled; one Medical-entry calculation per HUD render and one actor lookup per effect-binding pass. Explicit action/state attributes replace English-label-based button styling.

Consolidated repeated component CSS and button sizing overrides. Decorated picker slots now fit their 24px tracks. Compact resistance/effect-damage disclosures use full-width sibling text regions with native summary toggles and accessible state; native applied-damage receipts use shared subgrid columns without flattening their ancestry. Saved calculations, native Undo and permission/selection-lock behavior remain. The changed compact disclosure ancestry is documented in docs/chat-card-styling.md.

Regression coverage includes decorated normal/manual/AoE pickers, GM/player effect states at 260/300/400px, independent text expansions, bounded lookups, targeted mutation observers and refresh counts. Build and automated fixture evidence are recorded in docs/audits/2026-10-04-followups.md; live Foundry/multiplayer verification remains pending.

Compact effect-result refinement (2026-10-04, local/unreleased): poison/biotoxin target rows show effect name, Resist result, Damage result and application/status on the same line, with any GM control right-most. This supersedes the separate generated-damage line in attached/AoE effects. Clicking either total opens its saved text calculation at full width below the row; both expansions can remain open without overlap. Native summary toggles, permissions, application mechanics and standalone instant-card ordering remain unchanged. Build, targeted effect tests and browser checks at 260/300/400px cover the new alignment and expansions; live Foundry verification pending.

Attached-effect heading wording (2026-10-04, local/unreleased): normal/manual damage cards show only the actor name for each recipient beneath the Effects section, removing the repeated “— Effects” suffix.

Attached EMP wording (2026-10-04, local/unreleased): removed the redundant “EMP — actor” heading from embedded EMP chooser/results. Disabled-item summaries and chooser controls remain; standalone EMP cards retain their heading.

Damage-application wording (2026-10-04, local/unreleased): renamed “token” to “Selected Token” on the shared normal/manual damage action.

On Fire combat cleanup (2026-10-04, local/unreleased): all three native severities and legacy fire clear at participant combat end/reset/deletion, including manually applied statuses without metadata. Actor effects are removed; item effects are disabled while inventory remains. Native timers and other started encounters remain protected. Build and regression coverage includes reset/delete hooks and no extra fire damage at cleanup; live Foundry verification pending.

Compact effect roll artwork preservation (2026-10-04, unreleased): Before flattening a compact disclosure to calculation text, preserve its original evaluated rendered HTML in data-pneuma-roll-html on the details region. Visual Tools uses this DOM attribute to render actual dice in hovers. Native click disclosures and saved totals remain unchanged; no rolls are evaluated again. Build, TypeScript, native control and cross-module browser checks pass; live Foundry verification pending.

Settings and outside-encounter combat bar (2026-10-05, local/unreleased): Internal frame consequences uses the Pneuma Homebrew badge. Turn Indicator's master switch precedes Configure. Disabled Turn Indicator, QuickHack and Combat Bar sections grey out dependent rows and prevent interaction while retaining saved/draft values; Combat Bar configuration follows its master too. Outside encounters, players see their assigned character and GMs see online players' assigned characters. Duplicate assignments appear once and characters need no scene token; the existing minimize control remains. No new setting. Encounter rows retain native tracker behavior. Automated checks are separate from live Foundry verification.

Hover DV encounter option (released in 0.9.12, 2026-10-06): adds "Only show Hover DVs during active encounter" under Token HUD & Targeting. Client preference defaults on. When enabled, hover DVs require an active, started encounter on the current scene; encounter creation/start/end/reset/deletion refreshes the hovered panel. No participant requirement is added.

Molotov correction (released in 0.9.12, 2026-10-07): native Molotov Cocktail weapons (CPR v0.92.4 source identity, with name fallback) route through the incendiary grenade area workflow with a 5d6 damage snapshot. Existing blast placement, scatter, target evasion, armor penetration and per-target fire application are reused. Ordinary grenades retain 6d6. Molotovs retain native thrown-weapon inventory behavior rather than magazine discharge. Build/regression validation is separate from live Foundry verification.

Duplicate CTH weapon labels (released in 0.9.12, 2026-10-07): duplicate ranged weapon names show their native loaded ammunition type. Matching types also show current magazine rounds/capacity; missing loaded ammunition shows Unloaded. Unique names retain the compact name-only presentation. Native reload/load and inventory updates refresh the details without changing item identity or attack handlers.

Combat-end public summary (released in 0.9.12, 2026-10-07): the combat-end review is public and includes the round reached, unique player/NPC character counts, new player critical injury items recorded during the encounter, defeated/dead participants, observed cleared effects and effects remaining. Critical records and initial injury identities live on the Combat document; existing injuries are excluded, duplicate creation notifications are deduplicated, and injuries no longer present are labeled. Mid-encounter adoption is marked partial. Round capture happens before reset/delete and cleanup effect comparison uses the pre-cleanup snapshot. The cleanup button is removed for non-GMs during rendering; cleanup mutations remain GM-only. No damage/medical totals are added. Live Foundry/multiplayer verification remains pending.

Package documentation exclusion (released in 0.9.12, 2026-10-07): build output excludes the repository docs directory, including handbooks, history, audits and screenshots. Documentation remains in the repository. Runtime assets and existing root package files remain included.

Medical skill menu labels (released in 0.9.12, 2026-10-07): Stabilize lists First Aid and Paramedic separately when the healer has their native skill items. QuickFix retains each injury-specific eligible skill choice. Labels show DV followed by the healer skill + native STAT base, using (1st Aid 12) / (Para 10). Zero skill ranks remain eligible. Clicking a row rolls its selected skill directly with native roll options. Medical labels wrap to keep the base visible.

Medical choice submenus (released in 0.9.12, 2026-10-07): supersedes the expanded Stabilize/QuickFix list. When both skills are eligible, native click-to-expand details group Stabilize by DV and QuickFix by injury. Child rows show First Aid or Paramedic, applicable DV and skill + STAT base. Single-skill actions remain direct buttons with their base. Existing action/item/skill attributes and native rolling behavior remain.

Chat roll-menu attention cue (released in 0.9.12, 2026-10-07): the native manual-roll dice icon has a small, theme-colored sparkle above it roughly every 18 seconds. It has no pointer interaction, stops while the menu is open and is disabled for reduced-motion preferences. No timers or extra controls are added.

Roll-button sparkle visibility correction (released in 0.9.13, 2026-10-07): the native chat manual-roll icon now owns a decorative gold span rather than a gray pseudo-element. The first pulse begins within two seconds and repeats every 12 seconds. Reduced-motion and open-menu suppression remain. This supersedes the released 18-second cue with its delayed first pulse.

Roll-button sparkle burst (released in 0.9.13, 2026-10-07): supersedes the single sparkle with five small gold sparkles distributed around the chat Roll icon. Each burst lasts three seconds, with cycles starting every 15 seconds (12 seconds quiet). Open-menu and reduced-motion suppression remain; decorative particles do not intercept clicks.

Smart Ammunition (Foundry v13): eligible misses offer one second chance on the exchange card. Standard Smart Ammunition requires an operational installed Targeting Scope and permits a fresh evasion. Improved Smart Ammunition requires a designated Smart Weapon and reuses the original DV and penalties, ignoring visual obscuration. Mark a weapon or ammunition item in its settings. Exchange cards mark the second chance as revealed when its dice finish so Visual Tools can time its playback independently of the first roll. Area shots offer their second chance before scatter or shell resolution. The optional Simplified Smart Ammunition world setting rerolls standard ammunition with the original modifiers after any missed attack. No second discharge occurs.

Roll-menu sparkle setting (2026-10-13, local/unreleased): the client setting "Show roll menu sparkles" defaults to enabled. Disabling it removes the decorative APNG immediately; enabling it restores the five-star animation without reloading. Live Foundry verification remains pending.

Manual damage half-armor option (2026-10-07, local/unreleased): Damage in the chat Roll menu includes Halves Armor SP (round up), off by default. It uses native 50-percent armor ignore and saves that selection on the damage card; existing application/undo and armor toggles remain. The option is disabled when Interact with armor is off.

Focused combat-end snapshot and Discord export (2026-10-07, local/unreleased): replaces the broad remaining-effects list with player HP/wound state, recognized condition IDs and current native critical injury items for all participants. Routine cyberware/equipment bonuses are excluded. Orphan injury markers are explicitly labeled; QuickFix suppression is identified. Report includes encounter/scene, round reached, final unique-actor counts, defeated markers, existing limited player injury additions and observed relevant cleanup. Saved serializable report data powers Copy Discord Markdown for all viewers, with a manual-copy fallback and escaped names/neutralized mentions. NPC HP is omitted. QuickFix restoration is awaited before capture. No damage totals, attack counts, kills or medical history are inferred.

Discord copy button theming (2026-10-07, local/unreleased): [data-copy-combat-summary] joins the shared chat-control selector and uses the copy glyph. It receives the existing pneuma-chat-button theme classes and public/player role metadata; cleanup remains GM-only.

Compact chat versus detailed Discord snapshot (2026-10-07, local/unreleased): chat shows encounter/round/counts, brief player HP/injury totals, urgent stabilization needs and outcome totals. Detailed condition/injury names, recorded additions, cleared-condition names, scene and UTC timestamp remain in the saved Discord Markdown export. No underlying report data or copy/cleanup permissions change.

Visual Tools Poison-state integration (2026-10-08, unreleased): expose read-only hasMonitorExposure(uuid, kind) through the existing module API so Visual Tools can hydrate an already-active Biomonitor poison exposure without requiring a new hit event. Existing Biomonitor timing and clearing are unchanged. TypeScript compilation, restored dist validation and Biomonitor regression passed. Clean build cleanup was blocked by EPERM on dist/lang; artifacts were restored by copying source assets and compiling without removing that directory. Live Foundry verification pending.

Blue Glass sync correction (2026-10-08, unreleased): Blue Glass primary and addiction statuses now bind to their native drug effects independently. Resolve the installed core_drugs compendium item by name rather than an invented document ID. Sheet primary activation creates/removes its status marker; token status toggles enable/disable the native primary while retaining stock. Addiction uses a separate binding. TypeScript compilation and all 22 status-sync tests passed, including two-way primary/addiction sync and compendium-name import. Native installed-system/live Foundry behavior remains pending.

Combat-scoped visual exposure persistence (2026-10-08, unreleased): poison/biotoxin reports store visualExposures entries on the originating Combat, never the actor. Entries identify the affected actor and next-turn expiry with encounter epoch; hasReportedExposure reads saved state after refresh and rejects next-turn, ended/reset combat entries. One elected active GM saves reports, including socket-forwarded player events. Exposure callers await reporting; presentation-save/encounter-lookup failure is logged without failing completed damage mechanics. No native poison status added. TypeScript compilation and refresh/next-turn/combat-end/GM-forwarding regression passed; live Foundry pending.

Token Neural Intrusion query (2026-10-08, unreleased): expose hasNeuralIntrusion(actor) alongside the focused-character screen query. Uses existing forceOutEntries detected/alerted incoming-connection state, allowing Visual Tools to render masked glitches on affected tokens without relying on selection. No new connection mechanics. TypeScript compilation passed; live Foundry integration pending.

Read-only EMP visual query (2026-10-08, unreleased): registerEmp exposes hasActorEMP(actor), derived from actual empCombats references and unexpired timed disable records with source emp. Visual Tools can restore applied EMP visuals after refresh and use the same expiry as mechanical disablement. Pending/resisted requests and other disablement sources do not qualify. TypeScript compilation and applied-state/refresh/expiry/source-isolation tests passed; live Foundry pending.

Flashbang visual source (2026-10-08, unreleased): after successful flashbang application, save a visual marker on the active Combat using native 60-second effectDuration and encounter epoch. Expose getFlashbangState(actor) for Visual Tools; no ordinary injury or Tear Gas triggers it. Expired/ended/reset encounter records are ignored. TypeScript compilation and source-isolation/refresh/native-expiry test passed. Noncombat visual reporting remains unconnected; live Foundry pending.

Tear Gas visual source and noncombat live routing (2026-10-08, unreleased): extend combat flashbang visual records with an explicit source kind and expose getTearGasState(actor). Successful Tear Gas application records the existing one-minute native duration separately, so it cannot activate the white Flashbang flash. Noncombat Flashbang/Tear Gas reports broadcast session-local visual events over the module socket, expiring after 60 game seconds; no actor flag or invented condition added. Combat records remain refresh-safe; noncombat events are not persisted. TypeScript compilation and source-isolation/noncombat-expiry plus existing EMP/exposure regressions passed; live Foundry pending.

- Combat error report fixes (local/unreleased): suppressive-fire area targets may respond without tracker membership; outside-tracker suppression has no next-turn automatic expiry and requires manual clearance. Encounter summary retains removed participants and defeat markers in persistent combat flags; existing equipment-effect filtering and compact chat remain in place.

Drug/addiction grouping (2026-10-09, local/unreleased): the token status palette separates nine primary drug statuses under Drugs and nine addiction statuses under Addiction. Existing IDs, native effect bindings, alphabetical sorting, collapsed groups and native click/right-click handlers are retained. Hornet's Pharmacy entries were already present. Emerald City, Mortalis and Red Lace remain excluded by request; Piranha Smash uses the existing Smash status and does not gain a duplicate status. Addiction-check DVs are not changed.

General status group (2026-10-09, local/unreleased): normal and custom token statuses appear in a General disclosure section above the specialized groups. General starts expanded on each new HUD render and can be collapsed by clicking its heading. Other sections retain their collapsed defaults. Native status controls and alphabetical order are preserved.

Release status (2026-10-09): the changes recorded above since v0.9.13 are included in v0.9.14. Validation: 597 automated tests passed; four optional native geometry checks skipped; status HUD, combat-summary and manual-roll/Treatment browser fixtures passed. Live Foundry/multiplayer verification remains pending.

All-area noncombat targets (2026-10-09, local/unreleased): all area attacks accept affected scene tokens outside the encounter tracker. AoE target damage, attached effects, special-grenade resistance/application and GM recipient controls retain the originating encounter without requiring target membership. Optional evasion MOVE spending/borrowing applies only to tracked combatants; outside-tracker evaders can relocate without turn bookkeeping. Attacker membership, actor permissions, scene checks and ended/reset encounter validation remain. Timed effects follow the originating encounter clock; outside-tracker On Fire damage and suppression next-turn timing require manual handling.

AoE damage cancellation (2026-10-09, local/unreleased): explicitly delete the saved shared damage reservation on cancellation or GM reset. Foundry nested flag merging otherwise retained the old reservation after the visible button reset. Cancel/retry and GM-reset regressions use merge-preserving flag updates.

Autofire outcome multiplier (local/unreleased): resolved Hit/Miss bars include Autofire ×N, calculated from attack versus DV or Evasion and capped by the native weapon damage-roll maximum. Misses display ×0. The attack stores the native maximum; older cards without it omit the hit multiplier. Damage-dialog overrides remain separate.

Damage-roll click behavior (local/unreleased): ordinary damage-button clicks immediately roll using the native dialog bypass; Shift-click opens native modifiers. Applies to single-target and shared AoE damage buttons, with matching tooltips. Attack, defense and damage-application button modifiers are unchanged.

Release status (2026-10-09): all-area noncombat targets, AoE cancellation/retry, autofire result multiplier and immediate damage-roll clicks are included in v0.9.15. Live Foundry verification remains pending.

Blue Glass native-source correction (2026-10-09, local/unreleased): CPR v0.92.4 core Blue Glass (UrKzMiFp4xFOLNIC) has effects: [], usage: toggled and consumed: None. Remove the invalid primary/addiction native-effect bindings that caused Native Blue Glass effect is unavailable. Both existing IDs remain manually managed markers, preserving inventory and independent addiction state. Supersedes the earlier claimed Blue Glass native-effect synchronization; no drug effects or mechanics are invented.

Roll-menu dialog polish (2026-10-09, local/unreleased): Crew Tools-inspired compact panels, restrained native-theme accents, consistent fields/focus/buttons, selected-option highlights, clearer skill/role tables and Treatment sections. Styling is scoped to pneuma-roll-dialog and retains native Dialog structures, controls, dimensions and action handlers. No Crew Tools dependency or copied font assets. Browser verification is separate from live Foundry acceptance.

Skill-list header contrast (2026-10-09, unreleased): manual skill/role roll table headers explicitly use the dialog ink color, inherited font and no decorative text shadow. Increase header font to 12px for readable Favorite/Skill/Level/Mod/Base/Actions labels in light/dark dialogs. TypeScript compilation and dist validation passed via asset-copy build recovery after clean-build EPERM on dist/lang. Live visual confirmation pending.

Native skill-header styling and base-roll layout (2026-10-09, unreleased): remove forced header ink, font and shadow overrides; skill/role table headers use native text-normal/text-bold classes and the system's paired cpr-background-header/cpr-text-header palette. Active Cyberpunk theme supplies header colors and typography. Base Cyberpunk roll places Description and a compact 90px Modifier field in one grid row. Native roll calculations unchanged. TypeScript compilation passed; live UI confirmation pending.

All roll-dialog native theme correction (2026-10-09, unreleased): eliminate Foundry generic highlight/orange accent from the shared roll-dialog palette. Header lines, field/focus borders, hover/selection and active favorites use native Cyberpunk dialog/border/list variables. Remove custom default-button/background styling; every rendered module roll dialog (including Treatment) receives native dialog-sheet/cpr-dialog-button classes. Keep compact layout and Description/Modifier pairing. TypeScript compilation passed; live theme-switch verification pending.

Roll-dialog contrast/Treatment cleanup (2026-10-09, unreleased): restore modest neutral panel contrast derived from native window/text palette, with neutral gray section/field borders and darker Treatment group panels. Keep native theme accents for focus/primary actions. Critical-treatment controls use uniform 32px single-line buttons, 12px labels, centered content and bottom-aligned groups; critical selector uses matching 32px height. Native theme header pair covers stabilization table. No treatment mechanics changed. CSS asset copied to local dist and whitespace check passed; live visual review pending.

Defeated/dead summary identity correction (2026-10-09, local/unreleased): merges stored roster, current tracker defeat state and native Dead effects by actor UUID, matching the summary's unique-actor participant counts. Names are display-only: token/actor name differences no longer add phantom casualties, and separate actors with identical names remain separate. Current tracker flags supersede stale saved flags; removed defeated participants remain represented.

Native LUCK bonus behavior (2026-10-09, local/unreleased): selected roll bonuses may exceed current LUCK, matching CPR. The full selected bonus remains on the roll, while spending deducts only the available pool and floors it at zero. Shared queued spending remains; mandatory homebrew Evasion fees still require enough LUCK, and invalid negative/fractional values remain rejected. Applies consistently to attack, area, Evasion bonus, QuickHack, Medical, Treatment and other module roll paths using the shared helper.

Status list correction (2026-10-09, local/unreleased): removes Asphyxiating and Iron Grip from the Combat Tools status catalog and removes the dedicated Asphyxiating HUD recognition. Existing actor effects are not automatically deleted. Historical audit documents remain as history.

EMP workflow token marker (2026-10-10, local/unreleased): actual EMP and Microwaver item disablements synchronize a native EMP status icon on the affected actor/token. Pending selections and hardened-only unaffected results do not mark EMP. The managed icon persists while any matching cause remains and clears on expiry/end/restoration, including stale-state reconciliation. Other QuickHack disablements do not count; manually applied EMP markers are preserved. No additional penalties are introduced.

Grenade visual footprint bridge (2026-10-10, unreleased): exposes read-only getAreaEffectCells(messageId) for visible, revealed AoE messages on the active scene. Reuses the existing native highlighted cells and wall clipping for Visual Tools bursts; no gameplay state is changed. Requires the matching local Visual Tools build; live Foundry verification pending.

Persistent visual-area hiding (2026-10-10, unreleased): hideAreaEffect API delegates to the existing primary-GM show/hide workflow, persisting attack-area marker visibility after Visual Tools playback. GM Show attack area remains available.

AoE visual ownership (2026-10-10, unreleased): removed the animation-driven hideAreaEffect API. Combat Tools retains its existing resolution-based marker visibility; Visual Tools only suppresses markers locally while presenting the unresolved area's visual effect.

### Vehicle seat movement accounting fix

- Seat placement updates do not spend walking MOVE or optional AoE movement. They preserve existing expenditure and rebase the reset origin; seated characters cannot reset out of a vehicle.
- Seat positions persist as integer pixels, compare against committed source coordinates, and do not recursively synchronize from internal seat writes. Rendering retains the precise seat position. Live combat verification remains pending.

- Passenger MOVE exclusion now checks persistent and incoming SceneTools seat assignments in addition to update options. Native drag previews also retain the passenger walking expenditure. This covers updates without custom seat options; live verification remains pending.

- CTH exposes a post-render integration hook for vehicle controls. SceneTools also supports the standard Foundry Token HUD independently of CombatTools.

- Scene attack API v2 returns a created chat-card ID or cancellation and accepts attack, aimed, autofire and suppressive modes through existing workflows. Post-roll errors propagate for GM review. SceneTools hazard actors share one native weapon attack per active combat round across API, HUD and native sheet attacks. Scene effect cards group confirmed targets, roll a shared amount, apply provider-owned effects once and display condition-instance results. See docs/scene-attack-api.md and docs/scene-effects-api.md. Automated verification only; live Foundry/multiplayer checks remain pending.

- A spent hazard weapon allowance reports the typed HAZARD_ATTACK_SPENT condition. SceneTools can skip that weapon effect without treating it as an uncertain failure; ordinary failures still require review.

- Hazard avoidance uses CombatTools sceneEffects API v2 with per-target skill/DV checks. Target owners (or the GM) roll through CPR native skill dialogs and Luck handling; totals above DV skip the effect automatically, while failed checks permit GM application. GM-only resistance pass/fail controls are removed. Weapon defenses and GM-confirmed condition spawning remain separate. Automated checks only; live multiplayer validation pending.

- CombatTools sceneEffects API v3 exposes `getAvoidanceResult({cardId, provider, source, index, target})`. SceneTools uses this supported query rather than reading CombatTools chat flags. Avoidance requires the v3 query capability; no fallback to internal storage.

- GM Group Skill Check hotkey (0.9.18): Alt+Shift+Z opens the existing group-check dialog. Registered as a GM-only, non-repeating, editable Foundry keybinding under CombatTools; configurable in Configure Controls.

CTH weapon hover text (0.9.20): weapon-name buttons omit the Attack: prefix. Loadable weapons append Right click to reload; the existing reload/change-ammo controls are unchanged.

CTH Ranged heading ammo preview (0.9.20): hovering the Ranged heading temporarily replaces fire-mode/reload controls with loaded ammo type (current / capacity) for magazine-fed weapons. Leaving restores existing controls and their enabled/disabled states. Counts refresh from native magazine data on hover and inventory refresh. Other categories and weapons without magazines are unchanged.

Chat rendering race guard (0.9.20): overlapping native ChatLog updates wait for the same message's initial insertion, preventing duplicate DOM cards while getHTML is delayed. Replacements are serialized per message and per sidebar/popout instance; failed renders release pending state. This does not create or delete ChatMessage documents. Reproduced in a Foundry v12 behavior fixture; live multiplayer verification pending.

Chat race follow-up audit: tests execute cached Foundry v12 postOne/updateMessage methods with deferred rendering. Unguarded x2 plus later single attacks each duplicate while the render queue is blocked; after it drains, a fresh single does not inherit duplicate state. The local guard keeps one card per message in sidebar/popout with 0, 0.5 and 5 second result delays, updates before insertion and repeated resolution/damage updates. x2 second-shot cancellation/failure releases its attack lock. Live player-session confirmation remains pending.

- Hazard effect cards (local/unreleased): shared Combat Tools button styling now includes hazard approvals and effect actions. New direct-damage effects require sceneEffects API v4 and reuse native CPR damage rolls, Combat Tools recorded-target application/Shift-click options, and embedded native damage receipts/Undo. GM approval, per-target avoidance, shared rolls, stale-source validation and effect cleanup remain enforced. Generic MOVE/status effects keep their provider workflow. Live Foundry verification pending.


Hazard damage exposes the same Add effects slots as ordinary damage. Per-target selections use the existing native damage pipeline: damage applies first, then selected effects create the standard CT resistance/application cards. Selection locks once resolution starts. Hazard effect cards use the common resolution-card root and effect label as their heading.


Hazard activation links to attack/effect chat messages now use the shared themed chat-button styling. Native UUID navigation and unrelated document links are preserved.

- Automatic Needs Stabilization now requires HP loss by an Actor/token participating in an active, started combat. Prep edits, inactive/unstarted encounters, and unrelated Actors do not mark; queued applications recheck combat eligibility. The setting remains optional and off by default; existing conditions and medical actions are unchanged.

## Refresh performance

- Hover EKG animation frames reuse eligibility; actor, item, selection, user, token, and setting changes still refresh it.
- Biomonitor position/movement-accounting updates reuse medical-condition and disabled-cyberware data; other existing refresh triggers invalidate that cache. Movement rows remain live.
- Combat-bar position/movement-accounting updates skip portrait preparation; visibility changes still refresh the bar.
- Smoke expiry ignores combat updates without round or turn changes. Native template scanning remains authoritative, including manually added smoke.

Validated with local compilation and automated regression fixtures; live Foundry performance is not established by those checks.

Movement injury cards are indexed by actor, encounter, turn, and epoch, with chat-document invalidation. Grapple HUD data is reused across movement-only updates; actor grapple lookup reads each encounter once. Turn markers skip profile reconstruction for unchanged animation frames and position-only writes.

QuickHack HUD wording: "Quickhacking only works with an active combat". Connection requirements and behavior are unchanged.

- Missing-GM workflow failures show "This function does not work without an active GM logged in."; the HUD attack handler preserves this notification instead of replacing it with the generic attack error. Local change; live multiplayer verification pending.

- Combat Boomerang throws always halve armor SP and clear only their Used marker when the combat round advances. No Targeting Scope check; no double-attack shortcut. Recognizes Ranger Combat Boomerang / Combat Boomerang (also Boomarang spelling). Uses native thrown rolls and the existing marker API. Automated verification only; live multiplayer verification pending.

- Utility Tomahawk and Mono-Star thrown attacks and damage rolls retain half-armor SP through the native ignoreArmorPercent field. Ordinary thrown weapons still use full SP. These weapons do not receive the Combat Boomerang round-return behavior. Build/automated checks only; live verification pending.
# Attack error notifications (local/unreleased)

Attack HUD failures display the specific error message instead of replacing it with a generic console instruction. Missing combat participants are described as tokens missing from the current combat, with instructions to ask the GM to add them to the Combat Tracker and retry. Encounter membership requirements are unchanged.

NET-controlled weapon attacks use the controlling runner's combatant entry. Evasion and damage stay tied to the same encounter while the linked weapon token supplies position and equipment.

### Bottom-Docked Combat Bar (local/unreleased)

Combat Bar portraits align artwork to the top center of each square, keeping the top of tall images visible in every dock position.

Hovering a combatant portrait as GM shows its status effects in a vertical list, with each effect’s icon and localized name on the same row.

The GM’s round-counter menu includes End Combat for the encounter shown on the bar. It opens Foundry’s native end-encounter confirmation.

The **Top center** position displays a horizontal combat bar centered in the available space beside the Crew HUD and sidebar. The movement buttons and the minimize/configure group align to the top edge. End Turn and portrait flyouts open below the bar.

Fifth position: Players icon popup, movement and gear controls, participants, turn controls, then the native macro bar. Omits minimize; portrait sizing also scales Players and macro slots. Native player-list and hotbar nodes retain their listeners and are restored on mode exit, disable, or canvas teardown. Native rerenders are reattached. Overflow lists scroll horizontally. Live Foundry/theme/multiplayer verification remains pending.

Validation: strict build, 20 Combat Bar unit tests, and Combat Bar/settings browser fixtures passed. Browser coverage includes all six sizes, section order, popup dismissal, native-node retention/rerenders and restoration.

Bottom-Docked Players popup: every opening resets the native list to show all users, including offline users, and expands the list.

Bottom-Docked offers a client-only **Use full screen width** option (off by default), visible only for that position. It extends the dock beneath the native sidebar and reserves the measured dock height above it for all sidebar tabs, including chat. Resizing portraits updates that space; disabling the option, switching positions, or removing the bar restores native sidebar sizing. Live Foundry/theme verification remains pending.

Bottom-Docked spacing: turn controls immediately follow the final combatant; spare width falls after the turn controls, keeping the native macro bar right-aligned whether expanded or collapsed.

Correction: opening docked Players sets the module's persisted `playersMode` to `all` before rendering. Setting only native `_showOffline` was overridden by the three-state Players integration. Regression coverage now loads that integration and checks actual rows, All label, and removal of minimized state.

Bottom-Docked checkbox **Resize Macro Bar to match Combat Bar** is client-only and on by default. Turning it off retains native macro slot sizing while Players and combat portraits continue to use Combat Bar size.

Combat Bar position settings place radios below the position label, with Bottom-Docked options in a right-hand column. That column reserves its height when hidden, keeping the window height stable as positions change. Native input names and save behavior are preserved.

Release 0.9.28 (2026-10-29): Bottom-Docked Combat Bar and its settings, health-display policy/portrait strips, and per-application armor-ablation controls are included. Prior local/unreleased labels describe implementation history. Live Foundry verification remains pending.


Normal-attack critical-injury controls and saved results render in a dedicated full-width block below damage application outputs, outside the damage-recipient control grid.

Normal-attack recipient rows now render the target label, damage action, and critical-injury action in that order, with aligned button columns. Saved injury results and GM reroll controls stay below damage outputs in .pneuma-damage-injuries. Completed injuries show a disabled injury action until reroll is allowed.

Normal-attack saved injury results now nest directly beneath the matching token damage card. Damage cards expose data-damage-target, derived from application IDs and selected-target UUIDs. One injury result attaches to the latest matching application. An injury without matching damage retains an explicitly named fallback below the outputs. This supersedes the separate combined injury-results block.

## Combat feedback changes (local, 2026-11-11)

- **Grenade and rocket scatter**. Missed grenade and rocket cards wait for a GM to choose GM place new, True random (another on-scene square in the original footprint), or Near/far scatter. Near/far scatters one square for misses by 0–3 and two squares for larger misses. Gridless scenes or empty candidate sets use GM placement. This replaces the world placement setting.
- **Skip ineligible evasion**. Enabled by default. Ordinary attacks use the undefended outcome. Area targets skip only when neither evasion nor Cover Up is available. Suppression retains its Concentration response.
- **Custom quickhacks**. The separate Custom Quickhacks settings button opens a searchable list with Add on the left, selected quickhack details on the right, and Remove selected and Save Changes below. Save Changes includes filtered entries and closes the manager after confirming the world setting. Invalid entries are selected for correction. Failed saves leave edits open. The optional Icon field accepts an image path or Foundry file selection and overrides Program artwork in the menu. RAW lists all saved custom quickhacks alongside the built-ins. Purchase and loaded modes use a case-insensitive Program name match, including renamed copies of built-in Programs. Loaded mode also requires installation in an equipped cyberdeck. Successful cards show the saved description for manual resolution.
- **Flat bonus damage**. After seeing an ordinary or shared damage roll, the roller or GM can set a flat bonus on the result before application. The card shows the original roll, bonus and adjusted damage.
- **Reset damage roll**. The GM can reset a rolled result only before damage application starts for any recipient.
- **Close-combat armor rules**. Defaults for Half Armor / Ablate Armor are Melee Yes/Yes, Brawling No/Yes and Martial Arts Yes/Yes. Existing worlds retain their Martial Arts no-ablation choice until edited.

Exchange result lines show Hits or Misses without repeating participant names. GM recovery controls appear without a visible heading.

Ordinary attack and shared area damage results show the ammunition and rolled damage. The small pencil in the bottom-right corner of the final damage box opens four rows below the roll: armor interaction and ablation, always ablate, flat bonus damage, and three effect slots. Armor defaults follow the attack and world settings. Bonus damage updates the displayed total after the field is committed.

Base HUD pop-up alerts use 18px text. Notification rows beneath the biomonitor use 14px text.

Damage editor armor toggles show a small checked or empty box. Active settings have a dark green fill in the base skin.

Close Combat Armor Rules carries the Pneuma Homebrew badge in settings and identifies the homebrew in its window title.

Under Combat Rules, GMs can set shared minimum BODY values for automatic Brawling and Martial Arts damage on sheets and rolls. The defaults of 5, 7 and 11 for 2d6, 3d6 and 4d6 retain native calculation. Manual damage stays unchanged. Installed foundational cyberarms retain the 2d6 Brawling minimum.

Retired the Show armor controls on normal damage cards setting. Rolled CombatTools attacks expose armor options through the pencil. Native damage cards with an Apply Damage action offer a collapsed Armor options disclosure.

The ordinary and shared area damage editors include Halve Armor beside Always Ablate. It starts from the rolled half-SP value and can be changed before damage application. Full armor bypass is preserved.

Status summary simplification (2026-11-15, local/unreleased): removed effect dropdowns and modifier-count sublines from status rows. Rows show Has effect or No effect; diagnostic details remain in the badge tooltip. View effect displays all native variants in one read-only dialog.

Status tab labels (2026-11-15, local/unreleased): renamed Combat Tools to Combat Tools Statuses and User effects to Custom User Statuses.

Status color resets (2026-11-15, local/unreleased): Reset beside each section color restores white. Reset beside a user color restores inheritance from its section. Previews update immediately; Save settings applies the changes.

Effect view and removal labels (2026-11-15, local/unreleased): the read-only view shows modifier tables and any nonzero duration directly, without expandable raw flags or empty duration fields. Dialog height fits content and long values wrap. Supplemental-effect Reset is now labeled Remove; color Reset buttons retain their names and behavior. Removing disconnects the template without deleting world Items or existing Actor effects.

CT automation labels (2026-11-15, local/unreleased): status settings show a Combat Tools automation badge and a short source-reviewed description separately from modifier-effect availability. Descriptions distinguish direct status behavior, reminders, and workflow-only behavior; custom user entries do not inherit automation claims by name. On Fire applies 2/4/6 HP directly at turn end, highest level only, with an active GM and combat progression. Injury damage cards still require Apply. This change documents existing behavior; it does not add automation.

Managed status controls (2026-11-15, local/unreleased): automation/reminder descriptions occupy the effect-summary column instead of No effect. Automatic and workflow-managed statuses cannot receive new supplemental effects from this editor. Reminder-only statuses retain Add effect. Native effects retain View effect. Existing supplemental templates remain visible, editable and removable; removal disconnects them without deleting documents. User-created statuses remain independently configurable.

Status table layout (2026-11-15, local/unreleased): built-in status sections now have separate Status, Modifier effect, Combat Tools automation, and Actions columns, with headers, column dividers, alternating row shading, and an outer border. Managed statuses without a modifier show a dash in that column; their automation remains in its own column. Existing control behavior is unchanged.

Custom user status layout (2026-11-15, local/unreleased): larger 48px icon at the far right with Edit icon beneath it. Moving left: icon color, name, effect state, Edit Effect, Delete. Icon paths are managed through the native FilePicker; existing save/color behavior remains.

Status column order (2026-11-15, local/unreleased): Status → CT Automation → Effect → Effect buttons, placing effect actions directly beside effect availability.

Status tab styling (2026-11-15, local/unreleased): bordered tabs connect to a shared framed content panel; the selected tab has a strong top edge and opens into the panel. Foundry tab selectors, data attributes, and controller remain unchanged.

Custom user row order corrected (2026-11-15, local/unreleased): left to right is Icon, Icon color, Name, Effect, Edit Effect, Delete. Supersedes the earlier reversed layout.

Status table header (2026-11-15, local/unreleased): expanded CT Automation to Combat Tools Automation.

Effect action layout (2026-11-15, local/unreleased): existing supplemental effects use an icon + Edit button beside an accessible trash button. Removed redundant View only text beneath native View effect buttons.

Status button alignment (2026-11-15, local/unreleased): explicit flex centering keeps action icons and labels vertically aligned and prevents the custom Delete label wrapping below its button.

Status wording (2026-11-15, local/unreleased): expanded all remaining CT abbreviations in runtime user-facing text to Combat Tools.

Status tab contrast (2026-11-15, local/unreleased): selected tab and content panel share darker translucent shading; inactive tabs use medium shading. Text colors remain inherited from the active theme.

Status tab refinement (2026-11-15, local/unreleased): supersedes framed/dark tab styling. Restored the native content background; tabs now have spacing, subtle hover/selection shading, smaller counts, and a bottom selection indicator. Existing table styling and Foundry tab behavior remain.

Status review fixes (2026-11-15, local/unreleased): per-Actor status toggle serialization prevents overlapping local activations from duplicating custom effects. Bound-status deactivation disables both reused Actor effects and native Item effects, while activation preserves an already-active native variant. New Actor and supplemental Item copies reset template start times; round/turn durations use the actor encounter and current round/turn. Outside combat, round durations use three seconds per round and turn-based templates require an active encounter. New copies receive the Combat Tools attribution flag without changing source templates or existing native flags. Regression tests cover concurrency, failure recovery, native/custom coexistence, and duration boundaries; live Foundry validation pending.

Existing custom status attribution (2026-11-15, local/unreleased): Actor-sheet rendering recognizes configured custom status effects, including old In Jail copies without creation flags, and displays (Combat Tools). Uses the same dynamic ID/name matching as status reuse. No effect data, modifiers, or deletion permissions are changed.

Uniform grey status defaults (2026-11-15, local/unreleased): all section defaults and Reset now use #888888. Existing white section defaults migrate to grey once; other section colors and per-user overrides remain. Addiction artwork stays red. Users can select white explicitly after migration.

Containing tabs and button sizing (2026-11-15, local/unreleased): restored adjoining tabs connected to a bordered content panel with the native content background. Effect actions have explicit 32px height; Edit and trash remain side by side. Supersedes the separated-tab design.


- Token status-menu selection now uses enabled, unsuppressed applicable Actor/Item effects. Disabled effects retained on the sheet no longer brighten HUD icons; active aliases and overlays remain supported. Verified with automated state-transition tests; live Foundry validation pending.

- Turning off an effect attributed to Combat Tools now removes the instance, including custom supplemental Item effects; native effects are retained and disabled. Sheet disable updates use the same ownership predicate as the attribution label. All module-created effect paths carry attribution, including supplemental Item copies. No startup purge of existing disabled effects is performed. Automated checks passed; live Foundry validation remains pending.

### AoE evasion settings (v0.9.38)

- Grouped Evasion / Movement & Cover Up controls with a full-width eligibility selector and contextual help.
- RAW includes an installed, functional Reflex Co-Processor; Follow Homebrew Evasion shares configured ranged qualifiers, free allowances, penalties, LUCK costs and round usage. Anyone / No one remain independent options.
- Optional one AoE evasion per round counts completed rolls, successful or failed; cancelling a dialog, Cover Up and suppressive-fire Concentration do not count. Requires started combat when enabled. Round advance renews availability; resetting combat clears counters.
- Additional AoE modifier stacks with the shared homebrew modifier. Mandatory and bonus LUCK are charged once on response commit. Pending cards refresh as usage changes.
- Automated functional checks and browser form checks passed; live Foundry/theme verification pending.

AoE layout correction (v0.9.39): rule panels use grid layout so native form-note flex sizing cannot push Cover Up outside its panel. Browser regression covers expanded Rule details at three widths; live Foundry verification pending.

Status-menu release completion (v0.9.40, 2026-11-16): the status-manager, custom-effect, icon-color, attribution/removal and HUD-state changes described above are included in this release. They were not included in v0.9.38 or v0.9.39. Earlier local/unreleased labels record their implementation history. Live Foundry validation remains pending.

Settings search correction (v0.9.41, 2026-11-16): grouped native setting rows preserve their category on the immediate parent so Foundry v12 search keeps matching module categories visible. Labels, hints, menu buttons, nested groups, clear-search behavior and draft controls are covered by a browser regression using the native search method. Live Foundry validation remains pending.

Status icon rendering correction (v0.9.42, 2026-11-16): matching token effects use the catalog's transparent status glyph before applying the configured color, preventing opaque native critical-injury artwork from becoming solid squares. Unknown, unavailable or opaque-corner glyphs retain original artwork; Addiction remains unchanged. Effect documents, overlays, sizing and other sprite filters are preserved. Pixel-level browser regression and automated checks cover these cases; live Foundry validation remains pending.

On the Custom User Statuses tab, the GM can give custom statuses their own collapsible group in the token status effect menu. When enabled, Custom User Statuses appears directly below General. The world setting defaults to off, which keeps custom statuses in General.

### v13 native chat button review

Standard Combat Tools chat buttons inherit native metrics and focus across card families. The default GM badge and border use muted red in the light theme and light amber in the dark theme. GM badges, toggles, progress and completion feedback, compact target rows, and the Visual Tools palette hooks remain available. Resolved attacks group Allow evasion and Allow damage on miss below the eligibility note. The group is visible when the GM can take an action.

RED v13 status artwork: 10 pharmacy and addiction icons use the RED DLC asset paths. The token picker, status configuration and new effect templates use the core drugged icon when the DLC package is absent. Pharmacy status bindings and item searches use the DLC consumables pack, with the existing item IDs and native effect names.

Foundry v13 movement uses committed waypoint costs for ordinary MOVE spending and on-foot injury thresholds. AoE escapes verify relocation and bind interrupted reservations to their destination. QuickHack uses Combat Tools item flags and its own enable setting.

On Foundry v13, area targeting and grid highlights share a wall-clipped cell calculation. CPR imports support route-prefixed installations and the running system’s hosted module URL.

On Foundry v13, the custom status list starts with In Jail. Subsequent loads use the list saved in Combat Tools, including an intentionally empty list.

QuickHack connection changes refresh mounted cards for the affected actor pair once per frame. Detection notices are deduplicated by encounter and connection, including after reconnecting to a previously alerted connection.

The overhead MOVE counter, movement injury thresholds and ordinary AoE MOVE spending read the same committed token distance. Escape reservations and borrowed MOVE remain combatant state. Combat injury rerolls check the configured table for an available injury before the first draw.

The Biomonitor HUD, Crew shortcut and token-hover display share pre-rendered animated PNG heartbeats with a fading trail at 30 fps. Critical traces loop in 1.5 seconds and the other animated states in 2.4 seconds. Pause, reduced motion and unknown health use static waveforms.

## Area attack target visibility

Public area attacks list visible targets. Hidden tokens caught by the initial footprint, scatter, or a GM’s manual addition appear on a linked GM whisper. Both cards use the same attack, damage roll, and map markers. A GM-only roll keeps all targets on its original card. A player’s self roll lists visible targets for that player.

The chat toolbar places Cyberpunk Rolls and a GM-only Group Check launcher before native privacy controls. Group Check sits below the dice button in the compact chat column beside the sidebar. The buttons stay side by side in the Chat tab and popout. The roll icon retains its layout when the menu opens.

Cyberpunk Rolls → Damage includes **0d6 (effects only)**. Choose up to three effects on the card and apply them to the selected token. This skips damage dice, HP changes, armor, shields and critical injuries. The normal default remains 3d6.

Death Save Automation defaults on. At the start of a player-owned character’s turn at 0 HP, the active GM posts one Death Save card and prompts the connected owner, falling back to the GM. It uses native RED death-save rolls with a natural-10 failure and strict roll-under BODY. Each save increases the running penalty by one; a failure applies Dead. A GM can edit a signed additional penalty on the card. DeathSave Homebrew configures rounds of delay, default zero. Reaching 0 HP applies Needs Stabilization even when the optional damage marker is disabled. Stabilization restores 1 HP and resets the running penalty while native injury base penalties persist.

The **DeathSave Homebrew** settings entry uses the standard red mug for homebrew rules. Its window gives descriptions a full row and keeps controls compact. It offers a stabilization deadline of BODY plus a signed rounds modifier, minimum one combat round, counted from the round the character reaches 0 HP. Successful stabilization ends that deadline. Optional Blaze of Glory restores half maximum HP rounded up and replaces saves with inevitable death after a configurable number of combat rounds, default three. Healing and stabilization preserve the Blaze deadline. Both homebrew options default off.

The world setting **Injuries & Effects → Death Save Automation** also controls pending card actions, stabilization deadlines, and Blaze of Glory. Turning it off hides the card controls immediately and stops automatic saves and countdown effects. Re-enabling it resumes existing deadlines using their originally scheduled combat round.

Resolved cards show one Death Save title, a compact Success or Failure label, and the outcome directly below it. The native dice, roll details, and GM adjustment remain available.

### Cyberdeck EMP targeting

EMP and Microwaver selection includes carried, equipped and installed cyberdecks. Hardened Circuitry excludes a deck from direct and cascading EMP effects. NETTools can query deck disablement. Automated coverage only, pending live Foundry verification.

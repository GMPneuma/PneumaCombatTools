# Combat Tools chat-card styling contract

## Private tutorial examples

`#pneuma-player-tutorial [data-lesson]` shows one step at a time. The tutorial uses browser captures with sample data and simplified scene, dialog and result examples. Each `.lesson-shot` contains a local PNG. Percentage positioning and hover and focus outlines moved from `button[data-demo]` to `.lesson-highlight`. Its native button handles input at zero opacity so theme styles cannot cover the image. The optional miss screenshot appears in `[data-alternate]`. Inactive examples use `hidden`. No live chat classes, message IDs or actions are attached. Live card selectors are unchanged.

## Companion modules

On Cyberpunk RED, `game.modules.get("pneuma-combattools").api.opposedCards` exposes version 1.
`render(view)` accepts prepared roll markup for attack and defense, a hit result, and optional pending, damage and effect markup.
`mountActions(root, actions)` mounts the permitted defense, roll, apply and cancel controls for the current user.
Each action supplies a kind, a label and an asynchronous callback. Returning `false` keeps the controls available after a cancelled prompt.
The sending module owns permissions, message flags, roll prompts, damage application and effect duration.

Standalone canvas flyouts can apply `.pneuma-combat-menu-host` to the parent of a standard `.pneuma-combat-menu`.
The same Combat Tools layout and Visual Tools canvas theme then apply to the flyout.

## CSS classes for cards, sections, and controls

The rendered message has `.pneuma-chat-type` and a type class such as
`.pneuma-chat-type-aoe`. The classes cover exchange, AoE, grapple, Quickhack,
scene effect, manual roll, treatment, instant effect, EMP, injury, status
cleanup, custom roll, stat, ammunition, and self-action cards. Manual roll
variants retain `data-manual-kind` on their existing card element.

Existing blocks have `.pneuma-chat-section` and a named class. Resolution
sections use their existing names, including `damage-roll`, `damage-apply`,
and `effects`. Other blocks have names such as `heading`, `roll`,
`area-controls`, `damage-editor`, `targets`, and `receipts`. The existing
message body is the `content` section. Existing CPR and Combat Tools classes
remain available for specific objects. The blanket `.pneuma-chat-element`
and `.pneuma-chat-element-<tag>` classes were removed. Use scoped native
element selectors such as `.pneuma-chat-section-damage-roll input` or specific
classes such as `.pneuma-damage-bonus-input`.

Controls have `.pneuma-chat-control` and, where an action is defined,
`.pneuma-chat-button-<action>`. Use action classes with existing state
selectors such as `[aria-pressed="true"]`, `:disabled`, and
`[aria-busy="true"]`. The AoE visibility button has one class for both actions
and exposes the current visibility through `data-aoe-hidden`. The CSS hooks
are applied to rendered content, including saved cards and newly inserted
controls, subject to the existing viewer and GM visibility checks.

```css
.pneuma-chat-type-aoe .pneuma-chat-section-damage-roll { /* shared AoE damage */ }
.pneuma-chat-type-aoe .pneuma-chat-button-toggle-aoe-visibility[data-aoe-hidden="true"] { /* area is hidden */ }
.pneuma-chat-section-damage-editor .pneuma-chat-button-halve-armor[aria-pressed="true"] { /* halve armor is on */ }
```

Captured Self roll output adds `data-pneuma-self-user` to the rendered native dice or managed card root. It carries the initiating recipient into new-message creation after key release, without changing card appearance or existing classes. Saved attack/AoE/manual roll modes are aligned with that audience. Existing shared messages are not readdressed by this marker.
Self chat overlay: `#pneuma-self-chat-held.pneuma-chat-button[data-chat-role="gm"][data-chat-kind="action"]` reuses the GM button skin outside chat with `role="status"`. Its badge says SELF; minimum height is 56px, text 20px. Public `--pneuma-chat-button-*` tokens are copied from a rendered GM button or themed card when shown; size overrides are local. It is fixed above other UI, ignores pointer input and disappears when the held override ends. This is presentation metadata, not a GM permission restriction.
BL-020 blocked-hit ablation: native application receipts and compact `.pneuma-damage-applied` receipts retain native damage totals, breakdown rows, visibility and `[data-action="reverseDamage"]` controls with the applied ablation amount. When the optional rule adds ablation, `.pneuma-blocked-armor-note.text-center.text-normal` states **Armor stopped the hit; homebrew armor ablation applies.** inside the native `.d6-data-details` breakdown (renamed `.pneuma-applied-details` during compaction). It replaces CPR's misleading damage-reduction explanation on zero-HP blocked hits; critical bonus damage retains its actual HP breakdown. No existing selector is removed. Example: `.pneuma-damage-applied .pneuma-blocked-armor-note`. Automated browser/native-source verification is separate from live Foundry verification.

Long titles: `.pneuma-combat-message .rollcard` uses `minmax(0, 1fr)` for its native single-column track, with shrinkable `.rollcard-top` and `.rollcard-bottom` children. This lets `.pneuma-attack-name` ellipsis operate without widening the header or dice panel. Full-name tooltips, native classes, dice geometry and controls remain intact. Ordinary native cards outside the Combat Tools scope are unchanged.

Chat result delay: the GM's **Attack & Damage Cards → Chat result delay** dropdown offers 0–5 seconds in 0.5-second increments (default 0, disabled). Newly generated module roll HTML carries `data-pneuma-roll-result` on its existing root, without changing native classes or adding a wrapper. The client delays Foundry's `ChatMessage.renderHTML` replacement, retaining the preceding card with its controls remaining clickable in the sidebar and popout. Native render hooks run after the pause, including attached effects. No results or controls are cloned; normal permissions remain authoritative. Example: `.rollcard[data-pneuma-roll-result]`. Saved history and ordinary non-roll updates do not acquire a fresh delay. This is a fixed presentation pause, not DSN completion detection; it also applies with DSN disabled. Native sheet rolls delegated directly to CPR are outside this module-card option.

Reversal status is visible in the compact application row even with the native breakdown collapsed: `.pneuma-reversal-status[data-state="reversed"]` shows a check icon and **Damage reversed**. Pending and interrupted states use distinct text/icons; no success indicator is shown for an interrupted reversal. The label uses `role="status"` and persists from saved reversal state on rerender.

Damage reversal: `.pneuma-damage-applied` carries `data-damage-instance` and `data-damage-actor`. Its native `[data-action="reverseDamage"]` glyph remains inside its receipt, beside the applied total. Used/in-progress/interrupted reversals have `aria-disabled="true"`, reduced opacity, and a state tooltip; capture-phase handling blocks the native repeat action. Each instance persists independently on the message. Existing receipt breakdown classes provide legacy identity. Example: `.pneuma-damage-applied [data-action="reverseDamage"][aria-disabled="true"]`.

Weapon-title visibility: `.pneuma-attack-name` uses generic categories under Hide attack weapon names for NPCs only when the attacker has no player owner. Player-owned attacks retain their names regardless of the rolling user. Existing markup and tooltip selectors are unchanged.

Attached effects: `.pneuma-attached-effects.rollcard` sections render inside the originating message content, grouped under an escaped actor-name heading beneath Effects. Existing `.pneuma-instant-effect[data-state]`, inline roll details, and `[data-instant-action]` controls retain their styles and permissions. Each attached effect has its own `data-instant-scope`. `.pneuma-attached-emp.pneuma-emp-card` holds the target's existing `[data-emp-select]` chooser and `.pneuma-emp-result` summary without a repeated “EMP — actor” h4; only the GM or authorized chooser sees that section. Blind/private parent visibility is respected. Example: `.pneuma-attached-emp .pneuma-emp-result`. Parent content updates rebuild these sections from independent message flags without duplicating chat messages. Standalone effect cards retain their existing markup. The attached EMP h4 selector is removed; target context belongs to the parent effects layout.

Container, Black ICE, and Demon actor tokens retain their native HUD template, controls, and positioning. Combat Tools does not append self or targeted menu controls to these HUDs. Existing character/mook HUD selectors and card markup are unchanged.

Character-sheet attack routing (on by default) reuses the existing single-target and area card renderers. It adds no card markup, CSS classes, state selectors or controls; all existing card visibility and styling contracts apply.

V13 targeted HUD menus use `.pneuma-target-menu.pneuma-combat-menu` and become visible when `.active` is set. Combat Tools handles positioning, sizing and pointer events. The shared `.pneuma-combat-menu` selector covers targeted, self and medical flyouts for theming.

Hover EKG (outside chat scope): `.pneuma-hover-ekg` uses a 105×30 footprint (75% of the original size) and pointer-event passthrough, with a 65% black background and 3px corner radius. `.pneuma-hover-ekg .pneuma-eye-trace` adds a dark drop shadow; health-state colors and existing trace animation remain unchanged.

Ammunition notices use native ChatMessage rendering with `<p class="pneuma-ammo-notice" data-ammo-action="reload|change">`: `Character reloads Weapon` or `Character changes ammo in Weapon`. Character and weapon names are HTML-escaped. No custom card root, buttons, styling, or state selectors are added. Visibility is ordinary public chat, limited to successful gun actions for player-owned characters in combat (including actions performed by the GM) when the GM's world setting is enabled; bows are excluded.

Targeted weapon HUD ammunition controls (outside chat scope): `#token-hud .pneuma-combat-menu [data-weapon-ammo]` retains existing weapon names and mode buttons. `.combat-ammo-menu` occupies icon columns 2–4 on row 1, replacing the three attack-mode icons with two 24px native icon buttons `[data-ammo-action="reload"]` and `[data-ammo-action="change"]`. `[hidden]` swaps attack-mode and ammo buttons on right-click or Shift+F10; empty guns always show ammo buttons. Reload uses a circular arrow; Change Ammo uses opposing arrows. Both have titles and accessible labels. The row height and weapon-name width remain unchanged. Attack buttons use `aria-disabled="true"` and mode buttons additionally use native `disabled`; weapon names remain focusable for the context action. No existing selectors are removed.

Current implementation: 0.9.0 plus local changes, reviewed 2026-09-26. This contract covers emitted selectors and visible state, not permissions or mechanics. It replaces the accumulated design notes in [the archive](history/pre-0.8.0-refresh/chat-card-styling.md). No runtime selectors are changed by this documentation refresh.

## Foundry v13 chat and HUD

Managed cards decorate the native message element through renderChatMessageHTML. The sidebar and chat popout use .chat-scroll for resolution scrolling. The Manual Rolls control is a native button under #chat-controls with [data-pneuma-manual-rolls]. Token HUD controls retain #token-hud and .pneuma-combat-column. The pneumaCombatToolsRenderCTH hook receives the HUD instance, its HTMLElement, and its render context. Native status icons retain their data-action and data-status-id attributes when grouped. Example selector: #token-hud .pneuma-combat-column [data-combat-action].

## Foundry v13 native roll cards

Managed roll cards show evaluated Foundry dice in CPR’s dice section. Pending attack dice play after resolution and use the card’s audience. Critical injury links inside .pneuma-critical-row and [data-manual-kind="critical"] use .content-link[data-uuid] to open the resolved item.

## Scope and visibility

Visible exchange/grapple/QuickHack/AoE messages receive `.pneuma-combat-message` on the Foundry message plus `data-pneuma-card-kind` of `exchange`, `grapple`, `quickhack` or `aoe`. Manual and STAT cards include their own content root with the common class. Do not assume every card applies the class to the same outer element. Hidden/blind results remain subject to native visibility; CSS must not reveal them.

Ordinary native roll cards are not globally reskinned. The armor-control enhancement on native damage cards is a specific exception. Native roll details, application/undo and third-party dice artwork retain their nodes and handlers.

## Exchange sections and state

`resolutionSection` emits `.pneuma-resolution-section`, `.pneuma-resolution-KIND`, `data-pneuma-section="KIND"`, an accessible label, `.pneuma-resolution-label` and `.pneuma-resolution-body`. Kinds are `pending`, `attack`, `evade`, `result`, `damage-roll`, `damage-apply`, `effects`, `recovery`.

| State attribute on exchange message | Values / meaning |
| --- | --- |
| `data-pneuma-exchange-state` | waiting, applying (Evasion payment), resolved, cancelled |
| `data-pneuma-damage-state` | none, rolling, rolled, applying, applied, review |
| `data-pneuma-outcome` | none, hit, miss |

Resolved means attack outcome, not that all damage/effects are complete. Applying/review does not prove actor HP is unchanged. Data attributes are presentation snapshots, not an API for updating workflow state.

## Card families

| Family / root | Sections and state | Available controls and visibility | Example selector |
| --- | --- | --- | --- |
| Exchange `.pneuma-resolution-card` | Pending title/status; native attack and optional defense; result; damage and recovery | Defender/GM Evade or Don't Evade/payment; attacker/GM damage; GM cancel/review; subject to saved state | `.pneuma-combat-message[data-pneuma-exchange-state="waiting"] .pneuma-defense-controls` |
| Damage `.pneuma-damage-result` | Native dice, heading/ammunition, application box and receipts | Recorded/selected bolt, effect slots, armor toggles when shown, critical injury and recovery controls | `.pneuma-damage-controls .pneuma-apply-damage` |
| AoE `.pneuma-aoe-card` | Recipient rows, shared damage-roll only, receipts below shared roll | Per-row defense/relocation/application; GM target adjustments, scatter, Show/Hide and smoke removal/restoration | `.pneuma-aoe-card [data-aoe-action]` |
| Grapple `.pneuma-grapple-card` | `data-state`; note, opposed rolls, controls; established history | Roll Brawling, Hold/Take, recovery/GM End as applicable. Ongoing Choke/Throw/Release/Escape belong to self HUD | `.pneuma-grapple-card .pneuma-grapple-controls` |
| QuickHack `.pneuma-quickhack-card` | `data-state="success|failure"`; heading, combined visible native rolls, outcome/effect slot | Force Out and eligible damage; audience/identity follow saved routing | `.pneuma-quickhack-card .pneuma-quickhack-effect` |
| EMP `.pneuma-emp-card` | Request summary and chooser outcome | `data-emp-select` for authorized chooser/GM; limited shortlist does not expose every component in its UI | `.pneuma-emp-card [data-emp-select]` |
| Instant effects `.pneuma-instant-card` / `.pneuma-instant-effect` | Standalone/embedded resolver state and summary | `data-instant-action`; resist/apply/unaffected/review; Wake on standalone Sleep cards | `.pneuma-instant-effect [data-instant-action]` |
| Injury `.pneuma-injury-card` | `data-injury="broken-ribs|foreign-object-body|foreign-object-head"`; pending/applied/withdrawn | Owner/GM `data-ribs-apply` when eligible | `.pneuma-injury-card[data-state="pending"]` |
| Manual `.pneuma-manual-card` | `data-manual-kind="damage|critical|group"`; shared/native content and manual controls/receipts | State-dependent application, row Roll and GM recovery | `.pneuma-manual-card .pneuma-manual-controls` |
| Group `.pneuma-group-rows` | Heading skill/DV on one line; rows, outcome, initially hidden details | `.pneuma-group-total` toggles details, keyboard supported; modifiers expanded inside details | `.pneuma-group-outcome[data-outcome="success"]` |
| STAT `.pneuma-stat-card` | Native roll plus `.pneuma-stat-result[data-stat-outcome]` | Native details; no ongoing request buttons | `.pneuma-stat-result[data-stat-outcome="fail"]` |
| Custom `.pneuma-custom-roll-card` | Label plus native Foundry roll HTML | Native dice-detail interaction | `.pneuma-custom-roll-card` |

## Shared damage structure

`.pneuma-damage-heading` contains `.pneuma-damage-label` and `.pneuma-damage-ammo`. `.pneuma-damage-application-box > .pneuma-damage-controls` holds recipient rows and three `.pneuma-damage-status-slot` controls. Bolts use `.pneuma-apply-damage[data-pneuma-damage-target="recorded|selected"]`. The selected recipient is captured on click; its label is **to selected target**.

`.pneuma-damage-applications` holds native application summaries; AoE adds `.pneuma-aoe-applications` beneath the shared roll. Recorded-target completion and repeated selected-target use are distinct. Application history persists in card data rather than temporary DOM alone.

`.pneuma-armor-controls` contains `.pneuma-interact-armor` then `.pneuma-half-armor`, side-by-side. `aria-pressed` communicates state; half armor is disabled when inappropriate. `.pneuma-damage-status-picker .pneuma-effect-category` scopes collapsible effect groups. No separate ad-hoc application renderer is maintained.

## Native markup and common presentation

Retain native `.rollcard`, `.rollcard-top`, `.rollcard-bottom`, `.cpr-block`, dice/breakdown and application/undo markup. `.pneuma-roll-winner` / `.pneuma-roll-loser` add outcome shading; do not overwrite native borders globally. `.pneuma-hit` / `.pneuma-miss` mark the outcome word.

Async controls may appear after the initial render and differ by viewer. Match classes/data actions, not English button text or child index. Shared resolution scrolling anchors the newest visible Combat Tools card at the bottom of the sidebar or popout as its contents grow or the pane resizes. Older card updates reveal their controls within the same scroll container. New messages follow Foundry's chat position and author rules.

## Button skinning

Use [chat-buttons.md](chat-buttons.md) for the complete variable/state contract. `.pneuma-chat-button`, semantic `data-chat-kind`, `aria-pressed`, disabled/busy/complete states are shared across managed chat controls. Standard buttons use native metrics and focus. Compact target tracks retain local geometry. Dialogs and HUD flyouts are outside this skin.

```css
.pneuma-combat-message .pneuma-resolution-label { letter-spacing: .04em; }
.pneuma-manual-card .pneuma-group-outcome[data-outcome="success"] { color: #167a36; }
.pneuma-combat-message { --pneuma-chat-button-radius: 4px; }
```

## Related dialog and menu selectors

Native attack additions use `.pneuma-evasion-note` and `.pneuma-unaware-choice`; improvised damage is a native-dialog addition, not a chat section. Manual forms use `.pneuma-roll-dialog`, `.pneuma-manual-form`, `.pneuma-roll-modes` and `.pneuma-custom-dice`. The chat launcher uses `.pneuma-roll-flyout` and `.pneuma-roll-flyout-title`; its heading is not a selected choice.

The flyout groups buttons inside `.pneuma-roll-section` (`role="group"`), separated by borders: `base` (General Roll); `stat`, `skill`, `role`; `damage`, `critical`. The GM-only `group` button occupies a final section. Existing `data-roll-choice` IDs remain; `skill` and `role` are new. Example: `.pneuma-roll-section [data-roll-choice="skill"]`.

Skill/Role dialogs use `.pneuma-roll-dialog .pneuma-character-roll-list`, a scrollable semantic table with headings and current values. The previous select is removed. Each row has buttons with `data-choice` and `data-action="view|roll"`, plus accessible labels. Nonrolling abilities have a disabled Roll button; View remains available. Example: `.pneuma-character-roll-list button[data-action="roll"]:disabled`. View opens the native item sheet; Roll produces a native CPR chat card. No custom chat-card markup is added.

Older CTH `li[data-brawling]` integrations should use `li[data-attack-category]`. This historical selector replacement predates this refresh; do not restore old selectors based on archived notes.

Implementation: [card-structure.ts](../src/scripts/card-structure.ts), [damage-flow.ts](../src/scripts/damage-flow.ts), [manual-roll-state.ts](../src/scripts/manual-roll-state.ts), [chat-buttons.ts](../src/scripts/chat-buttons.ts), [CSS](../src/styles/pneuma-combattools.css). Browser fixtures exercise rendering and stable geometry; real theme combinations remain a live check.

Self-HUD menus (outside chat scope): `.pneuma-self-menu.pneuma-combat-menu` shares attack-menu buttons; absolute 240px flyouts preserve the icon-column layout. `[data-self-grapple]` and `[data-self-throw]` handlers are unchanged.

V13 HUD menu action buttons use flat rows on the shared Combat Tools surface. The `--pneuma-hud-menu-background`, `--pneuma-hud-menu-color`, `--pneuma-hud-menu-border-color` and `--pneuma-hud-menu-radius` properties customize the panel. The `--pneuma-menu-hover-*` properties control row hover and keyboard focus cues.

AoE re-placement: missed aim templates are gray and inactive while waiting for the GM landing point. `.pneuma-aoe-reposition` explains the state and placement bounds; the existing scatter action now reads “Place landing point.” A pointer-transparent `.pneuma-area-placement` status panel keeps placement/cancel instructions visible. The moving preview retains its color; accepting replaces the original template at the actual landing point.

## Miss damage override (unreleased)

For resolved misses, `[data-action="pneumaRollDamage"]` carries `disabled` and `aria-disabled="true"` until GM approval. A native button labeled **Allow damage on miss** appears for GMs in `.pneuma-result-gm-actions`; granting it preserves the displayed miss and enables normal owner damage controls. Existing card scopes and native roll markup are retained.

## Original explosive aim guidance (unreleased)

The existing `.pneuma-aoe-reposition` text identifies the amber original-square marker separately from the inactive gray blast. No card selectors or controls changed. The marker is a native scene template with `flags.pneuma-combattools.originalAim`, independent of the relocated blast.

Cover Up tooltip clarification (unreleased): the existing `[data-aoe-action="other"]` control explicitly states it replaces Evasion and requires no roll. No selectors or layout changed.

Incoming Attack queue migration (unreleased): `.pneuma-eye-notification.is-attack` and its open-card/clear buttons retain their markup and styling. The row's `data-notice-key` now uses the shared HUD queue key for source `pneuma-combattools.attack`, replacing the former `attack:<messageId>` key. Entries are actor-scoped session notices, created only for new incoming attacks; there is no startup reconstruction from chat cards.

### Self-CTH Animated Turn Indicator settings
The Self-CTH native `control-icon` gear uses `[data-self-settings-toggle]` and toggles `aria-expanded`. Its `.pneuma-self-menu[data-self-settings-menu]` panel uses `[hidden]` and lists Animated Turn Indicator first (`[data-turn-animation]`, native button). Available for owned self tokens to players and GMs. The `#pneuma-turn-marker-settings` FormApplication uses native form controls with two mode buttons (`[data-indicator-mode="default"]`, `[data-indicator-mode="personal"]`) and `aria-pressed`. Default fields are disabled for players, while local display stays editable. My Indicator offers `[data-use-default]` to remove the personal override. Appearance edits save to GM world settings or the current User flag and update the canvas through native hooks. Close requires no Save. Example: `#token-hud [data-self-settings-menu] [data-turn-animation]`. No existing selectors are removed.

The Animated Turn Indicator style select now contains Off plus 16 effects, including ten role-labeled choices. Role styles are manual choices and use the resolved owner/default color; Dispatch always uses blue/red, Nomad’s speed arc uses green/yellow/orange/red, and Media’s recording dot is red. All existing form controls, selector scopes and visibility rules remain unchanged. Legacy circuit selections now resolve to Netrunner — Quadrant Circuit; the duplicate standalone choice is removed.

The indicator editor begins with native checkbox controls named `pneuma-combattools.turnMarkerEnabled` (User Turn indicator) and `pneuma-combattools.turnMarkerForceDefault` (Override Custom indicators with default). They remain editable in both Default/My views, outside the GM-only fieldset, and never create or reset a personal profile. Their checked states reflect client settings; changes apply immediately.

Configure Settings exposes the same editor through the native submenu `button[data-key="pneuma-combattools.turnMarkerSettings"]`, retained within `[data-combat-settings-group="turn-marker"]`. Registration is unrestricted so players see it; the editor itself enforces GM-only default edits. Existing native submenu listeners are preserved during grouping.

### Per-token indicator editor
GM editors with a captured scene token show `[data-indicator-mode="token"]` (This Token), its token name and `[data-use-inherited]`. The token target remains fixed during editing. Players never receive that tab; save/reset also enforce GM permission. Targeted-token HUDs add a GM-only native `.control-icon[data-token-indicator]` gear with click/keyboard activation; Self-CTH’s existing indicator menu passes its token instead. Configure Settings remains accessible without token selection. Token flags override owner/default settings, while viewer switches remain independent.

### Animated Turn Indicator preview note
The existing `#pneuma-turn-marker-settings` form includes a native `p.notes` explanation before its controls. Preview uses the active profile and a visible owned token (any visible token for GM); it is local to the editor client and ends on close. Existing profile tabs, fields, native form classes and control selectors are unchanged. Master/display Off still hide the preview; Override Custom indicators with default does not override the editor profile. Example selector: `#pneuma-turn-marker-settings form > p.notes`.

### Indicator editor control separation
The indicator form now contains only profile tabs, inheritance controls, appearance fields, preview notes and Close. Removed editor selectors `#pct-indicator-enabled`, `#pct-indicator-force-default`, and the `turnMarkerDisplay` select; these client preferences remain exclusively in main settings. Native `.notes`, `.form-group`, `.form-fields`, fieldset and button markup remain. GM `[data-indicator-mode="token"]` is disabled without a token; native controlToken selection refreshes the name, profile and preview without changing the active tab. Example: `#pneuma-turn-marker-settings [data-indicator-mode="token"]:disabled`.

### Player default profile editing
Default Indicator is editable by players. Its player-only native checkbox `[data-use-gm-default]` resets the local fallback; appearance edits uncheck it. Its `.notes` describe viewer-only scope and Override Custom indicators with default. GM sees the world-default explanation instead. My Indicator, token overrides and main settings selectors retain their prior meanings. No extra tab or duplicated display controls were added. Example: `#pneuma-turn-marker-settings [data-use-gm-default]`.

### My Indicator inheritance label
`[data-use-default]` is now labeled Use My Default Indicator. Clearing a personal override displays the player's own default in the form and local preview; disabling inheritance seeds the independent profile from that same default. The selector and native checkbox remain unchanged.

### Settings cleanup submenus
Main `.pneuma-combat-settings` retains contextual fieldsets and native switches/menu buttons. Combat Bar details are hidden registrations and reached via `combatBarSettings`; `biomonitorSettings` and `tokenHUDSettings` open `#pneuma-biomonitor-settings` and `#pneuma-token-hud-settings`. Both reuse the native settings category rows inside `.pneuma-bar-settings-body`, retaining `.form-group`, `.form-fields`, native DataField inputs and `[data-close]`. World-only rows are permission-filtered; Crew integration is omitted without Crew Tools and forced animations omit the player animation preference. Changes save on change.

Hover Weapon DVs uses the native client checkbox and includes Autofire DVs for capable weapons. Position conflicts use `p.notes[data-position-conflict]`, hidden unless both saved positions conflict. QuickHack adds a native `select[name="mode"]` above existing message sections; Save persists both mode and routing. No existing saved-setting keys were renamed. The settings section formerly titled Status HUD & Biomonitor is now Biomonitor; IDs remain compatible.
# Cover and terrain wording

Missed explosive attacks show three GM-only text buttons in the result section: GM place new (data-aoe-action="scatter"), True random (data-aoe-action="scatterAny") and Near/far scatter (data-aoe-action="scatterRandom").

Explosive area cards show one paragraph: “GM resolves all aspects of cover and terrain.” This copy change preserves existing card markup and selectors.

### Uniform GM chat controls and compact resistance rows
All existing shared chat-button scopes retain their native button/link elements and workflow selectors. Explicit GM controls use data-gm-only="true"; area and instant actions derive the role from their action identifiers, including saved cards. The shared decorator emits data-chat-role="gm" with the normal button background, black action text, a red outline and red GM pseudo-element badge. Enabled hover and keyboard focus switch to charcoal with light action text, retaining the red badge and outline. GM background/color/border and hover background/color tokens are theme-overridable. Icon-only GM controls expand to fit the badge. Normal owner actions retain player presentation for GM viewers; group rolls performed for another player are marked as overrides. Permission filtering and handlers remain unchanged.
Example selector: .pneuma-chat-button[data-chat-role="gm"]. Existing recovery/cancel kinds remain orthogonal to the role. Busy, disabled, focus, and hover states retain stable geometry.
The .pneuma-instant-effect root retains data-effect/data-state, roll/damage sections, and action selectors. Its heading now contains the resistance DV (Poison DV13); the pending eligibility text is omitted, Resist uses fa-shield-halved, and Unaffected uses the shared GM badge. Other resolution summaries remain visible. No selectors were removed.

### Reversible smoke removal
The existing .pneuma-aoe-card [data-aoe-action="removeSmoke"] native button remains GM-only with the shared GM badge. Its text and accessible label now switch between Remove smoke and Restore smoke using the scene template hidden state. It is disabled and labeled Smoke expired after template deletion. Template update/delete hooks refresh the source chat card on each client. Card sections, native roll classes, and action selectors remain unchanged; hiding smoke also removes automatic attack obscuration until restored, without resetting expiration.

### Wake action in target HUD
The existing #token-hud .pneuma-combat-column includes a native button.control-icon[data-wake-action] labeled Wake using action for an unconscious other actor when a conscious owned source is selected. It uses fa-hand and existing HUD styling; no chat card or selectors change. Self HUD omits it. The existing GM socket applies native Unconscious removal and leaves Prone unchanged.

### Shared EKG playback
Personal #pneuma-eye-hud and .pneuma-hover-ekg traces now share the existing viewer-local pause state. The .pneuma-eye-ekg.is-paused selector applies to both roots, including newly created traces. Hover permissions, health-state selectors, and native HUD controls remain unchanged; this adds no chat controls.

### Inline per-target results
Instant-effect and AoE defense rows use details.pneuma-inline-roll with a numeric summary and .pneuma-inline-roll-details containing the original native roll markup. Details start collapsed, expand via mouse or keyboard, and stay available after resolution. Existing manual group checks retain their clickable totals. Instant resistance DV, outcome and pending controls stay inline; the redundant Effect ready text is omitted. AoE .pneuma-aoe-defense remains inside the disclosure; .pneuma-instant-roll and .pneuma-instant-damage wrappers are replaced by the shared disclosure. Visibility and permissions are unchanged.

## 2026-09-26 audit status
See [the complete card audit](chat-card-audit-2026-09-26.md). Native main-card CSS remains authoritative; selector fixes are implemented; optional native-header improvements remain deferred. Reload notices now use .pneuma-ammo-notice and data-ammo-action; Foreign Object cards use their own data-injury values, including previously saved cards when rendered. The current standalone instant selector is .pneuma-instant-card, not an assumed shared outer .pneuma-combat-message wrapper.

### Condition-aware controls and audit selector fixes
Wake controls are omitted when their current actor condition is absent, disabled or suppressed. Extinguish is available through Treatment and self actions, rather than resolution cards. Saved historical effect summaries remain unchanged. Actor/item/effect and combat events batch refresh only indexed relevant cards, including embedded AoE instant rows. Injury cards use .pneuma-injury-summary and data-state="withdrawn" when injury/epoch/encounter checks fail; applied receipts remain intact. Their data-injury value is now injury-specific (Foreign Object themes must update old broken-ribs selectors). Reload paragraphs add .pneuma-ammo-notice and data-ammo-action="reload|change", retaining default native CSS. QuickHack summaries add .pneuma-quickhack-effect-failed and data-effect-state="failed|resolved"; the legacy failure class is retained for compatibility. No QuickHack recovery control or behavior was added.

AoE response reset: `.pneuma-aoe-target [data-aoe-action="reset"]` is a labeled **Reset Player Action** button using the shared GM styling. Waiting rows retain `exclude`; answered rows replace `exclude`/`forcehit` with `reset`. Players cannot see reset. Native disabled styling is used after movement or application starts, with a reason in its title. Reset returns the row to `data-state="waiting"` and restores the original controls.

AoE reset presentation: shared **GM** badge plus reset icon only, inline in the original player-response controls; tooltip/accessible label remains **Reset Player Action**. No visible Reset text. Previously saved Reset labels are removed when chat controls render.

AoE long response descriptions (Cover Up and suppression) use a full-width `.pneuma-aoe-response-description` below the player line so they cannot push Reset onto a separate line.

Cover Up homebrew: double ablation applies to all equipped head and body armor, including blocked hits. Settings and the damage receipt state this explicitly; shields retain native damage handling.

AoE headings use the weapon/item name alone, retaining only the Suppressive Fire suffix. Automatic Blast, Shells and ammunition-effect heading labels are removed; effect mechanics and per-target details are unchanged.

Attack titles: hidden names use weapon/melee type, Martial Arts, Grenade or Rocket. Visible names use the weapon name, actual martial-arts roll skill, or grenade ammunition type. Suppressive Fire retains its suffix. `.pneuma-attack-name` truncates visually with a full-title hover tooltip.

Critical Injury application buttons use the cracked-heart icon (`fa-heart-crack`) instead of dice; tooltip and action remain unchanged.

Damage-recipient rows place damage and critical-injury buttons together before `.pneuma-damage-recipient-label`. The alternate recipient label is **token** (formerly “to selected target”); action tooltips retain precise selected-token wording.

## Ineligible ranged defenders

Within `.pneuma-combat-message .pneuma-resolution-result`, resolved ineligible ranged attacks include `small.pneuma-cannot-evade`: "Target cannot evade", with the eligibility reason as a tooltip. GMs receive a native `button.pneuma-evasion-override` ("Allow evasion") in `.pneuma-result-gm-actions` below the note, before damage or follow-up effects start. It is added only for GMs on visible cards; no existing selectors are removed. The override moves `resolved` back to `waiting`, retaining native attack/Evasion markup and existing pending controls, then returns to `resolved` after the choice. The resolved note becomes "GM allowed evasion". Example: `.pneuma-combat-message .pneuma-cannot-evade { font-size: 0.8em; }`. The previously revealed attack dice are not replayed when overridden defense resolves.

## Roll shortcut

Existing roll controls retain their native nodes, selectors, state and visibility rules. Shift-click uses a direct native roll, including pending Evasion, area responses, Brawling, instant resistance, group rolls and damage. Normal damage clicks open roll options; `.pneuma-result-damage` documents Shift-click in its tooltip. Required input/selection dialogs remain. Application controls still use Shift-click for application options; they do not initiate a roll. No styling selectors were removed.

The single-target `.pneuma-evasion-override` is included in the shared chat-button selector and receives `.pneuma-chat-button[data-chat-role="gm"]`, the GM badge, native button behavior, Evasion icon and shared hover/focus/busy presentation. Foundry supplies sizing and alignment. The two GM overrides share one wrapping row. Example: `.pneuma-evasion-override[data-chat-role="gm"]`. AoE does not currently expose this override.

## Self-ICE breach

Breach results reuse `.pneuma-quickhack-card`, its native `.rollcard` and `.cpr-block` classes, heading, roll, and result sections. `data-state="success"`/`"failure"` tracks the Interface outcome. Detail reports cleared/total walls and the manually spent one-Net-Action cost. No effect or ejection controls are added. Cards go to source owners plus GMs (NPC rolls to GMs). Existing selectors remain. Example: `.pneuma-quickhack-card[data-state="success"] .pneuma-quickhack-detail`. The target HUD uses its existing `.combat-weapon-name` controls for Breach and the GM progress override; QuickHack buttons remain disabled until all walls clear.

Non-roll self-action reports use a plain paragraph `.pneuma-self-action-report` within the native chat message, with an escaped actor name and native speaker/roll-mode visibility. Extinguish reports only after fire clears, with no extra buttons or card sections. Example: `.message-content .pneuma-self-action-report`. Existing roll and grapple cards are unchanged.

Get Up reuses `.pneuma-self-action-report` after Prone clears, reporting the character name and Action cost. It has no roll, controls, state selectors, or additional sections; native chat markup and roll-mode visibility are retained. In the Self Actions menu, `[data-self-action="getUp"]` appears only for prone characters without a trained Martial Art; trained characters retain MA Recovery. No selectors are removed.

GM cleanup notices use `.pneuma-status-cleanup-card`, containing one explanatory paragraph and a native `button[data-status-cleanup][data-gm-only="true"]`, decorated by the shared chat-button handler. The message is whispered to GM user IDs, and the button handler is GM-only. Saved `statusCleanup` flags retain encounter/actor scope; opening rescans current effects rather than storing a deletion list. There are no roll sections or card state selectors. Example: `.pneuma-status-cleanup-card [data-status-cleanup]`. The native FormApplication `#pneuma-status-cleanup` uses checkbox rows, blocked/disabled selections, an explicit permanent-injury opt-in, Refresh/Clear Selected controls and a result list. No existing selectors are removed.

Grapple follow-up cards preserve `flags.pneuma-combattools.grappleParticipants` source/target identities for portrait rendering. This is presentation metadata only, not active grapple state. Existing `.pneuma-grapple-card` markup, controls and message audience remain unchanged. Example portrait selector: `.pneuma-participant-rail .pneuma-exchange-defender-image` in Visual Tools. Older follow-ups without identities retain their placeholder.

Grapple presentation (released in 0.9.7): an active-rules note becomes a sibling `section.pneuma-grapple-explanation` with a heading and bulleted list. The original `.pneuma-grapple-note` is retained with `hidden`; ordinary result notes remain visible there. The module replaces the sibling during native rendering, preventing duplicate explanations. Example: `.pneuma-grapple-card + .pneuma-grapple-explanation ul`. Existing native `.rollcard`, `.cpr-block`, opposed-roll nodes, controls and winner/loser selectors remain intact; no selectors are removed.

Dice playback (released in 0.9.7): `.pneuma-grapple-rolls` still appears only after opposed Brawling resolves, with each saved native roll, including its critical dice, submitted to 3D playback after the accepted response is persisted. Grab, Escape and Break share this transition; Hold/Take/Choke/Throw/Release and rerenders add no animations. Dice audiences match the message's whisper/blind visibility, including GM replay of player self-rolls. QuickHack/Breach/ejection, area responses and attached effects use their card audience, independent of the responding client's core roll mode. Jack-In WILL defense and intentionally hidden NPC rolls remain suppressed. Damage/Group Check retries animate saved dice after the commit succeeds. These changes introduce no dice-layout selectors or controls; the existing chat result delay remains a presentation pause rather than DSN completion detection.

Reverse Damage (released in 0.9.8): only GMs see and can use the native undo control in `.pneuma-damage-applied [data-action="reverseDamage"]`. Player owners are denied by the action handler and GM request processor. Saved reversal status remains visible to card viewers; once-per-application protection is retained.

Dice reveal compatibility (0.9.9): `flags.pneuma-combattools.rollsRevealed` is set after attack/AoE/grapple saved-dice playback and on QuickHack result cards. Existing card selectors are retained.

Manual effect confirmation (unreleased): attached ordinary statuses use the existing `.pneuma-attached-effects .pneuma-instant-effect` layout and state selectors. `data-instant-action="apply"` reads Apply Effect; GM-only skip reads Unaffected. Damage does not apply those statuses or Incendiary automatically. Applied/resisted/skipped states remove pending actions; applied Sleep retains Wake on standalone cards; Extinguish uses Treatment or self actions. Per-target state remains on the originating message.

Pending effect actions share `.pneuma-effect-actions`, a flex row below the effect label, keeping Apply Effect and Unaffected together at normal chat width.
### Medical HUD and results

`[data-medical-toggle]` opens the top-level Medical control. `[data-medical-menu]` uses the existing compact panel and action-button styling; opening another menu closes it. Actions use `[data-medical-action]` and optional `[data-medical-item]`. Unavailable actions are disabled. Native skill cards retain their dice and totals; `.pneuma-medical-result` records the healer, patient, action and success/failure. Speedheal posts a receipt without a skill roll.

Medical menu update: the top-level Medical button remains available even with no eligible actions. Stabilize appears only when the patient has Needs Stabilization. Wake Using Action is inside Medical and retains its existing conscious-healer/unconscious-patient rules.

Quick Fix options: zero skill ranks do not prevent an attempt. Each native eligible First Aid/Paramedic choice appears as its own injury action with its DV; the selected skill is carried by data-medical-skill. Quick Fix remains available at full HP. Speedheal still requires missing HP.

Medical's .pneuma-medical-subheading introduces QuickFix actions; individual rows omit the repeated prefix and retain injury, skill and DV.

Skill / STAT dialog: .pneuma-skill-stat-roll holds current STAT selection and roll-under action above .pneuma-skill-filter and the existing skill table. data-skill-filter filters data-skill-name rows using hidden; favorites and native roll controls retain their indices. No chat-card markup changes.

Treatment dialog uses .pneuma-treatment-list, .pneuma-treatment-section and .pneuma-treatment-options for a scrollable reference with Stabilize, Body Crits and Head Crits headings. data-treatment-choice controls preserve native skill/role roll routing; each button shows skill and DV. No new chat-card markup.

Treatment result cards use .pneuma-treatment-card, native roll HTML inside .pneuma-roll-winner/.pneuma-roll-loser, and .pneuma-combat-outcome. flags.pneuma-combattools.medicalParticipants preserves acting token and patient token/actor identity. The metadata is available to Visual Tools; Combat Tools does not create a participant rail.

Visual Tools treatment sidebar integration (2026-10-28, local/unreleased): when the visible `.pneuma-treatment-patient` line can be represented in the existing participant rail, Visual Tools adds `.pneuma-treatment-rail` to the message and `.pneuma-relocated-heading` to that line. The rail shows actor, Treatment and patient; the native title, dice, controls and `.pneuma-combat-outcome` remain in the content. Patient portrait lookup uses `medicalParticipants.defender`/`defenderActor` with existing hidden-token and permission checks. Custom patients without UUIDs retain their saved name. CombatTools alone retains the original visible line; no source selectors were removed. Example: `.pneuma-treatment-rail .pneuma-participant-rail .pneuma-exchange-defender`.

.pneuma-stabilize-table replaces the wound dropdown; data-wound-name/data-wound-dv preserve each button's wound state and DV. .pneuma-treatment-columns arranges Crit, QuickFix and Treatment horizontally.

Medical toggle renders only when medical entries exist or canWake is true; an empty menu has no control.

Treatment columns use shrinkable tracks and bordered action groups. Scoped select/button sizing removes native margin overflow; the list scrolls vertically only.

.pneuma-treatment-list button:disabled uses reduced opacity, grayscale and no glow to make unavailable actions obvious.

.pneuma-treatment-patient-picker holds data-treatment-patient and optional data-treatment-patient-name. Custom patients have a defenderName without defender token/actor UUIDs.

Treatment preserves .message-content > .rollcard > .rollcard-top. Native root gains outcome classes; .pneuma-treatment-result follows as a sibling, with participant metadata unchanged.

QuickFix Medical entries no longer require a Medtech role, allowing the menu to appear for non-Medtech healers with eligible actions.

Audit recovery corrections (unreleased): generic .pneuma-instant-effect[data-effect="status"] cards retain the existing Apply Effect and GM-only Unaffected controls; their requests now pass through the same dispatcher as instant effects. No selectors or native classes were removed.

AoE rows keep .pneuma-aoe-card/.pneuma-aoe-target and existing native inline roll markup. [data-aoe-action="retryResponse"] is Retry saved response: it is disabled while the response is rolling without a locally retained result, enabled on the original rolling client after evaluation, and removed after commit succeeds. A completed row can briefly carry it while an interrupted acknowledgement is retried. Ownership and card visibility checks remain unchanged; other clients cannot replay a locally cached result. Example: .pneuma-aoe-target[data-state="rolling"] [data-aoe-action="retryResponse"]:disabled.

Medical result cards retain .pneuma-treatment-card, .pneuma-treatment-result and medicalParticipants flags. Paid checks publish before patient mutation so the native Success/Fail result survives a failed GM confirmation. The outcome describes the check; an application error is reported through the existing notification. Saved retries do not create another card. SpeedHeal's menu label becomes Resume SpeedHeal only for the healer with an interrupted dose; the administered card is posted after successful completion.

## Damage and effects contract

Current local implementation, unreleased, 2026-10-04. This section consolidates the iterative damage/effect layout notes.

The order is attack/defense resolution, damage roll with effect selection, then damage application and effects beneath the roll. AoE evade, Cover Up and Don't Evade remain attack-resolution controls. Effect-only attacks omit damage and use the lower effects section. QuickHack retains its existing separate native damage audience; grapple and injury workflows retain their direct-HP summaries.

The damage-application action for the controlled token is labeled **Selected Token**, retaining `data-pneuma-damage-target="selected"` and the existing selection/ownership checks.

Manual **0d6 (effects only)** cards retain `.pneuma-manual-card[data-manual-kind="damage"]`, the native `.rollcard` and `.cpr-block` classes, and the existing roll visibility. The roll section shows the effects-only label and `.pneuma-damage-effects-slot` without dice, armor or injury controls. The roller or GM chooses effects. The **Apply effects** section uses `.pneuma-apply-damage[data-pneuma-damage-target="selected"]:disabled` until an effect is chosen. Applying uses the usual selected-token ownership check, locks the picker and records the target. Follow-up controls appear in the effects section.

Normal/manual selection uses .pneuma-damage-effects-slot inside the damage-roll body. AoE uses .pneuma-aoe-effects-picker in the same position. Both use renderDamageStatusPicker: three editable slots, or .pneuma-damage-status-locked glyphs after resolution starts. Repeated rendering replaces slots. All slots are disabled while a picker/save is active. The server and client share the first-resolution lock; per-target resistance and application remain available after selection locks.

Ignite maps to On Fire (Mild); EMP/Microwaver picker aliases map to EMP. Existing source-specific resistance, duration and disabling rules remain. Legacy identifiers are accepted without duplicate selections. Native ammunition effects preselect their canonical entries.

| Scope | Structure and behavior |
| --- | --- |
| .pneuma-aoe-resolution-target | Mini-portrait, target name, damage action/receipt, optional right-most damage GM override. No blank GM column. |
| .pneuma-aoe-target-effects | Full-width stack beneath the target line. Single/manual attached results group by actor/token under .pneuma-attached-target; its h4 shows only the actor name beneath the section's Effects heading. |
| .pneuma-aoe-inline-effect | Named row with effect-colored left border, resistance when applicable, Apply/status, and optional right-most GM controls. |
| .pneuma-effect-resistance | Resist button becomes its native numeric disclosure. Opening it places text-only calculation data across the row below the actions. |
| .pneuma-effect-application | Explicit Apply button retaining the native/specific glyph. Pending prerequisites disable it with an explanation. Applied state becomes the glyph alone with a state tooltip and accessible label; resisted/unaffected retain their shield/ban indicators. |
| .pneuma-effect-gm-controls | Direct buttons inside a span. Empty groups and tracks collapse. Saved menu wrappers are flattened by moving live controls. |
| .pneuma-instant-damage | Compact effect-generated damage shares the named effect line with resistance: name, Resist total, Damage total, application/status and optional right-most GM control. Its total expands to full-width text below the effect line. Standalone instant cards retain damage-first ordering. |
| .pneuma-applied-details | Clicking the native .pneuma-applied-number expands the calculation across the target grid, before effects. Native Undo remains beside the total inside the original receipt. |

instant-content.ts owns standalone, attached and pending incendiary markup. Pending incendiary shows a disabled Apply placeholder awaiting penetrating damage; it emits no resistance or GM application action. Legacy duplicate state-label spans are hidden with display:none; current compact rows expose states through glyph labels/tooltips without off-screen positioned nodes. Native chat/sidebar sizing remains untouched.

Effect icons use --pneuma-effect-icon-filter and --pneuma-effect-symbol-color. Selected slot images have transparent backgrounds, no border and no shadow; the button owns its themed surface. Dialog image wells retain their native styling. No source assets or actor status catalog entries change.

Extinguish is absent from attack/effect cards and remains a Treatment/self Action. Legacy card Extinguish controls are removed during binding. Wake remains available on standalone Sleep cards.

Native dice/classes, data-instant-scope, data-aoe-action/data-aoe-target, receipt ancestry, reversal identities, Cover Up/injury notes and permission checks remain. Existing saved split target rows are migrated without reconstructing native dice. bindCardAction replaces only its own previous listener on repeated instant/AoE/EMP/QuickHack/injury/cleanup/evasion binding; native and third-party listeners remain. QuickHack's master-off capture guard is installed once per root.

Examples: .pneuma-aoe-inline-effect:has(> .pneuma-effect-gm-slot button), .pneuma-aoe-target-damage .pneuma-applied-details. Participant-rail dimensions remain unchanged. Automated coverage and live-verification limits are recorded in [the card cleanup audit](audits/2026-10-04-card-cleanup.md).

### Audit consolidation: controls and disclosures

Button decoration uses `data-chat-action` where no workflow action attribute exists, `data-chat-state="applied"` for completed controls, and optional `data-chat-icon`. Existing `data-aoe-action`, `data-instant-action`, `data-quickhack-action`, explicit GM flags and known native control classes remain valid. Translated labels do not determine role, icon or completion. An observer is installed only for a module card or a root containing module controls; it processes changed controls and inserted subtrees.

`.pneuma-chat-button[data-chat-role]` owns common geometry. Component variants supply `--pct-control-width`, `--pct-control-min-width`, `--pct-control-height`, `--pct-control-padding`, `--pct-control-margin` and `--pct-control-gap`; the public `--pneuma-chat-button-*` theme tokens remain defaults. Effect slots use `--pneuma-effect-slot-size` (24px) for their grid and button height, with zero margin. Necessary hover/contrast protections remain scoped to module controls.

Compact effects normalize saved native roll HTML once per rendered disclosure. The native `<details><summary>` stays in its resistance/damage action cell. `.pneuma-inline-roll-details.pneuma-details-region` moves to a direct child of `.pneuma-aoe-inline-effect`, spans all columns below that line, and uses `[hidden]` when collapsed. `summary[aria-controls]` links it to the region; `aria-expanded` follows the native toggle. `.pneuma-calculation-text` contains saved calculation/modifier text without nested dice art or frame markup. Saved flags retain the original HTML; no roll is recalculated. Standalone disclosures and primary attack/damage dice remain native. Resistance and damage can both remain open; their full-width regions stack independently. Compact summaries and generated applied-damage totals carry `data-pvt-popover="native"`, preserving their click expansion through the existing presentation decorator's processed-total guard.

**Selector topology change:** `.pneuma-effect-resistance .pneuma-inline-roll-details` and `.pneuma-instant-damage .pneuma-inline-roll-details` no longer match expanded compact bodies. Use `.pneuma-aoe-inline-effect > .pneuma-details-region` or the summary's `aria-controls`. Existing class names are retained, but native decorative descendants are absent inside these normalized compact regions.

Native applied-damage receipts retain their full ancestry and Undo controls. Their containers share target columns using `subgrid`, with an explicit 28px target line and independently growing disclosure/note rows. They no longer require a nested `display:contents` chain. `.pneuma-applied-details` remains native, scoped by `data-visible-element`, and precedes the target's effects. GM visibility and effect-selection locks are unchanged.

Compact effect rows use named grid columns for resistance, damage, application and GM actions. Optional resistance/damage/GM tracks exist only when those controls/results are present; no blank column is reserved. `.pneuma-instant-damage` groups the damage label and native disclosure total on that same line. Example: `.pneuma-aoe-inline-effect > .pneuma-instant-damage`. This supersedes the separate generated-damage row for compact target effects. Normal/manual attached targets and AoE share this renderer; permissions, state labels, effect mechanics and locked selections remain unchanged.

Compact effect artwork source (2026-10-04, unreleased): .pneuma-aoe-inline-effect > .pneuma-details-region[data-pneuma-roll-html] retains the original evaluated native HTML before its visible children become .pneuma-calculation-text. summary[aria-controls] still references that region; native click state and data-pvt-popover="native" are retained. Example selector: .pneuma-aoe-inline-effect > .pneuma-details-region[data-pneuma-roll-html]. Visual Tools reads this rendered DOM source for hover dice; the attribute contains the already-rendered roll, with no fresh evaluation or audience expansion.

### Combat-end summary (2026-10-07)

Public `.pneuma-status-cleanup-card` now includes `.pneuma-combat-summary` before the existing `[data-status-cleanup]` button. Plain paragraphs and a player-injury list show round reached, participants, recorded crits, defeat state and observed cleanup effects. Text is escaped; no native controls or selectors are removed. The card is public (no whisper recipients, not blind); the cleanup button is removed on non-GM clients and cleanup mutations remain GM-only. Example: `.pneuma-status-cleanup-card .pneuma-combat-summary`.

### Focused combat snapshot and copy (2026-10-07)

`.pneuma-status-cleanup-card .pneuma-combat-summary` now renders final player condition, relevant NPC conditions/injuries, recorded injury additions and actual recognized-condition cleanup. The prior arbitrary remaining-effects paragraph is removed. `[data-copy-combat-summary]` is public and copies the frozen `combatReport` message flag as Discord Markdown; `[data-status-cleanup]` remains GM-only. Native cleanup handlers and selectors are retained. All interpolated HTML is escaped. Example selector: `.pneuma-status-cleanup-card [data-copy-combat-summary]`.

Discord copy button theming (2026-10-07, local/unreleased): [data-copy-combat-summary] joins the shared chat-control selector and uses the copy glyph. It receives the existing pneuma-chat-button theme classes and public/player role metadata; cleanup remains GM-only.

Compact chat versus detailed Discord snapshot (2026-10-07, local/unreleased): chat shows encounter/round/counts, brief player HP/injury totals, urgent stabilization needs and outcome totals. Detailed condition/injury names, recorded additions, cleared-condition names, scene and UTC timestamp remain in the saved Discord Markdown export. No underlying report data or copy/cleanup permissions change.

Autofire outcome multiplier: `.pneuma-resolution-card .pneuma-result-summary .pneuma-autofire-multiplier` is an inline read-only span within the existing result bar. It appears only on resolved autofire outcomes with a known native maximum (or ×0 for a miss). No controls, visibility permissions or existing selectors change. Example: `.pneuma-resolution-result .pneuma-autofire-multiplier { font-weight: bold; }`.

Damage roll controls retain existing selectors and permissions. `.pneuma-result-damage[data-action="pneumaRollDamage"]` and AoE `[data-aoe-action="damage"]` roll immediately on click; Shift-click opens the native damage modifier dialog. Titles describe these gestures. No markup or class removal.

Vehicle CTH integration: SceneTools appends Configure and Enter/Exit controls inside `.pneuma-combat-column` after CTH rendering. Controls retain native `.control-icon` markup; Configure is GM-only. No chat-card markup changes.

CTH attack selection (2026-10-14): `.pneuma-combat-menu` ROF 2 rows add a native `button.combat-weapon-mode[data-attack-mode="attack"][data-attack-count="2"]` labeled `x2`, immediately after Aimed Shot. Mode columns flow at 24px beside the flexible weapon name. Existing selectors remain. Selecting an enabled attack clears the native Token HUD before opening the workflow. Two ordinary attacks create independent existing resolution cards; chat-card markup, response permissions and visibility rules are unchanged. Example: `#token-hud .pneuma-combat-menu [data-attack-count="2"]`.

Shared status-picker API: external scene workflows can open the existing `.pneuma-damage-status-picker` through `api.statusPicker.choose`, restricting allowed IDs to their supported native effects. Existing category and choice selectors, icons, radio controls, chat-card markup and permissions are unchanged. Selection alone performs no Actor writes. Example retained selector: `.pneuma-damage-status-picker .pneuma-effect-category summary`.
# Scene effect cards

Hazard effect cards use `.rollcard.pneuma-scene-effect-card`, with native `.rollcard-top` and `.cpr-block` heading classes. Their message receives `.pneuma-combat-message[data-pneuma-card-kind="sceneEffect"]`. Shared sections are `result`, optional `damage-roll` (the shared effect amount), and `effects`. Native `Roll.render()` dice markup is retained inside the amount section.

The root has `data-state="pending|resolved"`; each `.pneuma-scene-effect-target` has `data-state="ready|applying|applied|review"`. Controls use `data-scene-effect-action="roll|apply"`, with `data-row` for target application. Only the active GM sees actionable controls, subject to native message/blind-roll visibility. Provider result summaries and errors are escaped text. Review/applying rows have no retry button. Completed condition-spawn rows contain only the result.

Example: `.pneuma-scene-effect-card .pneuma-scene-effect-target[data-state="review"]`. No existing selector was renamed or removed.

### Scene-effect avoidance

The `.pneuma-scene-effect-card` retains native `rollcard`/`cpr-block` structure and existing result, damage-roll and effects sections. Each `.pneuma-scene-effect-target` now supports `data-state="avoided"` as a completed state alongside `applied`; the card becomes resolved when every row is completed. `data-scene-effect-action="avoid"` appears only for pending skill/DV checks and is bound only for the target owner or GM. Native roll HTML and the automatic pass/fail total appear in that target row. Shared amount and effect application controls remain active-GM-only. Avoidance cards are public so affected players can respond regardless of the GM default roll mode. Example: `.pneuma-scene-effect-target[data-state="avoided"]`. Existing selectors remain available.

CTH weapon hover text: .combat-weapon-name uses the full weapon name without an Attack: prefix; ammunition binding appends Right click to reload. No layout or selector changes.

Ranged heading hover: .pneuma-target-menu[data-open="attack"]:has(.combat-heading:hover) shows .combat-ammo-count in the mode-control columns and hides the row mode/ammunition controls. Labels use data-weapon-ammo-count, native magazine values, and the loaded ammo type followed by (x / y), with only the type ellipsized inside a fixed 96px area. Pointer exit restores normal controls through CSS without changing disabled or reload-menu state.

## Hazard effects (unreleased)

`.rollcard.pneuma-scene-effect-card` retains native top/cpr-block markup, result/damage-roll/effects sections and pending/resolved state. Target rows `.pneuma-scene-effect-target[data-scene-damage-row]` expose ready/applying/applied/avoided/review. Damage reuses `.pneuma-damage-result`, native dice details, recorded-target `.pneuma-apply-damage`, `.pneuma-damage-application-box` and captured `.pneuma-damage-applications` receipts/Undo. Only the active GM sees damage controls after avoidance; target owners may roll avoidance. No selected-target bolt is offered.

`[data-scene-effect-action]` and SceneTools approval `[data-trap-action]` controls now join the shared `.pneuma-chat-button` skin and theme tokens. Scene effect roll/apply and hazard approval controls carry GM role; avoidance retains player role. Existing action selectors are retained. Example: `.pneuma-scene-effect-card [data-scene-effect-action="avoid"]`.


### Hazard damage and attached effects

The root now also carries .pneuma-resolution-card. Visual Tools lays its damage/effects sections out at full width, preserving native roll wrappers, dice actions, captured receipts and Undo. The outer heading uses the effect label; the redundant top-level result section is removed for scene-effect cards. Per-target .pneuma-damage-effects-slot hosts the standard three Add effects controls. Active GM selections persist through damageStatuses, lock when resolution starts, and feed the existing damage pipeline. Damage is applied before CT creates its normal resistance/application cards for attached effects. Configured hazard avoidance remains a separate pre-damage check. Native message visibility and owner/GM avoidance permissions remain unchanged. Example: .pneuma-scene-effect-card .pneuma-damage-effects-slot.


Hazard activation ChatMessage UUID links within .pneuma-trap-card join .pneuma-chat-button, using the normal action palette without a GM badge. Both data-uuid ChatMessage paths and native data-type=ChatMessage anchors are recognized. Native content-link classes, data attributes and navigation handlers remain intact; unrelated document links are unchanged. Example: .pneuma-trap-card a.content-link.pneuma-chat-button.

### Per-application armor ablation control

Completed `.pneuma-critical-row` rows replace the pending label with a `details > summary` containing the roll total and injury name. The GM-only `.pneuma-critical-reroll` button enables a replacement roll while retaining the current result until rolled. Controls retain tooltips and accessible labels.

Critical injuries use a .pneuma-critical-row beneath the damage controls, or within .pneuma-aoe-target-effects for each hit AoE defender. The pending .pneuma-apply-critical button rolls and applies the injury. The completed row shows a native details/summary disclosure with the total, injury name and saved native roll/details. GM or target ownership controls injury requests. Applied results persist across rerenders. Example selector: .pneuma-critical-row > details. The previous injury placement beside the damage button is superseded.

When ablateBlockedHits is enabled, damage cards include a `.pneuma-ablate-armor` toggle within `.pneuma-armor-controls`, including when the other armor controls are hidden. Label: Always Ablate. Its `aria-pressed="true"` default uses the shared chat toggle styling; `false` restores normal ablation rules without changing SP or suppressing penetrating-hit ablation. It applies to native CPR damage cards and managed attack/manual/AoE damage. Existing zero-ablation and armor-bypass behavior remains. Example: `.pneuma-armor-controls .pneuma-ablate-armor[aria-pressed="false"]`.


Normal attacks append .pneuma-damage-injuries after .pneuma-resolution-damage-apply .pneuma-damage-applications. Its .pneuma-critical-row children contain the existing injury controls and saved results. Visibility and ownership checks remain in renderDamage. Native result markup and injury controls are retained. Example selector: .pneuma-resolution-damage-apply .pneuma-damage-injuries > .pneuma-critical-row.

Normal-attack recipient rows now render the target label, damage action, and critical-injury action in that order, with aligned button columns. Saved injury results and GM reroll controls stay below damage outputs in .pneuma-damage-injuries. Completed injuries show a disabled injury action until reroll is allowed.

Within `.pneuma-combat-message .pneuma-damage-controls > .pneuma-damage-recipient`, the label occupies column 1 and the damage/critical actions occupy columns 2/3 of the same row. Explicit placement also supports older saved markup with the damage action before the label. Example selector: `.pneuma-damage-recipient > .pneuma-damage-recipient-label`. Selectors, native controls, and permission/disabled states are unchanged.

Normal-attack saved injury results now nest directly beneath the matching token damage card. Damage cards expose data-damage-target, derived from application IDs and selected-target UUIDs. One injury result attaches to the latest matching application. An injury without matching damage retains an explicitly named fallback below the outputs. This supersedes the separate combined injury-results block.

### Flat damage and GM reset (2026-11-11)

Ordinary exchange cards (`.pneuma-combat-message`) and shared area cards (`.pneuma-aoe-card`) attach `.pneuma-bonus-damage input` with a Set bonus button beneath the rolled result, before application for the attacker's owner or GM. The GM reset button appears in ordinary recovery controls or the area action row when the roll is unapplied. Example area selector: `.pneuma-aoe-actions [data-aoe-action="damageReset"]`. Native rollcard classes and state attributes are retained. Successful custom quickhacks show the description in `.pneuma-quickhack-card .pneuma-quickhack-effect`.

Exchange result summaries show Hits or Misses using the existing hit/miss spans. Participant names appear in the card header. A recovery section containing GM controls omits its visible heading and retains its accessible section label. Player-only retry sections retain their heading.

### Compact attack damage editor

On ordinary exchange and area damage cards, the native dice and final number stay in the damage roll section. A 9px pencil on a 14px button anchored inside the bottom-right corner of the number box expands a separate .pneuma-damage-editor below the native roll. Four .pneuma-damage-editor-row elements group the two armor switches, Always Ablate, the numeric bonus and the three native module effect slots. The button exposes aria-expanded. Hidden editor rows use the hidden attribute. An attacker owner or GM edits shared armor and bonus before application. The editor supersedes the inline .pneuma-bonus-damage input and legacy Half Armor SP button for these cards.

Armor/bonus rows are constructed on first expansion, or immediately when restoring an already-expanded editor for the same damage roll. The collapsed `.pneuma-damage-editor` still contains its existing effect-picker slot. Controls and selectors are unchanged, but consumers must allow these controls to appear after the chat-render hook; for example, `.pneuma-damage-editor .pneuma-armor-toggle`. No selector is removed or renamed. Native dice and totals, owner/GM edit restrictions, and the separate saved effect results remain unchanged.

The four damage editor armor buttons use .pneuma-armor-toggle with aria-pressed and a visible .pneuma-armor-toggle-state indicator.

Native damage rollcards with an Apply Damage action group their .pneuma-armor-controls under a collapsed Armor options disclosure. Example selector: .rollcard > details > .pneuma-armor-controls. CombatTools exchange and area cards use the existing pencil editor.

The ordinary and shared area damage editors include Halve Armor beside Always Ablate. It starts from the rolled half-SP value and can be changed before damage application. Full armor bypass is preserved.

AoE evasion availability (2026-11-15): existing `.pneuma-aoe-target [data-aoe-action="roll"]` buttons keep their markup, ownership and roll-visibility behavior. Their disabled state and tooltip now reflect RAW Co-Processor eligibility, shared homebrew costs/penalties and the optional per-round AoE limit. Available buttons describe the modifier and mandatory LUCK; unavailable buttons state the blocking reason. Pending actor/encounter cards refresh when usage changes. Native Evasion dialog notes display the applied modifier and mandatory fee. No card selectors are removed. Example: `.pneuma-aoe-target [data-aoe-action="roll"]:disabled`.

Inside an open damage editor, `.pneuma-damage-editor-row > .pneuma-armor-toggle` forms two equal columns. The following row contains the Bonus input and any available Effects picker. The toggles expose `aria-pressed` and the editor retains its existing edit permissions.

### Smart Ammunition second chance (v13)

The resolved exchange keeps the native roll card inside the attack section. The attacker or GM sees a single button on eligible misses. Target the button with `.pneuma-combat-outcome [data-chat-action="smartRetry"]`. After a reroll, `.pneuma-smart-history` shows the original total. The existing outcome and damage sections follow the final result.

## Hidden area targets

The shared `.pneuma-aoe-card` contains visible target rows. A GM whisper uses the same card, row, damage, and effect selectors for concealed targets and labels them **GM only · Hidden targets**. For example, `.pneuma-aoe-card .pneuma-aoe-target` selects only the rows present on that card. Both views use the same attack state and existing controls.

## Death Saves

While Death Save Automation is disabled, `body.pneuma-death-saves-off [data-death-save]` hides the actions on existing and newly rendered cards. Previous roll results remain visible.

The root is `.pneuma-death-save-card`. Pending cards use a Death Save heading and show the roll instructions. Resolved cards use the native `.rollcard-top` title and a smaller native `.roll-success` or `.roll-failure` verdict. `.pneuma-death-save-outcome` shows the outcome directly below the verdict and above the native dice and total. The GM adjustment remains below the roll. Previously posted results receive the same presentation on render.

`[data-death-save="roll"]` is visible to the assigned owner and GMs. `[data-death-save="adjust"]` is GM-only. These controls dispatch validated GM requests. The roll button is removed after application. Example selector `.pneuma-death-save-card [data-death-save="adjust"]`. The result is public chat, and the prompt is sent to the selected owner or GM.

Mortality countdown cards use the same `.pneuma-death-save-card` root with a deadline paragraph. They omit roll and penalty controls. When enabled, `[data-death-save="blaze"]` offers the assigned player and GM a confirmed choice. The GM validates ownership, the current round and episode before activation. Blaze cards show the fixed death round. Ordinary saves stop for that episode.

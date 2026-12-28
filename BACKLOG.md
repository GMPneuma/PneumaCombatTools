# Combat Tools backlog

- Crew Tools tutorial shortcut implemented locally. Verify per-player completion and replay in a live v13 world.

Foundry v13. Keep existing BL numbers stable. See [implemented features](IMPLEMENTED_FEATURES.md) and [release history](CHANGELOG.md) for completed work. Earlier requests and superseding decisions are recorded in Git at `v2.0.13:BACKLOG.md`.

## High priority

- [ ] **BL-024 - Investigate NET damage and armor.** Reproduce the reported HP, SP or ablation error on a specific card. Compare the source with native CPR behavior, including physical device attacks during a run. Apply a correction only to confirmed cases.
- [ ] **BL-028 - Finish the native CPR damage refactor.** Build on the existing capture adapter. Isolate remaining CPR markup parsing and distinguish a successful Actor update from a failed card render. Test retry, Undo, visibility and older cards across ordinary, area, manual and effect damage. Preserve the actor queue and prevent a second HP change.

## Design decisions

### Combat rules and controls

- [ ] **BL-004 - Smoke exceptions.** Decide which senses or equipment bypass obscuration. Preserve the existing attack penalty and Ignore smoke option.
- [ ] **BL-005 - QuickHack mechanics.** Decide which parts of Puppet, Lure, physical Shard Ejection, NET Action spending and Neuroport handling should be automated. Custom hacks and Self-ICE/Passwall breach already exist.
- [ ] **BL-007 - Conditions.** Choose additional healing, treatment, drug or external effect workflows. Specify how each effect starts, stacks and clears.
- [ ] **BL-025 - Cycle roll visibility.** Choose the order of Public, Private GM and Self, and whether to include Blind GM. Use Foundry's roll mode and keybindings. Keep the hold-to-self shortcut independent.
- [ ] **BL-035 - Improved Smart Ammunition homebrew.** Decide whether Improved ammo needs a simplified variant and which modifiers it retains. The existing simplified rule applies to standard Smart Ammunition.

### Deferred or low priority

- [ ] **BL-006 - Interrupted QuickHacks.** Decide whether to reopen audit F2. Define how a GM can identify partially applied effects before retrying.
- [ ] **BL-008 - EMP timing.** Retain combat-end timing unless a duration and out-of-combat workflow are chosen.
- [ ] **BL-010 - Item markers.** Decide whether general marker controls and lifetimes are needed beyond existing subsystem cleanup.
- [ ] **BL-011 - Legacy QuickHack content.** Identify obsolete entries and distinguish them from user-created content before any cleanup.
- [ ] **BL-012 - Translation.** Choose guides, languages and maintainers.
- [ ] **BL-013 - Chat cards.** Review native header consistency and QuickHack reroll wording against current cards.

## Live Foundry verification

Record Foundry, CPR and module versions with GM and player results. These checks cover existing implementations.

- [ ] **BL-023, BL-027, BL-029, BL-030** - Check area settings, scatter and evasion eligibility. Verify shotgun footprints disappear after misses, relocation or the last target's damage receipt and remain while a response or application is pending.
- [ ] **BL-020, BL-031 through BL-035** - Exercise blocked-hit ablation, custom QuickHacks, bonus damage, GM reroll resets, close-combat armor and both Smart Ammunition rules. Check homebrew indicators across the relevant forms.
- [ ] **BL-036** - With automatic initiative enabled, advance a round and interrupt one roll. Verify player and NPC scores retry before Black ICE and Demons, and linked NET encounters retain the correct acting combatant.
- [ ] **BL-014, BL-022** - Check indicator profiles, hover EKG visibility and contrast on bright and dark maps at practical token sizes. Check animation performance on slower clients.
- [ ] **BL-017, BL-018, BL-019, BL-026** - Check post-combat cleanup, delayed results, medical actions and hold-to-self visibility across clients.
- [ ] Verify the guided player walkthrough in Foundry using both Next and the highlighted screenshots. The original quiz has been replaced with demonstrations for targeting, attack, evasion, damage, area response and end turn. Check GM and player diagnostics, optional submission receipts, retry and local export.
- [ ] Test Scene hazard attacks and shared status selection with the companion modules enabled.

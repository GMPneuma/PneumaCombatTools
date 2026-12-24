# Ranged evasion

Combat Tools 2.0.0 for Foundry VTT 13.

## Modes

RAW eligibility uses current REF 8+ or an installed functional Reflex Co-Processor. Evasion rolls DEX + Evasion; eligibility is separate from the roll stat. RAW adds no per-round allowance, repeated-evasion penalty or mandatory LUCK charge. Awareness, injury restrictions and attack-specific rules still apply.

No Ranged Evasion removes ranged evasion choices from Combat Tools attacks. Homebrew uses the adjacent configuration form and requires a started encounter with the participants. Main settings and the Homebrew subform save their respective values separately.

## Homebrew controls

Qualifiers are REF, Reflex Co-Processor and Solo Threat Detection. Each can qualify, grant one free evasion, and allow that grant to stack. Non-stacking free grants share one allowance; stacking grants add individually. Dependencies are normalized when saved.

After free evasions, choose a flat penalty, a cumulative -1 or -2 per additional evasion, a LUCK cost, or no further evasions. With cumulative -2 and one free evasion, the penalties are 0, -2, -4, and -6. With no free grants, the first evasion takes -2. The count resets each combat round. The native dialog labels the penalty and mandatory LUCK separately. Combat Tools records LUCK payments and encounter usage for recovery.

## Automation and scope

Automatic NPC evasion is off by default. It supports RAW and Homebrew for actors without player owners. Free and penalized attempts roll automatically within the configured limits. The GM decides on the attack card when evasion costs LUCK or area rules involve MOVE, borrowing or Cover Up. Leg injuries and EMP effects can still prevent evasion.

Combat Tools calculates the native attack first and visually holds its result until defense resolves. These rules apply to its defense cards, not a universal interception of native sheet/macro attacks. General Action spending remains manual.

Implementation: [evasion-rules.ts](../src/scripts/evasion-rules.ts), [evasion-settings.ts](../src/scripts/evasion-settings.ts), [combat-resolution.ts](../src/scripts/combat-resolution.ts), [injury-rules.ts](../src/scripts/injury-rules.ts).

## AoE eligibility and round limits

AoE has four eligibility choices: **RAW** (REF 8+ or an installed, functional Reflex Co-Processor), **Follow Homebrew Evasion**, **Homebrew: Anyone**, and **Homebrew: No one**. Injury restrictions still apply. Follow Homebrew uses the saved ranged homebrew configuration directly, regardless of the main ranged mode; both attack types consume the same free allowance and advance the same repeated-evasion penalty when using homebrew. The additional AoE modifier stacks with that penalty.

**Only 1 AoE Evasion per round** is independent and defaults off. When enabled it requires started combat and permits one completed AoE Evasion roll per actor per combat round, whether successful or failed. AoE attempts are recorded even while the limit is off. Cover Up, declined/cancelled evasions and suppressive-fire Concentration do not consume the limit. GM response reset does not refund an attempt or LUCK. New rounds restore availability; resetting combat clears usage.

Mandatory homebrew LUCK and optional native roll LUCK are charged when the AoE result is committed. Retrying an interrupted response uses its saved roll and payment receipt. Successful evaders still need to leave the area, with optional MOVE costs/borrowing. The originating encounter remains authoritative.

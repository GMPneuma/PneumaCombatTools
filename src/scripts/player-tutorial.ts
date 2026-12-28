import {CombatForm} from "./combat-form.js";

// Coordinates are percentages of the captured browser controls.
function spot(label: string, x: number, y: number, width: number, height: number, action = "click") {
  return {label, x, y, width, height, action};
}

const lessons = [
  {
    title: "Select the attacker", place: "Scene",
    text: "You play Vega. Start by left-clicking Vega on the map. Select only one token so Combat Tools knows whose weapons and skills to use.",
    image: "select", alt: "Vega on the left and the guard on the right", controls: [spot("Vega", 13.5, 28.6, 15, 36.7)],
    tip: "Click the highlighted area of each screenshot, or follow the entire demonstration with Next.",
  },
  {
    title: "Open the opponent’s controls", place: "Scene",
    text: "Vega is selected. Keep that selection and right-click the guard. This opens a set of buttons beside the guard called the token HUD.",
    image: "target", alt: "Vega is selected. Right-click the guard on the right.", controls: [spot("Guard", 55, 28.6, 15, 36.7, "right")],
    tip: "Left-clicking another token can change your selection. If you own both characters, Shift + right-click the opponent to open the combat menu.",
  },
  {
    title: "Find ranged attacks", place: "Target HUD",
    text: "Look on the right side of the guard’s token for the gun icon. Hover over it to see Ranged. Click it to show the weapons Vega can use against the guard.",
    image: "ranged", alt: "The gun icon is at the top of the guard’s action column.", controls: [spot("Ranged", 56.9, 16.3, 7.5, 18.4)],
    tip: "The menu sits beside the target, but the weapon list belongs to the attacker.",
  },
  {
    title: "Choose a weapon", place: "Target HUD",
    text: "Click the weapon name for a regular shot. Here Vega is firing a Heavy Pistol. The smaller buttons alongside a weapon offer special attacks, such as an aimed shot.",
    image: "weapon", alt: "Ranged menu showing Heavy Pistol with eight rounds.", controls: [spot("Heavy Pistol", 46.5, 42.4, 40.4, 14.3)],
    tip: "Choosing the weapon opens the Cyberpunk RED attack dialog.",
  },
  {
    title: "Confirm the shot once", place: "Attack dialog",
    text: "Check the weapon and any bonuses or penalties in the roll dialog. For this shot leave the modifiers at zero and confirm the roll.",
    image: "dialog", alt: "Sample attack dialog with zero modifiers and Confirm at lower left.", controls: [spot("Confirm roll", 14.4, 73.6, 34.6, 13.9)],
    tip: "In a real encounter, the result goes to chat. The following examples show what each player sees there.",
  },
  {
    title: "Wait for the defender", place: "Chat · Attacker view",
    text: "The shot has already been rolled. The pending attack in chat hides the total while the guard decides whether to dodge. Leave this card open and wait.",
    image: "pending", alt: "Vega attacks Guard. Waiting for defense choice.",
    tip: "The card updates after the response. Rolling again would start another attack. Some attacks resolve immediately when no defense is offered.",
  },
  {
    title: "Respond to an incoming shot", place: "Chat · Defender view",
    text: "Now you control the guard. Open the pending attack in chat. Evade rolls your Evasion skill in place of the difficulty set by range. Do not Evade keeps the range difficulty, called DV.",
    image: "defense", alt: "Pending attack with Evade on the left and Do not Evade on the right.",
    controls: [spot("Evade", 14.4, 73.7, 34.2, 12.5, "evade"), spot("Do not Evade", 51.5, 73.7, 34.2, 12.5)],
    tip: "This example uses Do not Evade. You can also preview Evade here. Check the button for a Luck cost or penalty before committing in play. Clearing a HUD alert leaves the decision pending.",
    alternate: true,
  },
  {
    title: "Read the result and roll damage", place: "Chat · Attacker view",
    text: "Follow the shot where the guard declined Evasion. Vega’s 17 beats the range DV of 15. On a hit, the attacker clicks the droplet beside the result to roll damage.",
    image: "hit", alt: "Handgun 17. The droplet beside Hits rolls damage.", controls: [spot("Roll Damage", 14.4, 62.5, 6.1, 14.8)],
    tip: "Click rolls immediately. Shift-click opens damage modifiers. On a normal miss, stop here.",
  },
  {
    title: "Apply damage to the named target", place: "Chat · Damage",
    text: "The 12 is raw damage. The guard still has full HP. Find Guard under Apply damage and click the lightning bolt on that row. This is when the game accounts for armor and updates the character.",
    image: "damage", alt: "12 damage. The first bolt applies it to Guard, the second to Selected Token.", controls: [spot("Apply damage", 68.5, 58.6, 7.1, 13)],
    tip: "The named row remembers the original target. Selected Token redirects damage to your current selection. Check with the other player or GM so only one person applies it.",
  },
  {
    title: "Check what changed", place: "Guard · Worked example",
    text: "With standard ammunition, the guard’s body armor stops 7 of the 12 damage. The remaining 5 comes off hit points (HP). Because damage got through, the armor’s stopping power (SP) drops by one.",
    image: "applied", alt: "Guard took 5 damage. HP fell from 30 to 25 and armor from 7 to 6.",
    tip: "Check the card for any remaining injury or effect prompts. The damage has already been applied.",
  },
  {
    title: "Find your row in a blast", place: "Chat · Grenade",
    text: "Later, a grenade catches Vega and an ally. Area attacks list each affected character separately. Find Vega’s name and click the running figure to attempt Evasion.",
    image: "blast", alt: "Vega’s grenade response row has a running figure and an X.", controls: [spot("Evade", 71.5, 48.7, 6.2, 9.8)],
    tip: "Your ally’s response covers only their character. Each player responds for their own token.",
  },
  {
    title: "Move clear after a dodge", place: "Chat · Grenade",
    text: "Vega dodged successfully. Click the walking icon (Move outside AoE) on Vega’s row, then choose a valid spot beyond the blast area on the map. AoE means area of effect.",
    image: "move", alt: "Vega avoided the grenade. The walking icon starts movement.", controls: [spot("Move outside AoE", 78.7, 51.2, 5.5, 9.3)],
    tip: "If your row says Hit, follow the damage and effect prompts for your character instead.",
  },
  {
    title: "Pass the turn", place: "Combat Bar",
    text: "When Vega’s portrait (V) has the active border, check any remaining movement, attacks and effect prompts. Click End Turn on the Combat Bar when you’re finished.",
    image: "turn", alt: "Vega is active. End Turn is beside the V portrait.", narrow: true, controls: [spot("End Turn", 55.3, 26.8, 26, 10)],
    tip: "End Turn requires an active GM and control of the current combatant.",
  },
  {
    title: "Follow the next turn", place: "Combat Bar",
    text: "The active indicator moves to the guard (G). Watch chat even between turns. You might need to defend or respond to an area attack.",
    image: "next", alt: "The G portrait for Guard now has the active turn border.", narrow: true,
    tip: "Choose any step above to review it. Click Done to mark the tutorial complete. You can replay it from Combat Tools settings.",
  },
];

export class PlayerTutorial extends CombatForm {
  constructor() { super({}); }
  static override get DEFAULT_OPTIONS() {
    return {id: "pneuma-player-tutorial", window: {title: "Combat Tools · Player Tutorial"},
      position: {width: 560, height: 700}};
  }
  static override PARTS = {content: {template: "modules/pneuma-combattools/templates/player-tutorial.hbs"}};

  protected override async _prepareContext() { return {lessons, base: foundry.utils.getRoute("modules/pneuma-combattools/styles/tutorial")}; }

  private async finish(): Promise<void> {
    const user = game.user as unknown as {
      isGM: boolean;
      getFlag(scope: string, key: string): unknown;
      setFlag(scope: string, key: string, value: boolean): Promise<unknown>;
    };
    const scope = "pneuma-combattools";
    const key = "playerTutorialComplete";
    if (!user.isGM && user.getFlag(scope, key) !== true) {
      try {
        await user.setFlag(scope, key, true);
      } catch {
        ui.notifications?.warn("Tutorial completion could not be saved. Click Done to retry.");
        return;
      }
    }
    await this.close();
  }

  protected override bindForm(root: HTMLElement) {
    const pages = Array.from(root.querySelectorAll<HTMLElement>("[data-lesson]"));
    const jump = root.querySelector("select")!;
    const back = root.querySelector<HTMLButtonElement>("[data-back]")!;
    const next = root.querySelector<HTMLButtonElement>("[data-next]")!;
    const show = (index: number) => {
      if (index === pages.length) {
        next.disabled = true;
        void this.finish().finally(() => { next.disabled = false; });
        return;
      }
      root.querySelector("[data-progress]")!.textContent = `${index + 1} / ${pages.length}`;
      jump.selectedIndex = index;
      pages.forEach((page, i) => { page.hidden = i !== index; });
      back.disabled = index === 0;
      next.textContent = index === pages.length - 1 ? "Done" : "Next";
      const page = pages[index]!;
      page.querySelectorAll<HTMLElement>("[data-alternate]").forEach(node => { node.hidden = true; });
      page.querySelector<HTMLElement>("[data-example]")!.hidden = false;
      root.querySelector(".pneuma-form-body")!.scrollTop = 0;
      page.querySelector("h3")!.focus({preventScroll: true});
    };
    pages.forEach((page, index) => {
      page.querySelectorAll<HTMLButtonElement>("[data-demo]").forEach(button => {
        const action = button.dataset.demo;
        if (action === "right") button.addEventListener("contextmenu", event => {
          event.preventDefault();
          show(index + 1);
        });
        button.addEventListener("click", event => {
          if (action === "right" && event.detail !== 0) return;
          if (action === "evade") {
            page.querySelector<HTMLElement>("[data-example]")!.hidden = true;
            const alternate = page.querySelector<HTMLElement>("[data-alternate]")!;
            alternate.hidden = false;
            alternate.querySelector("button")!.focus();
          } else if (action === "repeat") show(index);
          else show(index + 1);
        });
      });
    });
    jump.addEventListener("change", () => show(jump.selectedIndex));
    back.addEventListener("click", () => show(jump.selectedIndex - 1));
    next.addEventListener("click", () => show(jump.selectedIndex + 1));
    show(0);
  }
}

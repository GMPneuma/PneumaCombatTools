import type {NativeSettingScope} from "./user-scope.js";
const MODULE = "pneuma-combattools";
type PlayersMode = "online" | "all" | "minimized";
declare global {interface SettingConfig {"pneuma-combattools.playersMode": PlayersMode}}
const mode = (): PlayersMode => game.settings!.get(MODULE, "playersMode");
const nextMode = (value: PlayersMode): PlayersMode => value === "online" ? "all" : value === "all" ? "minimized" : "online";
const names = {online: "Online", all: "All", minimized: "Minimized"};
const actions = {online: "Show all players", all: "Minimize players", minimized: "Show online players"};

const bound = new WeakSet<HTMLElement>();
let pending = false;

export function decoratePlayers(app: foundry.applications.ui.Players.Any, root: HTMLElement): void {
  const current = mode();
  const button = root.querySelector<HTMLButtonElement>("#players-expand");
  if (!button) return;
  app.toggleExpanded(current === "all");
  root.classList.toggle("pneuma-players-minimized", current === "minimized");
  button.setAttribute("aria-expanded", String(current !== "minimized"));
  button.setAttribute("aria-label", "Players: " + names[current] + ". " + actions[current]);
  button.title = actions[current];
  if (bound.has(button)) return;
  bound.add(button);
  button.addEventListener("click", async event => {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;
    pending = true;
    try { await game.settings!.set(MODULE, "playersMode", nextMode(mode())); }
    catch (error) { ui.notifications?.error(String(error)); }
    finally { pending = false; }
  });
}

export function registerPlayersControl(): void {
  game.settings!.register<string, typeof MODULE, "playersMode">(MODULE, "playersMode", {
    scope: "user" as NativeSettingScope, config: false, type: String, default: "online",
    onChange: () => {
      const players = ui.players;
      if (players?.element) decoratePlayers(players, players.element);
    },
  });
  Hooks.on("renderPlayers", decoratePlayers);
}

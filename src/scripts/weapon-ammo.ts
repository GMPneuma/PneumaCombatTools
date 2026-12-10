import type { EquipmentItem } from "./weapon-data.js";

/** Bows retain their existing load-and-continue workflow. */
export function gunAmmo(item: EquipmentItem) {
  const data = item.system;
  if (!data.isRanged || ["bow", "thrownWeapon", "unarmed", "martialArts"].includes(data.weaponType ?? "")
    || (data.weaponType ?? "").toLowerCase().includes("melee") || !data.magazine || !(data.magazine.max > 0)) return undefined;
  return { rounds: Math.max(0, Number(data.magazine.value) || 0), capacity: Number(data.magazine.max) };
}
function burstRounds(item: EquipmentItem, mode: string): number | undefined {
  if (mode !== "autofire" && mode !== "suppressive") return undefined;
  if (typeof game === "undefined" || !game.modules?.get("sanctum-sof45")?.active) return 10;
  const flags = item.flags as { world?: { bulletsAutofire?: unknown } } | undefined;
  const configured = flags?.world?.bulletsAutofire;
  const rounds = typeof configured === "number" || typeof configured === "string"
    ? Math.floor(Number(configured)) : NaN;
  return Number.isFinite(rounds) && rounds >= 1 ? rounds : 10;
}

export function ammoBlocks(item: EquipmentItem, mode: string): boolean {
  const ammo = gunAmmo(item);
  return !!ammo && ammo.rounds < (burstRounds(item, mode) ?? 1);
}
interface Loadable extends Item {
  _getLoadedAmmoProp?(prop: string): unknown;
  reload(): Promise<unknown>;
  load(): Promise<unknown>;
  getMagazineSpace(): number;
  getInstalledItems(type: string): Item[];
}
const busy = new Set<string>();
function reloadReason(item: Loadable): string {
  if (item.getMagazineSpace() <= 0) return "Magazine full";
  const ammo = item.getInstalledItems("ammo")[0];
  return ammo && Number(foundry.utils.getProperty(ammo, "system.amount")) <= 0 ? "No reserve ammunition" : "";
}
export async function weaponAmmoAction(actor: Actor, id: string, action: "reload" | "change") {
  const item = actor.items.get(id) as Loadable | undefined;
  if (!actor.isOwner || !item || !gunAmmo(item as unknown as EquipmentItem) || busy.has(item.uuid)) return;
  if (action === "reload") {
    const reason = reloadReason(item);
    if (reason) { ui.notifications!.warn(reason); return; }
  }
  busy.add(item.uuid);
  try { await (action === "reload" ? item.reload() : item.load()); }
  finally { busy.delete(item.uuid); }
}

export function refreshWeaponAmmo(root: HTMLElement, actor: Actor) {
  root.querySelectorAll<HTMLElement>("[data-weapon-ammo]").forEach(row => {
    const item = actor.items.get(row.dataset.weaponAmmo!) as Loadable | undefined;
    const ammo = item && gunAmmo(item as unknown as EquipmentItem);
    if (!item || !ammo) return;
    const count = row.querySelector<HTMLElement>("[data-weapon-ammo-count]");
    if (count) {
      const type = String(item._getLoadedAmmoProp?.("type") ?? "");
      const key = `CPR.global.ammo.type.${type}`;
      const translated = type ? game.i18n?.localize(key) : undefined;
      const label = type ? (translated && translated !== key ? translated : type) : "Unloaded";
      count.querySelector<HTMLElement>('[data-ammo-type]')!.textContent = label;
      count.querySelector<HTMLElement>('[data-ammo-quantity]')!.textContent = `(${ammo.rounds} / ${ammo.capacity})`;
      count.title = `${label} (${ammo.rounds} / ${ammo.capacity})`;
    }
    const pending = busy.has(item.uuid);
    const showAmmo = ammo.rounds === 0 || row.dataset.ammoOpen === "true";
    row.querySelectorAll<HTMLButtonElement>("[data-attack-mode]").forEach(button => {
      const required = burstRounds(item as unknown as EquipmentItem, button.dataset.attackMode!);
      const blocked = ammo.rounds < (required ?? 1);
      button.setAttribute("aria-disabled", String(blocked || pending || button.dataset.unavailable === "true"));
      // Keep the weapon name focusable/right-clickable even when empty.
      if (!button.classList.contains("combat-weapon-name")) {
        button.disabled = blocked || pending || button.dataset.unavailable === "true";
        button.hidden = showAmmo;
      }
      button.title = !blocked ? button.dataset.originalTitle!
        : required === undefined ? "Empty — Right click to reload"
        : required === 1 ? "Requires 1 round" : `Requires ${required} rounds`;
    });
    const menu = row.querySelector<HTMLElement>(".combat-ammo-menu")!;
    menu.hidden = !showAmmo;
    const reason = reloadReason(item);
    const reload = menu.querySelector<HTMLButtonElement>('[data-ammo-action="reload"]')!;
    reload.disabled = !actor.isOwner || pending || !!reason;
    reload.title = reason || "Reload current ammunition";
    menu.querySelector<HTMLButtonElement>('[data-ammo-action="change"]')!.disabled = !actor.isOwner || pending;
  });
}
export function bindWeaponAmmo(root: HTMLElement, actor: Actor) {
  root.querySelector('.pneuma-target-menu .combat-heading')?.addEventListener('mouseenter',()=>refreshWeaponAmmo(root,actor));
  root.querySelectorAll<HTMLElement>("[data-weapon-ammo]").forEach(row => {
    const name = row.querySelector<HTMLButtonElement>(".combat-weapon-name")!;
    row.querySelectorAll<HTMLButtonElement>("[data-attack-mode]").forEach(button => {
      button.dataset.originalTitle = button.title;
      button.dataset.unavailable = String(button.disabled);
    });
    name.disabled = false;
    name.title += " — Right click to reload";
    name.dataset.originalTitle = name.title;
    const toggle = (event: Event) => {
      event.preventDefault(); event.stopPropagation();
      row.dataset.ammoOpen = String(row.dataset.ammoOpen !== "true");
      refreshWeaponAmmo(root, actor);
    };
    name.addEventListener("contextmenu", toggle);
    name.addEventListener("keydown", event => {
      if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) toggle(event);
      if (event.key === "Escape") { row.dataset.ammoOpen = "false"; refreshWeaponAmmo(root, actor); }
    });
    row.querySelectorAll<HTMLButtonElement>("[data-ammo-action]").forEach(button => button.addEventListener("click", async event => {
      event.preventDefault(); event.stopPropagation();
      if (button.disabled) return;
      try {
        const operation = weaponAmmoAction(actor, row.dataset.weaponAmmo!, button.dataset.ammoAction as "reload" | "change");
        refreshWeaponAmmo(root, actor);
        await operation;
        row.dataset.ammoOpen = "false";
      } catch (error) { ui.notifications!.error(error instanceof Error ? error.message : String(error)); }
      finally { refreshWeaponAmmo(root, actor); }
    }));
  });
  refreshWeaponAmmo(root, actor);
}

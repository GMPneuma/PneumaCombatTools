import { combatCardKind, canRenderCombatCard, decorateSharedCard } from "./card-structure.js";

/** Keep the updated exchange in view without moving the surrounding application. */
export function scrollResolutionCard(root: HTMLElement): void {
  if (!root.isConnected || !root.getClientRects().length) return;
  const log = root.closest<HTMLElement>(".chat-scroll");
  if (!log?.clientHeight) return;
  if (root === root.parentElement?.lastElementChild) {
    log.scrollTop = log.scrollHeight;
    return;
  }
  const card = root.getBoundingClientRect();
  const viewport = log.getBoundingClientRect();
  const top = viewport.top + log.clientTop;
  const bottom = top + log.clientHeight;
  if (card.height > log.clientHeight || card.bottom > bottom)
    log.scrollTop += card.bottom - bottom;
  else if (card.top < top) log.scrollTop += card.top - top;
}
export function watchResolutionCard(root: HTMLElement, onlyLatest = false): () => void {
  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!onlyLatest || root === root.parentElement?.lastElementChild) scrollResolutionCard(root);
    });
  };
  const observer = new ResizeObserver(schedule);
  observer.observe(root);
  const log = root.closest(".chat-scroll");
  if (log) observer.observe(log);
  schedule();
  return () => { observer.disconnect(); cancelAnimationFrame(frame); };
}
export function registerResolutionScroll(): void {
  let active: {id: string; isNew: boolean; authoredHere: boolean} | undefined;
  let frame = 0;
  let disconnect: (() => void)[] = [];
  const clear = () => {
    disconnect.forEach(stop => stop());
    disconnect = [];
  };
  const attach = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      clear();
      if (!active) return;
      const {isNew, authoredHere} = active;
      const roots = document.querySelectorAll<HTMLElement>(
        '.chat-scroll .chat-log > .pneuma-combat-message[data-message-id="' + CSS.escape(active.id) + '"]'
      );
      roots.forEach(root => {
        if (isNew && !authoredHere && root.closest(".chat-scroll")?.classList.contains("scrolled")) return;
        disconnect.push(watchResolutionCard(root, isNew));
      });
    });
  };
  const track = (message: ChatMessage, isNew: boolean) => {
    if (!message.id || !canRenderCombatCard(message) || !combatCardKind(message)) return;
    active = {id: message.id, isNew, authoredHere: message.author?.id === game.user?.id};
    attach();
  };
  Hooks.on("createChatMessage", message => track(message, true));
  Hooks.on("updateChatMessage", message => track(message, false));
  // A template render may finish after the update hook; bind to that replacement too.
  Hooks.on("renderChatMessageHTML", (message: ChatMessage, html?: HTMLElement) => {
    if (!combatCardKind(message) || !canRenderCombatCard(message)) return;
    if (html) decorateSharedCard(html,message);
    if (message.id && message.id === active?.id) attach();
  });
  Hooks.on("deleteChatMessage",(message: ChatMessage) => {
    if (message.id !== active?.id) return;
    active = undefined;
    cancelAnimationFrame(frame);
    clear();
  });
}

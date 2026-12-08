import {registerNativeWrapper} from "./native-wrappers.js";

/** Native ChatLog serializes renders. Wait for an earlier same-card operation before checking for duplicates. */
export function installChatRenderGuard(prototype: object): void {
  const pending = new WeakMap<object, Map<string, Promise<unknown>>>();
  const operations = (log: object) => {
    let tasks = pending.get(log);
    if (!tasks) { tasks = new Map(); pending.set(log, tasks); }
    return tasks;
  };
  const track = (tasks: Map<string, Promise<unknown>>, id: string, work: Promise<unknown>) => {
    tasks.set(id, work);
    const clear = () => { if (tasks.get(id) === work) tasks.delete(id); };
    void work.then(clear, clear);
    return work;
  };
  registerNativeWrapper(prototype, "postOne", function(wrapped, message: ChatMessage, ...args) {
    const id = message.id;
    if (!id) return wrapped(message, ...args);
    const tasks = operations(this);
    const prior = tasks.get(id);
    const post = async () => {
      await prior?.catch(() => {});
      if (this.element?.querySelector('.chat-scroll .chat-log')?.querySelector('.message[data-message-id="' + CSS.escape(id) + '"]')) return;
      return wrapped(message, ...args);
    };
    return track(tasks, id, post());
  }, "MIXED");
  registerNativeWrapper(prototype, "updateMessage", function(wrapped, message: ChatMessage, ...args) {
    const id = message.id;
    if (!id) return wrapped(message, ...args);
    globalThis.pneumaPerformance?.chatRequest(message);
    return track(operations(this), id, wrapped(message, ...args));
  }, "WRAPPER");
}

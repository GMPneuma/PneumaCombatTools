/** Import the same CPR module instance as the running system, including on hosted CDNs. */
export function cprModuleURL(path: string): string {
  const systemPath = "/systems/cyberpunk-red-core/";
  for (const script of Array.from(globalThis.document?.querySelectorAll?.<HTMLScriptElement>("script[type=module][src]") ?? [])) {
    const url = new URL(script.src);
    if (url.pathname.includes(systemPath) && url.pathname.endsWith("/cpr.js")) return new URL(path, url).href;
  }
  for (const entry of globalThis.performance?.getEntriesByType("resource") ?? []) {
    const url = new URL(entry.name);
    if (url.pathname.includes(systemPath) && url.pathname.endsWith("/" + path)) return entry.name;
  }
  return foundry.utils.getRoute(systemPath.slice(1) + path);
}

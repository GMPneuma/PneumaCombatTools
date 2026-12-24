/** NET commands travel as User flags. Keep mixed and unknown updates observable. */
export function netCommandOnly(changes?: object): boolean {
  let found = false;
  function visit(data: object, prefix = ""): boolean {
    return Object.entries(data).every(([key, value]) => {
      const path = prefix + key;
      if (path === "_id") return true;
      if (path === "flags.pneuma-nettools.request" || path === "flags.pneuma-nettools.reply") {
        found = true;
        return true;
      }
      return (path === "flags" || path === "flags.pneuma-nettools") &&
        !!value && typeof value === "object" && visit(value, path + ".");
    });
  }
  return !!changes && visit(changes) && found;
}

/** Foundry updates may mix nested objects, dotted keys and -= deletion keys. */
export function updateTouchesPath(changes: object, path: string): boolean {
  const visit = (value: object, prefix = ""): boolean => Object.entries(value).some(([key, next]) => {
    const deleted = key.split(".").some(part => part.startsWith("-="));
    const full = prefix + key.split(".").map(part => part.replace(/^-=/, "")).join(".");
    if (full === path || full.startsWith(path + ".")) return true;
    if (!path.startsWith(full + ".")) return false;
    if (deleted || next === null || typeof next !== "object") return true;
    return visit(next, full + ".");
  });
  return visit(changes);
}

/** Position and movement-accounting changes do not alter actor medical data or bar portraits. */
export function tokenPositionOnly(changes: Record<string, unknown>, prefix=""): boolean {
  return Object.entries(changes).every(([key,value]) => {
    const path=prefix ? prefix+"."+key : key;
    if (["x","y","elevation","rotation","_regions"].includes(path)) return true;
    if (["flags.pneuma-combattools.movement","flags.pneuma-combattools.aoeEscape","flags.pneuma-scenetools.vehicleFootprint"].some(root => path===root||path.startsWith(root+"."))) return true;
    return !!value&&typeof value==="object"&&!Array.isArray(value)&&tokenPositionOnly(value as Record<string,unknown>,path);
  });
}

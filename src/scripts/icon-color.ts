import {registerNativeWrapper} from "./native-wrappers.js";

export const DEFAULT_ICON_COLOR = "#ffc36a";
const isBlank = (value: unknown) => value == null || typeof value === "string" && value.trim() === "";

/** Normalize blank color submissions before field validation. */
export function installIconColorNormalization(settings: object): void {
  registerNativeWrapper(settings, "set", normalizeIconColor, "WRAPPER");
}

function normalizeIconColor(this: unknown, wrapped: (...args: any[]) => any,
  namespace: string, key: string, value: unknown, ...args: unknown[]) {
  if (namespace === "pneuma-combattools" && key === "iconColor"
    && isBlank(value)) value = DEFAULT_ICON_COLOR;
  return wrapped(namespace, key, value, ...args);
}

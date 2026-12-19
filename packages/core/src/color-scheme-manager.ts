import type { OsechiColorScheme } from "#/src/color-schemes.ts";

/** @public */
export type OsechiColorSchemeManager = {
  get: (defaultValue: OsechiColorScheme) => OsechiColorScheme;
  set: (value: OsechiColorScheme) => void;
  clear: () => void;
  subscribe: (onUpdate: (colorScheme: OsechiColorScheme) => void) => void;
  unsubscribe: () => void;
};

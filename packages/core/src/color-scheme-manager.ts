import type { OsechiColorScheme } from "#/src/color-schemes.ts";

export type OsechiColorSchemeManager = {
  get: () => OsechiColorScheme | undefined;
  set: (value: OsechiColorScheme) => void;
  clear: () => void;
  subscribe: (onUpdate: (colorScheme: OsechiColorScheme | undefined) => void) => () => void;
};

import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isGiven } from "#/src/is-given.ts";

export type ThemeEntry = {
  readonly defaultProps: Readonly<Record<string, unknown>>;
  readonly classes?: unknown;
  readonly styles?: unknown;
  readonly vars?: unknown;
};

export function themeEntryOf(theme: OsechiTheme, component: string): ThemeEntry {
  const components: unknown = theme.components;
  const entry =
    isRecord(components) && Object.hasOwn(components, component)
      ? components[component]
      : undefined;
  if (!isRecord(entry)) return { defaultProps: {} };
  const defaults = entry.defaultProps;
  return {
    defaultProps: Object.fromEntries(
      isRecord(defaults)
        ? Object.entries(defaults).filter(([key, value]) => key !== "__proto__" && isGiven(value))
        : [],
    ),
    classes: entry.classes,
    styles: entry.styles,
    vars: entry.vars,
  };
}

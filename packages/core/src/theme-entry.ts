import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isGiven } from "#/src/is-given.ts";
import { givenAttributes, nothingRefused } from "#/src/part-attributes.ts";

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

export function isLabel(label: unknown): label is string {
  return typeof label === "string" && label.trim() !== "";
}

export function labelFromTheme(theme: OsechiTheme, component: string): string | undefined {
  const { defaultProps } = themeEntryOf(theme, component);
  return [defaultProps, givenAttributes(defaultProps, "root", nothingRefused)]
    .map((given) => given["aria-label"])
    .find(isLabel);
}

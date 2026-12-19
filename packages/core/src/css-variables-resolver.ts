import { isRecord } from "#/src/box-mod.ts";
import { hiddenInAScheme } from "#/src/style-prop-table.ts";
import { schemeToggles } from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import { warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";

/** @public */
export type OsechiCssVariables = {
  /** Custom properties that hold in both schemes. */
  variables?: Readonly<Record<string, string>>;
  /** Custom properties that hold where the nearest colour scheme is light, over `variables`. */
  light?: Readonly<Record<string, string>>;
  /** Custom properties that hold where the nearest colour scheme is dark, over `variables`. */
  dark?: Readonly<Record<string, string>>;
};

/**
 * Receives the provider's theme, merged over the providers around it, and returns custom properties the provider writes, or nothing to write none, on its selector and on every colour-scheme element below it.
 * @public
 */
export type OsechiCssVariablesResolver = (theme: OsechiTheme) => OsechiCssVariables | undefined;

const customPropertyName = /^--[\w-]+$/;

const keptByTheLibrary = new Set<string>([
  ...Object.values(schemeToggles),
  ...hiddenInAScheme.map(({ property }) => property),
]);

function writableEntries(given: unknown, group: string): Map<string, string> {
  const entries = new Map<string, string>();
  if (given === undefined) return entries;
  if (!isRecord(given)) {
    warnInTheBrowserDuringDevelopment(
      () =>
        `cssVariablesResolver gave ${group} that is no record of custom properties, so none of it is written.`,
    );
    return entries;
  }
  for (const [name, value] of Object.entries(given)) {
    if (customPropertyName.test(name) && !keptByTheLibrary.has(name) && isWritableValue(value)) {
      entries.set(name, value);
    } else {
      warnInTheBrowserDuringDevelopment(
        () =>
          `cssVariablesResolver gave ${group} ${JSON.stringify(name)}: ${JSON.stringify(value)}, which is no custom property the library leaves to a consumer or has no value that can be written, so it is left out.`,
      );
    }
  }
  return entries;
}

function declarationOf(name: string, light: string | undefined, dark: string | undefined): string {
  if (light === dark) return `${name}:${light};`;
  if (light === undefined) return `${name}:var(${schemeToggles.dark})${dark};`;
  if (dark === undefined) return `${name}:var(${schemeToggles.light})${light};`;
  return `${name}:var(${schemeToggles.dark},${light})var(${schemeToggles.light},${dark});`;
}

export function resolvedDeclarationsOf(given: unknown): string[] {
  if (!isRecord(given)) return [];
  const variables = writableEntries(given.variables, "variables");
  const light = writableEntries(given.light, "light");
  const dark = writableEntries(given.dark, "dark");
  const names = new Set([...variables.keys(), ...light.keys(), ...dark.keys()]);
  return [...names].map((name) =>
    declarationOf(
      name,
      light.get(name) ?? variables.get(name),
      dark.get(name) ?? variables.get(name),
    ),
  );
}

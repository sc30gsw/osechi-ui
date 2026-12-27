import { createMemo } from "solid-js";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isQueryWidth, pixelsOf, widthOf } from "#/src/query-width.ts";
import {
  containerVariableClass,
  readerRule,
  registrationRule,
  variableProperty,
} from "#/src/style-prop-table.ts";
import { breakpointsOf } from "#/src/theme-breakpoints.ts";
import type { Variables } from "#/src/variables.ts";

const characterOutsideAClassName = /[^\w-]/g;

type Keyed = readonly (readonly [key: string, width: string])[];

export type QueriedWidths = {
  readonly query: "container" | "media";
  readonly widths: Keyed;
};

export type ContainerQueries = QueriedWidths & { readonly scope: string };

export type Used = readonly [name: string, slot: number];

export type QueryContainer = {
  readonly queries: () => ContainerQueries | undefined;
  readonly report: (used: () => readonly Used[]) => void;
  readonly rules: () => string | undefined;
};

function containerWidthOf(written: string): string {
  const parsed = widthOf(written);
  return parsed?.unit === "em" ? `${parsed.amount}rem` : written;
}

export function containerBreakpointsOf(theme: OsechiTheme): Keyed {
  return breakpointsOf(theme).widths.map(([name, width]) => [name, containerWidthOf(width)]);
}

export function containerKeysOf(
  value: unknown,
  theme: OsechiTheme,
): [key: string, width: string][] {
  if (value === undefined || value === null || typeof value !== "object") return [];
  const breakpoints = new Map(containerBreakpointsOf(theme));
  return Object.keys(value).flatMap((key): [string, string][] => {
    const width = breakpoints.get(key) ?? (isQueryWidth(key) ? key : undefined);
    return width === undefined ? [] : [[key, width]];
  });
}

export function themeWidthsOf(theme: OsechiTheme): QueriedWidths | undefined {
  const { id, widths } = breakpointsOf(theme);
  return id === undefined ? undefined : { query: "media", widths };
}

function rulesFor(queries: ContainerQueries, used: readonly Used[]): string | undefined {
  if (used.length === 0) return undefined;
  const registrations = used.map(([name, slot]) =>
    registrationRule(containerVariableClass(name, queries.scope, slot)),
  );
  const readers = queries.widths.flatMap(([, width], slot) => {
    const atSlot = used.filter(([, at]) => at === slot);
    if (atSlot.length === 0) return [];
    const read = atSlot.map(([name]) =>
      readerRule(containerVariableClass(name, queries.scope, slot), variableProperty(name)),
    );
    return [`@${queries.query} (min-width: ${width}){${read.join("")}}`];
  });
  return [...registrations, ...readers].join("");
}

function keyOf([name, slot]: Used): string {
  return `${name} ${slot}`;
}

function sameUsed(before: readonly Used[], after: readonly Used[]): boolean {
  return (
    before.length === after.length &&
    before.every(([name, slot], index) => name === after[index]?.[0] && slot === after[index]?.[1])
  );
}

function sameQueries(
  before: ContainerQueries | undefined,
  after: ContainerQueries | undefined,
): boolean {
  if (before === after) return true;
  if (before === undefined || after === undefined) return false;
  return (
    before.scope === after.scope &&
    before.query === after.query &&
    before.widths.length === after.widths.length &&
    before.widths.every(
      ([key, width], index) =>
        key === after.widths[index]?.[0] && width === after.widths[index]?.[1],
    )
  );
}

function uniqueUsed(used: readonly Used[]): Used[] {
  const seen = new Map(used.map((pair) => [keyOf(pair), pair]));
  return [...seen.values()].sort(([before, beforeSlot], [after, afterSlot]) =>
    beforeSlot === afterSlot ? before.localeCompare(after) : beforeSlot - afterSlot,
  );
}

function queriesOf(
  scope: string,
  widths: () => QueriedWidths | undefined,
): () => ContainerQueries | undefined {
  return createMemo(
    (): ContainerQueries | undefined => {
      const given = widths();
      if (given === undefined) return undefined;
      return {
        scope,
        query: given.query,
        widths: given.widths
          .flatMap(([key, width]): [string, string][] => {
            const parsed = widthOf(width);
            return parsed ? [[key, `${parsed.amount}${parsed.unit}`]] : [];
          })
          .toSorted(([, narrower], [, wider]) => pixelsOf(narrower) - pixelsOf(wider)),
      };
    },
    { equals: sameQueries },
  );
}

function placedOf(used: () => readonly Used[]): () => readonly Used[] {
  return createMemo(() => uniqueUsed(used()), { equals: sameUsed });
}

function everyPairOf(
  queries: ContainerQueries,
  descendants: Variables | undefined,
): readonly Used[] {
  const names = Object.entries(descendants?.rows ?? {}).flatMap(([name, row]) =>
    row.responsive ? [name] : [],
  );
  return queries.widths.flatMap((_, slot) => names.map((name): Used => [name, slot]));
}

function scopeOf(scope: string): string {
  return scope.replace(characterOutsideAClassName, "_");
}

export function createQueryContainer(
  scope: string,
  widths: () => QueriedWidths | undefined,
  descendants?: Variables,
): QueryContainer {
  const queries = queriesOf(scopeOf(scope), widths);
  let placed: () => readonly Used[] = () => [];
  return {
    queries,
    report(used) {
      placed = placedOf(used);
    },
    rules() {
      const current = queries();
      return current === undefined
        ? undefined
        : rulesFor(current, [...placed(), ...everyPairOf(current, descendants)]);
    },
  };
}

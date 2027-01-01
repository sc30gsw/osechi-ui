import type { CompiledPart } from "#/src/part-sources.ts";

export const defaultStablePrefix = "osechi";

export const stableClassPrefix = `${defaultStablePrefix}-`;

const ofAPart = `[class^="${stableClassPrefix}"], [class*=" ${stableClassPrefix}"]`;

export const partCondition = `:where(${ofAPart})`;

export const noPartCondition = `:where(:not(${ofAPart}))`;

export const hiddenPartRule = `[hidden]${partCondition}:not([hidden="until-found"]){display:none}`;

export function stableClass(component: string, part: string, prefix = defaultStablePrefix): string {
  return `${prefix}-${component}-${part}`;
}

export function stableClassesLike<Part extends string>(
  component: string,
  like: Readonly<Record<Part, string | CompiledPart>>,
): Record<Part, string> {
  return Object.fromEntries(
    Object.keys(like).map((part) => [part, stableClass(component, part)]),
  ) as Record<Part, string>;
}

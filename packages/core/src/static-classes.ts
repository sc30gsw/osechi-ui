import { createContext, useContext } from "solid-js";
import { stableClass, stableClassPrefix } from "#/src/stable-class.ts";

export type StaticClasses = {
  readonly prefix: string;
  readonly shown: boolean;
};

const defaultPrefix = stableClassPrefix.slice(0, -1);

export const partMark = `${stableClassPrefix}part`;

export const StaticClassesContext = createContext<() => StaticClasses>(() => ({
  prefix: defaultPrefix,
  shown: true,
}));

export function useStaticClasses(): () => StaticClasses {
  return useContext(StaticClassesContext);
}

export function staticClassesOf(
  { prefix, shown }: StaticClasses,
  names: readonly (readonly [component: string, part: string])[],
): string {
  if (!shown) return partMark;
  if (prefix === defaultPrefix) return names.map((name) => stableClass(...name)).join(" ");
  return [partMark, ...names.map(([component, part]) => `${prefix}-${component}-${part}`)].join(
    " ",
  );
}

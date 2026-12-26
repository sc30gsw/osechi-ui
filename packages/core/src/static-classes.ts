import { createContext, useContext } from "solid-js";
import { defaultStablePrefix, stableClass, stableClassPrefix } from "#/src/stable-class.ts";

export type StaticClasses = {
  readonly prefix: string;
  readonly shown: boolean;
};

const partMark = `${stableClassPrefix}part`;

export const StaticClassesContext = createContext<() => StaticClasses>(() => ({
  prefix: defaultStablePrefix,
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
  const mark = prefix === defaultStablePrefix ? [] : [partMark];
  return [...mark, ...names.map(([component, part]) => stableClass(component, part, prefix))].join(
    " ",
  );
}

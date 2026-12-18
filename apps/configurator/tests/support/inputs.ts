import * as library from "@osechi/core";
import { configuredComponents, sceneOf, specOf } from "virtual:story-controls";
import { sceneRenders } from "#/src/scenes.ts";
import type { ConfiguratorInput, Renders, Values } from "#/src/spec.ts";

const exported: Readonly<Record<string, unknown>> = library;

const initialModules = import.meta.glob<Readonly<Record<string, Values>>>("./initials/*.ts", {
  eager: true,
});

function initialOf([path, module]: [string, Readonly<Record<string, Values>>]): [string, Values] {
  const name = path.slice(path.lastIndexOf("/") + 1, -".ts".length);
  const initial = module[name];
  if (initial === undefined || typeof exported[name] !== "function") {
    throw new Error(
      `apps/configurator/tests/support/${path.slice(2)}: name the file after a component @osechi/core exports, and export its starting values as const ${name}.`,
    );
  }
  return [name, initial];
}

/** The values each component's configurator starts from, by its export name: the export named for the file of each module in `initials`. */
export const initials: Readonly<Record<string, Values>> = Object.fromEntries(
  Object.entries(initialModules).map(initialOf),
);

export { configuredComponents };

function renders(name: string): Renders {
  const component = exported[name];
  if (typeof component !== "function") throw new Error(`@osechi/core exports no ${name}.`);
  return component as Renders;
}

export function inputOf(name: string): ConfiguratorInput {
  const component = exported[name];
  const render = sceneRenders[name];
  const text = sceneOf(component);
  const initial = initials[name] ?? {};
  return {
    component: renders(name),
    name,
    props: specOf(component),
    initial,
    ...(render === undefined || text === undefined ? {} : { scene: { render, ...text } }),
  };
}

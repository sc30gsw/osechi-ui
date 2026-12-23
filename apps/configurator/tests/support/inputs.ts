import {
  configuredComponents,
  exportedComponents,
  packageNameOf,
  sceneOf,
  specOf,
} from "virtual:story-controls";
import { fileNameOf, sceneRenders } from "#/src/scenes.ts";
import type { ConfiguratorInput, Renders, Values } from "#/src/spec.ts";

const initialModules = import.meta.glob<Readonly<Record<string, Values>>>("./initials/*.ts", {
  eager: true,
});

function initialOf([path, module]: [string, Readonly<Record<string, Values>>]): [string, Values] {
  const name = fileNameOf(path);
  const initial = module[name];
  if (initial === undefined || typeof exportedComponents[name] !== "function") {
    throw new Error(
      `apps/configurator/tests/support/${path.slice(2)}: name the file after a component a component library exports, and export its starting values as const ${name}.`,
    );
  }
  return [name, initial];
}

export const initials: Readonly<Record<string, Values>> = Object.fromEntries(
  Object.entries(initialModules).map(initialOf),
);

export { configuredComponents };

function renders(name: string): Renders {
  const component = exportedComponents[name];
  if (typeof component !== "function") throw new Error(`No component library exports ${name}.`);
  return component as Renders;
}

export function inputOf(name: string): ConfiguratorInput {
  const component = exportedComponents[name];
  const render = sceneRenders[name];
  const text = sceneOf(component);
  const initial = initials[name] ?? {};
  return {
    component: renders(name),
    name,
    from: packageNameOf(component),
    props: specOf(component),
    initial,
    ...(render === undefined || text === undefined ? {} : { scene: { render, ...text } }),
  };
}

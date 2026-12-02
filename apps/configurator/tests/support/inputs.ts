import * as library from "@solix/core";
import type * as Library from "../../../../packages/core/src/index.ts";
import { configuredComponents, sceneOf, specOf } from "virtual:story-controls";
import { sceneRenders } from "#/src/scenes.ts";
import type { ConfiguratorInput, Renders, Values } from "#/src/spec.ts";

/** What each component starts with in these tests, as its stories' meta gives it in Storybook. */
export const initials: { readonly [Name in keyof typeof Library]?: Values } = {
  Box: { children: "A box" },
  Button: { children: "Save" },
  Center: { children: "Centred" },
  Container: { children: "Contained" },
  Disclosure: { label: "Details", children: "Shown when open" },
  Flex: { children: "In a row" },
  Group: { children: "In a group" },
  Modal: { label: "Settings", opened: false },
  SimpleGrid: { children: "In a grid" },
  Stack: { children: "In a stack" },
  TabsPanel: { value: "profile" },
  TabsTab: { value: "security" },
  TextInput: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
};

const exported: Readonly<Record<string, unknown>> = library;

export { configuredComponents };

function renders(name: string): Renders {
  const component = exported[name];
  if (typeof component !== "function") throw new Error(`@solix/core exports no ${name}.`);
  return component as Renders;
}

/** The configurator's input for a component, as a page builds it from what the generator serves. */
export function inputOf(name: string): ConfiguratorInput {
  const component = exported[name];
  const render = sceneRenders[name];
  const text = sceneOf(component);
  const initial: Values = Reflect.get(initials, name) ?? {};
  return {
    component: renders(name),
    name,
    props: specOf(component),
    initial,
    ...(render === undefined || text === undefined ? {} : { scene: { render, ...text } }),
  };
}

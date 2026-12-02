import * as library from "@solix/core";
import type * as Library from "../../../../packages/core/src/index.ts";
import { configuredComponents, sceneOf, specOf } from "virtual:story-controls";
import { sceneRenders } from "#/src/scenes.ts";
import type { ConfiguratorInput, Renders, Values } from "#/src/spec.ts";

/** What each component starts with in these tests, as its stories' meta gives it in Storybook. */
export const initials: { readonly [Name in keyof typeof Library]?: Values } = {
  Box: { children: "Content of a box", p: "md" },
  Button: { children: "Save" },
  Center: { children: "Centred content", h: 120 },
  ColorSchemeScript: { localStorageKey: "story-color-scheme", nonce: "story-nonce" },
  Container: { children: "Content held to the container's width" },
  Disclosure: { label: "Details", children: "Content shown when open" },
  Flex: { gap: "md", align: "center" },
  Grid: { gap: "md" },
  GridCol: { span: 6, children: "A column of six" },
  Group: { gap: "sm" },
  Modal: { label: "Settings", opened: false },
  SimpleGrid: { cols: 3, spacing: "md" },
  SolixProvider: { theme: library.createTheme({ spacing: { md: "3rem" } }) },
  Space: { h: "xl" },
  Stack: { gap: "md" },
  Tabs: { defaultValue: "inbox" },
  TabsList: { "aria-label": "Account" },
  TabsPanel: { value: "profile", children: "Profile panel" },
  TabsTab: { value: "security", children: "Security" },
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

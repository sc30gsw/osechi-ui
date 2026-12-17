import * as library from "@osechi/core";
import type * as Library from "../../../../packages/core/src/index.ts";
import { configuredComponents, sceneOf, specOf } from "virtual:story-controls";
import { sceneRenders } from "#/src/scenes.ts";
import type { ConfiguratorInput, Renders, Values } from "#/src/spec.ts";

export const initials: { readonly [Name in keyof typeof Library]?: Values } = {
  Accordion: { defaultValue: "shipping" },
  AccordionControl: { children: "Returns" },
  AccordionItem: { value: "returns" },
  AccordionPanel: { children: "Returns panel" },
  Box: { children: "Content of a box", p: "md" },
  Button: { children: "Save" },
  ButtonGroup: { "aria-label": "Actions" },
  ButtonGroupSection: { children: "42" },
  Center: { children: "Centred content", h: 120 },
  CloseButton: { "aria-label": "Close" },
  Collapse: { expanded: true },
  ColorSchemeScript: { localStorageKey: "story-color-scheme", nonce: "story-nonce" },
  Container: { children: "Content held to the container's width" },
  DirectionProvider: { children: "Inside the provider" },
  Flex: { gap: "md", align: "center" },
  Grid: { gap: "md" },
  GridCol: { span: 6, children: "A column of six" },
  Group: { gap: "sm" },
  Input: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
  InputBase: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
  InputClearButton: { "aria-label": "Clear" },
  InputDescription: { children: "A description message" },
  InputError: { children: "An error message" },
  InputLabel: { children: "Email" },
  InputPlaceholder: { children: "Pick one" },
  InputSuccess: { children: "A success message" },
  InputWrapper: { label: "Email" },
  FocusTrap: { active: false },
  Overlay: {},
  Modal: { label: "Settings", opened: false },
  ModalCloseButton: { "aria-label": "Close settings" },
  ModalRoot: { opened: false },
  SimpleGrid: { cols: 3, spacing: "md" },
  OsechiProvider: {
    theme: library.createTheme({ spacing: { md: "3rem" } }),
    cssVariablesSelector: "[data-osechi-provider-demo]",
  },
  Space: { h: "xl" },
  Stack: { gap: "md" },
  Tabs: { defaultValue: "inbox" },
  TabsList: { "aria-label": "Account" },
  TabsPanel: { value: "profile", children: "Profile panel" },
  TabsTab: { value: "security", children: "Security" },
  TextInput: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
  Transition: { mounted: true },
  UnstyledButton: { children: "Action" },
};

const exported: Readonly<Record<string, unknown>> = library;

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
  const initial: Values = Reflect.get(initials, name) ?? {};
  return {
    component: renders(name),
    name,
    props: specOf(component),
    initial,
    ...(render === undefined || text === undefined ? {} : { scene: { render, ...text } }),
  };
}

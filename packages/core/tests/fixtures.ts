import { createComponent, type JSX } from "@solidjs/web";
import { expect } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import type { StylesApiProps } from "#/src/parts.ts";
import type { DisplayPropName } from "#/src/style-prop-table.ts";
import {
  type Around,
  builtNamed,
  carriedComponents,
  type ConsumerProps,
  builtHandledKeys,
  renderBuilt,
  renderBuiltTwice,
  renderBuiltUnder,
  renderBuiltWithin,
} from "#/tests/built-library.ts";
import { elementsOf } from "#/tests/markup.ts";

type PropsOf<Component> = Component extends (props: infer Props) => unknown ? Props : never;

type TakesEachDisplayProp<Props> = {
  [Key in DisplayPropName]: Key extends keyof Props
    ? [NonNullable<Props[Key]>] extends [never]
      ? false
      : true
    : true;
}[DisplayPropName];

export type TakesDisplay<Props> =
  boolean extends TakesEachDisplayProp<Props> ? never : TakesEachDisplayProp<Props>;

type Polymorphic<Component> = "component" extends keyof PropsOf<Component> ? true : false;

export type ComponentName = {
  [Name in keyof typeof Library]: (typeof Library)[Name] extends (props: infer Props) => unknown
    ? keyof StylesApiProps<object> extends keyof Props
      ? Name
      : never
    : never;
}[keyof typeof Library];

type TakesAnything<Value> = 0 extends 1 & Value ? true : false;

type ElementValued<Props> = {
  [Key in keyof Props]-?: TakesAnything<Props[Key]> extends true
    ? never
    : JSX.Element extends Props[Key]
      ? Key
      : never;
}[keyof Props];

type Fixture<Component> = {
  tag: string;
  booleanAttribute: string;
  takesDisplay: TakesDisplay<PropsOf<Component>>;
  polymorphic: Polymorphic<Component>;
  elementProps: Record<ElementValued<PropsOf<Component>>, true | "flag">;
  props: PropsOf<Component>;
  standalone?: true;
  within?: ComponentName;
  controlPart?: string;
  wraps?: string;
  keptStyle?: Readonly<Record<string, string>>;
};

const childrenProp = "children";

const accordionItemWithControl = (() =>
  createComponent(builtNamed("AccordionItem"), {
    value: "first",
    get children() {
      return createComponent(builtNamed("AccordionControl"), { children: "Label" });
    },
  })) as unknown as JSX.Element;

export const fixtures: {
  [Name in keyof typeof Library as Name extends ComponentName ? Name : never]: Fixture<
    (typeof Library)[Name]
  >;
} = {
  Accordion: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, chevron: true },
    props: { children: accordionItemWithControl, chevron: "v", order: 3 },
  },
  AccordionChevron: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  AccordionControl: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, chevron: true, icon: true },
    props: { children: "Label", chevron: "v", icon: "i" },
    within: "AccordionItem",
  },
  AccordionItem: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { value: "first", children: "Content" },
  },
  AccordionPanel: {
    tag: "div",
    booleanAttribute: "inert",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    within: "AccordionItem",
  },
  Box: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Button: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, leftSection: true, rightSection: true },
    props: { children: "Label", leftSection: "L", rightSection: "R", loading: true },
  },
  ButtonGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Group" },
    standalone: true,
  },
  ButtonGroupSection: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Section" },
    standalone: true,
  },
  Center: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  CloseButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, icon: true },
    props: { children: "Close", icon: "X" },
  },
  Collapse: {
    tag: "div",
    booleanAttribute: "inert",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { expanded: true, children: "Content" },
  },
  Container: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Flex: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Grid: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: {
      type: "container",
      breakpoints: { xs: "20em", sm: "30em", md: "40em", lg: "50em", xl: "60em" },
      gap: { base: "xs", md: "xl" },
      children: "Content",
    },
  },
  GridCol: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { span: { base: 12, md: 6 }, children: "Content" },
  },
  Group: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Input: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      leftSection: true,
      rightSection: true,
    },
    props: {
      error: true,
      success: true,
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    controlPart: "input",
  },
  InputBase: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      description: true,
      error: "flag",
      label: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    controlPart: "input",
  },
  InputClearButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Clear" },
    standalone: true,
    wraps: "CloseButton",
    keptStyle: { "pointer-events": "all" },
  },
  InputDescription: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputError: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputLabel: {
    tag: "label",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { required: true, children: "Content" },
    standalone: true,
  },
  InputPlaceholder: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputSuccess: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputWrapper: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      children: true,
      description: true,
      error: "flag",
      label: true,
      success: "flag",
    },
    props: {
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      children: "Field",
    },
    standalone: true,
  },
  Loader: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Overlay: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Modal: {
    tag: "dialog",
    booleanAttribute: "hidden",
    takesDisplay: false,
    polymorphic: false,
    elementProps: { children: true },
    props: { label: "Label", opened: false, children: "Content" },
  },
  SimpleGrid: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: {
      type: "container",
      cols: { base: 1, "30em": 2 },
      spacing: { "20em": "xl" },
      children: "Content",
    },
  },
  Space: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Stack: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  Tabs: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  TabsIndicator: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  TabsList: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  TabsPanel: {
    tag: "div",
    booleanAttribute: "inert",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { value: "first", children: "Content" },
  },
  TabsTab: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, leftSection: true, rightSection: true },
    props: { value: "first", leftSection: "Left", rightSection: "Right", children: "Label" },
  },
  TextInput: {
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      bottomSection: true,
      description: true,
      error: "flag",
      label: true,
      leftSection: true,
      rightSection: true,
      success: "flag",
    },
    props: {
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    controlPart: "input",
    wraps: "InputBase",
  },
  UnstyledButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Label" },
  },
};

export const components = Object.entries(fixtures);

export const polymorphicComponents = components
  .filter(([, { polymorphic }]) => polymorphic)
  .map(([name]) => name);

const handledOffEveryElement = builtHandledKeys.filter((key) => key !== "class" && key !== "style");

function isComponentName(name: string): name is ComponentName {
  return Object.hasOwn(fixtures, name);
}

function attributesNamed(html: string, props: readonly string[]): string[] {
  return elementsOf(html).flatMap(({ tag, attributes }) =>
    attributes
      .filter(([name]) => props.some((prop) => prop.toLowerCase() === name.toLowerCase()))
      .map(([name]) => `<${tag}> ${name}`),
  );
}

function fixturePropsOf(name: string): ConsumerProps {
  if (!isComponentName(name)) {
    throw new Error(`packages/core/tests/fixtures.ts: add a fixture for ${name}.`);
  }
  return fixtures[name].props;
}

function aroundOf(name: string): Around | undefined {
  if (isComponentName(name) && fixtures[name].standalone) return undefined;
  const carrier = carriedComponents[name]?.carrier;
  if (carrier === undefined) return undefined;
  const within = isComponentName(name) ? fixtures[name].within : undefined;
  return {
    carrier,
    props: fixturePropsOf(carrier),
    ...(within === undefined ? {} : { within: { name: within, props: fixturePropsOf(within) } }),
  };
}

function renderGiven(name: string, given: ConsumerProps): string {
  const around = aroundOf(name);
  return around === undefined ? renderBuilt(name, given) : renderBuiltWithin(around, name, given);
}

export function renderUnderTheme(name: string, theme: object, props: ConsumerProps): string {
  return renderBuiltUnder(theme, name, { ...fixturePropsOf(name), ...props }, aroundOf(name));
}

export function renderTwiceOnOnePage(name: string): string {
  return renderBuiltTwice(name, fixturePropsOf(name), aroundOf(name));
}

export function render(name: string, props: ConsumerProps = {}): string {
  const fixtureProps = fixturePropsOf(name);
  const html = renderGiven(name, { ...fixtureProps, ...props });
  expect(
    attributesNamed(
      html,
      Object.keys(fixtureProps).filter((prop) => prop !== childrenProp),
    ),
    `${name} keeps every prop its fixture gives, but children, off its elements`,
  ).toEqual([]);
  expect(
    attributesNamed(html, handledOffEveryElement),
    "no prop that createParts handles, but class and style, reaches an element as an attribute",
  ).toEqual([]);
  return html;
}

export function readsInOneRender(name: string, prop: string): number {
  const props = fixturePropsOf(name);
  let reads = 0;
  renderGiven(
    name,
    Object.defineProperty({ ...props }, prop, {
      enumerable: true,
      get() {
        reads += 1;
        return props[prop];
      },
    }),
  );
  return reads;
}

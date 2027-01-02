import { createComponent, type JSX } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const accordionItemWithControl = (() =>
  createComponent(library.AccordionItem, {
    value: "first",
    get children() {
      return createComponent(library.AccordionControl, { children: "Label" });
    },
  })) as unknown as JSX.Element;

export const accordionFixtures = {
  Accordion: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: accordionItemWithControl, chevron: "v", order: 3 },
    keptOff: {
      multiple: true,
      value: ["first"],
      defaultValue: ["first"],
      loop: true,
      transitionDuration: 100,
      disableChevronRotation: true,
      disableCollapse: true,
      chevronPosition: "left",
      chevronIconSize: 12,
      keepMounted: true,
      keepMountedMode: "activity",
    },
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
    keepsMotionUnstyled: true,
    props: { children: "Content" },
    keptOff: { keepMounted: true, keepMountedMode: "activity" },
    within: "AccordionItem",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof accordionFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}

import { createComponent, dynamic, type JSX } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const target = (() =>
  createComponent(
    dynamic(() => "button"),
    { children: "Target" },
  )) as unknown as JSX.Element;

export const tooltipFixtures = {
  Tooltip: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true, children: "sole" },
    props: {
      label: "Saves the page",
      children: target,
      opened: true,
      withArrow: true,
      withinPortal: false,
    },
    rendersWith: ["opened"],
  },
  TooltipFloating: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true, children: "sole" },
    standalone: true,
    props: { label: "Drop here", children: target, defaultOpened: true, withinPortal: false },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tooltipFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}

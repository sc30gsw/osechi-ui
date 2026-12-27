import { createComponent, type JSX } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const { StepperStep } = (await import("#/dist/index.js")) as typeof Library;

const steps = (() =>
  ["First", "Second", "Third"].map((label) =>
    createComponent(StepperStep, { label, children: "Content" }),
  )) as unknown as JSX.Element;

const slidIn = (from: "top" | "bottom") => ({
  "-webkit-backface-visibility": "hidden",
  opacity: "1",
  transform: "translateY(0)",
  "transform-origin": from,
  "transition-duration": "220ms",
  "transition-property": "transform, opacity",
  "transition-timing-function": "var(--osechi-ease-smooth)",
});

export const stepperFixtures = {
  Stepper: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, completedIcon: true, icon: true, progressIcon: true },
    props: {
      children: steps,
      defaultActive: 1,
      completedIcon: "c",
      icon: "i",
      progressIcon: "p",
    },
  },
  StepperStep: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      children: true,
      completedIcon: true,
      description: true,
      icon: true,
      label: true,
      progressIcon: true,
    },
    props: {
      children: "Content",
      completedIcon: "c",
      description: "Description",
      icon: "i",
      label: "Label",
      progressIcon: "p",
      state: "stepProgress",
    },
    hiddenBy: { completedIcon: "state", icon: "progressIcon" },
    drawnInTheCarrier: ["children"],
    partsMissingFromServerMarkup: ["stepCompletedIcon", "stepLoader", "verticalSeparator"],
    keptPartStyles: {
      stepCompletedIcon: slidIn("top"),
      stepIconContent: slidIn("bottom"),
    },
    carrier: "Stepper",
    carrierProps: { defaultActive: 1, keepMounted: true },
    wraps: "UnstyledButton",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof stepperFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}

import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "date",
    "static",
    "size",
    "weekend",
    "outside",
    "selected",
    "hidden",
    "inRange",
    "firstInRange",
    "lastInRange",
    "renderDay",
    "highlightToday",
    "fullWidth",
    "disabled",
  ],
  parts: ["root"],
  variables: ["--day-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type DayEntry = FunctionEntry<typeof reference>;

const date = "2022-02-03";

const day = (props: Partial<PropsOf<"Day">> = {}) => fixture("Day", { date, ...props });

const steps = [
  ["xs", "30px"],
  ["sm", "36px"],
  ["md", "42px"],
  ["lg", "48px"],
  ["xl", "54px"],
] as const;

const marks = [
  ["weekend", "data-weekend"],
  ["outside", "data-outside"],
  ["selected", "data-selected"],
  ["inRange", "data-in-range"],
  ["firstInRange", "data-first-in-range"],
  ["lastInRange", "data-last-in-range"],
] as const;

const flags = [
  ["hidden", "data-hidden"],
  ["highlightToday", "data-highlight-today"],
  ["disabled", "data-disabled"],
  ["static", "data-static"],
  ["fullWidth", "data-full-width"],
] as const;

const today = () => Temporal.Now.plainDateISO().toString();

export const daySpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Day",
      reference,
      fixture: (props: Props) => unbuilt("Day", { date, ...props }),
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        vars: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    {
      says: "the root is a native button that shows the day of the month",
      about: "prop date",
      fixture: day(),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("button");
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.textContent, "text").toBe("3");
      },
      status: "holds",
    },
    {
      says: "the button is named by its whole date, and aria-label given to it wins",
      about: "prop date",
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("aria-label"), "name").toBe("3 February 2022");
        update({ "aria-label": "Third" });
        expect(root.getAttribute("aria-label"), "given name").toBe("Third");
      },
      status: "holds",
    },
    {
      says: "the day the clock gives has data-today and aria-current=date, and another day neither",
      about: "prop date",
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-today"), "data-today of another day").toBe(false);
        expect(root.hasAttribute("aria-current"), "aria-current of another day").toBe(false);
        update({ date: today() });
        expect(root.hasAttribute("data-today"), "data-today").toBe(true);
        expect(root.getAttribute("aria-current"), "aria-current").toBe("date");
      },
      status: "holds",
    },
    {
      says: "static renders a div that is no button and carries no name, no pressed state and no type",
      about: "prop static",
      fixture: day({ static: true, selected: true }),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("div");
        expect(root.hasAttribute("data-static"), "data-static").toBe(true);
        expect(
          ["aria-label", "aria-pressed", "type"].filter((name) => root.hasAttribute(name)),
          "attributes of a button",
        ).toEqual([]);
      },
      status: "holds",
    },
    ...steps.map(([size, side]): DayEntry => ({
      says: `size="${size}" makes the day ${side} on each side`,
      about: "prop size",
      fixture: day({ size }),
      assert: ({ root }) => {
        expect(computed(root, "width"), "width").toBe(side);
        expect(computed(root, "height"), "height").toBe(side);
      },
      status: "holds",
    })),
    {
      says: "size takes a number of pixels and a CSS length through --day-size",
      about: "variable --day-size",
      fixture: day({ size: 40 }),
      assert: ({ root, update }) => {
        expect(computed(root, "width"), "width of a number").toBe("40px");
        update({ size: "5rem" });
        expect(computed(root, "height"), "height of a length").toBe("80px");
      },
      status: "holds",
    },
    ...marks.map(([prop, attribute]): DayEntry => ({
      says: `${prop} writes ${attribute}, and disabled takes it off`,
      about: `prop ${prop}`,
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.hasAttribute(attribute), "unset").toBe(false);
        update({ [prop]: true });
        expect(root.hasAttribute(attribute), "set").toBe(true);
        update({ disabled: true });
        expect(root.hasAttribute(attribute), "disabled").toBe(false);
      },
      status: "holds",
    })),
    ...flags.map(([prop, attribute]): DayEntry => ({
      says: `${prop} writes ${attribute}`,
      about: `prop ${prop}`,
      fixture: day({ [prop]: true }),
      assert: ({ root }) => {
        expect(root.hasAttribute(attribute), attribute).toBe(true);
      },
      status: "holds",
    })),
    {
      says: "a weekend day outside the month has data-outside and no data-weekend",
      about: "prop weekend",
      fixture: day({ weekend: true, outside: true }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-outside"), "data-outside").toBe(true);
        expect(root.hasAttribute("data-weekend"), "data-weekend").toBe(false);
      },
      status: "holds",
    },
    {
      says: "aria-pressed says whether the day is selected",
      about: "prop selected",
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("aria-pressed"), "unselected").toBe("false");
        update({ selected: true });
        expect(root.getAttribute("aria-pressed"), "selected").toBe("true");
      },
      status: "holds",
    },
    {
      says: "hidden takes the day out of the layout, with unstyled too",
      about: "prop hidden",
      fixture: day({ hidden: true, unstyled: true }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("none");
      },
      status: "holds",
    },
    {
      says: "renderDay is given the date and replaces the number, and the number stays where it gives nothing",
      about: "prop renderDay",
      fixture: day({ renderDay: (given: string) => `on ${given}` }),
      assert: ({ root, update }) => {
        expect(root.textContent, "rendered").toBe(`on ${date}`);
        update({ renderDay: () => null });
        expect(root.textContent, "nothing rendered").toBe("3");
      },
      status: "holds",
    },
    {
      says: "disabled disables the native button",
      about: "prop disabled",
      fixture: day({ disabled: true }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
      },
      status: "holds",
    },
  ],
};

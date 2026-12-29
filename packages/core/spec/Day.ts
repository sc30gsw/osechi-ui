import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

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

const untypedDay = (props: Props) => unbuilt("Day", { date, ...props });

const sides = { xs: "30px", sm: "36px", md: "42px", lg: "48px", xl: "54px" } as const;

const marks = [
  ["weekend", "data-weekend", "weekend"],
  ["outside", "data-outside", "outside"],
  ["selected", "data-selected", "selected"],
  ["inRange", "data-in-range", "in-range"],
  ["firstInRange", "data-first-in-range", "first-in-range"],
  ["lastInRange", "data-last-in-range", "last-in-range"],
] as const;

const flags = [
  ["hidden", "data-hidden", "hidden"],
  ["highlightToday", "data-highlight-today", "highlight-today"],
  ["disabled", "data-disabled", "disabled"],
  ["fullWidth", "data-full-width", "full-width"],
] as const;

const clicks = { count: 0 };

const today = () => Temporal.Now.plainDateISO().toString();

export const daySpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Day",
      reference,
      fixture: untypedDay,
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
    ...rootPromises<typeof reference>("Day", untypedDay),
    {
      id: "Day.static.default",
      says: 'the root is a native button with type="button" and no data-static, and a type it is given replaces that',
      about: "prop static",
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.localName, "root tag").toBe("button");
        expect(root.hasAttribute("data-static"), "data-static").toBe(false);
        expect(root.getAttribute("type"), "type").toBe("button");
        update({ type: "submit" });
        expect(root.getAttribute("type"), "a given type").toBe("submit");
      },
      status: "holds",
    },
    {
      id: "Day.date.number",
      says: "the root shows the day of the month its date names, with no leading zero",
      about: "prop date",
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.textContent, "text").toBe("3");
        update({ date: "2022-02-28" });
        expect(root.textContent, "text of another date").toBe("28");
      },
      status: "holds",
    },
    {
      id: "Day.date.today",
      says: "the day the clock gives has data-today and aria-current=date, with highlightToday or without, and another day neither",
      about: "prop date",
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-today"), "data-today of another day").toBe(false);
        expect(root.hasAttribute("aria-current"), "aria-current of another day").toBe(false);
        update({ date: today() });
        expect(root.hasAttribute("data-today"), "data-today").toBe(true);
        expect(root.getAttribute("aria-current"), "aria-current").toBe("date");
        update({ highlightToday: true });
        expect(root.hasAttribute("data-today"), "data-today beside highlightToday").toBe(true);
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "Day.static.element",
      says: "static renders a div that is no button and carries no pressed state, no type and no disabled attribute",
      about: "prop static",
      fixture: day({ static: true, selected: true }),
      assert: ({ root, update }) => {
        expect(root.localName, "root tag").toBe("div");
        expect(root.hasAttribute("data-static"), "data-static").toBe(true);
        update({ disabled: true });
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(
          ["aria-pressed", "type", "disabled"].filter((name) => root.hasAttribute(name)),
          "attributes of a button",
        ).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Day.static.attributes",
      says: "a static day takes no disabled attribute from attributes.root either",
      about: "prop static",
      fixture: day({ static: true, attributes: { root: { disabled: true } } }),
      assert: ({ root }) => {
        expect(root.hasAttribute("disabled"), "disabled").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Day.size.scale",
      says: "each size from xs to xl makes the day a square of 30, 36, 42, 48 or 54 pixels, and no size one of 36",
      about: "prop size",
      fixture: day(),
      assert: ({ root, update }) => {
        const box = () => [computed(root, "width"), computed(root, "height")];
        expect(box(), "no size").toEqual(["36px", "36px"]);
        for (const [size, side] of Object.entries(sides)) {
          update({ size });
          expect(box(), size).toEqual([side, side]);
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
        }
      },
      status: "holds",
    },
    {
      id: "Day.size.variable",
      says: "a size of a number of pixels or a CSS length reaches the day through --day-size",
      about: "variable --day-size",
      fixture: day({ size: 40 }),
      assert: ({ root, update }) => {
        expect(computed(root, "--day-size"), "--day-size of a number").toBe(pixelsInRem(40));
        expect(computed(root, "width"), "width of a number").toBe("40px");
        update({ size: "5rem" });
        expect(computed(root, "height"), "height of a length").toBe("80px");
      },
      status: "holds",
    },
    ...marks.map(([prop, attribute, area]): DayEntry => ({
      id: `Day.${area}.data`,
      says: `${prop} writes ${attribute}, false takes it back, and disabled takes it off`,
      about: `prop ${prop}`,
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.hasAttribute(attribute), "unset").toBe(false);
        update({ [prop]: true });
        expect(root.hasAttribute(attribute), "set").toBe(true);
        update({ [prop]: false });
        expect(root.hasAttribute(attribute), "false").toBe(false);
        update({ [prop]: true, disabled: true });
        expect(root.hasAttribute(attribute), "disabled").toBe(false);
      },
      status: "holds",
    })),
    ...flags.map(([prop, attribute, area]): DayEntry => ({
      id: `Day.${area}.data`,
      says: `${prop} writes ${attribute}, and false takes it back`,
      about: `prop ${prop}`,
      fixture: day({ [prop]: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute(attribute), "set").toBe(true);
        update({ [prop]: false });
        expect(root.hasAttribute(attribute), "false").toBe(false);
      },
      status: "holds",
    })),
    {
      id: "Day.weekend.outside",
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
      id: "Day.selected.pressed",
      says: "aria-pressed says whether the day is selected, and one it is given replaces it",
      about: "prop selected",
      fixture: day(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("aria-pressed"), "unselected").toBe("false");
        update({ selected: true });
        expect(root.getAttribute("aria-pressed"), "selected").toBe("true");
        update({ "aria-pressed": "mixed" });
        expect(root.getAttribute("aria-pressed"), "given").toBe("mixed");
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "Day.hidden.display",
      says: "hidden takes the day out of the layout, with unstyled and over a display of the caller's style",
      about: "prop hidden",
      fixture: untypedDay({ hidden: true, unstyled: true }),
      assert: ({ root, update }) => {
        expect(computed(root, "display"), "unstyled").toBe("none");
        update({ unstyled: false, style: { display: "flex" } });
        expect(computed(root, "display"), "over style").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Day.full-width.box",
      says: "fullWidth fills the parent with a square no lower than the size",
      about: "prop fullWidth",
      fixture: day({ fullWidth: true }),
      assert: ({ root, container }) => {
        const box = () => [computed(root, "width"), computed(root, "height")];
        container.style.width = "80px";
        expect(box(), "a wide parent").toEqual(["80px", "80px"]);
        container.style.width = "20px";
        expect(computed(root, "height"), "a narrow parent").toBe("36px");
      },
      status: "holds",
    },
    {
      id: "Day.render-day.content",
      says: "renderDay is given the date and replaces the number, and the number stays where it gives null or undefined",
      about: "prop renderDay",
      fixture: day({ renderDay: (given: string) => `on ${given}` }),
      assert: ({ root, update }) => {
        expect(root.textContent, "rendered").toBe(`on ${date}`);
        for (const [content, shown] of [
          [0, "0"],
          ["", ""],
          [false, ""],
        ] as const) {
          update({ renderDay: () => content });
          expect(root.textContent, `rendered ${JSON.stringify(content)}`).toBe(shown);
        }
        for (const nothing of [null, undefined]) {
          update({ renderDay: () => nothing });
          expect(root.textContent, `rendered ${JSON.stringify(nothing)}`).toBe("3");
        }
      },
      status: "holds",
    },
    {
      id: "Day.disabled.native",
      says: "a disabled day has the disabled attribute, takes no focus and calls no onClick",
      about: "prop disabled",
      fixture: day({
        disabled: true,
        onClick: () => {
          clicks.count += 1;
        },
      }),
      assert: ({ root, update }) => {
        const pressed = () => {
          clicks.count = 0;
          root.focus();
          root.click();
          return [document.activeElement === root, clicks.count];
        };
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
        expect(pressed(), "disabled: focused, clicks").toEqual([false, 0]);
        update({ disabled: false });
        expect(pressed(), "enabled: focused, clicks").toEqual([true, 1]);
      },
      status: "holds",
    },
    {
      id: "Day.disabled.group",
      says: "inside a disabled fieldset a plain day looks as it does with its own disabled prop",
      about: "prop disabled",
      fixture: day(still),
      assert: ({ root, container, update }) => {
        const look = () =>
          ["opacity", "cursor", "text-decoration-line"].map((property) => computed(root, property));
        const enabled = look();
        update({ disabled: true });
        const disabled = look();
        update({ disabled: false });
        expect(look(), "enabled again").toEqual(enabled);
        const group = document.createElement("fieldset");
        group.disabled = true;
        container.replaceWith(group);
        group.append(container);
        const grouped = look();
        group.replaceWith(container);
        expect(grouped, "in a disabled fieldset").toEqual(disabled);
        expect(grouped, "against an enabled one").not.toEqual(enabled);
      },
      status: "holds",
    },
    {
      id: "Day.unstyled.keeps",
      says: "unstyled drops the look and keeps the stable class, the type and the data attributes",
      about: "every part",
      fixture: day({ unstyled: true, selected: true, ...still }),
      assert: ({ root, classOf, update }) => {
        expect(computed(root, "width"), "width").not.toBe("36px");
        expect(root.classList.contains(classOf({ part: "root" })), "stable class").toBe(true);
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.hasAttribute("data-selected"), "data-selected").toBe(true);
        update({ unstyled: false });
        expect(computed(root, "width"), "width with the look").toBe("36px");
      },
      status: "holds",
    },
    {
      id: "Day.accessibility.axe",
      says: "a day and a selected one have no accessibility violation",
      about: "every part",
      fixture: day(still),
      assert: async ({ update, axe }) => {
        expect(await axe(), "a day").toEqual([]);
        update({ selected: true });
        expect(await axe(), "selected").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Day.accessibility.static-axe",
      says: "a static day has no accessibility violation",
      about: "prop static",
      fixture: day({ static: true, ...still }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
  ],
};

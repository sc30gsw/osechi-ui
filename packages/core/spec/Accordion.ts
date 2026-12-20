import { expect, vi } from "vite-plus/test";
import { accordion, computed } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: [
    "multiple",
    "value",
    "defaultValue",
    "onChange",
    "loop",
    "transitionDuration",
    "disableChevronRotation",
    "disableCollapse",
    "chevronPosition",
    "chevronSize",
    "chevronIconSize",
    "order",
    "chevron",
    "radius",
    "keepMounted",
    "keepMountedMode",
    "variant",
  ],
  parts: ["item", "control", "itemTitle", "chevron", "label", "icon", "panel", "content"],
  variables: ["--accordion-transition-duration", "--accordion-chevron-size", "--accordion-radius"],
  exports: ["AccordionItem", "AccordionControl", "AccordionPanel", "AccordionChevron"],
  stateFromTheSdk: true,
} as const satisfies Reference;

const item = { of: "AccordionItem", part: "root" } as const;
const control = { of: "AccordionControl", part: "root" } as const;
const panel = { of: "AccordionPanel", part: "root" } as const;
const chevron = { of: "AccordionControl", part: "chevron" } as const;

const onChange = vi.fn();

function expanded(controls: readonly HTMLElement[]): (string | null)[] {
  return controls.map((each) => each.getAttribute("aria-expanded"));
}

function shown(panels: readonly HTMLElement[]): boolean[] {
  return panels.map((each) => each.checkVisibility());
}

function reach(part: string) {
  return {
    classes: { [part]: "given-on-accordion" },
    styles: { [part]: { "--given-on-accordion": "1" } },
    attributes: { [part]: { "data-given-on-accordion": "" } },
  };
}

function reached(element: HTMLElement): void {
  expect(element.classList.contains("given-on-accordion"), "the class given on Accordion").toBe(
    true,
  );
  expect(element.style.getPropertyValue("--given-on-accordion"), "the style").toBe("1");
  expect(element.hasAttribute("data-given-on-accordion"), "the attribute").toBe(true);
}

function pressed(target: HTMLElement, key: string): void {
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

const partsReached = [
  ["item", item],
  ["control", control],
  ["chevron", chevron],
  ["label", { of: "AccordionControl", part: "label" }],
  ["panel", panel],
  ["content", { of: "AccordionPanel", part: "content" }],
] as const;

export const accordionSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "with no value, every item is closed: each control has aria-expanded false and each panel is hidden",
      about: "prop defaultValue",
      fixture: accordion(),
      assert: ({ all }) => {
        expect(expanded(all(control)), "aria-expanded").toEqual(["false", "false", "false"]);
        expect(shown(all(panel)), "the panels shown").toEqual([false, false, false]);
      },
      status: "holds",
    },
    {
      says: "defaultValue opens the item it names and leaves the others closed",
      about: "prop defaultValue",
      fixture: accordion({ root: { defaultValue: "b" } }),
      assert: ({ all }) => {
        expect(expanded(all(control)), "aria-expanded").toEqual(["false", "true", "false"]);
        expect(shown(all(panel)), "the panels shown").toEqual([false, true, false]);
      },
      status: "holds",
    },
    {
      says: "multiple with a defaultValue list opens every item it names",
      about: "prop multiple",
      fixture: accordion({ root: { multiple: true, defaultValue: ["a", "c"] } }),
      assert: ({ all }) => {
        expect(expanded(all(control)), "aria-expanded").toEqual(["true", "false", "true"]);
      },
      status: "holds",
    },
    {
      says: "multiple keeps an open item open when another opens",
      about: "prop multiple",
      fixture: accordion({ root: { multiple: true, defaultValue: ["a"] } }),
      assert: async ({ all }) => {
        all(control)[1].click();
        await vi.waitFor(() =>
          expect(expanded(all(control)), "aria-expanded").toEqual(["true", "true", "false"]),
        );
      },
      status: "holds",
    },
    {
      says: "with one item open at most, a click on a closed control opens it and closes the open one",
      about: "prop multiple",
      fixture: accordion({ root: { defaultValue: "a" } }),
      assert: async ({ all }) => {
        all(control)[1].click();
        await vi.waitFor(() =>
          expect(expanded(all(control)), "aria-expanded").toEqual(["false", "true", "false"]),
        );
      },
      status: "holds",
    },
    {
      says: "a click on the open control closes it",
      about: "prop defaultValue",
      fixture: accordion({ root: { defaultValue: "a" } }),
      assert: async ({ all }) => {
        all(control)[0].click();
        await vi.waitFor(() =>
          expect(expanded(all(control)), "aria-expanded").toEqual(["false", "false", "false"]),
        );
      },
      status: "holds",
    },
    {
      says: "value opens the item it names, and a click asks onChange for the clicked value and opens nothing itself",
      about: "prop value",
      fixture: accordion({ root: { value: "b", onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        expect(expanded(all(control)), "aria-expanded").toEqual(["false", "true", "false"]);
        all(control)[0].click();
        await vi.waitFor(() => expect(onChange, "onChange").toHaveBeenCalledWith("a"));
        expect(expanded(all(control)), "aria-expanded after the click").toEqual([
          "false",
          "true",
          "false",
        ]);
      },
      status: "holds",
    },
    {
      says: "onChange gets the value of the item a click opens, and null when it closes the open one",
      about: "prop onChange",
      fixture: accordion({ root: { defaultValue: "a", onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        all(control)[0].click();
        await vi.waitFor(() => expect(onChange, "closing").toHaveBeenLastCalledWith(null));
        all(control)[2].click();
        await vi.waitFor(() => expect(onChange, "opening").toHaveBeenLastCalledWith("c"));
      },
      status: "holds",
    },
    {
      says: "with multiple, onChange gets the list of open values",
      about: "prop onChange",
      fixture: accordion({ root: { multiple: true, defaultValue: ["a"], onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        all(control)[1].click();
        await vi.waitFor(() => expect(onChange, "opening").toHaveBeenLastCalledWith(["a", "b"]));
        all(control)[0].click();
        await vi.waitFor(() => expect(onChange, "closing").toHaveBeenLastCalledWith(["b"]));
      },
      status: "holds",
    },
    {
      says: "disableCollapse keeps the open item open on a click of its control, and calls no onChange",
      about: "prop disableCollapse",
      fixture: accordion({ root: { defaultValue: "a", disableCollapse: true, onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        all(control)[0].click();
        await new Promise((settled) => setTimeout(settled, 50));
        expect(expanded(all(control)), "aria-expanded").toEqual(["true", "false", "false"]);
        expect(onChange, "onChange").not.toHaveBeenCalled();
      },
      status: "holds",
    },
    {
      says: "disableCollapse with multiple is ignored: a click closes the open item",
      about: "prop disableCollapse",
      fixture: accordion({ root: { multiple: true, defaultValue: ["a"], disableCollapse: true } }),
      assert: async ({ all }) => {
        all(control)[0].click();
        await vi.waitFor(() =>
          expect(expanded(all(control)), "aria-expanded").toEqual(["false", "false", "false"]),
        );
      },
      status: "holds",
    },
    {
      says: "ArrowDown on the last control focuses the first, as loop is on by default",
      about: "prop loop",
      fixture: accordion(),
      assert: ({ all }) => {
        const controls = all(control);
        controls[2].focus();
        pressed(controls[2], "ArrowDown");
        expect(document.activeElement, "the focused control").toBe(controls[0]);
      },
      status: "holds",
    },
    {
      says: "loop={false} keeps focus on the first control on ArrowUp",
      about: "prop loop",
      fixture: accordion({ root: { loop: false } }),
      assert: ({ all }) => {
        const controls = all(control);
        controls[0].focus();
        pressed(controls[0], "ArrowUp");
        expect(document.activeElement, "the focused control").toBe(controls[0]);
        pressed(controls[0], "ArrowDown");
        expect(document.activeElement, "after ArrowDown").toBe(controls[1]);
      },
      status: "holds",
    },
    {
      says: "Home and End focus the first and the last enabled control, past a disabled one",
      about: "export AccordionControl",
      fixture: accordion({ firstControl: { disabled: true } }),
      assert: ({ all }) => {
        const controls = all(control);
        controls[2].focus();
        pressed(controls[2], "Home");
        expect(document.activeElement, "after Home").toBe(controls[1]);
        pressed(controls[1], "End");
        expect(document.activeElement, "after End").toBe(controls[2]);
        pressed(controls[2], "ArrowDown");
        expect(document.activeElement, "ArrowDown wraps past the disabled first").toBe(controls[1]);
      },
      status: "holds",
    },
    {
      says: "a disabled control is disabled, carries data-disabled and opens nothing on a click",
      about: "export AccordionControl",
      fixture: accordion({ firstControl: { disabled: true } }),
      assert: async ({ all }) => {
        const first = all(control)[0] as HTMLButtonElement;
        expect(first.disabled, "disabled").toBe(true);
        expect(first.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        first.click();
        await new Promise((settled) => setTimeout(settled, 50));
        expect(expanded(all(control)), "aria-expanded").toEqual(["false", "false", "false"]);
      },
      status: "holds",
    },
    {
      says: "each control is a button whose aria-controls names its panel, and each panel is a region labelled by its control",
      about: "export AccordionPanel",
      fixture: accordion({ root: { defaultValue: "a" } }),
      assert: async ({ all }) => {
        const controls = all(control);
        const panels = all(panel);
        await vi.waitFor(() => expect(controls[0].hasAttribute("aria-controls")).toBe(true));
        expect(
          controls.map((each) => each.getAttribute("type")),
          "type",
        ).toEqual(["button", "button", "button"]);
        expect(
          controls.map((each) => each.getAttribute("aria-controls")),
          "aria-controls",
        ).toEqual(panels.map((each) => each.id));
        expect(
          panels.map((each) => each.getAttribute("role")),
          "role",
        ).toEqual(["region", "region", "region"]);
        expect(
          panels.map((each) => each.getAttribute("aria-labelledby")),
          "aria-labelledby",
        ).toEqual(controls.map((each) => each.id));
      },
      status: "holds",
    },
    {
      says: "under a root id, a control's id is <id>-control-<value> and its panel's <id>-panel-<value>",
      about: "export AccordionControl",
      fixture: accordion({ root: { id: "faq" } }),
      assert: ({ all }) => {
        expect(all(control)[0].id, "the control's id").toBe("faq-control-a");
        expect(all(panel)[0].id, "the panel's id").toBe("faq-panel-a");
      },
      status: "holds",
    },
    {
      says: "the open item carries data-active on the item and the control, the others none",
      about: "export AccordionItem",
      fixture: accordion({ root: { defaultValue: "b" } }),
      assert: ({ all }) => {
        expect(
          all(item).map((each) => each.hasAttribute("data-active")),
          "items",
        ).toEqual([false, true, false]);
        expect(
          all(control).map((each) => each.hasAttribute("data-active")),
          "controls",
        ).toEqual([false, true, false]);
      },
      status: "holds",
    },
    {
      says: "the open item's chevron carries data-rotate, the closed ones none",
      about: "prop disableChevronRotation",
      fixture: accordion({ root: { defaultValue: "a" } }),
      assert: ({ all }) => {
        expect(
          all(chevron).map((each) => each.hasAttribute("data-rotate")),
          "data-rotate",
        ).toEqual([true, false, false]);
      },
      status: "holds",
    },
    {
      says: "disableChevronRotation leaves data-rotate off the open item's chevron",
      about: "prop disableChevronRotation",
      fixture: accordion({ root: { defaultValue: "a", disableChevronRotation: true } }),
      assert: ({ all }) => {
        expect(all(chevron)[0].hasAttribute("data-rotate"), "data-rotate").toBe(false);
      },
      status: "holds",
    },
    {
      says: 'with no chevronPosition, a control carries data-chevron-position="right" and its chevron data-position="right"',
      about: "prop chevronPosition",
      fixture: accordion(),
      assert: ({ all }) => {
        expect(all(control)[0].getAttribute("data-chevron-position"), "control").toBe("right");
        expect(all(chevron)[0].getAttribute("data-position"), "chevron").toBe("right");
      },
      status: "holds",
    },
    {
      says: 'chevronPosition="left" puts data-chevron-position="left" on the control and data-position="left" on its chevron',
      about: "prop chevronPosition",
      fixture: accordion({ root: { chevronPosition: "left" } }),
      assert: ({ all }) => {
        expect(all(control)[0].getAttribute("data-chevron-position"), "control").toBe("left");
        expect(all(chevron)[0].getAttribute("data-position"), "chevron").toBe("left");
      },
      status: "holds",
    },
    {
      says: "chevronSize sets --accordion-chevron-size on the root, which sizes each chevron",
      about: "prop chevronSize",
      fixture: accordion({ root: { chevronSize: 24 } }),
      assert: ({ root, all }) => {
        expect(computed(root, "--accordion-chevron-size"), "the variable").toBe("1.5rem");
        expect(computed(all(chevron)[0], "width"), "the chevron's width").toBe("24px");
      },
      status: "holds",
    },
    {
      says: "--accordion-chevron-size is unset with no chevronSize",
      about: "variable --accordion-chevron-size",
      fixture: accordion(),
      assert: ({ root }) => {
        expect(computed(root, "--accordion-chevron-size"), "the variable").toBe("");
      },
      status: "holds",
    },
    {
      says: "chevronIconSize sizes the default chevron, 16 unless given",
      about: "prop chevronIconSize",
      fixture: accordion({ root: { chevronIconSize: 20 } }),
      assert: ({ all }) => {
        const icon = all(chevron)[0].firstElementChild;
        expect(
          icon instanceof HTMLElement ? computed(icon, "width") : "",
          "the default chevron's width",
        ).toBe("20px");
      },
      status: "holds",
    },
    {
      says: "order wraps each control in a heading of that level, and no order in none",
      about: "prop order",
      fixture: accordion({ root: { order: 2 } }),
      assert: ({ all, update }) => {
        expect(
          all(control).map((each) => each.parentElement?.tagName),
          "the parents",
        ).toEqual(["H2", "H2", "H2"]);
        update({ order: undefined });
        expect(
          all(control).map((each) => each.parentElement?.tagName),
          "with no order",
        ).toEqual(["DIV", "DIV", "DIV"]);
      },
      status: "holds",
    },
    {
      says: "the heading of a control is its itemTitle part",
      about: "part itemTitle",
      fixture: accordion({ root: { order: 3, ...reach("itemTitle") } }),
      assert: ({ all }) => {
        const heading = all(control)[0].parentElement;
        expect(heading?.tagName, "the heading").toBe("H3");
        if (heading !== null) reached(heading);
      },
      status: "holds",
    },
    {
      says: "with no order the itemTitle part is a div around the control, so classes, styles and attributes of itemTitle reach it",
      about: "part itemTitle",
      fixture: accordion({ root: reach("itemTitle") }),
      assert: ({ all }) => {
        const title = all(control)[0].parentElement;
        expect(title?.tagName, "the wrapper").toBe("DIV");
        if (title !== null) reached(title);
      },
      status: "holds",
    },
    {
      says: "chevron replaces every control's chevron, hidden from assistive technology, and chevron={null}, like any element prop given nothing, draws the default one",
      about: "prop chevron",
      fixture: accordion({ root: { chevron: "+" } }),
      assert: ({ all, update }) => {
        expect(
          all(chevron).map((each) => each.textContent),
          "the chevrons",
        ).toEqual(["+", "+", "+"]);
        expect(
          all(chevron).map((each) => each.getAttribute("aria-hidden")),
          "hidden from assistive technology, so each control is named by its label alone",
        ).toEqual(["true", "true", "true"]);
        update({ chevron: null });
        expect(
          all(chevron).map((each) => each.querySelector("svg") !== null),
          "with null",
        ).toEqual([true, true, true]);
      },
      status: "holds",
    },
    {
      says: "a chevron given as a function makes its own element for each control",
      about: "prop chevron",
      fixture: accordion({ root: { chevron: () => document.createTextNode("+") } }),
      assert: ({ all }) => {
        expect(
          all(chevron).map((each) => each.textContent),
          "the chevrons",
        ).toEqual(["+", "+", "+"]);
      },
      status: "holds",
    },
    {
      says: "a control's chevron and icon take its place, the icon in its own part",
      about: "part icon",
      fixture: accordion({ firstControl: { chevron: "v", icon: "i" }, root: reach("icon") }),
      assert: ({ all }) => {
        expect(all(chevron)[0].textContent, "the first chevron").toBe("v");
        expect(all(chevron)[1].querySelector("svg"), "the default chevron").not.toBe(null);
        const [icon] = all({ of: "AccordionControl", part: "icon" });
        expect(icon.textContent, "the icon").toBe("i");
        reached(icon);
      },
      status: "holds",
    },
    {
      says: "radius sets --accordion-radius on the root, a number of pixels in rem",
      about: "prop radius",
      fixture: accordion({ root: { radius: 8 } }),
      assert: ({ root }) => {
        expect(computed(root, "--accordion-radius"), "the variable").toBe("0.5rem");
      },
      status: "holds",
    },
    {
      says: "--accordion-radius is unset with no radius",
      about: "variable --accordion-radius",
      fixture: accordion(),
      assert: ({ root }) => {
        expect(computed(root, "--accordion-radius"), "the variable").toBe("");
      },
      status: "holds",
    },
    {
      says: "transitionDuration sets --accordion-transition-duration in milliseconds, the panels' duration",
      about: "prop transitionDuration",
      fixture: accordion({ root: { transitionDuration: 400 } }),
      assert: ({ root, all }) => {
        expect(computed(root, "--accordion-transition-duration"), "the variable").toBe("400ms");
        expect(computed(all(panel)[0], "transition-duration"), "a panel's duration").toBe("0.4s");
      },
      status: "holds",
    },
    {
      says: "--accordion-transition-duration is unset with no transitionDuration or a negative one, and a panel takes 200ms",
      about: "variable --accordion-transition-duration",
      fixture: accordion({ root: { transitionDuration: -1 } }),
      assert: ({ root, all }) => {
        expect(computed(root, "--accordion-transition-duration"), "the variable").toBe("");
        expect(computed(all(panel)[0], "transition-duration"), "a panel's duration").toBe("0.2s");
      },
      status: "holds",
    },
    {
      says: "a closed panel keeps its content in the document, hidden, unless keepMounted is false",
      about: "prop keepMounted",
      fixture: accordion(),
      assert: ({ all, update }) => {
        expect(all(panel)[0].textContent, "kept").toBe("Panel A");
        expect(all(panel)[0].hidden, "hidden").toBe(true);
        update({ keepMounted: false });
        expect(all(panel)[0].textContent, "with keepMounted false").toBe("");
      },
      status: "holds",
    },
    {
      says: "a Panel's keepMounted is used in place of the Accordion's",
      about: "export AccordionPanel",
      fixture: accordion({ root: { keepMounted: false }, firstPanel: { keepMounted: true } }),
      assert: ({ all }) => {
        expect(
          all(panel).map((each) => each.textContent),
          "the contents",
        ).toEqual(["Panel A", "", ""]);
      },
      status: "holds",
    },
    {
      says: 'keepMountedMode="display-none" writes display: none on a closed panel, and a Panel\'s mode is used in place of it',
      about: "prop keepMountedMode",
      fixture: accordion({
        root: { keepMountedMode: "display-none" },
        firstPanel: { keepMountedMode: "activity" },
      }),
      assert: ({ all }) => {
        expect(
          all(panel).map((each) => each.style.display),
          "the inline displays",
        ).toEqual(["", "none", "none"]);
      },
      status: "holds",
    },
    {
      says: 'variant puts data-variant on the root, every item and every control, "default" unless given',
      about: "prop variant",
      fixture: accordion({ root: { variant: "separated" } }),
      assert: ({ root, all, update }) => {
        expect(root.getAttribute("data-variant"), "the root").toBe("separated");
        expect(
          [...all(item), ...all(control)].map((each) => each.getAttribute("data-variant")),
          "items and controls",
        ).toEqual(Array.from({ length: 6 }, () => "separated"));
        update({ variant: undefined });
        expect(root.getAttribute("data-variant"), "with no variant").toBe("default");
      },
      status: "holds",
    },
    {
      says: "the root carries data-accordion and each control data-accordion-control",
      about: "export AccordionControl",
      fixture: accordion(),
      assert: ({ root, all }) => {
        expect(root.hasAttribute("data-accordion"), "the root").toBe(true);
        expect(
          all(control).map((each) => each.hasAttribute("data-accordion-control")),
          "the controls",
        ).toEqual([true, true, true]);
      },
      status: "holds",
    },
    ...partsReached.map(([part, address]) => ({
      says: `classes, styles and attributes given on the Accordion for ${part} reach that part of each item`,
      about: `part ${part}` as const,
      fixture: accordion({ root: { defaultValue: "a", ...reach(part) } }),
      assert: ({ all }: { all: (at: typeof address) => readonly HTMLElement[] }) => {
        const found = all(address);
        expect(found.length, "the parts").toBe(3);
        for (const each of found) reached(each);
      },
      status: "holds" as const,
    })),
    {
      says: "Accordion.Chevron draws the chevron at the size it is given",
      about: "export AccordionChevron",
      fixture: accordion({ firstControl: { chevron: "" } }),
      assert: ({ exports, container }) => {
        expect(typeof exports.Accordion, "Accordion").toBe("function");
        expect(Reflect.get(exports.Accordion as object, "Chevron"), "Accordion.Chevron").toBe(
          exports.AccordionChevron,
        );
        expect(container.querySelector("svg"), "a chevron's icon").not.toBe(null);
      },
      status: "holds",
    },
  ],
};

import { expect, vi } from "vite-plus/test";
import { commanded, controllerOf } from "#/spec/accordion-controller.ts";
import {
  accordion,
  atRest,
  computed,
  fixture,
  testColours,
  unbuilt,
  pixelsInRem,
} from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import {
  expectStyleProps,
  layoutStatuses,
  settled,
  sharedSuite,
  stylePropCases,
} from "#/spec/shared.ts";
import { unstyledLook } from "#/spec/system-props.ts";

const reference = {
  props: [
    "controller",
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
  parts: ["root", "item", "control", "itemTitle", "chevron", "label", "icon", "panel", "content"],
  variables: ["--accordion-transition-duration", "--accordion-chevron-size", "--accordion-radius"],
  exports: ["AccordionItem", "AccordionControl", "AccordionPanel", "AccordionChevron"],
  polymorphic: false,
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

type AccordionEntry = FunctionEntry<typeof reference>;

type Row = { readonly item?: Props; readonly control?: Props; readonly panel?: Props };

const { salmon, olive } = testColours;

const breakpointPixels = { sm: 768, md: 992 } as const;

const sharedStatuses = {
  ...layoutStatuses,
  "mod over the component's data attributes": undefined,
};

const onClick = vi.fn();
const onKeyDown = vi.fn();
const transitions: string[] = [];

function rows(root: Props, ...given: readonly Row[]): Node<"Accordion"> {
  const values = given.map((_, index) => `row-${index}`);
  return unbuilt(
    "Accordion",
    { multiple: true, defaultValue: values, transitionDuration: 0, ...root },
    given.map(({ item: ofItem = {}, control: ofControl = {}, panel: ofPanel = {} }, index) =>
      unbuilt("AccordionItem", { value: values[index], ...ofItem }, [
        unbuilt("AccordionControl", ofControl, `Control ${index}`),
        unbuilt("AccordionPanel", ofPanel, `Panel ${index}`),
      ]),
    ),
  );
}

function themed(built: Fixture, components: Props): Fixture {
  return { ...built, provider: { unbuilt: { theme: { components } } } };
}

const unstyledPanels: readonly (readonly [string, string, (root: Props) => Fixture])[] = [
  ["on Accordion", "root", (root) => rows({ ...root, unstyled: true }, {}, {})],
  [
    "on Accordion.Panel alone",
    "panel",
    (root) => rows(root, { panel: { unstyled: true } }, { panel: { unstyled: true } }),
  ],
  [
    "in the theme's Accordion entry",
    "theme",
    (root) => themed(rows(root, {}, {}), { Accordion: { defaultProps: { unstyled: true } } }),
  ],
  [
    "in the theme's AccordionPanel entry",
    "theme-panel",
    (root) => themed(rows(root, {}, {}), { AccordionPanel: { defaultProps: { unstyled: true } } }),
  ],
];

function hidden(element: HTMLElement): boolean {
  return getComputedStyle(element).display === "none";
}

function thrownBy({ update }: Rendered, component: unknown, props: Props): string {
  let message = "nothing thrown";
  update({
    children: () => {
      try {
        return Reflect.apply(Object(component), undefined, [props]);
      } catch (error) {
        message = String(error);
        return null;
      }
    },
  });
  return message;
}

const members = [
  { part: "item", name: "AccordionItem", carried: "item", inner: [] },
  { part: "control", name: "AccordionControl", carried: "control", inner: ["chevron", "label"] },
  { part: "panel", name: "AccordionPanel", carried: "panel", inner: ["content"] },
] as const;

function memberContracts({
  part,
  name,
  carried,
  inner,
}: (typeof members)[number]): AccordionEntry[] {
  const address = { of: name, part: "root" } as const;
  const about = `export ${name}` as const;
  const member = `Accordion.${name.slice("Accordion".length)}`;
  const of = (...given: readonly Props[]) => given.map((props): Row => ({ [part]: props }));
  let element: unknown;
  return [
    {
      id: `Accordion.${part}.consumer-props`,
      says: `${name} takes class, a ref, children and an attribute it does not read on its own element, beside its stable class`,
      about,
      fixture: rows(
        {},
        ...of({
          class: "spec-consumer",
          "data-given": "given",
          ref: (found: unknown) => (element = found),
        }),
      ),
      assert: ({ at, container, classOf }) => {
        const found = at(address);
        expect(found.classList.contains("spec-consumer"), "class").toBe(true);
        expect(found.classList.contains(classOf(address)), "its stable class").toBe(true);
        expect([...container.querySelectorAll("[data-given]")], "data-given").toEqual([found]);
        expect(element, "the element ref receives").toBe(found);
        expect(found.textContent, "children").toContain(part === "panel" ? "Panel 0" : "Control 0");
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.id`,
      says: `an id given to ${name} is the id of its element${part === "item" ? "" : ", and its control and panel still name each other"}`,
      about,
      ...(part === "item" ? {} : { decision: "Q511" }),
      fixture: rows({}, ...of({ id: "spec-id" })),
      assert: async ({ at }) => {
        expect(at(address).id, "id").toBe("spec-id");
        await vi.waitFor(() =>
          expect(at(control).getAttribute("aria-controls"), "aria-controls").toBe(at(panel).id),
        );
        expect(at(panel).getAttribute("aria-labelledby"), "aria-labelledby").toBe(at(control).id);
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.style`,
      says: `the style of ${name} takes an object, a function of the theme, and lists of either, a later one winning`,
      about,
      fixture: rows(
        {},
        ...of(
          { style: { "outline-color": salmon } },
          { style: (theme: unknown) => ({ "outline-color": theme === undefined ? "" : salmon }) },
          { style: [{ "outline-color": olive }, { "outline-color": salmon }] },
          { style: [() => ({ "outline-color": olive }), () => ({ "outline-color": salmon })] },
        ),
      ),
      assert: ({ all }) => {
        expect(
          all(address).map((each) => settled(each, "outline-color")),
          "object, function, list, list of functions",
        ).toEqual([salmon, salmon, salmon, salmon]);
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.visibility`,
      says: `${name} takes hiddenFrom="md", visibleFrom="md", lightHidden and darkHidden`,
      about,
      fixture: {
        ...rows(
          {},
          ...of(
            { hiddenFrom: "md" },
            { visibleFrom: "md" },
            { lightHidden: true },
            { darkHidden: true },
          ),
        ),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: async ({ all, atWidth }) => {
        const { md } = breakpointPixels;
        const found = () => all(address).map(hidden);
        await atWidth(md, () => expect(found(), "md").toEqual([true, false, true, false]));
        await atWidth(md - 1, () => expect(found(), "below").toEqual([false, true, true, false]));
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.style-props`,
      says: `each style prop sets its properties on the element of ${name}`,
      about,
      fixture: rows({}, ...of(...stylePropCases.map(([prop, value]) => ({ [prop]: value })))),
      assert: ({ all }) => {
        const found = all(address);
        expect(found.length, "one item for each").toBe(stylePropCases.length);
        for (const [index, [prop, , properties, expected]] of stylePropCases.entries()) {
          expect(
            properties.map((property) => settled(found[index], property)),
            prop,
          ).toEqual(properties.map(() => expected));
        }
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.data`,
      says: `${name} writes data-variant, data-size for a named size and not for a length, and mod given a string, a record or a list of both`,
      about,
      fixture: rows(
        {},
        ...of(
          { variant: "__test-variant", size: "__test-size" },
          { size: "5rem", mod: "test" },
          { mod: { camelCase: "v", off: false } },
          { mod: ["test", { test2: true, test3: false }] },
        ),
      ),
      assert: ({ all }) => {
        const names = ["size", "test", "test2", "test3", "camel-case", "off"];
        expect(all(address)[0].getAttribute("data-variant"), "data-variant").toBe("__test-variant");
        expect(
          all(address).map((each) => names.filter((given) => each.hasAttribute(`data-${given}`))),
          "data attributes",
        ).toEqual([["size"], ["test"], ["camel-case"], ["test", "test2"]]);
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.styles-api`,
      says: `the classes, styles, vars and attributes of ${name} land on ${["its root", ...inner].join(", ")} beside the Accordion's for ${carried}, its own value winning`,
      about,
      decision: "Q432",
      fixture: rows(
        {
          classes: { [carried]: "from-the-accordion" },
          styles: { [carried]: { "outline-color": olive } },
        },
        ...of({
          classes: Object.fromEntries(["root", ...inner].map((each) => [each, `own-${each}`])),
          styles: { root: { "outline-color": salmon } },
          vars: () => ({ root: { "--spec-own": "own" } }),
          attributes: { root: { "data-own": "own" } },
        }),
      ),
      assert: ({ at }) => {
        const found = at(address);
        expect(found.classList.contains("from-the-accordion"), "the Accordion's class").toBe(true);
        for (const each of ["root", ...inner]) {
          expect(at({ of: name, part: each }).classList.contains(`own-${each}`), each).toBe(true);
        }
        expect(settled(found, "outline-color"), "its own style").toBe(salmon);
        expect(computed(found, "--spec-own"), "vars").toBe("own");
        expect(found.getAttribute("data-own"), "attributes").toBe("own");
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.theme-defaults`,
      says: `a theme's ${name} defaults fill the props left unset, and the caller's own win`,
      about,
      fixture: themed(rows({}, ...of({}, { "data-from-theme": "own" })), {
        [name]: { defaultProps: { "data-from-theme": "theme" } },
      }),
      assert: ({ all }) => {
        expect(
          all(address).map((each) => each.getAttribute("data-from-theme")),
          "the theme's, then its own",
        ).toEqual(["theme", "own"]);
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.extend-with-props`,
      says: `${name}.extend gives back the entry it is given, and ${name}.withProps gives a component`,
      about,
      fixture: accordion(),
      assert: ({ exports }) => {
        const entry = { defaultProps: {} };
        const { extend, withProps } = Object(exports[name]);
        expect(Reflect.apply(extend, undefined, [entry]), "extend").toBe(entry);
        expect(typeof Reflect.apply(withProps, undefined, [{}]), "withProps").toBe("function");
      },
      status: "holds",
    },
    {
      id: `Accordion.${part}.static-classes`,
      says: `${name}.classes maps its root to its stable class`,
      about,
      fixture: accordion(),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports[name]), "classes"), "static classes").toMatchObject({
          root: classOf(address),
        });
      },
      status: {
        until: "foundations 19",
        fails: "static classes: expected undefined to match object",
      },
    },
    {
      id: `Accordion.${part}.outside`,
      says: `${name} outside an Accordion throws an error that names both`,
      about,
      fixture: unbuilt("Box", {}),
      assert: (rendered) => {
        expect(
          thrownBy(rendered, rendered.exports[name], { value: "a" }),
          "outside an Accordion",
        ).toBe(`Error: ${member} must be rendered inside Accordion.`);
      },
      status: "holds",
    },
    ...(part === "item"
      ? []
      : [
          {
            id: `Accordion.${part}.outside-item`,
            says: `${name} in an Accordion but outside an item throws an error that names the item`,
            about,
            fixture: unbuilt("Accordion", {}),
            assert: (rendered) => {
              expect(thrownBy(rendered, rendered.exports[name], {}), "outside an item").toBe(
                `Error: ${member} must be rendered inside Accordion.Item.`,
              );
            },
            status: "holds",
          } satisfies AccordionEntry,
        ]),
  ];
}

export const accordionSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Accordion",
      reference,
      fixture: (props) => accordion({ root: { order: 3, ...props }, firstControl: { icon: "i" } }),
      statuses: sharedStatuses,
    }),
    {
      id: "Accordion.state.closed-by-default",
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
      id: "Accordion.state.default-value",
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
      id: "Accordion.state.default-list",
      says: "multiple with a defaultValue list opens every item it names",
      about: "prop multiple",
      fixture: accordion({ root: { multiple: true, defaultValue: ["a", "c"] } }),
      assert: ({ all }) => {
        expect(expanded(all(control)), "aria-expanded").toEqual(["true", "false", "true"]);
      },
      status: "holds",
    },
    {
      id: "Accordion.state.multiple-keeps",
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
      id: "Accordion.state.single-closes",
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
      id: "Accordion.state.toggle",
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
      id: "Accordion.state.controlled",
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
      id: "Accordion.change.single",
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
      id: "Accordion.change.multiple",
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
      id: "Accordion.controller.given",
      says: "with a controller the items show and change its value and read none of the props that createAccordion takes, and without it again they go back to their own",
      about: "prop controller",
      fixture: rows({ defaultValue: ["row-0"], onChange }, {}, { control: { disabled: true } }, {}),
      assert: (rendered) => {
        onChange.mockClear();
        const { all, update } = rendered;
        const controller = controllerOf(rendered, { defaultValue: "row-2" });
        const open = () => expanded(all(control)).map((each) => each === "true");
        update({ controller });
        expect(open(), "its value").toEqual([false, false, true]);
        expect(controller.getItems(), "getItems").toEqual(["row-0", "row-1", "row-2"]);
        commanded(() => all(control)[0].click());
        expect(open(), "one at most").toEqual([true, false, false]);
        expect(controller.value(), "a press").toBe("row-0");
        commanded(() => controller.expand("row-1"));
        expect(open(), "a disabled control").toEqual([false, true, false]);
        commanded(controller.collapseAll);
        expect(open(), "collapseAll").toEqual([false, false, false]);
        expect(onChange, "the onChange of the props").not.toHaveBeenCalled();
        const many = controllerOf(rendered, { multiple: true });
        update({ controller: many });
        commanded(many.expandAll);
        expect(open(), "expandAll").toEqual([true, true, true]);
        expect(controller.getItems(), "the controller it left").toEqual([]);
        update({ controller: undefined });
        expect(open(), "its own").toEqual([true, false, false]);
      },
      status: "holds",
    },
    {
      id: "Accordion.disable-collapse.keeps",
      says: "disableCollapse keeps the open item open on a click of its control, and calls no onChange",
      about: "prop disableCollapse",
      fixture: accordion({ root: { defaultValue: "a", disableCollapse: true, onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        all(control)[0].click();
        await atRest();
        expect(expanded(all(control)), "aria-expanded").toEqual(["true", "false", "false"]);
        expect(onChange, "onChange").not.toHaveBeenCalled();
      },
      status: "holds",
    },
    {
      id: "Accordion.disable-collapse.multiple",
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
      id: "Accordion.keys.loop",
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
      id: "Accordion.keys.no-loop",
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
      id: "Accordion.keys.home-end",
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
      id: "Accordion.control.disabled",
      says: "a disabled control is disabled, carries data-disabled and opens nothing on a click",
      about: "export AccordionControl",
      fixture: accordion({ firstControl: { disabled: true } }),
      assert: async ({ all }) => {
        const first = all(control)[0] as HTMLButtonElement;
        expect(first.disabled, "disabled").toBe(true);
        expect(first.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        first.click();
        await atRest();
        expect(expanded(all(control)), "aria-expanded").toEqual(["false", "false", "false"]);
      },
      status: "holds",
    },
    {
      id: "Accordion.aria.wiring",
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
      id: "Accordion.aria.role",
      says: "a role given to a panel takes the place of region, as a page of more than six items needs",
      about: "export AccordionPanel",
      fixture: accordion({ firstPanel: { role: "group" } }),
      assert: ({ all }) => {
        expect(
          all(panel).map((each) => each.getAttribute("role")),
          "role",
        ).toEqual(["group", "region", "region"]);
      },
      status: "holds",
    },
    {
      id: "Accordion.aria.ids",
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
      id: "Accordion.state.data-active",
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
      id: "Accordion.chevron.rotate",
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
      id: "Accordion.chevron.no-rotation",
      says: "disableChevronRotation leaves data-rotate off the open item's chevron",
      about: "prop disableChevronRotation",
      fixture: accordion({ root: { defaultValue: "a", disableChevronRotation: true } }),
      assert: ({ all }) => {
        expect(all(chevron)[0].hasAttribute("data-rotate"), "data-rotate").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Accordion.chevron.position-default",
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
      id: "Accordion.chevron.position-left",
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
      id: "Accordion.chevron.size",
      says: "chevronSize sets --accordion-chevron-size on the root, which sizes each chevron",
      about: "prop chevronSize",
      fixture: accordion({ root: { chevronSize: 24 } }),
      assert: ({ root, all }) => {
        expect(computed(root, "--accordion-chevron-size"), "the variable").toBe(pixelsInRem(24));
        expect(computed(all(chevron)[0], "width"), "the chevron's width").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "Accordion.chevron.size-unset",
      says: "--accordion-chevron-size is unset with no chevronSize",
      about: "variable --accordion-chevron-size",
      fixture: accordion(),
      assert: ({ root }) => {
        expect(computed(root, "--accordion-chevron-size"), "the variable").toBe("");
      },
      status: "holds",
    },
    {
      id: "Accordion.chevron.icon-size",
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
      id: "Accordion.order.heading",
      says: "order, 2 to 6, wraps each control in a heading of that level, and with no order the control stands in its item itself",
      about: "prop order",
      fixture: accordion({ root: { order: 2 } }),
      assert: ({ all, update }) => {
        expect(
          all(control).map((each) => each.parentElement?.tagName),
          "the parents",
        ).toEqual(["H2", "H2", "H2"]);
        for (const order of [3, 4, 5, 6]) {
          update({ order });
          expect(all(control)[0].parentElement?.tagName, `order ${order}`).toBe(`H${order}`);
        }
        update({ order: undefined });
        expect(
          all(control).map((each) => each.parentElement),
          "with no order, the parents",
        ).toEqual(all(item));
      },
      status: "holds",
    },
    {
      id: "Accordion.order.part",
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
      id: "Accordion.chevron.custom",
      says: "chevron replaces every control's chevron, hidden from assistive technology, and an empty string draws the default one",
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
        update({ chevron: "" });
        expect(
          all(chevron).map((each) => each.querySelector("svg") !== null),
          "with an empty string",
        ).toEqual([true, true, true]);
      },
      status: "holds",
    },
    {
      id: "Accordion.chevron.none",
      says: "chevron={null}, or a function that returns null, leaves every control without a chevron",
      about: "prop chevron",
      fixture: accordion({ root: { chevron: null } }),
      assert: ({ all, container, update }) => {
        expect(all(control).length, "the controls").toBe(3);
        expect(container.querySelectorAll("svg").length, "icons with null").toBe(0);
        update({ chevron: undefined });
        expect(container.querySelectorAll("svg").length, "icons with no chevron given").toBe(3);
        update({ chevron: () => null });
        expect(container.querySelectorAll("svg").length, "icons with a function").toBe(0);
      },
      status: "holds",
    },
    {
      id: "Accordion.chevron.function",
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
      id: "Accordion.control.chevron-icon",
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
      id: "Accordion.radius.number",
      says: "radius sets --accordion-radius on the root, a number of pixels in rem",
      about: "prop radius",
      fixture: accordion({ root: { radius: 8 } }),
      assert: ({ root }) => {
        expect(computed(root, "--accordion-radius"), "the variable").toBe(pixelsInRem(8));
      },
      status: "holds",
    },
    {
      id: "Accordion.radius.unset",
      says: "--accordion-radius is unset with no radius",
      about: "variable --accordion-radius",
      fixture: accordion(),
      assert: ({ root }) => {
        expect(computed(root, "--accordion-radius"), "the variable").toBe("");
      },
      status: "holds",
    },
    {
      id: "Accordion.transition.duration",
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
      id: "Accordion.transition.duration-default",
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
      id: "Accordion.keep-mounted.content",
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
      id: "Accordion.keep-mounted.panel-over",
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
      id: "Accordion.keep-mounted.display-none",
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
      id: "Accordion.variant.parts",
      says: 'each variant, "default" unless given, puts data-variant on the root, every item and every control',
      about: "prop variant",
      fixture: accordion(),
      assert: ({ root, all, update }) => {
        const found = () => [
          ...new Set([root, ...all(item), ...all(control)].map((each) => each.dataset.variant)),
        ];
        expect(found(), "with no variant").toEqual(["default"]);
        for (const variant of ["contained", "filled", "separated", "default"]) {
          update({ variant });
          expect(found(), variant).toEqual([variant]);
        }
      },
      status: "holds",
    },
    {
      id: "Accordion.parts.markers",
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
      id: `Accordion.parts.${part}` as const,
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
      id: "Accordion.chevron.component",
      says: "Accordion.Chevron is AccordionChevron, which draws the chevron 16 pixels wide and high unless size says otherwise",
      about: "export AccordionChevron",
      fixture: fixture("AccordionChevron"),
      assert: ({ root, container, exports, update }) => {
        expect(Reflect.get(Object(exports.Accordion), "Chevron"), "Accordion.Chevron").toBe(
          exports.AccordionChevron,
        );
        const sides = () => ["width", "height"].map((side) => computed(root, side));
        expect(container.querySelectorAll("svg").length, "the chevron's icon").toBe(1);
        expect(sides(), "with no size").toEqual(["16px", "16px"]);
        update({ size: 30 });
        expect(sides(), "size={30}").toEqual(["30px", "30px"]);
        update({ size: "2rem" });
        expect(sides(), 'size="2rem"').toEqual(["32px", "32px"]);
      },
      status: "holds",
    },
    {
      id: "Accordion.statics.members",
      says: "Accordion carries AccordionItem, AccordionControl and AccordionPanel as Accordion.Item, Accordion.Control and Accordion.Panel",
      about: "every part",
      fixture: accordion(),
      assert: ({ exports }) => {
        const { Item, Control, Panel } = Object(exports.Accordion);
        expect(Item, "Accordion.Item").toBe(exports.AccordionItem);
        expect(Control, "Accordion.Control").toBe(exports.AccordionControl);
        expect(Panel, "Accordion.Panel").toBe(exports.AccordionPanel);
      },
      status: "holds",
    },
    {
      id: "Accordion.aria.axe",
      says: "axe finds no violation of WCAG 2 A and AA in an Accordion with an open item, a closed one and a disabled one",
      about: "every part",
      fixture: accordion({ root: { defaultValue: "b" }, firstControl: { disabled: true } }),
      assert: async ({ axe }) => {
        expect(await axe(), "violations").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Accordion.state.controlled-multiple",
      says: "with multiple, value opens the items it lists, and a click asks onChange for the new list and opens nothing itself",
      about: "prop value",
      fixture: accordion({ root: { multiple: true, value: ["a"], onChange } }),
      assert: async ({ all, update }) => {
        onChange.mockClear();
        all(control)[1].click();
        await vi.waitFor(() => expect(onChange, "opening").toHaveBeenLastCalledWith(["a", "b"]));
        all(control)[0].click();
        await vi.waitFor(() => expect(onChange, "closing").toHaveBeenLastCalledWith([]));
        expect(expanded(all(control)), "aria-expanded").toEqual(["true", "false", "false"]);
        update({ value: ["b", "c"] });
        expect(expanded(all(control)), "a new value").toEqual(["false", "true", "true"]);
      },
      status: "holds",
    },
    {
      id: "Accordion.disable-collapse.switches",
      says: "with disableCollapse, a click on a closed control opens its item and closes the open one",
      about: "prop disableCollapse",
      fixture: accordion({ root: { defaultValue: "a", disableCollapse: true } }),
      assert: async ({ all }) => {
        all(control)[1].click();
        await vi.waitFor(() =>
          expect(expanded(all(control)), "aria-expanded").toEqual(["false", "true", "false"]),
        );
      },
      status: "holds",
    },
    {
      id: "Accordion.disable-collapse.controlled",
      says: "with value and disableCollapse, a click on the open control asks onChange for nothing, and one on a closed control asks for its item",
      about: "prop disableCollapse",
      fixture: accordion({ root: { value: "a", disableCollapse: true, onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        all(control)[0].click();
        all(control)[1].click();
        await vi.waitFor(() => expect(onChange, "onChange").toHaveBeenCalled());
        expect(onChange.mock.calls, "its calls").toEqual([["b"]]);
      },
      status: "holds",
    },
    {
      id: "Accordion.keys.tab",
      says: "every enabled control is a tab stop of its own, a disabled one is none, and a closed panel holds none",
      about: "every part",
      fixture: rows(
        { defaultValue: ["row-1"] },
        { panel: { tabIndex: 0 } },
        { panel: { tabIndex: 0 } },
        { control: { disabled: true } },
      ),
      assert: ({ container }) => {
        const stops = [...container.querySelectorAll<HTMLElement>("*")].filter(
          (each) => each.tabIndex >= 0 && !each.matches(":disabled") && each.checkVisibility(),
        );
        expect(
          stops.map((each) => each.textContent),
          "the tab stops",
        ).toEqual(["Control 0", "Control 1", "Panel 1"]);
      },
      status: "holds",
    },
    {
      id: "Accordion.control.on-click",
      says: "a control's own onClick runs before the item toggles, and preventDefault in it leaves the item as it was",
      about: "export AccordionControl",
      decision: "Q511",
      fixture: rows(
        { defaultValue: [] },
        { control: { onClick } },
        { control: { onClick: (event: Event) => event.preventDefault() } },
      ),
      assert: async ({ all }) => {
        onClick.mockClear();
        all(control)[0].click();
        await vi.waitFor(() =>
          expect(expanded(all(control)), "aria-expanded").toEqual(["true", "false"]),
        );
        expect(onClick, "onClick").toHaveBeenCalledTimes(1);
        all(control)[1].click();
        await atRest();
        expect(expanded(all(control)), "after a prevented click").toEqual(["true", "false"]);
      },
      status: "holds",
    },
    {
      id: "Accordion.control.on-key-down",
      says: "a control's own onKeyDown runs and the arrow still moves focus, unless it prevents the default",
      about: "export AccordionControl",
      decision: "Q511",
      fixture: rows(
        {},
        { control: { onKeyDown } },
        { control: { onKeyDown: (event: Event) => event.preventDefault() } },
      ),
      assert: ({ all }) => {
        onKeyDown.mockClear();
        all(control)[0].focus();
        pressed(all(control)[0], "ArrowDown");
        expect(onKeyDown, "onKeyDown").toHaveBeenCalledTimes(1);
        expect(document.activeElement, "the focused control").toBe(all(control)[1]);
        pressed(all(control)[1], "ArrowDown");
        expect(document.activeElement, "after a prevented key").toBe(all(control)[1]);
      },
      status: "holds",
    },
    {
      id: "Accordion.panel.label",
      says: "an aria-label given to a panel names its region in place of its control, and the control still names the panel",
      about: "export AccordionPanel",
      decision: "Q511",
      fixture: rows({}, { panel: { "aria-label": "Named" } }),
      assert: async ({ at }) => {
        expect(at(panel).getAttribute("aria-label"), "aria-label").toBe("Named");
        await vi.waitFor(() =>
          expect(at(panel).hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false),
        );
        expect(at(control).getAttribute("aria-controls"), "aria-controls").toBe(at(panel).id);
      },
      status: "holds",
    },
    {
      id: "Accordion.panel.transition-callbacks",
      says: "a panel calls onTransitionStart, then onTransitionEnd, once each as its item opens and once each as it closes",
      about: "export AccordionPanel",
      fixture: rows(
        { defaultValue: [], transitionDuration: 50 },
        {
          panel: {
            onTransitionStart: () => transitions.push("start"),
            onTransitionEnd: () => transitions.push("end"),
          },
        },
      ),
      assert: async ({ all }) => {
        transitions.length = 0;
        all(control)[0].click();
        await vi.waitFor(() => expect(transitions, "opening").toEqual(["start", "end"]));
        all(control)[0].click();
        await vi.waitFor(() =>
          expect(transitions, "closing").toEqual(["start", "end", "start", "end"]),
        );
      },
      status: "holds",
    },
    {
      id: "Accordion.keep-mounted.grows",
      says: "a panel whose content is mounted only while it is open knows the height to grow to as it opens",
      about: "prop keepMounted",
      fixture: rows(
        { defaultValue: [], keepMounted: false, transitionDuration: 300 },
        { panel: { styles: { content: { height: "100px", padding: 0 } } } },
      ),
      assert: async ({ all, at }) => {
        all(control)[0].click();
        await vi.waitFor(() => expect(at(panel).childElementCount, "its content").toBe(1));
        expect(at(panel).style.getPropertyValue("--accordion-panel-height"), "the height").toBe(
          "100px",
        );
      },
      status: "holds",
    },
    {
      id: "Accordion.radius.steps",
      says: "radius given each step xs to xl rounds a contained Accordion, each step more than the one before",
      about: "prop radius",
      fixture: accordion({ root: { variant: "contained" } }),
      assert: ({ root, update }) => {
        const radii = ["xs", "sm", "md", "lg", "xl"].map((radius) => {
          update({ radius });
          return Number.parseFloat(computed(root, "border-top-left-radius"));
        });
        expect(radii, "xs to xl").toEqual(radii.toSorted((a, b) => a - b));
        expect(new Set(radii).size, "distinct steps").toBe(5);
      },
      status: "holds",
    },
    ...members.flatMap(memberContracts),
    {
      id: "Accordion.root.class",
      says: "class lands on the root beside its part's class, and on no item, control or panel",
      about: "every part",
      fixture: accordion({ root: { class: "spec-consumer" } }),
      assert: ({ root, container, classOf }) => {
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect([...container.querySelectorAll(".spec-consumer")], "class").toEqual([root]);
      },
      status: "holds",
    },
    {
      id: "Accordion.root.others",
      says: "an id and an attribute Accordion does not read, such as data-given or aria-label, land on the root alone",
      about: "every part",
      fixture: accordion({ root: { id: "spec-root", "data-given": "", "aria-label": "label" } }),
      assert: ({ root, container }) => {
        expect(root.id, "id").toBe("spec-root");
        expect([...container.querySelectorAll("[data-given]")], "data-given").toEqual([root]);
        expect([...container.querySelectorAll("[aria-label]")], "aria-label").toEqual([root]);
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Accordion.root.ref",
        says: "ref receives the root",
        about: "every part",
        fixture: accordion({ root: { ref: (element: unknown) => (given = element) } }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies AccordionEntry;
    })(),
    {
      id: "Accordion.root.children",
      says: "the items render inside the root, in order, each with its control before its panel",
      about: "part item",
      fixture: accordion(),
      assert: ({ root, all }) => {
        expect([...root.children], "the root's children").toEqual(all(item));
        expect(root.textContent, "their order").toBe("APanel ABPanel BCPanel C");
      },
      status: "holds",
    },
    {
      id: "Accordion.style.object",
      says: "style given an object puts its declarations on the root",
      about: "every part",
      fixture: accordion({ root: { style: { "outline-color": salmon } } }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Accordion.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "every part",
      fixture: accordion({
        root: {
          style: [
            (theme: unknown) => ({
              color: olive,
              "outline-color": theme === undefined ? "" : olive,
            }),
            () => ({ color: salmon }),
          ],
        },
      }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "the first function, given the theme").toBe(olive);
        expect(computed(root, "color"), "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Accordion.visibility.by-width",
      says: 'hiddenFrom="md" hides the root at and above md, and visibleFrom="md" hides it below',
      about: "every part",
      fixture: fixture("Box", {}, [
        unbuilt("Accordion", { hiddenFrom: "md" }),
        unbuilt("Accordion", { visibleFrom: "md" }),
      ]),
      assert: async ({ all, atWidth }) => {
        const { md } = breakpointPixels;
        const both = () => all({ of: "Accordion", part: "root" }).map(hidden);
        await atWidth(md, () => expect(both(), `at ${md}px`).toEqual([true, false]));
        await atWidth(md - 1, () => expect(both(), `below ${md}px`).toEqual([false, true]));
      },
      status: "holds",
    },
    ...(["light", "dark"] as const).map((scheme): AccordionEntry => ({
      id: `Accordion.visibility.${scheme}-hidden`,
      says: `in the ${scheme} scheme ${scheme}Hidden hides the root, and the other does not`,
      about: "every part",
      fixture: {
        ...accordion({ root: { [`${scheme}Hidden`]: true } }),
        provider: { props: { defaultColorScheme: scheme } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), `${scheme}Hidden`).toBe(true);
        update({ lightHidden: scheme !== "light", darkHidden: scheme !== "dark" });
        expect(hidden(root), "the other").toBe(false);
      },
      status: "holds",
    })),
    {
      id: "Accordion.style-props.root",
      says: "each style prop sets its properties on the root, which take back their values when the prop is taken away",
      about: "every part",
      fixture: accordion(),
      assert: (rendered) => expectStyleProps(rendered),
      status: "holds",
    },
    {
      id: "Accordion.mod.forms",
      says: "mod given a string writes that data attribute, and given a record writes each key with a value as one, on the root alone",
      about: "every part",
      fixture: accordion({ root: { mod: "test" } }),
      assert: ({ root, update, container }) => {
        expect(root.hasAttribute("data-test"), "a string").toBe(true);
        update({ mod: { "data-a": "x", camelCase: "v", off: false } });
        expect([...container.querySelectorAll("[data-a=x]")], "data-a").toEqual([root]);
        expect(root.getAttribute("data-camel-case"), "camelCase").toBe("v");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Accordion.classes.object",
      says: "classes and styles given as objects put each class and each declaration on the part they name, all nine",
      about: "every part",
      decision: "Q432",
      fixture: accordion({
        root: {
          order: 3,
          classes: Object.fromEntries(reference.parts.map((part) => [part, `spec-${part}`])),
          styles: Object.fromEntries(
            reference.parts.map((part, index) => [part, { "scroll-margin-top": `${index}px` }]),
          ),
        },
        firstControl: { icon: "i" },
      }),
      assert: ({ container }) => {
        expect(
          reference.parts.map((part) => {
            const found = [...container.querySelectorAll<HTMLElement>(`.spec-${part}`)];
            return [part, new Set(found.map((each) => computed(each, "scroll-margin-top")))];
          }),
          "each part's class and declaration",
        ).toEqual(reference.parts.map((part, index) => [part, new Set([`${index}px`])]));
      },
      status: "holds",
    },
    {
      id: "Accordion.theme.functions",
      says: "a theme's components classes and styles given as functions reach the parts",
      about: "every part",
      fixture: themed(accordion(), {
        Accordion: {
          classes: () => ({ root: "from-the-theme", control: "from-the-theme-control" }),
          styles: () => ({ root: { "outline-color": salmon } }),
        },
      }),
      assert: ({ root, at }) => {
        expect(root.classList.contains("from-the-theme"), "classes.root").toBe(true);
        expect(at(control).classList.contains("from-the-theme-control"), "control").toBe(true);
        expect(computed(root, "outline-color"), "styles.root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Accordion.unstyled.look",
      says: "unstyled drops the root's look, and every part keeps its stable class",
      about: "every part",
      fixture: accordion({
        root: { order: 3, variant: "contained", unstyled: true },
        firstControl: { icon: "i" },
      }),
      assert: ({ root, parts }) => {
        expect(computed(root, "overflow"), "overflow").toBe("visible");
        expect(computed(root, "border-top-left-radius"), "radius").toBe("0px");
        expect(parts(), "parts").toEqual([...reference.parts].sort());
      },
      status: "holds",
    },
    {
      id: "Accordion.unstyled.parts",
      says: "unstyled drops the look of the Accordion's items, controls and panels too, and each keeps its stable class",
      about: "every part",
      decision: "Q465",
      fixture: rows({ variant: "separated", unstyled: true }, { control: { icon: "i" } }, {}),
      assert: ({ at, all }) => {
        const content = { of: "AccordionPanel", part: "content" } as const;
        expect(settled(all(item)[1], "margin-top"), "the space between two items").toBe("0px");
        expect(settled(at(control), "display"), "a control").toBe("inline-block");
        expect(settled(at(chevron), "transition-duration"), "a chevron").toBe("0s");
        expect(settled(at(panel), "overflow-wrap"), "a panel").toBe("normal");
        expect(settled(at(content), "padding-bottom"), "a panel's content").toBe("0px");
      },
      status: "holds",
    },
    {
      ...unstyledLook(rows({ unstyled: true }, {}), "AccordionPanel"),
      id: "Accordion.unstyled.panel-look",
      about: "export AccordionPanel",
      decision: "Q518",
      status: "holds",
    },
    ...unstyledPanels.map(([where, id, build]): AccordionEntry => ({
      id: `Accordion.unstyled.motion-${id}`,
      says: `unstyled given ${where} keeps a panel's motion over transitionDuration, and a closed panel stays hidden`,
      about: "prop transitionDuration",
      decision: "Q518",
      fixture: build({ transitionDuration: 400, defaultValue: ["row-0"] }),
      assert: ({ all }) => {
        const [opened, closed] = all(panel);
        const { transitionDuration, transitionProperty, overflowWrap } = getComputedStyle(opened);
        expect(transitionDuration, "the duration").toBe("0.4s");
        expect(transitionProperty, "the properties").toBe("height, opacity");
        expect(overflowWrap, "the look").toBe("normal");
        expect(computed(opened, "overflow"), "an open panel at rest").toBe("visible");
        expect(opened.checkVisibility(), "the open panel").toBe(true);
        expect(closed.checkVisibility(), "the closed panel").toBe(false);
      },
      status: "holds",
    })),
    {
      id: "Accordion.unstyled.reduced-motion",
      says: "a panel of an unstyled Accordion changes at once under prefers-reduced-motion: reduce",
      about: "prop transitionDuration",
      decision: "Q518",
      fixture: rows({ unstyled: true, transitionDuration: 400 }, {}),
      media: { reducedMotion: true },
      assert: ({ at }) =>
        expect(computed(at(panel), "transition-duration"), "the duration").toBe("0s"),
      status: "holds",
    },
    {
      id: "Accordion.keys.modifiers",
      says: "an arrow key, Home or End pressed with Ctrl, Shift, Alt or Meta moves no focus and is left to the page",
      about: "export AccordionControl",
      decision: "Q511",
      fixture: accordion(),
      assert: ({ all }) => {
        const controls = all(control);
        controls[1].focus();
        const left = ["ArrowDown", "ArrowUp", "Home", "End"].flatMap((key) =>
          ["ctrlKey", "shiftKey", "altKey", "metaKey"].map((modifier) =>
            controls[1].dispatchEvent(
              new KeyboardEvent("keydown", {
                key,
                [modifier]: true,
                bubbles: true,
                cancelable: true,
              }),
            ),
          ),
        );
        expect(new Set(left), "left to the page").toEqual(new Set([true]));
        expect(document.activeElement, "the focused control").toBe(controls[1]);
      },
      status: "holds",
    },
    {
      id: "Accordion.item.blank-value",
      says: "an item with a blank value, or with none, throws an error that names the item",
      about: "export AccordionItem",
      decision: "Q511",
      fixture: unbuilt("Accordion", {}),
      assert: (rendered) => {
        for (const value of ["", " ", undefined]) {
          expect(
            thrownBy(rendered, rendered.exports.AccordionItem, { value }),
            `value ${String(value)}`,
          ).toBe("Error: Accordion.Item must be given a value that is not blank.");
        }
      },
      status: "holds",
    },
    {
      id: "Accordion.keep-mounted.panel-stays",
      says: "with keepMounted false a closed panel stays in the document, empty and hidden, so its control's aria-controls names an element",
      about: "prop keepMounted",
      decision: "Q432",
      fixture: rows({ defaultValue: [], keepMounted: false }, {}),
      assert: async ({ at }) => {
        await vi.waitFor(() =>
          expect(at(control).getAttribute("aria-controls"), "aria-controls").toBe(at(panel).id),
        );
        expect(at(panel).id, "the panel's id").not.toBe("");
        expect(at(panel).childElementCount, "its content").toBe(0);
        expect(at(panel).hidden, "hidden").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Accordion.panel.instant-callbacks",
      says: "at a transitionDuration of 0 a panel still calls onTransitionStart and onTransitionEnd once each per change",
      about: "export AccordionPanel",
      decision: "Q460",
      fixture: rows(
        { defaultValue: [], transitionDuration: 0 },
        {
          panel: {
            onTransitionStart: () => transitions.push("start"),
            onTransitionEnd: () => transitions.push("end"),
          },
        },
      ),
      assert: async ({ all }) => {
        transitions.length = 0;
        all(control)[0].click();
        await vi.waitFor(() => expect(transitions, "opening").toEqual(["start", "end"]));
      },
      status: "holds",
    },
    {
      id: "Accordion.aria.ids-spaced",
      says: "a value with a space gives its control and its panel ids without one, so aria-controls and aria-labelledby each name one element",
      about: "export AccordionItem",
      decision: "Q432",
      fixture: rows({ id: "faq", defaultValue: ["first item"] }, { item: { value: "first item" } }),
      assert: async ({ at }) => {
        await vi.waitFor(() =>
          expect(at(control).getAttribute("aria-controls"), "aria-controls").toBe(at(panel).id),
        );
        expect(at(panel).getAttribute("aria-labelledby"), "aria-labelledby").toBe(at(control).id);
        expect(`${at(control).id}${at(panel).id}`, "the ids").not.toMatch(/\s/);
      },
      status: "holds",
    },
    {
      id: "Accordion.disable-collapse.aria-disabled",
      says: "a control that no press can use says so: a disabled one, and the open one under disableCollapse, carry aria-disabled, the others none",
      about: "prop disableCollapse",
      decision: "Q432",
      fixture: rows(
        { multiple: false, defaultValue: "row-0", disableCollapse: true },
        {},
        {},
        { control: { disabled: true } },
      ),
      assert: async ({ all }) => {
        const said = () => all(control).map((each) => each.getAttribute("aria-disabled"));
        expect(said(), "aria-disabled").toEqual(["true", null, "true"]);
        all(control)[1].click();
        await vi.waitFor(() => expect(said(), "after a press").toEqual([null, "true", "true"]));
      },
      status: "holds",
    },
  ],
};

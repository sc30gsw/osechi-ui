import { expect } from "vite-plus/test";
import { computed, fixture, pixelsInRem, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "label",
    "levelControlAriaLabel",
    "onLevelClick",
    "hasNextLevel",
    "previousLabel",
    "nextLabel",
    "previousIcon",
    "nextIcon",
    "onPrevious",
    "onNext",
    "previousDisabled",
    "nextDisabled",
    "withPrevious",
    "withNext",
    "headerControlsOrder",
    "size",
    "fullWidth",
  ],
  parts: [
    "root",
    "calendarHeaderControl",
    "calendarHeaderControlIcon",
    "calendarHeaderLevel",
    "calendarHeaderSelect",
  ],
  variables: ["--dch-control-size", "--dch-fz"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type CalendarHeaderEntry = FunctionEntry<typeof reference>;

const label = "March 2026";

const header = (props: Partial<PropsOf<"CalendarHeader">> = {}) =>
  fixture("CalendarHeader", { label, ...props });

const untypedHeader = (props: Props) => unbuilt("CalendarHeader", { label, ...props });

const sizes = {
  xs: { side: "30px", widest: 247, text: "12px" },
  sm: { side: "36px", widest: 295, text: "14px" },
  md: { side: "42px", widest: 343, text: "16px" },
  lg: { side: "48px", widest: 391, text: "18px" },
  xl: { side: "54px", widest: 439, text: "20px" },
} as const;

const turns = [
  {
    direction: "previous",
    name: "Previous",
    props: {
      label: "previousLabel",
      icon: "previousIcon",
      press: "onPrevious",
      disabled: "previousDisabled",
      shown: "withPrevious",
    },
  },
  {
    direction: "next",
    name: "Next",
    props: {
      label: "nextLabel",
      icon: "nextIcon",
      press: "onNext",
      disabled: "nextDisabled",
      shown: "withNext",
    },
  },
] as const;

type Shown = Pick<Rendered, "root">;

const turnOf = ({ root }: Shown, direction: "previous" | "next") => {
  const found = root.querySelector<HTMLElement>(`:scope > [data-direction="${direction}"]`);
  if (found === null) throw new Error(`There is no ${direction} control.`);
  return found;
};

const orderIn = ({ root }: Shown) =>
  [...root.children].map((child) => child.getAttribute("data-direction") ?? "level");

const levelOf = ({ at }: Pick<Rendered, "at">) => at({ part: "calendarHeaderLevel" });

const presses = { count: 0 };
const countPress = () => {
  presses.count += 1;
};
const pressed = (control: HTMLElement) => {
  presses.count = 0;
  control.click();
  return presses.count;
};
const takesFocus = (control: HTMLElement) => {
  control.focus();
  const taken = document.activeElement === control;
  control.blur();
  return taken;
};

const dimmedLook = (control: HTMLElement) =>
  ["opacity", "cursor"].map((property) => computed(control, property));

export const calendarHeaderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "CalendarHeader",
      reference,
      fixture: untypedHeader,
      partsElsewhere: ["calendarHeaderSelect"],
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
    ...rootPromises<typeof reference>("CalendarHeader", untypedHeader),
    {
      id: "CalendarHeader.controls.default",
      says: "the root is a div of three native buttons that submit no form: previous, level and next",
      about: "every part",
      fixture: header(),
      assert: (rendered) => {
        const { root } = rendered;
        expect(root.localName, "root tag").toBe("div");
        expect(orderIn(rendered), "order").toEqual(["previous", "level", "next"]);
        for (const control of root.children) {
          expect(control.localName, "tag").toBe("button");
          expect(control.getAttribute("type"), "type").toBe("button");
          expect(control.getAttribute("tabindex"), "tabindex").toBe("0");
        }
        expect(levelOf(rendered).getAttribute("data-level-control"), "marker").toBe("");
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.label.content",
      says: "the level control shows label",
      about: "prop label",
      fixture: header(),
      assert: (rendered) => {
        expect(levelOf(rendered).textContent).toBe(label);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.label.live",
      says: "the level control is a polite live region, so a label that changes in it is announced, and stays the same element",
      about: "prop label",
      fixture: header(),
      assert: (rendered) => {
        const level = levelOf(rendered);
        expect(level.getAttribute("aria-live"), "a button").toBe("polite");
        rendered.update({ label: "April 2026" });
        expect(levelOf(rendered), "after a change").toBe(level);
        expect(level.textContent, "its text").toBe("April 2026");
        rendered.update({ hasNextLevel: false });
        expect(levelOf(rendered).getAttribute("aria-live"), "a div").toBe("polite");
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "CalendarHeader.level-control-aria-label.name",
      says: "levelControlAriaLabel is the aria-label of the level control, a button or not, and none is written without it",
      about: "prop levelControlAriaLabel",
      fixture: header(),
      assert: (rendered) => {
        const name = () => levelOf(rendered).getAttribute("aria-label");
        expect(name(), "unset").toBe(null);
        rendered.update({ levelControlAriaLabel: "Change month" });
        expect(name(), "a button").toBe("Change month");
        rendered.update({ hasNextLevel: false });
        expect(name(), "a div").toBe("Change month");
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.on-level-click.press",
      says: "a press on the level control calls onLevelClick",
      about: "prop onLevelClick",
      fixture: header({ onLevelClick: countPress }),
      assert: (rendered) => {
        expect(pressed(levelOf(rendered))).toBe(1);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.has-next-level.static",
      says: "without hasNextLevel the level is a div with data-static that stays out of the tab order and calls no onLevelClick",
      about: "prop hasNextLevel",
      fixture: header({ hasNextLevel: false, onLevelClick: countPress }),
      assert: (rendered) => {
        const level = levelOf(rendered);
        expect(level.localName, "tag").toBe("div");
        expect(level.getAttribute("data-static"), "data-static").toBe("");
        expect(level.getAttribute("data-level-control"), "marker").toBe("");
        expect(level.getAttribute("tabindex"), "tabindex").toBe("-1");
        expect(level.getAttribute("disabled"), "disabled").toBe("");
        expect(level.textContent, "label").toBe(label);
        expect(pressed(level), "presses").toBe(0);
        rendered.update({ hasNextLevel: true });
        expect(levelOf(rendered).localName, "with a next level").toBe("button");
        expect(levelOf(rendered).hasAttribute("data-static"), "data-static").toBe(false);
        expect(levelOf(rendered).hasAttribute("disabled"), "disabled").toBe(false);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.has-next-level.own-mark",
      says: "attributes can neither mark a level control that is a button as static nor disable it",
      about: "prop hasNextLevel",
      fixture: header({
        attributes: { calendarHeaderLevel: { "data-static": "", disabled: true } },
      }),
      assert: (rendered) => {
        expect(levelOf(rendered).localName, "tag").toBe("button");
        expect(levelOf(rendered).hasAttribute("data-static"), "data-static").toBe(false);
        expect(levelOf(rendered).hasAttribute("disabled"), "disabled").toBe(false);
      },
      status: "holds",
    },
    ...turns.flatMap(({ direction, name, props }): CalendarHeaderEntry[] => [
      {
        id: `CalendarHeader.${direction}-label.name`,
        says: `the ${direction} control is named ${name}, or what ${props.label} gives`,
        about: `prop ${props.label}`,
        fixture: header(),
        assert: (rendered) => {
          const named = () => turnOf(rendered, direction).getAttribute("aria-label");
          expect(named(), "unset").toBe(name);
          rendered.update({ [props.label]: "Given" });
          expect(named(), "given").toBe("Given");
        },
        status: "holds",
        decision: "Q117",
      },
      {
        id: `CalendarHeader.${direction}-icon.replaces`,
        says: `${props.icon} takes the place of the arrow of the ${direction} control, and nothing in it leaves the arrow`,
        about: `prop ${props.icon}`,
        fixture: header(),
        assert: (rendered) => {
          const control = () => turnOf(rendered, direction);
          const arrows = () => control().querySelectorAll("svg").length;
          expect(arrows(), "unset").toBe(1);
          rendered.update({ [props.icon]: "test-icon" });
          expect([control().textContent, arrows()], "given").toEqual(["test-icon", 0]);
          rendered.update({ [props.icon]: "" });
          expect([control().textContent, arrows()], "empty").toEqual(["", 1]);
        },
        status: "holds",
      },
      {
        id: `CalendarHeader.on-${direction}.press`,
        says: `a press on the ${direction} control, and on no other, calls ${props.press}`,
        about: `prop ${props.press}`,
        fixture: untypedHeader({ [props.press]: countPress }),
        assert: (rendered) => {
          const other = direction === "next" ? "previous" : "next";
          expect(pressed(turnOf(rendered, direction)), direction).toBe(1);
          expect(pressed(turnOf(rendered, other)), other).toBe(0);
          expect(pressed(levelOf(rendered)), "level").toBe(0);
        },
        status: "holds",
      },
      {
        id: `CalendarHeader.${direction}-disabled.native`,
        says: `${props.disabled} disables the ${direction} control alone, which then takes no focus and no press`,
        about: `prop ${props.disabled}`,
        fixture: untypedHeader({
          [props.disabled]: true,
          onNext: countPress,
          onPrevious: countPress,
        }),
        assert: (rendered) => {
          const state = (control: HTMLElement) => [
            control.hasAttribute("disabled"),
            control.getAttribute("data-disabled"),
            control.getAttribute("tabindex"),
            takesFocus(control),
            pressed(control),
          ];
          const other = direction === "next" ? "previous" : "next";
          expect(state(turnOf(rendered, direction)), "disabled").toEqual([
            true,
            "",
            "-1",
            false,
            0,
          ]);
          expect(state(turnOf(rendered, other)), "the other").toEqual([false, null, "0", true, 1]);
          rendered.update({ [props.disabled]: false });
          expect(state(turnOf(rendered, direction)), "enabled").toEqual([
            false,
            null,
            "0",
            true,
            1,
          ]);
        },
        status: "holds",
      },
      {
        id: `CalendarHeader.with-${direction}.shown`,
        says: `${props.shown} false takes the ${direction} control away, and true brings it back to its place`,
        about: `prop ${props.shown}`,
        fixture: header({ [props.shown]: false }),
        assert: (rendered) => {
          expect(orderIn(rendered), "false").toEqual(
            ["previous", "level", "next"].filter((control) => control !== direction),
          );
          rendered.update({ [props.shown]: true });
          expect(orderIn(rendered), "true").toEqual(["previous", "level", "next"]);
        },
        status: "holds",
      },
    ]),
    {
      id: "CalendarHeader.header-controls-order.order",
      says: "headerControlsOrder orders the controls and leaves out one it does not name, and a control that stays keeps its element and its focus",
      about: "prop headerControlsOrder",
      fixture: header(),
      assert: (rendered) => {
        const level = levelOf(rendered);
        rendered.update({ headerControlsOrder: ["level", "previous", "next"] });
        expect(orderIn(rendered), "level first").toEqual(["level", "previous", "next"]);
        expect(levelOf(rendered), "the level's element").toBe(level);
        const next = turnOf(rendered, "next");
        next.focus();
        rendered.update({ headerControlsOrder: ["previous", "next"] });
        expect(orderIn(rendered), "without level").toEqual(["previous", "next"]);
        expect(document.activeElement, "the focus").toBe(next);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.icon.direction",
      says: "the arrows point to the two sides, 45% of the control wide, and are mirrored from right to left",
      about: "part calendarHeaderControlIcon",
      fixture: header(),
      assert: ({ all, container }) => {
        const turn = () =>
          all({ part: "calendarHeaderControlIcon" }).map((icon) => {
            const { a, b } = new DOMMatrix(computed(icon, "transform"));
            return Math.round((Math.atan2(b, a) * 180) / Math.PI);
          });
        const icons = all({ part: "calendarHeaderControlIcon" });
        expect(icons.map((icon) => icon.getAttribute("data-direction"))).toEqual([
          "previous",
          "next",
        ]);
        expect(turn(), "left to right").toEqual([90, -90]);
        for (const icon of icons) {
          expect(Number.parseFloat(computed(icon, "width")), "width").toBeCloseTo(16.2, 1);
        }
        container.dir = "rtl";
        const mirrored = turn();
        container.removeAttribute("dir");
        expect(mirrored, "right to left").toEqual([-90, 90]);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.icon.theme-size",
      says: "a size a theme gives AccordionChevron leaves the arrows at 45% of the control",
      about: "part calendarHeaderControlIcon",
      fixture: {
        ...header(),
        provider: {
          unbuilt: { theme: { components: { AccordionChevron: { defaultProps: { size: 40 } } } } },
        },
      },
      assert: ({ all }) => {
        const drawn = all({ part: "calendarHeaderControlIcon" }).map((icon) =>
          Math.round(icon.querySelector("svg")?.getBoundingClientRect().width ?? 0),
        );
        expect(drawn).toEqual([16, 16]);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.unstyled.arrow",
      says: "with unstyled the arrows are 16 pixels wide",
      about: "part calendarHeaderControlIcon",
      fixture: header({ unstyled: true }),
      assert: ({ all }) => {
        const drawn = all({ part: "calendarHeaderControlIcon" }).map((icon) =>
          Math.round(icon.querySelector("svg")?.getBoundingClientRect().width ?? 0),
        );
        expect(drawn).toEqual([16, 16]);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.size.scale",
      says: "each size from xs to xl makes the controls 30, 36, 42, 48 or 54 pixels high and the header at most eight of them and 7 pixels wide, and no size is sm",
      about: "prop size",
      fixture: header(),
      assert: ({ root, all, container, update }) => {
        container.style.width = "600px";
        const boxes = () => ({
          sides: all({ part: "calendarHeaderControl" }).flatMap((control) => [
            computed(control, "width"),
            computed(control, "height"),
          ]),
          widest: Number.parseFloat(computed(root, "width")),
        });
        const expected = ({ side, widest }: (typeof sizes)[keyof typeof sizes]) => ({
          sides: [side, side, side, side],
          widest,
        });
        expect(boxes(), "no size").toEqual(expected(sizes.sm));
        for (const [size, step] of Object.entries(sizes)) {
          update({ size });
          expect(boxes(), size).toEqual(expected(step));
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
        }
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.size.variable",
      says: "a size of a number of pixels or a CSS length reaches the controls through --dch-control-size",
      about: "variable --dch-control-size",
      fixture: header({ size: 40 }),
      assert: (rendered) => {
        const { root, update } = rendered;
        const height = () => computed(levelOf(rendered), "height");
        expect(computed(root, "--dch-control-size"), "of a number").toBe(pixelsInRem(40));
        expect(height(), "height of a number").toBe("40px");
        update({ size: "5rem" });
        expect(height(), "height of a length").toBe("80px");
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.size.text",
      says: "the label takes the font size of the size's name, grows with a size that is a length, and is what vars gives --dch-fz",
      about: "variable --dch-fz",
      fixture: header(),
      assert: (rendered) => {
        const { update } = rendered;
        const text = () => computed(levelOf(rendered), "font-size");
        for (const [size, step] of Object.entries(sizes)) {
          update({ size });
          expect(text(), size).toBe(step.text);
        }
        update({ size: 72 });
        expect(text(), "a number").toBe("28px");
        update({ vars: () => ({ root: { "--dch-fz": "11px" } }) });
        expect(text(), "given by vars").toBe("11px");
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.full-width.box",
      says: "fullWidth writes data-full-width and fills the width of the parent, and false takes both back",
      about: "prop fullWidth",
      fixture: header({ fullWidth: true }),
      assert: ({ root, container, update }) => {
        container.style.width = "600px";
        expect([root.getAttribute("data-full-width"), computed(root, "width")]).toEqual([
          "",
          "600px",
        ]);
        update({ fullWidth: false });
        expect([root.getAttribute("data-full-width"), computed(root, "width")]).toEqual([
          null,
          "295px",
        ]);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.disabled.group",
      says: "inside a disabled fieldset every button looks as a disabled control does",
      about: "part calendarHeaderControl",
      fixture: header(still),
      assert: (rendered) => {
        const { container, update } = rendered;
        const buttons = [turnOf(rendered, "previous"), levelOf(rendered), turnOf(rendered, "next")];
        const enabled = buttons.map(dimmedLook);
        update({ previousDisabled: true });
        const dimmed = dimmedLook(turnOf(rendered, "previous"));
        update({ previousDisabled: false });
        const group = document.createElement("fieldset");
        group.disabled = true;
        container.replaceWith(group);
        group.append(container);
        const grouped = buttons.map(dimmedLook);
        group.replaceWith(container);
        expect(grouped, "in a disabled fieldset").toEqual([dimmed, dimmed, dimmed]);
        expect(enabled, "enabled ones").not.toContainEqual(dimmed);
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.unstyled.keeps",
      says: "unstyled drops the look and keeps the stable classes, the names and the data attributes",
      about: "every part",
      fixture: header({ unstyled: true, ...still }),
      assert: (rendered) => {
        const { at, classOf, update } = rendered;
        const control = turnOf(rendered, "previous");
        expect(computed(control, "height"), "height").not.toBe("36px");
        for (const part of rendered.parts()) {
          expect(at({ part }).classList.contains(classOf({ part })), part).toBe(true);
        }
        expect(control.getAttribute("aria-label"), "name").toBe("Previous");
        update({ unstyled: false });
        expect(computed(control, "height"), "height with the look").toBe("36px");
      },
      status: "holds",
    },
    {
      id: "CalendarHeader.accessibility.axe",
      says: "a header, one with a disabled control and one with no next level have no accessibility violation",
      about: "every part",
      fixture: header(still),
      assert: async ({ update, axe }) => {
        expect(await axe(), "a header").toEqual([]);
        update({ previousDisabled: true });
        expect(await axe(), "a disabled control").toEqual([]);
        update({ hasNextLevel: false, levelControlAriaLabel: "The month" });
        expect(await axe(), "no next level").toEqual([]);
      },
      status: "holds",
    },
  ],
};

import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, PropsOf, Reference, Rendered } from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "data",
    "value",
    "defaultValue",
    "onChange",
    "allowDeselect",
    "format",
    "withSeconds",
    "amPmLabels",
    "simpleGridProps",
    "getControlProps",
    "radius",
    "size",
    "minTime",
    "maxTime",
    "disableTime",
    "disabled",
  ],
  parts: ["root", "simpleGrid", "control"],
  variables: ["--time-grid-fz", "--time-grid-radius"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { salmon, olive } = testColours;

const data = ["10:00", "12:30", "15:00"];

const grid = (props: Partial<PropsOf<"TimeGrid">> = {}) => fixture("TimeGrid", { data, ...props });

const untypedGrid = (props: Props) => unbuilt("TimeGrid", { data, ...props });

const controlPart = { part: "control" } as const;
const simpleGridPart = { part: "simpleGrid" } as const;

const buttonsOf = ({ all }: Pick<Rendered, "all">): HTMLButtonElement[] =>
  all(controlPart).filter((control) => control instanceof HTMLButtonElement);

const labelsOf = (rendered: Pick<Rendered, "all">) =>
  buttonsOf(rendered).map(({ textContent }) => textContent);

const labelsWhere = (
  rendered: Pick<Rendered, "all">,
  holds: (button: HTMLButtonElement) => boolean,
) =>
  buttonsOf(rendered)
    .filter(holds)
    .map(({ textContent }) => textContent);

const chosenIn = (rendered: Pick<Rendered, "all">) =>
  labelsWhere(rendered, (button) => button.hasAttribute("data-active"));

const pressedIn = (rendered: Pick<Rendered, "all">) =>
  labelsWhere(rendered, (button) => button.getAttribute("aria-pressed") === "true");

const disabledIn = (rendered: Pick<Rendered, "all">) =>
  labelsWhere(rendered, (button) => button.disabled && button.hasAttribute("data-disabled"));

async function press(rendered: Pick<Rendered, "all">, label: string): Promise<void> {
  const button = buttonsOf(rendered).find(({ textContent }) => textContent === label);
  if (button === undefined) throw new Error(`The grid shows no ${label}.`);
  button.click();
  await Promise.resolve();
}

function heardFrom({ update }: Pick<Rendered, "update">): (string | null)[] {
  const heard: (string | null)[] = [];
  update({ onChange: (time: string | null) => heard.push(time) });
  return heard;
}

export const timeGridSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "TimeGrid",
      reference,
      fixture: untypedGrid,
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
    ...rootPromises<typeof reference>("TimeGrid", untypedGrid),
    {
      id: "TimeGrid.data.controls",
      says: "each time of data is one button of type button, in the order of data, and a time that stays keeps its button",
      about: "prop data",
      fixture: grid(),
      assert: (rendered) => {
        expect(labelsOf(rendered), "labels").toEqual(data);
        expect(
          buttonsOf(rendered).map((button) => button.getAttribute("type")),
          "types",
        ).toEqual(["button", "button", "button"]);
        const kept = buttonsOf(rendered)[2];
        rendered.update({ data: ["15:00", "18:00"] });
        expect(labelsOf(rendered), "labels of another data").toEqual(["15:00", "18:00"]);
        expect(buttonsOf(rendered)[0], "the button of 15:00").toBe(kept);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.format.labels",
      says: "format 12h writes the times with AM and PM, and amPmLabels replace those",
      about: "prop format",
      fixture: grid({ format: "12h" }),
      assert: (rendered) => {
        expect(labelsOf(rendered), "12h").toEqual(["10:00 AM", "12:30 PM", "3:00 PM"]);
        rendered.update({ format: "24h" });
        expect(labelsOf(rendered), "24h").toEqual(data);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.am-pm-labels.labels",
      says: "amPmLabels replace AM and PM on every button",
      about: "prop amPmLabels",
      fixture: grid({ format: "12h", amPmLabels: { am: "a.m.", pm: "p.m." } }),
      assert: (rendered) => {
        expect(labelsOf(rendered)).toEqual(["10:00 a.m.", "12:30 p.m.", "3:00 p.m."]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.with-seconds.labels",
      says: "the seconds show with withSeconds alone",
      about: "prop withSeconds",
      fixture: grid({ data: ["10:00:15", "10:30"], withSeconds: true }),
      assert: (rendered) => {
        expect(labelsOf(rendered), "withSeconds").toEqual(["10:00:15", "10:30:00"]);
        rendered.update({ withSeconds: false });
        expect(labelsOf(rendered), "without").toEqual(["10:00", "10:30"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.with-seconds.chosen",
      says: "two times of one minute are one time to value and to disableTime, and two with withSeconds",
      about: "prop withSeconds",
      fixture: grid({
        data: ["10:00:15", "10:00:45", "11:00"],
        value: "10:00:15",
        disableTime: ["10:00:45"],
      }),
      assert: (rendered) => {
        expect(chosenIn(rendered), "chosen").toEqual(["10:00", "10:00"]);
        expect(disabledIn(rendered), "disabled").toEqual(["10:00", "10:00"]);
        rendered.update({ withSeconds: true });
        expect(chosenIn(rendered), "chosen with withSeconds").toEqual(["10:00:15"]);
        expect(disabledIn(rendered), "disabled with withSeconds").toEqual(["10:00:45"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.value.active",
      says: "the time that value names has data-active, however it is written, and null, an empty string or another time gives it to none",
      about: "prop value",
      fixture: grid({ value: "12:30:00" }),
      assert: (rendered) => {
        expect(chosenIn(rendered), "chosen").toEqual(["12:30"]);
        for (const value of [null, "", "12:31"]) {
          rendered.update({ value });
          expect(chosenIn(rendered), `chosen by ${JSON.stringify(value)}`).toEqual([]);
        }
      },
      status: "holds",
    },
    {
      id: "TimeGrid.value.pressed",
      says: "aria-pressed is true on the chosen time and false on the others",
      about: "prop value",
      fixture: grid({ value: "12:30" }),
      assert: (rendered) => {
        expect(buttonsOf(rendered).map((button) => button.getAttribute("aria-pressed"))).toEqual([
          "false",
          "true",
          "false",
        ]);
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "TimeGrid.value.controlled",
      says: "a press on a grid whose value is given calls onChange and leaves the choice to the app, for null too",
      about: "prop value",
      fixture: grid({ value: "10:00" }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered);
        await press(rendered, "15:00");
        expect([heard, chosenIn(rendered)], "after a press").toEqual([["15:00"], ["10:00"]]);
        rendered.update({ value: null });
        await press(rendered, "12:30");
        expect([heard, chosenIn(rendered)], "over null").toEqual([["15:00", "12:30"], []]);
        rendered.update({ value: "12:30" });
        expect(chosenIn(rendered), "once the app takes it").toEqual(["12:30"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.default-value.press",
      says: "defaultValue is chosen at first, and a press then chooses another time",
      about: "prop defaultValue",
      fixture: grid({ defaultValue: "10:00" }),
      assert: async (rendered) => {
        expect(chosenIn(rendered), "at first").toEqual(["10:00"]);
        await press(rendered, "15:00");
        expect(chosenIn(rendered), "after a press").toEqual(["15:00"]);
        expect(pressedIn(rendered), "pressed").toEqual(["15:00"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.on-change.press",
      says: "a press calls onChange with the time as data writes it, and a press on the chosen time calls nothing",
      about: "prop onChange",
      fixture: grid({ data: ["10:00:00", "15:00"] }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered);
        await press(rendered, "10:00");
        await press(rendered, "10:00");
        expect(heard, "one time pressed twice").toEqual(["10:00:00"]);
        expect(chosenIn(rendered), "chosen").toEqual(["10:00"]);
        await press(rendered, "15:00");
        expect(heard, "another time").toEqual(["10:00:00", "15:00"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.on-change.spelling",
      says: "a press on the chosen time calls onChange when value writes that time in another way than data",
      about: "prop onChange",
      fixture: grid({ data: ["10:00:00"], value: "10:00" }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered);
        await press(rendered, "10:00");
        expect(heard).toEqual(["10:00:00"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.allow-deselect.press",
      says: "with allowDeselect a press on the chosen time clears it and calls onChange with null, and a press on another time chooses that one",
      about: "prop allowDeselect",
      fixture: grid({ allowDeselect: true, defaultValue: "10:00" }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered);
        await press(rendered, "10:00");
        expect([heard, chosenIn(rendered)], "the chosen time").toEqual([[null], []]);
        await press(rendered, "10:00");
        await press(rendered, "15:00");
        expect(heard, "none, then another time").toEqual([null, "10:00", "15:00"]);
        rendered.update({ allowDeselect: false });
        await press(rendered, "15:00");
        expect(chosenIn(rendered), "without allowDeselect").toEqual(["15:00"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.min-time.disables",
      says: "minTime disables the times before it and not its own",
      about: "prop minTime",
      fixture: grid({ minTime: "12:30" }),
      assert: (rendered) => {
        expect(disabledIn(rendered), "12:30").toEqual(["10:00"]);
        rendered.update({ minTime: undefined });
        expect(disabledIn(rendered), "none").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.max-time.disables",
      says: "maxTime disables the times after it and not its own",
      about: "prop maxTime",
      fixture: grid({ maxTime: "12:30" }),
      assert: (rendered) => {
        expect(disabledIn(rendered), "12:30").toEqual(["15:00"]);
        rendered.update({ maxTime: undefined });
        expect(disabledIn(rendered), "none").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.disable-time.list",
      says: "disableTime given a list disables the times it holds",
      about: "prop disableTime",
      fixture: grid({ disableTime: ["10:00", "15:00:00"] }),
      assert: (rendered) => {
        expect(disabledIn(rendered)).toEqual(["10:00", "15:00"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.disable-time.function",
      says: "disableTime given a function gets each time as data writes it and disables those it gives true for",
      about: "prop disableTime",
      fixture: grid({ data: ["10:00:00", "15:00"], disableTime: (time) => time === "10:00:00" }),
      assert: (rendered) => {
        expect(disabledIn(rendered)).toEqual(["10:00"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.disabled.every",
      says: "disabled disables every time, a press on one calls nothing, and false enables them again",
      about: "prop disabled",
      fixture: grid({ disabled: true }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered);
        expect(disabledIn(rendered), "disabled").toEqual(data);
        await press(rendered, "10:00");
        expect([heard, chosenIn(rendered)], "after a press").toEqual([[], []]);
        rendered.update({ disabled: false });
        expect(disabledIn(rendered), "false").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.get-control-props.given",
      says: "getControlProps gets each time and gives its button attributes, and a class and a style beside the grid's own",
      about: "prop getControlProps",
      fixture: grid({
        styles: { control: { "letter-spacing": "3px" } },
        getControlProps: (time) =>
          time === "12:30"
            ? { "aria-label": `at ${time}`, class: "given", style: { color: salmon } }
            : undefined,
      }),
      assert: (rendered) => {
        const [first, second] = buttonsOf(rendered);
        if (first === undefined || second === undefined) throw new Error("The grid shows no two.");
        expect(second.getAttribute("aria-label"), "aria-label").toBe("at 12:30");
        expect(second.classList.contains("given"), "the class").toBe(true);
        expect(
          second.classList.contains(rendered.classOf(controlPart)),
          "the stable class beside it",
        ).toBe(true);
        expect(computed(second, "color"), "the style").toBe(salmon);
        expect(computed(second, "letter-spacing"), "styles beside it").toBe("3px");
        expect(first.hasAttribute("aria-label"), "another time").toBe(false);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.get-control-props.on-click",
      says: "an onClick that getControlProps gives replaces the choice of the time",
      about: "prop getControlProps",
      fixture: grid(),
      assert: async (rendered) => {
        const heard = heardFrom(rendered);
        const clicked: string[] = [];
        rendered.update({
          getControlProps: (time: string) =>
            time === "10:00" ? { onClick: () => clicked.push(time) } : {},
        });
        await press(rendered, "10:00");
        await press(rendered, "15:00");
        expect(clicked, "its own handler").toEqual(["10:00"]);
        expect(heard, "onChange").toEqual(["15:00"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.get-control-props.disabled",
      says: "a disabled that getControlProps gives wins over every limit, and data-disabled still tells the limit",
      about: "prop getControlProps",
      fixture: grid({
        maxTime: "12:00",
        getControlProps: (time) => (time === "12:30" ? undefined : { disabled: time === "10:00" }),
      }),
      assert: (rendered) => {
        expect(
          buttonsOf(rendered).map((button) => [
            button.disabled,
            button.hasAttribute("data-disabled"),
          ]),
        ).toEqual([
          [true, false],
          [true, true],
          [false, true],
        ]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.simple-grid-props.default",
      says: "three equal columns stand 8 pixels apart, and an object in simpleGridProps replaces both settings",
      about: "prop simpleGridProps",
      fixture: grid(),
      assert: ({ at, update }) => {
        const layout = () => [
          computed(at(simpleGridPart), "grid-template-columns").split(" ").length,
          computed(at(simpleGridPart), "column-gap"),
        ];
        expect(layout(), "none given").toEqual([3, "8px"]);
        update({ simpleGridProps: { cols: 2 } });
        expect(layout(), "cols alone").toEqual([2, "16px"]);
        update({ simpleGridProps: undefined });
        expect(layout(), "undefined").toEqual([3, "8px"]);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.simple-grid-props.given",
      says: "simpleGridProps reach the SimpleGrid, a class and a style beside those of the simpleGrid part",
      about: "part simpleGrid",
      fixture: grid({
        classes: { simpleGrid: "of-the-part" },
        styles: { simpleGrid: { "background-color": olive } },
        simpleGridProps: { class: "given", style: { color: salmon }, "aria-label": "Times" },
      }),
      assert: ({ at }) => {
        const inner = at(simpleGridPart);
        expect(inner.getAttribute("aria-label"), "an attribute").toBe("Times");
        expect(
          ["given", "of-the-part"].filter((name) => !inner.classList.contains(name)),
          "classes left out",
        ).toEqual([]);
        expect(computed(inner, "color"), "the given style").toBe(salmon);
        expect(computed(inner, "background-color"), "the part's style").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "TimeGrid.size.scale",
      says: "size sets the font size of the buttons, from 12 to 20 pixels for xs to xl, 14 with none, and any length",
      about: "prop size",
      fixture: grid(),
      assert: ({ at, update }) => {
        const size = () => computed(at(controlPart), "font-size");
        expect(size(), "none").toBe("14px");
        for (const [given, pixels] of Object.entries({
          xs: "12px",
          sm: "14px",
          md: "16px",
          lg: "18px",
          xl: "20px",
          "2rem": "32px",
        })) {
          update({ size: given });
          expect(size(), given).toBe(pixels);
        }
      },
      status: "holds",
    },
    {
      id: "TimeGrid.size.variable",
      says: "--time-grid-fz on the root sets the font size of the buttons",
      about: "variable --time-grid-fz",
      fixture: grid({ vars: () => ({ root: { "--time-grid-fz": "22px" } }) }),
      assert: ({ at }) => {
        expect(computed(at(controlPart), "font-size")).toBe("22px");
      },
      status: "holds",
    },
    {
      id: "TimeGrid.radius.scale",
      says: "radius rounds the corners of the buttons, by a step from xs to xl, a number of pixels or a length",
      about: "prop radius",
      fixture: grid(),
      assert: ({ at, update }) => {
        for (const [given, pixels] of [
          ["xs", "2px"],
          ["sm", "4px"],
          ["md", "6px"],
          ["lg", "8px"],
          ["xl", "12px"],
          [10, "10px"],
          ["1rem", "16px"],
        ] as const) {
          update({ radius: given });
          expect(computed(at(controlPart), "border-start-start-radius"), String(given)).toBe(
            pixels,
          );
        }
      },
      status: "holds",
    },
    {
      id: "TimeGrid.radius.variable",
      says: "--time-grid-radius on the root rounds the corners of the buttons",
      about: "variable --time-grid-radius",
      fixture: grid({ vars: () => ({ root: { "--time-grid-radius": "5px" } }) }),
      assert: ({ at }) => {
        expect(computed(at(controlPart), "border-start-start-radius")).toBe("5px");
      },
      status: "holds",
    },
    {
      id: "TimeGrid.control.group",
      says: "inside a disabled fieldset a button looks as it does with disabled",
      about: "part control",
      fixture: grid({ styles: { control: still.style } }),
      assert: ({ at, container, update }) => {
        const look = () =>
          ["opacity", "cursor"].map((property) => computed(at(controlPart), property));
        const enabled = look();
        update({ disabled: true });
        const disabled = look();
        update({ disabled: false });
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
      id: "TimeGrid.unstyled.keeps",
      says: "unstyled drops the look of every part and keeps the stable classes, the types and the data attributes",
      about: "every part",
      fixture: grid({ unstyled: true, value: "10:00" }),
      assert: ({ at, update }) => {
        const layout = () => computed(at(simpleGridPart), "display");
        const control = at(controlPart);
        expect(layout(), "display").toBe("block");
        expect(computed(control, "padding-inline-start"), "padding").not.toBe("14px");
        expect(control.getAttribute("type"), "type").toBe("button");
        expect(control.hasAttribute("data-active"), "data-active").toBe(true);
        update({ unstyled: false });
        expect(layout(), "display with the look").toBe("grid");
        expect(computed(control, "padding-inline-start"), "padding with the look").toBe("14px");
      },
      status: "holds",
    },
    {
      id: "TimeGrid.accessibility.axe",
      says: "a grid with a chosen time and a disabled one has no accessibility violation",
      about: "every part",
      fixture: grid({ styles: { control: still.style } }),
      assert: async ({ axe, update }) => {
        expect(await axe(), "a plain grid").toEqual([]);
        update({ value: "12:30", minTime: "12:00" });
        expect(await axe(), "chosen and disabled").toEqual([]);
      },
      status: "holds",
    },
  ],
};

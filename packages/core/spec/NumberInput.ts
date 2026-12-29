import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { inTheNextTask } from "#/spec/inline-control-readings.ts";
import type { IdOf } from "#/spec/system-props.ts";

const reference = {
  props: [
    "value",
    "defaultValue",
    "onChange",
    "onValueChange",
    "isAllowed",
    "min",
    "max",
    "step",
    "largeStep",
    "smallStep",
    "startValue",
    "clampBehavior",
    "allowDecimal",
    "allowNegative",
    "allowLeadingZeros",
    "trimLeadingZeroesOnBlur",
    "allowedDecimalSeparators",
    "decimalScale",
    "decimalSeparator",
    "fixedDecimalScale",
    "prefix",
    "suffix",
    "thousandSeparator",
    "thousandsGroupStyle",
    "valueIsNumericString",
    "hideControls",
    "controlsPosition",
    "withKeyboardEvents",
    "onMinReached",
    "onMaxReached",
    "handlersRef",
    "withAria",
    "type",
    "rightSection",
    "size",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: ["controls", "control"],
  variables: ["--ni-chevron-size", "--input-height"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Field = Pick<Rendered, "at" | "all">;

const id: IdOf = (area) => `NumberInput.${area}`;

const number = (props: Props = {}) => unbuilt("NumberInput", { "aria-label": "Price", ...props });

const inputOf = ({ at }: Pick<Rendered, "at">) => at({ part: "input" }) as HTMLInputElement;

const controlsOf = ({ all }: Pick<Rendered, "all">) =>
  all({ part: "control" }) as readonly HTMLButtonElement[];

const directionsOf = (field: Field) => controlsOf(field).map(({ dataset }) => dataset["direction"]);

const write = async (field: Field, text: string) => {
  const input = inputOf(field);
  input.value = text;
  input.setSelectionRange(text.length, text.length);
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  await inTheNextTask();
  return input.value;
};

const leave = async (field: Field) => {
  inputOf(field).dispatchEvent(new FocusEvent("blur"));
  await inTheNextTask();
  return inputOf(field).value;
};

const press = async (field: Field, key: string, held: KeyboardEventInit = {}) => {
  inputOf(field).dispatchEvent(
    new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key, ...held }),
  );
  await inTheNextTask();
  return inputOf(field).value;
};

const asked: unknown[] = [];

function shows(
  about: Entry["about"],
  area: `${string}.${string}`,
  says: string,
  given: Props,
  cases: readonly (readonly [props: Props, shown: string])[],
): Entry {
  return {
    id: id(area),
    says,
    about,
    fixture: number(given),
    assert: (field) => {
      for (const [props, shown] of cases) {
        field.update(props);
        expect(inputOf(field).value, Object.values(props).map(String).join(", ")).toBe(shown);
      }
    },
    status: "holds",
  };
}

function writes(
  about: Entry["about"],
  area: `${string}.${string}`,
  says: string,
  cases: readonly (readonly [props: Props, typed: string, shown: string, left: string])[],
): Entry {
  return {
    id: id(area),
    says,
    about,
    fixture: number(),
    assert: async (field) => {
      for (const [props, typed, shown, left] of cases) {
        await write(field, "");
        field.update(props);
        expect(await write(field, typed), `${typed} typed`).toBe(shown);
        expect(await leave(field), `${typed} left`).toBe(left);
      }
    },
    status: "holds",
  };
}

const textEntries: readonly Entry[] = [
  shows(
    "prop value",
    "value.shown",
    "value shows as the number it is, and a string may be plain digits or the formatted text",
    { thousandSeparator: true, prefix: "$" },
    [
      [{ value: 1234.5 }, "$1,234.5"],
      [{ value: "1234.50" }, "$1,234.50"],
      [{ value: "$1,234" }, "$1,234"],
      [{ value: 1e21 }, "$1,000,000,000,000,000,000,000"],
      [{ value: 12n }, "$12"],
      [{ value: Number.NaN }, ""],
      [{ value: "" }, ""],
    ],
  ),
  shows(
    "prop valueIsNumericString",
    "value.numeric-string",
    "valueIsNumericString settles whether a point in a string value is its decimal point",
    { value: "1.234", decimalSeparator: ",", thousandSeparator: "." },
    [
      [{}, "1,234"],
      [{ valueIsNumericString: false }, "1.234"],
      [{ valueIsNumericString: true }, "1,234"],
    ],
  ),
  shows(
    "prop decimalScale",
    "format.scale",
    "decimalScale rounds the value it shows, fixedDecimalScale fills it with zeros, and allowDecimal takes the decimals away",
    { value: 1.255 },
    [
      [{ decimalScale: 2 }, "1.26"],
      [{ decimalScale: 4 }, "1.255"],
      [{ fixedDecimalScale: true }, "1.2550"],
      [{ allowDecimal: false }, "1"],
    ],
  ),
  shows(
    "prop fixedDecimalScale",
    "format.fixed-scale",
    "fixedDecimalScale does nothing without decimalScale",
    { value: 1 },
    [
      [{ fixedDecimalScale: true }, "1"],
      [{ decimalScale: 2 }, "1.00"],
    ],
  ),
  shows(
    "prop thousandsGroupStyle",
    "format.groups",
    "thousandSeparator groups the digits by thousandsGroupStyle",
    { value: 123456789, thousandSeparator: true },
    [
      [{}, "123,456,789"],
      [{ thousandsGroupStyle: "lakh" }, "12,34,56,789"],
      [{ thousandsGroupStyle: "wan" }, "1,2345,6789"],
      [{ thousandsGroupStyle: "none" }, "123456789"],
    ],
  ),
  shows(
    "prop thousandSeparator",
    "format.separators",
    "thousandSeparator and decimalSeparator write the text they are given",
    { value: 1234.5 },
    [
      [{ thousandSeparator: " " }, "1 234.5"],
      [{ thousandSeparator: ".", decimalSeparator: "," }, "1.234,5"],
      [{ thousandSeparator: false }, "1234,5"],
    ],
  ),
  shows(
    "prop prefix",
    "format.affixes",
    "prefix and suffix stand around the number, after its minus sign, and not in an empty field",
    { value: -5, prefix: "$", suffix: " each" },
    [
      [{}, "-$5 each"],
      [{ allowNegative: false }, "$5 each"],
      [{ value: "" }, ""],
    ],
  ),
];

const typedEntries: readonly Entry[] = [
  writes(
    "prop allowDecimal",
    "typed.decimals",
    "a decimal is typed unless allowDecimal is false, no longer than decimalScale, and leaving the field drops the zeros at its end",
    [
      [{}, "1.50", "1.50", "1.5"],
      [{ decimalScale: 1 }, "1.55", "1.5", "1.5"],
      [{ allowDecimal: false }, "1.5", "1", "1"],
    ],
  ),
  writes(
    "prop allowNegative",
    "typed.minus",
    "a minus is typed unless allowNegative is false, and one alone goes when the field is left",
    [
      [{}, "-5", "-5", "-5"],
      [{}, "-", "-", ""],
      [{ allowNegative: false }, "-5", "5", "5"],
    ],
  ),
  writes(
    "prop allowLeadingZeros",
    "typed.leading-zeros",
    "zeros before the number stay while the user types, unless allowLeadingZeros is false, and go when the field is left",
    [
      [{}, "007", "007", "7"],
      [{ allowLeadingZeros: false }, "007", "7", "7"],
    ],
  ),
  writes(
    "prop trimLeadingZeroesOnBlur",
    "typed.trimmed",
    "trimLeadingZeroesOnBlur false keeps the zeros when the field is left",
    [
      [{ trimLeadingZeroesOnBlur: false }, "007.50", "007.50", "007.50"],
      [{ allowLeadingZeros: false }, "007.50", "007.50", "7.50"],
    ],
  ),
  writes(
    "prop allowedDecimalSeparators",
    "typed.separators",
    "a point and a comma both type the decimal separator, or only the characters of allowedDecimalSeparators and the separator itself",
    [
      [{}, "1,5", "1.5", "1.5"],
      [{ decimalSeparator: "," }, "1.5", "1,5", "1,5"],
      [{ allowedDecimalSeparators: ["'"] }, "1'5", "1,5", "1,5"],
      [{}, "1.5", "15", "15"],
    ],
  ),
  writes(
    "prop clampBehavior",
    "typed.clamped",
    "min and max correct the number as the field is left, refuse an edit with strict, and leave it with none",
    [
      [{ min: 10, max: 100 }, "150", "150", "100"],
      [{}, "5", "5", "10"],
      [{ clampBehavior: "none" }, "150", "150", "150"],
      [{ clampBehavior: "strict" }, "50", "50", "50"],
    ],
  ),
  {
    id: id("typed.changes"),
    says: "onChange gets a number, or the text while it is no finished number, and onValueChange the number, the text and the digits",
    about: "prop onChange",
    fixture: number({ prefix: "$", onChange: (value: unknown) => asked.push(value) }),
    assert: async (field) => {
      asked.length = 0;
      for (const text of ["12", "12.", "12.0", "", "-", "12345678901234"]) await write(field, text);
      expect(asked, "onChange").toEqual([12, "12.", "12.0", "", "-", "12345678901234"]);
      const heard: unknown[] = [];
      field.update({ onValueChange: (...given: readonly unknown[]) => heard.push(given) });
      await write(field, "5");
      expect(heard, "onValueChange").toEqual([
        [
          { floatValue: 5, formattedValue: "$5", value: "5" },
          { event: expect.any(Event), source: "event" },
        ],
      ]);
    },
    status: "holds",
  },
  {
    id: id("typed.value-change"),
    says: "a new value of the app calls onValueChange with the source prop, and the first one does not",
    about: "prop onValueChange",
    fixture: number({
      value: 1,
      onValueChange: (_: unknown, { source }: { readonly source: string }) => asked.push(source),
    }),
    assert: async (field) => {
      await inTheNextTask();
      asked.length = 0;
      field.update({ value: 2 });
      await inTheNextTask();
      expect(asked).toEqual(["prop"]);
    },
    status: "holds",
  },
  {
    id: id("typed.allowed"),
    says: "isAllowed is asked before an edit is taken, and false leaves the text as it was",
    about: "prop isAllowed",
    fixture: number({
      defaultValue: 5,
      isAllowed: ({ floatValue = 0 }: { readonly floatValue?: number }) => floatValue < 10,
      onChange: (value: unknown) => asked.push(value),
    }),
    assert: async (field) => {
      asked.length = 0;
      expect(await write(field, "50"), "refused").toBe("5");
      expect(await write(field, "7"), "taken").toBe("7");
      expect(asked).toEqual([7]);
    },
    status: "holds",
  },
];

const stepEntries: readonly Entry[] = [
  {
    id: id("steps.keys"),
    says: "the arrow keys add and take away step, with Shift and on the Page keys largeStep, with Alt smallStep, and none does when withKeyboardEvents is false",
    about: "prop step",
    fixture: number({ defaultValue: 0, step: 2 }),
    assert: async (field) => {
      expect(await press(field, "ArrowUp"), "ArrowUp").toBe("2");
      expect(await press(field, "ArrowDown", { altKey: true }), "Alt, no smallStep").toBe("0");
      expect(await press(field, "PageUp"), "ten times step").toBe("20");
      field.update({ largeStep: 5, smallStep: 0.1 });
      expect(await press(field, "PageDown"), "PageDown").toBe("15");
      expect(await press(field, "ArrowDown", { shiftKey: true }), "Shift").toBe("10");
      expect(await press(field, "ArrowUp", { altKey: true }), "Alt").toBe("10.1");
      field.update({ withKeyboardEvents: false });
      expect(await press(field, "ArrowUp"), "no keys").toBe("10.1");
    },
    status: "holds",
  },
  ...(
    [
      ["prop largeStep", "largeStep", "PageUp", {}, "7"],
      ["prop smallStep", "smallStep", "ArrowUp", { altKey: true }, "7"],
      ["prop withKeyboardEvents", "withKeyboardEvents", "ArrowUp", {}, "1"],
    ] as const
  ).map(([about, prop, key, held, shown]): Entry => ({
    id: id(`steps.${prop}`),
    says: `${prop} decides what ${key} does`,
    about,
    fixture: number({ defaultValue: 0, [prop]: prop === "withKeyboardEvents" ? true : 7 }),
    assert: async (field) => {
      expect(await press(field, key, held)).toBe(shown);
    },
    status: "holds",
  })),
  ...(
    [
      ["prop min", "min", "onMinReached", "ArrowDown"],
      ["prop max", "max", "onMaxReached", "ArrowUp"],
      ["prop onMinReached", "min", "onMinReached", "PageDown"],
    ] as const
  ).map(([about, bound, reached, key]): Entry => ({
    id: id(`steps.${about.slice("prop ".length)}`),
    says: `${key} at ${bound} leaves the number there and calls ${reached}`,
    about,
    fixture: number({ defaultValue: 3, [bound]: 3, [reached]: () => asked.push(reached) }),
    assert: async (field) => {
      asked.length = 0;
      expect(await press(field, key)).toBe("3");
      expect(asked).toEqual([reached]);
    },
    status: "holds",
  })),
  {
    id: id("steps.bounds"),
    says: "a step stops at max and min and tells the app when it would go past, and a control at its bound is off",
    about: "prop onMaxReached",
    fixture: number({
      defaultValue: 9,
      min: 0,
      max: 10,
      onMaxReached: () => asked.push("max"),
      onMinReached: () => asked.push("min"),
    }),
    assert: async (field) => {
      asked.length = 0;
      expect(await press(field, "ArrowUp"), "up to max").toBe("10");
      expect(asked, "at max, not past it").toEqual([]);
      expect(await press(field, "ArrowUp"), "past max").toBe("10");
      expect(controlsOf(field).map(({ disabled }) => disabled)).toEqual([false, true]);
      expect(await press(field, "PageDown"), "down to min").toBe("0");
      expect(await press(field, "ArrowDown"), "past min").toBe("0");
      expect(controlsOf(field).map(({ disabled }) => disabled)).toEqual([true, false]);
      expect(asked).toEqual(["max", "min"]);
    },
    status: "holds",
  },
  {
    id: id("steps.start"),
    says: "the first step in an empty field gives startValue, kept within min and max",
    about: "prop startValue",
    fixture: number({ startValue: 5 }),
    assert: async (field) => {
      expect(await press(field, "ArrowDown"), "startValue").toBe("5");
      await write(field, "");
      field.update({ min: 8 });
      expect(await press(field, "ArrowUp"), "no less than min").toBe("8");
    },
    status: "holds",
  },
  {
    id: id("steps.handlers"),
    says: "handlersRef receives the functions that step the number",
    about: "prop handlersRef",
    fixture: number({
      defaultValue: 1,
      handlersRef: (handlers: object) => asked.push(Object.keys(handlers)),
    }),
    assert: () => {
      expect(asked.at(-1)).toEqual(["increment", "decrement"]);
    },
    status: "holds",
  },
];

const controlEntries: readonly Entry[] = [
  {
    id: id("controls.placed"),
    says: "two controls stand side by side at the end of the field, or one on each side with controlsPosition sides, where the number is centred, and its digits are all as wide",
    about: "prop controlsPosition",
    fixture: number(),
    assert: (field) => {
      const placed = () =>
        field.all({ part: "section" }).map((section) => section.getAttribute("data-position"));
      expect([placed(), directionsOf(field)]).toEqual([["right"], ["down", "up"]]);
      expect(computed(inputOf(field), "text-align")).toBe("start");
      expect(computed(inputOf(field), "font-variant-numeric")).toBe("tabular-nums");
      field.update({ controlsPosition: "sides" });
      expect([placed(), directionsOf(field)]).toEqual([
        ["left", "right"],
        ["down", "up"],
      ]);
      expect(computed(inputOf(field), "text-align")).toBe("center");
    },
    status: "holds",
    decision: "Q102",
  },
  {
    id: id("controls.hidden"),
    says: "no controls show with hideControls, with readonly and while the number is too long to step",
    about: "prop hideControls",
    fixture: number({ value: 1 }),
    assert: (field) => {
      const shown = [
        {},
        { hideControls: true },
        { hideControls: false, readonly: true },
        { readonly: false, value: "12345678901234567890" },
        { value: 1 },
      ].map((props) => {
        field.update(props);
        return controlsOf(field).length;
      });
      expect(shown).toEqual([2, 0, 0, 0, 2]);
    },
    status: "holds",
  },
  {
    id: id("controls.buttons"),
    says: "a control is a button that sends no form, out of the tab order and hidden from assistive technology, which steps with the keys of the field",
    about: "part control",
    fixture: number(),
    assert: (field) => {
      expect(
        controlsOf(field).map((control) => [
          control.type,
          control.tabIndex,
          control.getAttribute("aria-hidden"),
        ]),
      ).toEqual([
        ["button", -1, "true"],
        ["button", -1, "true"],
      ]);
      field.update({ disabled: true });
      expect(controlsOf(field).map(({ disabled }) => disabled)).toEqual([true, true]);
    },
    status: "holds",
    decision: "Q102",
  },
  {
    id: id("controls.replaced"),
    says: "a rightSection takes the place of the controls",
    about: "prop rightSection",
    fixture: number({ rightSection: "R" }),
    assert: (field) => {
      expect(controlsOf(field).length).toBe(0);
      expect(field.at({ part: "section" }).textContent).toBe("R");
    },
    status: "holds",
  },
  {
    id: id("controls.size"),
    says: "each size step gives the controls and their signs a size of their own, no control less than 24px wide",
    about: "prop size",
    fixture: number(),
    assert: (field) => {
      const sizes = ["xs", "sm", "md", "lg", "xl"].map((size) => {
        field.update({ size });
        const [control] = controlsOf(field);
        return [control, control?.querySelector("svg")].map((element) =>
          computed(element as Element, "width"),
        );
      });
      expect(sizes).toEqual([
        ["24px", "10px"],
        ["28px", "14px"],
        ["32px", "16px"],
        ["36px", "18px"],
        ["40px", "20px"],
      ]);
    },
    status: "holds",
  },
  {
    id: id("variables.chevron-size"),
    says: "--ni-chevron-size sets the size of the signs on the controls",
    about: "variable --ni-chevron-size",
    fixture: number({ vars: () => ({ root: { "--ni-chevron-size": "12px" } }) }),
    assert: (field) => {
      expect(computed(field.root.querySelector("svg") as Element, "width")).toBe("12px");
    },
    status: "holds",
  },
];

const inputEntries: readonly Entry[] = [
  {
    id: id("input.spinbutton"),
    says: "the input is a spinbutton with its number, its bounds and its text, unless withAria is false",
    about: "prop withAria",
    fixture: number({ value: 5, min: 0, max: 10, prefix: "$" }),
    assert: (field) => {
      const read = () =>
        ["role", "aria-valuenow", "aria-valuemin", "aria-valuemax", "aria-valuetext"].map((name) =>
          inputOf(field).getAttribute(name),
        );
      expect(read(), "a number").toEqual(["spinbutton", "5", "0", "10", "$5"]);
      field.update({ value: "", min: undefined });
      expect(read(), "no number").toEqual(["spinbutton", null, null, "10", null]);
      field.update({ value: 5, withAria: false });
      expect(read(), "withAria false").toEqual([null, null, null, null, null]);
    },
    status: "holds",
    decision: "Q102",
  },
  {
    id: id("input.keyboard"),
    says: "the input is a text field that asks a phone for its decimal keys, or for its digits where no decimal can be typed",
    about: "prop type",
    fixture: number(),
    assert: (field) => {
      const read = () => [inputOf(field).type, inputOf(field).inputMode];
      expect(read(), "decimals").toEqual(["text", "decimal"]);
      field.update({ allowDecimal: false, type: "tel" });
      expect(read(), "digits").toEqual(["tel", "numeric"]);
    },
    status: "holds",
  },
];

const covered = (
  about: Entry["about"],
  area: `${string}.${string}`,
  says: string,
  given: Props,
  shown: string,
) => shows(about, area, says, given, [[{}, shown]]);

const ownVersions: ReadonlySet<string> = new Set([
  id("sections.pointer-events-default"),
  id("statics.classes"),
  id("parts.stable-class"),
]);

export const numberInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...textEntries,
    covered(
      "prop defaultValue",
      "value.default",
      "defaultValue shows at the start",
      { defaultValue: 5 },
      "5",
    ),
    covered(
      "prop suffix",
      "format.suffix",
      "suffix follows the number",
      { value: 5, suffix: "%" },
      "5%",
    ),
    covered(
      "prop decimalSeparator",
      "format.point",
      "decimalSeparator stands before the decimals",
      { value: 1.5, decimalSeparator: "·" },
      "1·5",
    ),
    ...typedEntries,
    ...stepEntries,
    ...controlEntries,
    ...inputEntries,
    {
      id: id("parts.drawn"),
      says: "renders a field's parts, with the controls in the right section, each with its stable class",
      about: "part controls",
      fixture: number({
        label: "Name",
        description: "Helps",
        error: "Wrong",
        required: true,
        bottomSection: "B",
      }),
      assert: ({ parts }) => {
        expect(parts(), "parts").toEqual([
          "bottomSection",
          "control",
          "controls",
          "description",
          "error",
          "input",
          "label",
          "required",
          "root",
          "section",
          "wrapper",
        ]);
      },
      status: "holds",
    },
    {
      id: id("statics.parts"),
      says: "NumberInput.classes maps each part to its stable class",
      about: "shared attributes",
      fixture: number(),
      assert: ({ exports, classOf }) => {
        const classes = Reflect.get(Object(exports["NumberInput"]), "classes") as object;
        expect(Object.keys(classes), "its own parts").toEqual(
          expect.arrayContaining(["input", "controls", "control", "success"]),
        );
        expect(classes, "static classes").toEqual(
          Object.fromEntries(Object.keys(classes).map((part) => [part, classOf({ part })])),
        );
      },
      status: "holds",
    },
    ...entriesOverInputBase("NumberInput", id, { size: "sm", rightSectionPointerEvents: "all" }),
    ...fieldEntries("NumberInput", id).filter((entry) => !ownVersions.has(entry.id)),
  ],
};

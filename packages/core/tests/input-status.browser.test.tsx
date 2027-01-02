import { createComponent, type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import type { InputProps } from "#/src/index.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { merged, tablesIn } from "#/spec/collected.ts";
import { library } from "#/tests/font-family.ts";
import { type FieldsInTheirOwnFiles, named, type TakesAnError } from "#/tests/input-status.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

beforeAll(linkLibraryStylesheets);

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(async () => {
  await commands.emulateForcedColors(false);
  expect(gate.finishDescribed()).toEqual([]);
});

function colourOf(token: string): string {
  const probe = document.createElement("div");
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

const error = () => [colourOf("--osechi-color-error"), "1px"];
const none = () => ["rgba(0, 0, 0, 0)", "0px"];
const success = () => [colourOf("--osechi-color-teal-8"), "1px"];

const looks: readonly {
  readonly given: string;
  readonly props: InputProps;
  readonly valid: () => readonly string[];
}[] = [
  {
    given: "default",
    props: {},
    valid: none,
  },
  { given: "default with a success", props: { success: true }, valid: success },
  {
    given: "filled",
    props: { variant: "filled" },
    valid: none,
  },
  { given: "filled with a success", props: { variant: "filled", success: true }, valid: success },
];

test.for(looks)(
  "an Input ($given) whose value the browser finds invalid has the error line, and its own look again once the value is valid",
  async ({ props, valid }) => {
    const host = document.createElement("div");
    const next = document.createElement("input");
    document.body.append(host, next);
    const dispose = render(
      () => createComponent(library.Input, { "aria-label": "Email", type: "email", ...props }),
      host,
    );
    flush();
    const field = host.querySelector("input") as HTMLInputElement;
    field.style.transition = "none";
    const line = () => {
      const { outlineColor, outlineWidth } = getComputedStyle(field);
      return [outlineColor, outlineWidth];
    };

    const leave = async () => {
      await userEvent.tab();
      expect(document.activeElement, "the focus after Tab").toBe(next);
    };

    expect(line()).toEqual(valid());
    await userEvent.fill(field, "not an address");
    await leave();
    expect(field.matches(":user-invalid")).toBe(true);
    expect(line()).toEqual(error());
    await userEvent.fill(field, "someone@example.com");
    await leave();
    expect(line()).toEqual(valid());

    dispose();
    host.remove();
    next.remove();
  },
);

test.for(
  (["default", "filled"] as const).flatMap((variant) =>
    (["text", "date", "datetime-local", "month", "time"] as const).map(
      (type) => [variant, type] as const,
    ),
  ),
)(
  "a %s Input of type %s that the keyboard focuses has the focus ring, and no line once the focus leaves",
  async ([variant, type]) => {
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => createComponent(library.Input, { "aria-label": "Name", type, variant }),
      host,
    );
    flush();
    const field = host.querySelector("input") as HTMLInputElement;
    field.style.transition = "none";
    const line = () => {
      const { outlineColor, outlineWidth } = getComputedStyle(field);
      return [outlineColor, outlineWidth];
    };

    field.focus();
    expect(field.matches(":focus")).toBe(true);
    expect(line()).toEqual([colourOf("--osechi-color-primary-6"), "2px"]);
    field.blur();
    expect(line()).toEqual(none());

    dispose();
    host.remove();
  },
);

const fields = {
  Autocomplete: () =>
    createComponent(library.Autocomplete, { ...named, data: ["a"], error: "Wrong" }),
  Cascader: () =>
    createComponent(library.Cascader, { ...named, data: [{ value: "a" }], error: "Wrong" }),
  Checkbox: () => createComponent(library.Checkbox, { ...named, error: true }),
  ComboboxSearch: () =>
    createComponent(library.Combobox, {
      store: library.createCombobox(),
      get children() {
        return createComponent(library.ComboboxSearch, { ...named, error: true });
      },
    }),
  DatePickerInput: () => createComponent(library.DatePickerInput, { ...named, error: "Wrong" }),
  FileInput: () => createComponent(library.FileInput, { ...named, error: "Wrong" }),
  Input: () => createComponent(library.Input, { ...named, error: true }),
  InputBase: () => createComponent(library.InputBase, { ...named, error: "Wrong" }),
  MaskInput: () => createComponent(library.MaskInput, { ...named, error: "Wrong", mask: "999" }),
  MonthPickerInput: () => createComponent(library.MonthPickerInput, { ...named, error: "Wrong" }),
  NativeSelect: () => createComponent(library.NativeSelect, { ...named, data: ["a"], error: true }),
  NumberInput: () => createComponent(library.NumberInput, { ...named, error: "Wrong" }),
  PasswordInput: () => createComponent(library.PasswordInput, { ...named, error: "Wrong" }),
  PhoneInput: () =>
    createComponent(library.PhoneInput, { ...named, error: "Wrong", leftSection: "+" }),
  PillsInput: () =>
    createComponent(library.PillsInput, {
      error: "Wrong",
      get children() {
        return createComponent(library.PillsInput.Field, named);
      },
    }),
  PickerInputBase: () =>
    createComponent(library.PickerInputBase, {
      ...named,
      type: "default",
      dropdownOpened: false,
      onDropdownChange: () => undefined,
      error: "Wrong",
    }),
  PinInput: () => createComponent(library.PinInput, { ...named, error: true, length: 1 }),
  QuarterPickerInput: () =>
    createComponent(library.QuarterPickerInput, { ...named, error: "Wrong" }),
  Radio: () => createComponent(library.Radio, { ...named, error: "Wrong", value: "a" }),
  Select: () => createComponent(library.Select, { ...named, data: ["a"], error: "Wrong" }),
  TagsInput: () => createComponent(library.TagsInput, { ...named, data: ["a"], error: "Wrong" }),
  TextInput: () => createComponent(library.TextInput, { ...named, error: "Wrong" }),
  JsonInput: () => createComponent(library.JsonInput, { ...named, error: "Wrong" }),
  Textarea: () => createComponent(library.Textarea, { ...named, error: "Wrong" }),
  TimeInput: () => createComponent(library.TimeInput, { ...named, error: "Wrong" }),
  TimePicker: () => createComponent(library.TimePicker, { label: "Start", error: "Wrong" }),
  WeekPickerInput: () => createComponent(library.WeekPickerInput, { ...named, error: "Wrong" }),
  YearPickerInput: () => createComponent(library.YearPickerInput, { ...named, error: "Wrong" }),
} satisfies {
  readonly [
    Name in keyof LibraryExports as Name extends Exclude<
      TakesAnError,
      | "CheckboxGroup"
      | "ComboboxChevron"
      | "InputPlaceholder"
      | "InputWrapper"
      | "RadioGroup"
      | "Switch"
      | "SwitchGroup"
      | keyof FieldsInTheirOwnFiles
    >
      ? Name
      : never
  ]: () => JSX.Element;
};

const clear = "rgba(0, 0, 0, 0)";

const everyField = merged<() => JSX.Element>([
  ["packages/core/tests/input-status.browser.test.tsx", fields],
  ...tablesIn<Readonly<Record<string, () => JSX.Element>>>(
    "packages/core/tests/input-status",
    "InputStatus",
    import.meta.glob("./input-status/*.{ts,tsx}", { eager: true }),
  ),
]);

test.for(Object.entries(everyField))(
  "%s with an error has one line, in the error colour, which the focus makes thicker",
  async ([, field]) => {
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(field, host);
    flush();
    const control = host.querySelector(
      "input:not([type=file]), select, textarea, button",
    ) as HTMLElement;
    const box = control.closest<HTMLElement>("[data-field-box]") ?? control;
    box.style.transition = "none";
    const lines = () => {
      const style = getComputedStyle(box);
      return [
        [style.borderTopColor, style.borderTopStyle, style.borderTopWidth],
        [style.outlineColor, style.outlineStyle, style.outlineWidth],
      ]
        .filter(([color, kind, width]) => color !== clear && kind !== "none" && width !== "0px")
        .map(([color, , width]) => [color, width]);
    };

    expect(lines(), "without the focus").toEqual([[colourOf("--osechi-color-error"), "1px"]]);
    await userEvent.tab();
    expect(document.activeElement, "the focus after Tab").toBe(control);
    expect(lines(), "with the focus").toEqual([[colourOf("--osechi-color-error"), "2px"]]);

    dispose();
    host.remove();
  },
);

test("in forced colours, which draw a field's clear border, an error adds a line beside the border and the focus a thicker one", async () => {
  await commands.emulateForcedColors(true);
  const forced = matchMedia("(forced-colors: active)").matches;
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => [
      createComponent(library.Input, { "aria-label": "Right" }),
      createComponent(library.Input, { "aria-label": "Wrong", error: true }),
    ],
    host,
  );
  flush();
  const drawn = () =>
    [...host.querySelectorAll("input")].map((field) => {
      field.style.transition = "none";
      const { borderTopWidth, outlineOffset, outlineWidth } = getComputedStyle(field);
      const [border, offset, outline] = [borderTopWidth, outlineOffset, outlineWidth].map(
        Number.parseFloat,
      );
      return outline === 0 ? border : Math.max(border, border + offset + outline);
    });

  expect(drawn(), "without the focus").toEqual(forced ? [1, 2] : [1, 1]);
  await userEvent.tab();
  expect(drawn(), "with the focus on the first").toEqual(forced ? [3, 2] : [2, 1]);

  dispose();
  host.remove();
});

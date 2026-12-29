import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Autocomplete, Select } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const atLeast40 = expect.toSatisfy((size: number) => size >= 40, "40px or more");

const stylesOfThePage = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .map((rule) => rule.cssText)
    .join("\n");

const cities = ["Tokyo", "Osaka", "Kyoto"];
const opened = {
  clearable: true,
  dropdownOpened: true,
  comboboxProps: { withinPortal: false, transitionProps: { duration: 0 } },
} as const;

const fields = {
  Autocomplete: () => <Autocomplete {...opened} defaultValue="o" data={cities} />,
  Select: () => <Select {...opened} defaultValue="Osaka" data={cities} />,
};

const pressables = [
  ["an option", '[role="option"]'],
  ["the clear button", ".osechi-InputClearButton-root"],
  ["the field", '[role="combobox"]'],
] as const;

test.each(
  Object.entries(fields).flatMap(([field, view]) =>
    pressables.map(([name, pressable]) => ({ field, name, pressable, view })),
  ),
)(
  "on a touch screen a finger has 40px or more for $name of $field",
  async ({ pressable, view }) => {
    const host = document.body.appendChild(document.createElement("div"));
    const dispose = render(view, host);
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    flush();
    await atRest();
    const { width, height } = await commands.pressAreaOnATouchScreen(
      `<!doctype html><style>${stylesOfThePage()}</style>${host.innerHTML.replaceAll(' popover="manual"', "")}`,
      pressable,
    );
    expect({ width, height }).toEqual({ width: atLeast40, height: atLeast40 });
  },
);

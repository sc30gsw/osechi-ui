import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Autocomplete, FileInput, PhoneInput, Select } =
  (await import("#/dist/index.js")) as typeof Library;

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

const pressables = [
  ["an option", '[role="option"]'],
  ["the clear button", ".osechi-InputClearButton-root"],
  ["the field", '[role="combobox"]'],
] as const;

const givesAFingerRoom = (view: () => JSX.Element) => async (_: string, pressable: string) => {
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
};

test.each(pressables)(
  "on a touch screen a finger has 40px or more for %s of Autocomplete",
  givesAFingerRoom(() => <Autocomplete {...opened} defaultValue="o" data={cities} />),
);

test.each(pressables)(
  "on a touch screen a finger has 40px or more for %s of Select",
  givesAFingerRoom(() => <Select {...opened} defaultValue="Osaka" data={cities} />),
);

test.each([pressables[1]])(
  "on a touch screen a finger has 40px or more for %s of FileInput",
  givesAFingerRoom(() => <FileInput clearable defaultValue={new File(["a"], "tea.png")} />),
);

test.each([["the country button", ".osechi-PhoneInput-countryButton"]])(
  "on a touch screen a finger has 40px or more for %s of PhoneInput",
  givesAFingerRoom(() => <PhoneInput size="xs" m="lg" />),
);

test.each([pressables[0]])(
  "on a touch screen a finger has 40px or more for %s of PhoneInput",
  givesAFingerRoom(() => (
    <PhoneInput
      size="xs"
      dropdownOpened
      onlyCountries={["us", "jp"]}
      comboboxProps={opened.comboboxProps}
    />
  )),
);

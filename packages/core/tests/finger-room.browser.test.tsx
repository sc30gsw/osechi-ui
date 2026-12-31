import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Checkbox, CloseButton, Radio } = library;

beforeAll(linkLibraryStylesheets);

const stylesOfThePage = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .map((rule) => rule.cssText)
    .join("\n");

async function pageWith(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  await atRest();
  return `<!doctype html><style>${stylesOfThePage()}</style><div style="padding: 60px">${host.innerHTML}</div>`;
}

const atLeast40 = expect.toSatisfy((size: number) => size >= 40, "40px or more");
const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

const controls = sizes.flatMap((size) => [
  [`CloseButton of size ${size}`, () => <CloseButton aria-label="Close" size={size} />, "button"],
  [`Checkbox of size ${size}`, () => <Checkbox aria-label="Tea" size={size} />, "input"],
  [`Radio of size ${size}`, () => <Radio aria-label="Tea" size={size} />, "input"],
]) as readonly (readonly [string, () => JSX.Element, string])[];

test.for(controls)(
  "on a touch screen a finger has 40px or more for a %s",
  async ([, view, pressable]) => {
    expect(await commands.pressAreaOnATouchScreen(await pageWith(view), pressable)).toEqual({
      width: atLeast40,
      height: atLeast40,
    });
  },
);

const rows = [
  ["labelled box", (label: string) => <Checkbox label={label} />],
  ["labelled circle", (label: string) => <Radio label={label} />],
] as const;

test.for(rows)(
  "on a touch screen a %s in a column is exactly 40px high for a finger, so none takes a press from its neighbour",
  async ([, row]) => {
    const page = await pageWith(() => ["Tea", "Coffee", "Water"].map(row));
    const row40 = expect.objectContaining({ height: 40 });

    expect(await commands.pressAreaOnATouchScreen(page, "label")).toEqual(row40);
    expect(
      await commands.pressAreaOnATouchScreen(page, "div:nth-child(2) > * > * > label"),
    ).toEqual(row40);
    expect(await commands.pressAreaOnATouchScreen(page, "input")).toEqual({
      width: 24,
      height: 40,
    });
  },
);

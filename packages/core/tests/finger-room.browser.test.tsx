import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Checkbox, CloseButton, Pill, Radio } = library;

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

test.for(sizes)(
  "on a touch screen a finger has 40px or more for a CloseButton of size %s",
  async (size) => {
    const page = await pageWith(() => <CloseButton aria-label="Close" size={size} />);

    expect(await commands.pressAreaOnATouchScreen(page, "button")).toEqual({
      width: atLeast40,
      height: atLeast40,
    });
  },
);

test("on a touch screen the remove button of a Pill takes no press from the pill in the next row", async () => {
  const page = await pageWith(() => (
    <Pill.Group size="xs" w={60}>
      {["Tea", "Rye", "Oat"].map((name) => (
        <Pill withRemoveButton>{name}</Pill>
      ))}
    </Pill.Group>
  ));

  expect(await commands.pressAreaOnATouchScreen(page, "button")).toMatchObject({ height: 24 });
});

const rows = [
  ["labelled box", Checkbox],
  ["labelled circle", Radio],
] as const;

test.for(rows)(
  "on a touch screen a %s in a column is exactly 40px high for a finger, so none takes a press from its neighbour",
  async ([, Row]) => {
    const page = await pageWith(() =>
      ["Tea", "Coffee", "Water"].map((label) => <Row label={label} />),
    );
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

test.for(rows)(
  "on a touch screen a %s without its label takes no press from the one below it",
  async ([, Row]) => {
    const page = await pageWith(() => ["Tea", "Rye"].map((name) => <Row aria-label={name} />));

    expect(await commands.pressAreaOnATouchScreen(page, "input")).toEqual({
      width: 24,
      height: 24,
    });
  },
);

test.for(rows)(
  "on a touch screen a disabled %s leaves the whole of a link in its description to a finger",
  async ([, Row]) => {
    const described = (disabled: boolean) => (
      <Row disabled={disabled} label="Tea" description={<a href="#terms">terms</a>} />
    );
    const linkArea = async (view: () => JSX.Element) =>
      commands.pressAreaOnATouchScreen(await pageWith(view), "a");
    const inAFieldset = (disabled: boolean) =>
      linkArea(() => <fieldset disabled={disabled}>{described(false)}</fieldset>);

    expect(await linkArea(() => described(true)), "by its own prop").toEqual(
      await linkArea(() => described(false)),
    );
    expect(await inAFieldset(true), "by a fieldset").toEqual(await inAFieldset(false));
  },
);

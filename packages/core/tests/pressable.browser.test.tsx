import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { BackgroundImage, Badge, Card, ColorSwatch, Paper, Text } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const olive = "rgb(128, 128, 0)";
const address = "#pressable";

function mounted(view: () => JSX.Element): HTMLElement {
  const host = document.createElement("div");
  host.style.color = olive;
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host.firstElementChild as HTMLElement;
}

async function hoveredLook(root: HTMLElement) {
  root.style.transition = "none";
  await userEvent.hover(root, { force: true });
  expect(root.matches(":hover")).toBe(true);
  onTestFinished(() => userEvent.unhover(root));
  const { backgroundColor, cursor, transform } = getComputedStyle(root);
  return { backgroundColor, cursor, transform };
}

test.for<readonly [name: string, view: () => JSX.Element]>([
  ["plain Card", () => <Card>Tour</Card>],
  ["Card whose button is disabled", () => <Card component="button" disabled />],
  [
    "Card that is a link marked as disabled",
    () => <Card component="a" href={address} aria-disabled="true" h={40} />,
  ],
  ["Badge that is a button with data-disabled", () => <Badge component="button" data-disabled />],
  ["Paper that is a text field", () => <Paper component="textarea" />],
  ["Paper that is a fieldset", () => <Paper component="fieldset" h={40} />],
  ["plain Badge", () => <Badge>New</Badge>],
  ["plain ColorSwatch", () => <ColorSwatch color="red" />],
])("a %s that nobody can press does not react to the pointer", async ([, view]) => {
  const root = mounted(view);
  const { backgroundColor, cursor, transform } = getComputedStyle(root);
  const atRest = { backgroundColor, cursor, transform };

  expect(await hoveredLook(root)).toEqual(atRest);
  if (!root.matches(":any-link")) expect(cursor).not.toBe("pointer");
});

test.for<readonly [name: string, view: () => JSX.Element]>([
  ["Paper that is a link", () => <Paper component="a" href={address} bg={olive} h={40} />],
  ["Card that is a link", () => <Card component="a" href={address} bg={olive} h={40} />],
  [
    "Badge that is a link",
    () => (
      <Badge component="a" href={address} bg={olive}>
        New
      </Badge>
    ),
  ],
  [
    "Badge whose --badge-bg is set",
    () => <Badge component="a" href={address} vars={() => ({ root: { "--badge-bg": olive } })} />,
  ],
])("a %s keeps the background its author gave while hovered", async ([, view]) => {
  expect((await hoveredLook(mounted(view))).backgroundColor).toBe(olive);
});

test.for<readonly [name: string, view: () => JSX.Element]>([
  ["Text that is a link", () => <Text component="a" href={address} />],
  ["BackgroundImage that is a link", () => <BackgroundImage component="a" href={address} src="" />],
])("a %s takes the text colour around it", ([, view]) => {
  expect(getComputedStyle(mounted(view)).color).toBe(olive);
});

test("the colour given to a Text that is a link wins", () => {
  const link = mounted(() => <Text component="a" href={address} c="rgb(1, 2, 3)" />);

  expect(getComputedStyle(link).color).toBe("rgb(1, 2, 3)");
});

test("a Card casts its shadow by itself, and the one given or a border takes its place", () => {
  const shadowOf = (view: () => JSX.Element) => getComputedStyle(mounted(view)).boxShadow;

  expect(shadowOf(() => <Card />)).not.toBe("none");
  expect(shadowOf(() => <Card shadow="none" />)).toBe("none");
  expect(shadowOf(() => <Card withBorder />)).toBe("none");
  expect(shadowOf(() => <Card withBorder shadow="0 0 3px red" />)).toContain("3px");
  expect(shadowOf(() => <Paper />)).toBe("none");
});

test("a part that nobody can press changes at once when a prop changes it", () => {
  for (const root of [mounted(() => <Paper />), mounted(() => <Badge>New</Badge>)]) {
    expect(getComputedStyle(root).transitionProperty).toBe("none");
  }
});

import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { BackgroundImage, Badge, Card, ColorSwatch, OsechiProvider, Paper, Text } =
  await builtLibraries<LibraryExports>();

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

test.for(["default", "dot"] as const)(
  "a %s Badge that is a link takes the theme's hover colour of a neutral surface",
  async (variant) => {
    const link = mounted(() => (
      <Badge component="a" href={address} variant={variant}>
        New
      </Badge>
    ));
    link.parentElement?.style.setProperty("--osechi-color-default-hover", olive);

    expect((await hoveredLook(link)).backgroundColor).toBe(olive);
  },
);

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

function channelsOf(color: string): readonly [red: number, green: number, blue: number] {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) throw new Error("no canvas to read a colour from");
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

function luminanceOf(color: string): number {
  const [red, green, blue] = channelsOf(color).map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function linkedCard(colorScheme: "light" | "dark") {
  const around = mounted(() => (
    <div data-osechi-color-scheme={colorScheme}>
      <Card component="a" href={address}>
        <Text c="dimmed">Half a day</Text>
      </Card>
    </div>
  ));
  const card = around.firstElementChild as HTMLElement;
  return { card, muted: card.firstElementChild as HTMLElement };
}

test.for(["light", "dark"] as const)(
  "muted text in a Card that is a link stays readable while it is hovered, in the %s scheme",
  async (colorScheme) => {
    const { card, muted } = linkedCard(colorScheme);
    const { backgroundColor } = await hoveredLook(card);
    const [one, other] = [
      luminanceOf(backgroundColor),
      luminanceOf(getComputedStyle(muted).color),
    ].sort((lighter, darker) => darker - lighter) as [number, number];

    expect((one + 0.05) / (other + 0.05)).toBeGreaterThanOrEqual(4.5);
  },
);

const redMuted = () => ({ variables: { "--osechi-color-muted": "rgb(150, 0, 0)" } });

async function hoveredMutedIn(view: (card: () => JSX.Element) => JSX.Element) {
  const root = mounted(() => (
    <div>
      {view(() => (
        <Card component="a" href={address}>
          <Text c="dimmed">Half a day</Text>
        </Card>
      ))}
    </div>
  ));
  const card = root.querySelector("a") as HTMLElement;
  await hoveredLook(card);
  return channelsOf(getComputedStyle(card.firstElementChild as HTMLElement).color);
}

test("the muted colour of a theme keeps its hue in a hovered Card, where the theme's element names no scheme", async () => {
  const [red, green, blue] = await hoveredMutedIn((card) => (
    <OsechiProvider cssVariablesSelector=".brand" cssVariablesResolver={redMuted}>
      <div class="brand">{card()}</div>
    </OsechiProvider>
  ));

  expect(red).toBeGreaterThan(100);
  expect(Math.max(green, blue)).toBeLessThan(40);
});

test("an outer theme's muted colour does not reach a hovered Card in a provider that does not inherit", async () => {
  const [red, green, blue] = await hoveredMutedIn((card) => (
    <OsechiProvider cssVariablesSelector=".outer" cssVariablesResolver={redMuted}>
      <div class="outer">
        <OsechiProvider inherit={false} cssVariablesSelector=".inner">
          <div class="inner">{card()}</div>
        </OsechiProvider>
      </div>
    </OsechiProvider>
  ));

  expect(Math.max(red, green, blue) - Math.min(red, green, blue)).toBeLessThan(30);
});

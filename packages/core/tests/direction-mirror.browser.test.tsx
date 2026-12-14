import { createComponent, type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { type ComponentName, components, fixtures } from "#/tests/fixtures.ts";

const library = (await import("#/dist/index.js")) as typeof Library;
const { Accordion, createDirection, DirectionProvider, Tabs } = library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

type Direction = Library.Direction;

const directions = ["ltr", "rtl"] as const satisfies readonly Direction[];

function mounted(dir: Direction, view: () => unknown) {
  const host = document.createElement("div");
  host.dir = dir;
  host.style.width = "40rem";
  document.body.append(host);
  const dispose = render(view as () => never, host);
  flush();
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function found(within: ParentNode, selector: string): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`${selector} is not rendered.`);
  return element;
}

const near = (one: number, other: number) => Math.abs(one - other) < 1;

const centre = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
};

type Built = (props: Record<string, unknown>) => JSX.Element;

const built = (name: ComponentName) => library[name] as Built;

const named = components
  .map(([name]) => name)
  .filter((name): name is ComponentName => Object.hasOwn(fixtures, name));

function carrierOf(name: ComponentName): ComponentName | undefined {
  return named.find(
    (carrier) => carrier !== name && Object.values(library[carrier]).includes(library[name]),
  );
}

function created(name: ComponentName): JSX.Element {
  const { props, standalone, within } = fixtures[name];
  const placed = (member: ComponentName | undefined, inside: () => JSX.Element) =>
    member === undefined
      ? inside()
      : createComponent(built(member), {
          ...fixtures[member].props,
          get children() {
            return inside();
          },
        });
  const carrier = standalone ? undefined : carrierOf(name);
  return placed(carrier, () => placed(within, () => createComponent(built(name), props)));
}

const sectioned = named.filter((name) => {
  const { elementProps } = fixtures[name];
  return "leftSection" in elementProps && "rightSection" in elementProps;
});

function sectionsOf(within: ParentNode) {
  return {
    start: found(within, '[data-position="left"]'),
    end: found(within, '[data-position="right"]'),
  };
}

function sectionsFromTheInlineStart(dir: Direction, name: ComponentName) {
  using page = mounted(dir, () => created(name));
  const { start, end } = sectionsOf(page.host);
  let around = start;
  while (!around.contains(end) && around.parentElement !== null) around = around.parentElement;
  const box = around.getBoundingClientRect();
  const span = (element: Element) => {
    const sides = element.getBoundingClientRect();
    const [from, to] =
      dir === "ltr"
        ? [sides.left - box.left, sides.right - box.left]
        : [box.right - sides.right, box.right - sides.left];
    return [Math.round(from), Math.round(to)];
  };
  return { start: span(start), end: span(end) };
}

afterEach(() => document.documentElement.removeAttribute("dir"));

for (const name of sectioned) {
  test(`${name} lays out its sections under dir="rtl" as the mirror image of dir="ltr"`, () => {
    expect(sectionsFromTheInlineStart("rtl", name)).toEqual(
      sectionsFromTheInlineStart("ltr", name),
    );
  });
}

for (const dir of directions) {
  for (const name of sectioned) {
    test(`under dir="${dir}" ${name} draws leftSection at the inline start and rightSection at the inline end`, () => {
      using page = mounted(dir, () => created(name));
      const { start, end } = sectionsOf(page.host);
      expect(centre(start) < centre(end)).toBe(dir === "ltr");
    });
  }

  test(`under dir="${dir}" the Accordion's chevron sits at the inline end of its control, and at the start with chevronPosition left`, () => {
    using page = mounted(dir, () => (
      <>
        <Accordion>
          <Accordion.Item value="end">
            <Accordion.Control>At the end</Accordion.Control>
            <Accordion.Panel>Panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
        <Accordion chevronPosition="left">
          <Accordion.Item value="start">
            <Accordion.Control>At the start</Accordion.Control>
            <Accordion.Panel>Panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </>
    ));
    const [atTheEnd, atTheStart] = [...page.host.querySelectorAll("button")];
    if (atTheEnd === undefined || atTheStart === undefined) throw new Error("No controls.");
    const chevronAfterLabel = (control: HTMLElement) =>
      centre(found(control, ".osechi-AccordionControl-chevron")) >
      centre(found(control, ".osechi-AccordionControl-label"));
    expect(chevronAfterLabel(atTheEnd)).toBe(dir === "ltr");
    expect(chevronAfterLabel(atTheStart)).toBe(dir === "rtl");
  });

  test(`under dir="${dir}" the Tabs indicator lies under the active tab, and the arrow toward the inline end moves to the next enabled tab`, async () => {
    using page = mounted(dir, () => (
      <Tabs defaultValue="one">
        <Tabs.List aria-label="Mirrored">
          <Tabs.Tab value="one">One</Tabs.Tab>
          <Tabs.Tab value="two">Two</Tabs.Tab>
          <Tabs.Tab value="three" disabled>
            Three
          </Tabs.Tab>
          <Tabs.Tab value="four">Four</Tabs.Tab>
          <Tabs.Indicator data-probe="" />
        </Tabs.List>
        <Tabs.Panel value="one">One panel</Tabs.Panel>
        <Tabs.Panel value="two">Two panel</Tabs.Panel>
        <Tabs.Panel value="three">Three panel</Tabs.Panel>
        <Tabs.Panel value="four">Four panel</Tabs.Panel>
      </Tabs>
    ));
    const [one, two, , four] = [...page.host.querySelectorAll<HTMLElement>('[role="tab"]')];
    if (one === undefined || two === undefined || four === undefined) throw new Error("No tabs.");
    const indicator = found(page.host, "[data-probe]");
    const towardTheEnd = dir === "ltr" ? "{ArrowRight}" : "{ArrowLeft}";
    expect(centre(one) < centre(two)).toBe(dir === "ltr");
    await expect.poll(() => indicator.hasAttribute("data-visible")).toBe(true);
    await expect.poll(() => near(centre(indicator), centre(one))).toBe(true);
    one.focus();
    await userEvent.keyboard(towardTheEnd);
    await expect.poll(() => two.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(two);
    await expect.poll(() => near(centre(indicator), centre(two))).toBe(true);
    await userEvent.keyboard(towardTheEnd);
    await expect.poll(() => four.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(four);
    await expect.poll(() => near(centre(indicator), centre(four))).toBe(true);
  });
}

test("after DirectionProvider's setDirection writes rtl on <html>, ArrowLeft moves Tabs to the next tab", async () => {
  const read: { setDirection?: (dir: Direction) => void } = {};
  const Reader = () => {
    read.setDirection = createDirection().setDirection;
    return null;
  };
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <DirectionProvider>
        <Reader />
        <Tabs defaultValue="one">
          <Tabs.List aria-label="Provided">
            <Tabs.Tab value="one">One</Tabs.Tab>
            <Tabs.Tab value="two">Two</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      </DirectionProvider>
    ),
    host,
  );
  try {
    read.setDirection?.("rtl");
    flush();
    expect(document.documentElement.getAttribute("dir")).toBe("rtl");
    const [one, two] = [...host.querySelectorAll<HTMLElement>('[role="tab"]')];
    if (one === undefined || two === undefined) throw new Error("No tabs.");
    expect(centre(one) > centre(two)).toBe(true);
    one.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(() => two.getAttribute("aria-selected")).toBe("true");
  } finally {
    dispose();
    host.remove();
  }
});

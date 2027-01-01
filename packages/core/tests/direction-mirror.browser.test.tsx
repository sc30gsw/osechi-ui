import { createComponent, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import type { Direction } from "#/src/index.ts";
import { mounted, reader } from "#/tests/direction-pages.tsx";
import { type ComponentName, components, fixtures } from "#/tests/fixtures.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const library = await builtLibraries<LibraryExports>();
const { Accordion, Combobox, DirectionProvider, Menu, PinInput, Popover, Tabs } = library;

await linkLibraryStylesheets();

const directions = ["ltr", "rtl"] as const satisfies readonly Direction[];

function unsignedZero(pixels: number): number {
  return pixels === 0 ? 0 : pixels;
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

const built = (name: keyof LibraryExports) => library[name] as Built;

const named = components
  .map(([name]) => name)
  .filter((name): name is ComponentName => Object.hasOwn(fixtures, name));

function carrierOf(name: ComponentName): ComponentName | undefined {
  return named.find(
    (carrier) => carrier !== name && Object.values(library[carrier]).includes(library[name]),
  );
}

const propsOf = (member: string | undefined): object =>
  member !== undefined && Object.hasOwn(fixtures, member)
    ? { "aria-label": member, ...fixtures[member as ComponentName].props }
    : {};

const centredOnWholePixels = { target: 120, dropdown: 80 };
const sameWidthInBothDirections = 200;

type Target = (props: { children: JSX.Element }) => JSX.Element;

const targets: Partial<Record<keyof LibraryExports, Target>> = {
  Combobox: Combobox.Target,
  Menu: Menu.Target,
  Popover: Popover.Target,
};

function besideItsTarget(Target: Target | undefined, member: () => JSX.Element): JSX.Element {
  if (Target === undefined) return member();
  return (
    <>
      <Target>
        <button type="button" style={{ width: `${centredOnWholePixels.target}px` }}>
          Target
        </button>
      </Target>
      {member()}
    </>
  );
}

function givenTo(name: ComponentName): Record<string, unknown> {
  const props = { ...propsOf(name) };
  if (name === "PillsInputField") return { ...props, w: sameWidthInBothDirections };
  if (name !== "ComboboxGroup") return props;
  return {
    ...props,
    get children() {
      return <Combobox.Option value="osechi">Option</Combobox.Option>;
    },
  };
}

function created(name: ComponentName): JSX.Element {
  const { standalone, carrier: given, carrierProps } = fixtures[name];
  const placed = (
    member: keyof LibraryExports | undefined,
    inside: () => JSX.Element,
    memberProps: object = propsOf(member),
  ) =>
    member === undefined
      ? inside()
      : createComponent(built(member), {
          ...memberProps,
          ...(member === "Menu" || member === "Popover"
            ? { width: centredOnWholePixels.dropdown }
            : {}),
          get children() {
            return besideItsTarget(targets[member], inside);
          },
        });
  const placedWithin = (member: ComponentName, inside: () => JSX.Element): JSX.Element => {
    const { within } = fixtures[member];
    return within === undefined ? inside() : placedWithin(within, () => placed(within, inside));
  };
  const carrier = standalone ? undefined : (given ?? carrierOf(name));
  return placed(
    carrier,
    () => placedWithin(name, () => createComponent(built(name), givenTo(name))),
    carrierProps,
  );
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

function fromTheInlineStart(dir: Direction, box: DOMRect, around: DOMRect): number[] {
  const sides =
    dir === "ltr"
      ? [box.left - around.left, box.right - around.left]
      : [around.right - box.right, around.right - box.left];
  return sides.map(Math.round).map(unsignedZero);
}

function sectionsFromTheInlineStart(dir: Direction, name: ComponentName) {
  using page = mounted(() => created(name), dir);
  const { start, end } = sectionsOf(page.host);
  let around = start;
  while (!around.contains(end) && around.parentElement !== null) around = around.parentElement;
  const box = around.getBoundingClientRect();
  const span = (element: Element) => fromTheInlineStart(dir, element.getBoundingClientRect(), box);
  return { start: span(start), end: span(end) };
}

afterEach(() => document.documentElement.removeAttribute("dir"));

const boxless = "ChipGroup" satisfies ComponentName;
const drawsNoBox = (name: ComponentName) => name === boxless || /^(?:Modal|Drawer)Root$/.test(name);

const placedInThisFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

async function shownPartsFromTheInlineStart(dir: Direction, name: ComponentName) {
  const page = document.documentElement;
  page.dir = dir;
  using _ = mounted(() => (
    <DirectionProvider initialDirection={dir}>{created(name)}</DirectionProvider>
  ));
  await placedInThisFrame();
  for (const move of document.getAnimations()) if (move instanceof CSSTransition) move.finish();
  const around = page.getBoundingClientRect();
  return [...document.querySelectorAll('[class*="osechi-"]:not(body [dir="ltr"] *)')]
    .filter((part) => part.getClientRects().length > 0)
    .map((part) => {
      const box = part.getBoundingClientRect();
      const { placedFromTheLeft = [] } = fixtures[name];
      const isFromTheLeft = placedFromTheLeft.some((own) =>
        part.classList.contains(`osechi-${name}-${own}`),
      );
      const inline =
        isFromTheLeft && part.parentElement !== null
          ? fromTheInlineStart("ltr", box, part.parentElement.getBoundingClientRect())
          : fromTheInlineStart(dir, box, around);
      const block = [box.top - around.top, box.height].map(Math.round).map(unsignedZero);
      return {
        part: [...part.classList].find((name) => name.startsWith("osechi-")),
        box: [...inline, ...block],
      };
    });
}

for (const name of named) {
  test(`every shown part of ${name} lies on a dir="rtl" page at the mirror image of its place on a dir="ltr" page, or as far from the left of its parent where its fixture says so`, async () => {
    const shown = await shownPartsFromTheInlineStart("ltr", name);
    expect(shown.length > 0).toBe(!drawsNoBox(name));
    expect(await shownPartsFromTheInlineStart("rtl", name)).toEqual(shown);
  });
}

for (const name of sectioned) {
  test(`${name} lays out its sections in a part with dir="rtl" of a page without one as the mirror image of dir="ltr"`, () => {
    expect(sectionsFromTheInlineStart("rtl", name)).toEqual(
      sectionsFromTheInlineStart("ltr", name),
    );
  });
}

for (const dir of directions) {
  for (const name of sectioned) {
    test(`under dir="${dir}" ${name} draws leftSection at the inline start and rightSection at the inline end`, () => {
      using page = mounted(() => created(name), dir);
      const { start, end } = sectionsOf(page.host);
      expect(centre(start) < centre(end)).toBe(dir === "ltr");
    });
  }

  test(`under dir="${dir}" the cells of a PinInput go from left to right, as its code is read`, () => {
    using page = mounted(() => <PinInput length={3} />, dir);
    const centres = [...page.host.querySelectorAll('input:not([type="hidden"])')].map(centre);
    expect(centres).toHaveLength(3);
    expect(centres).toEqual(centres.toSorted((one, other) => one - other));
  });

  test(`under dir="${dir}" the Accordion's chevron sits at the inline end of its control, and at the start with chevronPosition left`, () => {
    using page = mounted(
      () => (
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
      ),
      dir,
    );
    const [atTheEnd, atTheStart] = [...page.host.querySelectorAll("button")];
    if (atTheEnd === undefined || atTheStart === undefined) throw new Error("No controls.");
    const chevronAfterLabel = (control: HTMLElement) =>
      centre(found(control, ".osechi-AccordionControl-chevron")) >
      centre(found(control, ".osechi-AccordionControl-label"));
    expect(chevronAfterLabel(atTheEnd)).toBe(dir === "ltr");
    expect(chevronAfterLabel(atTheStart)).toBe(dir === "rtl");
  });

  test(`under dir="${dir}" the Tabs indicator lies under the active tab, and the arrow toward the inline end moves to the next enabled tab`, async () => {
    using page = mounted(
      () => (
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
      ),
      dir,
    );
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
  const { Reader, controls } = reader();
  using page = mounted(() => (
    <DirectionProvider>
      <Reader />
      <Tabs defaultValue="one">
        <Tabs.List aria-label="Provided">
          <Tabs.Tab value="one">One</Tabs.Tab>
          <Tabs.Tab value="two">Two</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </DirectionProvider>
  ));
  controls().setDirection("rtl");
  flush();
  expect(document.documentElement.getAttribute("dir")).toBe("rtl");
  const [one, two] = [...page.host.querySelectorAll<HTMLElement>('[role="tab"]')];
  if (one === undefined || two === undefined) throw new Error("No tabs.");
  expect(centre(one) > centre(two)).toBe(true);
  one.focus();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.poll(() => two.getAttribute("aria-selected")).toBe("true");
});

import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Drawer, ScrollArea, TextInput } = library;

await linkLibraryStylesheets();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

function one(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`the page has no ${selector}.`);
  return element;
}

const box = (selector: string) => one(selector).getBoundingClientRect();

test.each([
  { padding: undefined, room: 4 },
  { padding: "2px", room: 1 },
])(
  "with a padding of $padding the header and the footer of a Drawer leave $room px for the focus ring of the first and the last field",
  async ({ padding, room }) => {
    shown(() => (
      <Drawer.Root opened onClose={() => undefined} padding={padding}>
        <Drawer.Content aria-label="Drawer">
          <Drawer.Header>Title</Drawer.Header>
          <Drawer.Body>
            <TextInput aria-label="Name" />
          </Drawer.Body>
          <Drawer.Footer>Footer</Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    ));
    await atRest();
    expect(box("input").top - box("header").bottom, "under the header").toBeCloseTo(room, 1);
    expect(box("footer").top - box("input").bottom, "over the footer").toBeGreaterThan(room - 0.1);
  },
);

const barOf = (area: HTMLElement | null) =>
  area?.querySelector(":scope > [class*=scrollbar][data-orientation=vertical]") as HTMLElement;

function isDrawnAt(bar: HTMLElement, y: number): boolean {
  const { left, width } = bar.getBoundingClientRect();
  return bar.contains(document.elementFromPoint(left + width / 2, y));
}

test("the scrollbar of a Drawer's own scroll area is over its header and its footer and under its handle, and one of a scroll area in its body goes under the header", async () => {
  const always = ScrollArea.Autosize.withProps({ type: "always" });
  shown(() => (
    <Drawer.Root
      opened
      onClose={() => undefined}
      scrollAreaComponent={always}
      withHandle
      dragHandlePosition="inside"
    >
      <Drawer.Content aria-label="Drawer">
        <Drawer.Header>Title</Drawer.Header>
        <Drawer.Body>
          <ScrollArea type="always" data-testid="inner" style={{ height: "200px" }}>
            <div style={{ height: "600px" }} />
          </ScrollArea>
          <div style={{ height: "3000px" }} />
        </Drawer.Body>
        <Drawer.Footer>Footer</Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  ));
  await atRest();
  const outerBar = barOf(one("header").closest<HTMLElement>("[class*=ScrollArea][class*=root]"));
  const inTheHeader = box("header").bottom - 10;
  await expect.poll(() => isDrawnAt(outerBar, inTheHeader)).toBe(true);
  expect(isDrawnAt(outerBar, box("footer").top + 10), "over the footer").toBe(true);
  const handle = one("[data-handle-position]");
  const { left, top, width, height } = handle.getBoundingClientRect();
  const atTheHandle = document.elementFromPoint(left + width / 2, top + height / 2);
  expect(atTheHandle, "under the handle").toBe(handle);

  const innerBar = barOf(one("[data-testid=inner]"));
  const viewport = one("header").parentElement?.closest<HTMLElement>("[class*=viewport]");
  if (!viewport) throw new Error("the scroll area has no viewport.");
  viewport.scrollTop = 60;
  await atRest();
  expect(innerBar.getBoundingClientRect().top).toBeLessThan(inTheHeader);
  expect(isDrawnAt(innerBar, inTheHeader), "a scroll area of the body").toBe(false);
});

test.each([
  { name: "ScrollArea", area: ScrollArea },
  { name: "ScrollArea.Autosize", area: ScrollArea.Autosize },
])(
  "a Drawer as tall as its content scrolls to the end of a long list with $name",
  async ({ area }) => {
    shown(() => (
      <Drawer
        opened
        label="Drawer"
        onClose={() => undefined}
        position="bottom"
        size="auto"
        scrollAreaComponent={area}
      >
        <div style={{ height: "3000px" }} />
        <p data-testid="end">End</p>
      </Drawer>
    ));
    await atRest();
    one("[role=dialog] [class*=ScrollArea-viewport]").scrollTop = 10_000;
    expect(box("[data-testid=end]").bottom).toBeLessThanOrEqual(box("[role=dialog]").bottom);
  },
);

test("a Drawer on the page inside a full-screen one has its own size", async () => {
  const drawer = { opened: true, onClose: () => undefined };
  shown(() => (
    <Drawer.Root {...drawer} fullScreen>
      <Drawer.Content aria-label="Outer">
        <Drawer.Root {...drawer} size={200} withinPortal={false}>
          <Drawer.Content aria-label="Inner">Inner</Drawer.Content>
        </Drawer.Root>
      </Drawer.Content>
    </Drawer.Root>
  ));
  await atRest();
  expect(box("[aria-label=Inner]").width).toBe(200);
  expect(box("[aria-label=Outer]").width).toBe(innerWidth);
});

test("a Drawer on the page inside a full-screen one rests at its own edge", async () => {
  const drawer = { opened: true, onClose: () => undefined };
  shown(() => (
    <Drawer.Root {...drawer} fullScreen>
      <Drawer.Content aria-label="Outer">
        <Drawer.Root {...drawer} position="right" size={200} withinPortal={false}>
          <Drawer.Content aria-label="Inner">Inner</Drawer.Content>
        </Drawer.Root>
      </Drawer.Content>
    </Drawer.Root>
  ));
  await atRest();
  expect(box("[aria-label=Inner]").left).toBe(innerWidth - 200);
});

test("a Drawer that opens focuses the element it marks data-autofocus itself, not one a closed Drawer inside it marks", async () => {
  const drawer = { onClose: () => undefined, withinPortal: false };
  shown(() => (
    <Drawer {...drawer} opened label="Outer">
      <Drawer {...drawer} opened={false} label="Inner" keepMounted>
        <input aria-label="Inner field" data-autofocus="" />
      </Drawer>
      <input aria-label="Outer field" data-autofocus="" />
    </Drawer>
  ));
  await expect.poll(() => document.activeElement?.getAttribute("aria-label")).toBe("Outer field");
});

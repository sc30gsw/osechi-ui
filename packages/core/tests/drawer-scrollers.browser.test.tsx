import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { pullOn } from "#/spec/drawer-actions.ts";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { DirectionProvider, Drawer } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const hidden = 200;

const towards = {
  top: [0, -40],
  right: [40, 0],
  bottom: [0, 40],
  left: [-40, 0],
} as const;

type Side = keyof typeof towards;

async function isPulledFrom(position: Side, style: string, scrolledTo = { left: 0, top: 0 }) {
  using page = shown(() => (
    <Drawer
      opened
      label="Drawer"
      size={300}
      position={position}
      transitionProps={{ duration: 0 }}
      onClose={() => undefined}
    >
      <div data-testid="inner" style={`width: 100px; height: 100px; ${style}`}>
        <div style={{ width: `${100 + hidden}px`, height: `${100 + hidden}px` }} />
      </div>
    </Drawer>
  ));
  await atRest();
  const inner = page.get("inner");
  inner.scrollTo(scrolledTo);
  const pull = pullOn(inner);
  const [x, y] = towards[position];
  pull.to(x, y);
  await atRest();
  const content = document.querySelector("[role=dialog]");
  const pulled = content?.hasAttribute("data-dragging");
  pull.cancel();
  return pulled;
}

const scrolls = "overflow: auto; scrollbar-width: none;";

test.each([
  { position: "bottom", left: 0, top: 0, pulled: true },
  { position: "bottom", left: 0, top: 1, pulled: false },
  { position: "top", left: 0, top: hidden, pulled: true },
  { position: "top", left: 0, top: hidden - 1, pulled: false },
  { position: "right", left: 0, top: 0, pulled: true },
  { position: "right", left: 1, top: 0, pulled: false },
  { position: "left", left: hidden, top: 0, pulled: true },
  { position: "left", left: hidden - 1, top: 0, pulled: false },
] as const)(
  "a pull on a scroller at $left, $top moves a Drawer at the $position: $pulled",
  async ({ position, pulled, ...at }) => {
    expect(await isPulledFrom(position, scrolls, at)).toBe(pulled);
  },
);

test.each([
  { position: "right", left: -hidden, pulled: true },
  { position: "right", left: 0, pulled: false },
  { position: "left", left: 0, pulled: true },
  { position: "left", left: -hidden, pulled: false },
] as const)(
  "a pull on a right-to-left scroller at $left moves a Drawer at the $position: $pulled",
  async ({ position, left, pulled }) => {
    expect(await isPulledFrom(position, `${scrolls} direction: rtl`, { left, top: 0 })).toBe(
      pulled,
    );
  },
);

test.each([
  { touchAction: "pan-y", pulled: true },
  { touchAction: "pan-x", pulled: false },
  { touchAction: "none", pulled: false },
  { touchAction: "manipulation", pulled: true },
])(
  "a pull on a part with touch-action $touchAction moves a Drawer at the bottom: $pulled",
  async ({ touchAction, pulled }) => {
    expect(await isPulledFrom("bottom", `overflow: clip; touch-action: ${touchAction}`)).toBe(
      pulled,
    );
  },
);

const heightOf = (element: Element | null) => element?.getBoundingClientRect().height ?? 0;

test.each([
  { size: 300, lines: 1, says: "fills a Drawer of a given size" },
  { size: "auto", lines: 1, says: "is as tall as what an auto Drawer holds" },
  { size: "auto", lines: 200, says: "ends where an auto Drawer does" },
])(
  "a part that scrolls in place of the content $says, with $lines lines",
  async ({ size, lines }) => {
    const scrollArea = (props: {
      readonly style?: JSX.CSSProperties;
      readonly children?: JSX.Element;
    }) => (
      <div data-testid="area" style={props.style}>
        <div style={{ overflow: "auto" }}>{props.children}</div>
      </div>
    );
    using page = shown(() => (
      <Drawer
        opened
        label="Drawer"
        size={size}
        position="bottom"
        scrollAreaComponent={scrollArea}
        onClose={() => undefined}
      >
        <div style={{ height: `${lines * 20}px` }} />
      </Drawer>
    ));
    await atRest();
    const content = document.querySelector("[role=dialog]");
    expect(heightOf(content)).toBeLessThan(innerHeight);
    expect(heightOf(page.get("area"))).toBeCloseTo(heightOf(content), 0);
  },
);

test("a Drawer at the top stays at the top from right to left", async () => {
  using _page = shown(() => (
    <DirectionProvider initialDirection="rtl" detectDirection={false}>
      <Drawer opened label="Drawer" size={200} position="top" onClose={() => undefined}>
        Body
      </Drawer>
    </DirectionProvider>
  ));
  await atRest();
  expect(document.querySelector("[role=dialog]")?.getBoundingClientRect().top).toBe(0);
});

test.each(["top", "right", "bottom", "left"] as const)(
  "a Drawer that comes in from the %s scrolls nothing on the page",
  async (position) => {
    const [opened, setOpened] = createSignal(false);
    using _page = shown(() => (
      <Drawer
        opened={opened()}
        label="Drawer"
        position={position}
        transitionProps={{ duration: 100 }}
        onClose={() => undefined}
      >
        <div style={{ width: "200vw", height: "200vh" }} />
      </Drawer>
    ));
    const moved: Event[] = [];
    const keep = (event: Event) => moved.push(event);
    document.addEventListener("scroll", keep, { capture: true });
    onTestFinished(() => document.removeEventListener("scroll", keep, { capture: true }));
    setOpened(true);
    flush();
    await expect
      .poll(() => document.activeElement?.closest("[role=dialog]") ?? null)
      .not.toBeNull();
    await atRest();
    expect(moved).toEqual([]);
  },
);

test.each([
  { says: "its content that scrolls", area: undefined, focused: "viewport" },
  { says: "the Drawer, when a part of the app scrolls", area: "section", focused: "root" },
] as const)("a Drawer with nothing to focus puts the focus on $says", async ({ area, focused }) => {
  using _page = shown(() => (
    <Drawer
      opened
      label="Drawer"
      withCloseButton={false}
      scrollAreaComponent={area}
      onClose={() => undefined}
    >
      Body
    </Drawer>
  ));
  await atRest();
  await expect
    .poll(() => document.activeElement?.classList.contains(Drawer.Content.classes[focused]))
    .toBe(true);
});

import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { pullOn } from "#/spec/drawer-actions.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Drawer } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const content = () => {
  const element = document.querySelector<HTMLElement>("[role=dialog]");
  if (element === null) throw new Error("the page has no dialog.");
  return element;
};

const exit = 300;

const left = () => Math.round(content().getBoundingClientRect().left);

async function slidesOutFrom(pulled: number) {
  await vi.waitFor(() => expect(content().hasAttribute("data-ending-style"), "leaves").toBe(true));
  expect(content().hasAttribute("data-dragging"), "is still dragged").toBe(false);
  expect(content().matches(":popover-open"), "is on the page").toBe(true);
  expect(left(), "is not back at its place").toBeLessThanOrEqual(pulled);
  await vi.waitFor(() => expect(content().matches(":popover-open"), "has left").toBe(false));
}

function closable(slow: boolean) {
  const [opened, setOpened] = createSignal(true);
  const load = Promise.withResolvers<void>();
  const Late = () => {
    const late = createMemo(async () => {
      const now = opened();
      if (slow && !now) await load.promise;
      return String(now);
    });
    return <Loading fallback="Loading">{late()}</Loading>;
  };
  const page = shown(() => (
    <>
      <Late />
      <Drawer
        label="Drawer"
        size={200}
        keepMounted
        opened={opened()}
        transitionProps={{ duration: 0, exitDuration: exit }}
        onClose={() => setOpened(false)}
      >
        <p data-testid="text">Text</p>
      </Drawer>
    </>
  ));
  return {
    close: () => setOpened(false),
    [Symbol.dispose]: () => {
      load.resolve();
      page[Symbol.dispose]();
    },
  };
}

const text = () => {
  const element = document.querySelector("[data-testid=text]");
  if (element === null) throw new Error("the Drawer holds no text.");
  return element;
};

const isOpen = () => vi.waitFor(() => expect(left(), "open").toBe(0));

test.for([false, true])(
  "a Drawer pulled far slides out from there, with an app that waits for slow data: %s",
  async (slow) => {
    using _drawer = closable(slow);
    await isOpen();
    const pull = pullOn(text());
    pull.to(-100, 0);
    await vi.waitFor(() => expect(left(), "pulled").toBe(-100));
    pull.letGo();
    await slidesOutFrom(-100);
  },
);

test("a Drawer that the app closes while it is pulled slides out from there", async () => {
  using drawer = closable(false);
  await isOpen();
  const pull = pullOn(text());
  pull.to(-30, 0);
  await vi.waitFor(() => expect(left(), "pulled").toBe(-30));
  drawer.close();
  flush();
  await slidesOutFrom(-30);
  pull.letGo();
});

const overlayOpacity = () => {
  const overlay = document.querySelector(".osechi-Drawer-overlay");
  return overlay === null ? "no overlay" : getComputedStyle(overlay).opacity;
};

const moving = () =>
  [...document.querySelectorAll<HTMLElement>(".osechi-Drawer-content, .osechi-Drawer-overlay")].map(
    (part) => part.getAnimations().length > 0,
  );

test("a Drawer that mounts open is at its place before the page draws a frame, and slides when it opens again", async () => {
  const drawsNoFrame = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(0);
  onTestFinished(() => drawsNoFrame.mockRestore());
  const [opened, setOpened] = createSignal(true);
  using _page = shown(() => (
    <Drawer label="Drawer" size={200} opened={opened()} onClose={() => {}} withinPortal={false}>
      Body
    </Drawer>
  ));
  await expect.poll(moving).toEqual([false, false]);
  expect(left(), "is at its place").toBe(0);
  expect(overlayOpacity(), "covers the page").toBe("1");
  drawsNoFrame.mockRestore();
  setOpened(false);
  await expect
    .poll(() => document.querySelector("[role=dialog]")?.checkVisibility() ?? false)
    .toBe(false);
  setOpened(true);
  await expect.poll(moving, { interval: 5 }).toEqual([true, true]);
});

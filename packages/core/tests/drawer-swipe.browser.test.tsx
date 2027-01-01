import { createSignal, flush } from "solid-js";
import { afterEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Drawer } = library;

const size = 200;
const far = size * 0.75;
const longerThanASpeedLasts = 1000;

afterEach(() => {
  getSelection()?.removeAllRanges();
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
});

const dialog = () => document.querySelector<HTMLElement>("[role=dialog]");

function drawerOnPage(given: Partial<Library.DrawerProps> = {}) {
  const [opened, setOpened] = createSignal(true);
  let asItCloses: unknown;
  const closed = vi.fn(() => {
    asItCloses = { dragging: dialog()?.hasAttribute("data-dragging"), pulledBy: pulledBy() };
    setOpened(false);
  });
  const pressed = vi.fn();
  const page = shown(() => (
    <Drawer
      label="Places"
      position="right"
      size={size}
      withHandle
      dragHandlePosition="inside"
      transitionProps={{ duration: 0 }}
      {...given}
      opened={opened()}
      onClose={closed}
    >
      <p data-testid="text" onClick={pressed}>
        Kyoto
      </p>
    </Drawer>
  ));
  onTestFinished(() => page[Symbol.dispose]());
  const text = page.get("text");
  const at = (() => {
    const { left, top } = text.getBoundingClientRect();
    return { x: left + 5, y: top + 5 };
  })();
  let now = performance.now();
  const send = (
    type: string,
    x = 0,
    y = 0,
    { after = longerThanASpeedLasts, ...init }: PointerEventInit & { after?: number } = {},
  ) => {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      isPrimary: true,
      pointerId: 1,
      pointerType: "touch",
      buttons: 1,
      clientX: at.x + x,
      clientY: at.y + y,
      ...init,
    });
    now += after;
    Object.defineProperty(event, "timeStamp", { value: now });
    text.dispatchEvent(event);
    flush();
  };
  const touchMoves = (x: number, y: number) => {
    const touch = new Event("touchmove", { bubbles: true, cancelable: true });
    Object.defineProperty(touch, "touches", {
      value: [{ clientX: at.x + x, clientY: at.y + y }],
    });
    text.dispatchEvent(touch);
    return touch.defaultPrevented;
  };
  const start = dialog()?.getBoundingClientRect();
  const pulledBy = () => {
    const box = dialog()?.getBoundingClientRect();
    return box && start && [box.left - start.left, box.top - start.top].map(Math.round);
  };
  return { text, send, touchMoves, pulledBy, closed, asItCloses: () => asItCloses, pressed };
}

test.each([
  ["right", far, 0],
  ["left", -far, 0],
  ["top", 0, -far],
  ["bottom", 0, far],
] as const)(
  "a Drawer at the %s follows a finger toward its edge, and closes when it is let go past the threshold",
  async (position, x, y) => {
    const { send, pulledBy, closed, asItCloses } = drawerOnPage({ position });
    send("pointerdown");
    send("pointermove", x / 2, y / 2);
    send("pointermove", x, y);
    expect(pulledBy()).toEqual([x, y]);
    expect(dialog()?.hasAttribute("data-dragging")).toBe(true);
    send("pointerup", x, y);
    expect(closed).toHaveBeenCalledOnce();
    expect(asItCloses()).toEqual({ dragging: false, pulledBy: [x, y] });
    await expect.poll(() => dialog()?.matches(":popover-open")).toBe(false);
  },
);

test("the overlay fades as far as the Drawer is pulled", async () => {
  const { send } = drawerOnPage();
  const overlay = document.querySelector(".osechi-Drawer-overlay") as HTMLElement;
  const opacity = () => Number(getComputedStyle(overlay).opacity);
  await expect.poll(opacity).toBe(1);
  send("pointerdown");
  send("pointermove", size / 4);
  await expect.poll(opacity).toBeCloseTo(0.75);
  send("pointermove", size * 2);
  await expect.poll(opacity).toBe(0);
  send("pointercancel");
  await expect.poll(opacity).toBe(1);
});

test("a second finger neither pulls the Drawer, nor lets it go, nor ends the pull", () => {
  const { send, pulledBy, closed } = drawerOnPage();
  const second = { pointerId: 2, isPrimary: false };
  send("pointerdown");
  send("pointermove", 20);
  send("pointerdown", 0, 0, second);
  send("pointermove", 90, 0, second);
  expect(pulledBy()).toEqual([20, 0]);
  send("pointerup", 90, 0, second);
  send("pointercancel", 90, 0, second);
  expect(pulledBy()).toEqual([20, 0]);
  send("pointermove", 40);
  expect(pulledBy()).toEqual([40, 0]);
  expect(closed).not.toHaveBeenCalled();
});

test.each<[string, PointerEventInit]>([
  ["the secondary button", { button: 2 }],
  ["a finger that is not the first", { isPrimary: false }],
])("a press of %s pulls nothing", (_, init) => {
  const { send, pulledBy } = drawerOnPage();
  send("pointerdown", 0, 0, init);
  send("pointermove", far);
  expect(pulledBy()).toEqual([0, 0]);
});

test("a press that the page prevents pulls nothing", () => {
  const { text, send, pulledBy } = drawerOnPage();
  text.addEventListener("pointerdown", (event) => event.preventDefault());
  send("pointerdown");
  send("pointermove", far);
  expect(pulledBy()).toEqual([0, 0]);
});

test("a mouse that comes back with no button held puts the Drawer back", () => {
  const { send, pulledBy, closed } = drawerOnPage();
  const mouse = { pointerType: "mouse" };
  send("pointerdown", 0, 0, mouse);
  send("pointermove", far, 0, mouse);
  expect(pulledBy()).toEqual([far, 0]);
  send("pointermove", far + 5, 0, { ...mouse, buttons: 0 });
  expect(pulledBy()).toEqual([0, 0]);
  send("pointermove", far, 0, mouse);
  expect(pulledBy()).toEqual([0, 0]);
  expect(closed).not.toHaveBeenCalled();
});

test("a finger that first moves across the Drawer no longer pulls it", () => {
  const { send, pulledBy } = drawerOnPage();
  send("pointerdown");
  send("pointermove", 0, 30);
  send("pointermove", far, 30);
  expect(pulledBy()).toEqual([0, 0]);
});

test("a finger on selected text moves the selection, and a mouse pulls the Drawer and drops it", () => {
  const { text, send, pulledBy } = drawerOnPage();
  getSelection()?.selectAllChildren(text);
  send("pointerdown");
  send("pointermove", far);
  expect(pulledBy()).toEqual([0, 0]);
  send("pointerup");
  expect(getSelection()?.toString()).toBe("Kyoto");

  send("pointerdown", 0, 0, { pointerType: "mouse" });
  send("pointermove", far, 0, { pointerType: "mouse" });
  expect(pulledBy()).toEqual([far, 0]);
  expect(getSelection()?.toString()).toBe("");
});

test("a finger pulls the Drawer though text outside it is selected", () => {
  const outside = document.body.appendChild(document.createElement("p"));
  onTestFinished(() => outside.remove());
  outside.textContent = "Osaka";
  const { send, pulledBy } = drawerOnPage();
  getSelection()?.selectAllChildren(outside);
  send("pointerdown");
  send("pointermove", far);
  expect(pulledBy()).toEqual([far, 0]);
});

test("the click that ends a pull presses nothing, and the next one does", async () => {
  const { text, send, pressed } = drawerOnPage();
  send("pointerdown");
  send("pointermove", 20);
  send("pointerup", 20);
  const click = new MouseEvent("click", { bubbles: true, cancelable: true });
  text.dispatchEvent(click);
  expect(pressed).not.toHaveBeenCalled();
  expect(click.defaultPrevented, "so that a link opens nothing").toBe(true);
  await new Promise((later) => setTimeout(later));
  text.click();
  expect(pressed).toHaveBeenCalledOnce();
});

test.each([
  ["toward the edge", 10, 0, true],
  ["toward the edge as much as across it", 10, 10, true],
  ["across the Drawer", 5, 10, false],
  ["away from the edge", -10, 0, false],
])("a finger that moves %s keeps the page from scrolling: %i, %i, %s", (_, x, y, held) => {
  const { send, touchMoves } = drawerOnPage();
  send("pointerdown");
  expect(touchMoves(x, y)).toBe(held);
});

test("the page stays still under a pulled Drawer whichever way the finger goes, and scrolls again once it is let go", () => {
  const { send, touchMoves } = drawerOnPage();
  send("pointerdown");
  send("pointermove", 20);
  expect(touchMoves(0, 40)).toBe(true);
  send("pointerup", 20);
  expect(touchMoves(10, 0)).toBe(false);
});

test("a Drawer with snap points rests at the largest one, or at defaultActiveSnapPoint, and remembers where a pull leaves it", () => {
  const snapPoints = [0.25, 0.75];
  const width = () => innerWidth - (dialog()?.getBoundingClientRect().left ?? 0);
  {
    drawerOnPage({ size: "100%", snapPoints });
    expect(width() / innerWidth).toBeCloseTo(0.75);
    dialog()?.remove();
  }
  const onSnapPointChange = vi.fn((point: Library.DrawerSnapPoint) => [
    point,
    width() / innerWidth,
  ]);
  const { send } = drawerOnPage({
    size: "100%",
    snapPoints,
    defaultActiveSnapPoint: 0.25,
    onSnapPointChange,
  });
  expect(width() / innerWidth).toBeCloseTo(0.25);
  send("pointerdown");
  send("pointermove", -innerWidth / 2);
  send("pointerup", -innerWidth / 2);
  expect(width() / innerWidth).toBeCloseTo(0.75);
  send("pointerdown");
  send("pointermove", innerWidth / 2);
  send("pointerup", innerWidth / 2);
  expect(width() / innerWidth).toBeCloseTo(0.25);
  expect(onSnapPointChange.mock.results.map(({ value }) => value)).toEqual([
    [0.75, 0.75],
    [0.25, 0.25],
  ]);
});

test("a Drawer at a snap point fades the overlay from there to its edge, and keeps the page still both ways", async () => {
  const { send, touchMoves } = drawerOnPage({
    size: "100%",
    snapPoints: [0.5, 1],
    defaultActiveSnapPoint: 0.5,
  });
  const overlay = document.querySelector(".osechi-Drawer-overlay") as HTMLElement;
  const opacity = () => Number(getComputedStyle(overlay).opacity);
  await expect.poll(opacity).toBe(1);
  send("pointerdown");
  expect(touchMoves(-10, 0)).toBe(true);
  send("pointermove", innerWidth / 4);
  await expect.poll(opacity).toBeCloseTo(0.5, 1);
  send("pointermove", -innerWidth / 4);
  await expect.poll(opacity).toBe(1);
});

test("a flick closes the Drawer though it is short, also after the finger crept at first", () => {
  const { send, closed } = drawerOnPage();
  send("pointerdown");
  send("pointermove", 1, 0, { after: 10 });
  send("pointermove", size / 4, 0, { after: 10 });
  send("pointerup", size / 4, 0, { after: 10 });
  expect(closed).toHaveBeenCalledOnce();
});

test("withSwipe={false} in the middle of a pull puts the Drawer back, and with it again the next pull works", () => {
  const [withSwipe, setWithSwipe] = createSignal(true);
  const { send, pulledBy } = drawerOnPage({
    get withSwipe() {
      return withSwipe();
    },
  });
  send("pointerdown");
  send("pointermove", 40);
  expect(pulledBy()).toEqual([40, 0]);
  setWithSwipe(false);
  flush();
  send("pointermove", 60);
  expect(pulledBy()).toEqual([0, 0]);
  setWithSwipe(true);
  flush();
  send("pointerdown");
  send("pointermove", 40);
  expect(pulledBy()).toEqual([40, 0]);
});

test("a finger pulls the Drawer though the caret is in its text", () => {
  const { text, send, pulledBy } = drawerOnPage();
  getSelection()?.collapse(text, 0);
  send("pointerdown");
  send("pointermove", far);
  expect(pulledBy()).toEqual([far, 0]);
});

test("a Drawer that only its snap points move needs no onSnapPointChange", () => {
  const { send } = drawerOnPage({
    size: "100%",
    snapPoints: [0.25, 0.75],
    defaultActiveSnapPoint: 0.25,
  });
  send("pointerdown");
  send("pointermove", -innerWidth / 2);
  send("pointerup", -innerWidth / 2);
  expect(dialog()?.getBoundingClientRect().left).toBeCloseTo(innerWidth / 4, 0);
});

test.each<[Library.DrawerProps["fullScreenBelow"], fills: boolean]>([
  [undefined, false],
  ["xs", true],
  [414, false],
  [415, true],
  ["10em", false],
  ["300em", true],
])("fullScreenBelow={%o} fills a window of 414 pixels: %s", (fullScreenBelow, fills) => {
  expect(innerWidth).toBe(414);
  drawerOnPage({ fullScreenBelow });
  expect(dialog()?.getBoundingClientRect().width).toBe(fills ? innerWidth : size);
});

test("fullScreenBelow with the name of a breakpoint takes the width that the theme gives it", () => {
  for (const [xs, fills] of [
    ["20em", false],
    ["40em", true],
  ] as const) {
    using _ = shown(() => (
      <library.OsechiProvider theme={{ breakpoints: { xs } }}>
        <Drawer
          opened
          onClose={() => {}}
          label="Places"
          position="right"
          size={size}
          fullScreenBelow="xs"
          transitionProps={{ duration: 0 }}
        />
      </library.OsechiProvider>
    ));
    expect(dialog()?.getBoundingClientRect().width, xs).toBe(fills ? innerWidth : size);
    dialog()?.remove();
  }
});

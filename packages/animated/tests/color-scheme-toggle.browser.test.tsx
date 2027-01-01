import { Popover } from "@osechi/core";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { builtStylesheetLoaded } from "../../carousel/tests/support/built-stylesheet.ts";
import { buttonName, mounted } from "#/tests/support/toggle.tsx";

const { ColorSchemeToggle } = await import("#/dist/ColorSchemeToggle.jsx");

await builtStylesheetLoaded();

const aWhile = 600;

const circle = () =>
  document
    .getAnimations()
    .map(({ effect }) => effect)
    .find(
      (effect) =>
        effect instanceof KeyframeEffect &&
        effect.pseudoElement === "::view-transition-new(root)" &&
        effect.getKeyframes().some((frame) => "clipPath" in frame),
    );

const circleGrows = () => expect.poll(circle, { interval: 10 }).toBeDefined();
const pageIsStill = () => expect.poll(() => document.activeViewTransition ?? null).toBeNull();

const inTheMiddleOf = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

const clickTheCoverOver = (element: Element) =>
  userEvent.click(document.documentElement, { position: inTheMiddleOf(element) });

test("a press spreads the new scheme from the middle of the button for as long as transitionDuration says", async () => {
  const { button, scheme, saved } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} m={40} />
  ));
  const { x, y } = inTheMiddleOf(button);
  await userEvent.click(button);
  await circleGrows();
  const effect = circle() as KeyframeEffect;
  const [first, last] = effect.getKeyframes().map(({ clipPath }) => String(clipPath));
  expect(effect.getTiming().duration).toBe(aWhile);
  expect(first).toBe(`circle(0px at ${x}px ${y}px)`);
  const radius = Number.parseFloat(/circle\(([\d.]+)px/.exec(String(last))?.[1] ?? "0");
  expect(radius).toBeCloseTo(
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)),
    0,
  );
  expect(scheme(), "while it grows").toBe("dark");
  await pageIsStill();
  expect(saved).toEqual(["dark"]);
});

test("a click on the button while the circle grows counts, and the button keeps the focus", async () => {
  const { button, scheme, saved } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  button.focus();
  await userEvent.keyboard("{Enter}");
  await circleGrows();
  await clickTheCoverOver(button);
  await expect.poll(scheme).toBe("light");
  expect(document.activeElement).toBe(button);
  await pageIsStill();
  expect(saved).toEqual(["dark", "light"]);
});

test("a click beside the button while the circle grows changes nothing", async () => {
  const { button, scheme } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  button.click();
  await circleGrows();
  const { right, bottom } = button.getBoundingClientRect();
  await userEvent.click(document.documentElement, { position: { x: right + 9, y: bottom + 9 } });
  await pageIsStill();
  expect(scheme()).toBe("dark");
});

test("ten fast presses end in the scheme that ten presses mean, and eleven in the other", async () => {
  const { button, scheme, saved } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  for (let press = 0; press < 10; press += 1) {
    button.click();
    if (press % 3 === 0) await circleGrows();
  }
  await pageIsStill();
  expect([scheme(), saved.length, saved.at(-1)]).toEqual(["light", 10, "light"]);
  button.click();
  await pageIsStill();
  expect([scheme(), saved.at(-1)]).toEqual(["dark", "dark"]);
});

test("a popover that holds the button stays open when the button is clicked or tapped while the circle grows", async () => {
  const { button, scheme } = mounted(() => (
    <Popover defaultOpened withinPortal={false} transitionProps={{ duration: 0 }}>
      <Popover.Target>
        <button>Settings</button>
      </Popover.Target>
      <Popover.Dropdown>
        <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
      </Popover.Dropdown>
    </Popover>
  ));
  const isShown = () => expect.poll(() => button.checkVisibility()).toBe(true);
  await isShown();
  await userEvent.click(button);
  await circleGrows();
  await isShown();
  const { x, y } = inTheMiddleOf(button);
  const touch = new Event("touchstart", { bubbles: true, cancelable: true });
  Object.assign(touch, { touches: [{ clientX: x, clientY: y }] });
  document.documentElement.dispatchEvent(touch);
  expect(touch.defaultPrevented, "a prevented touch makes no click").toBe(false);
  await clickTheCoverOver(button);
  await expect.poll(scheme).toBe("light");
  await pageIsStill();
  await isShown();
});

test("a button that leaves the page as it is pressed still changes the scheme, and hears no later click", async () => {
  const { button, leave, saved } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  const place = inTheMiddleOf(button);
  button.click();
  leave();
  await circleGrows();
  await userEvent.click(document.documentElement, { position: place });
  await pageIsStill();
  expect(saved).toEqual(["dark"]);
});

const still = {
  "animated is off": () => ({ animated: false }),
  "transitionDuration is 0": () => ({ transitionDuration: 0 }),
  "the page is hidden": () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    return {};
  },
};

test.each(Object.entries(still))("the scheme changes at once when %s", async (_when, given) => {
  const starts = vi.spyOn(document, "startViewTransition");
  const props = given();
  const { button, scheme } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} {...props} />
  ));
  button.click();
  await expect.poll(scheme).toBe("dark");
  expect(starts).not.toHaveBeenCalled();
});

test("the scheme changes at once in a provider whose env is test", async () => {
  const starts = vi.spyOn(document, "startViewTransition");
  const { button, scheme } = mounted(() => <ColorSchemeToggle aria-label={buttonName} />, {
    env: "test",
  });
  button.click();
  await expect.poll(scheme).toBe("dark");
  expect(starts).not.toHaveBeenCalled();
});

test("the scheme changes at once in a browser that has no view transitions", async () => {
  const own = Object.getOwnPropertyDescriptor(Document.prototype, "startViewTransition");
  if (own === undefined) throw new Error("this browser has no view transitions.");
  Reflect.deleteProperty(Document.prototype, "startViewTransition");
  try {
    const { button, scheme } = mounted(() => <ColorSchemeToggle aria-label={buttonName} />);
    button.click();
    await expect.poll(scheme).toBe("dark");
  } finally {
    Object.defineProperty(Document.prototype, "startViewTransition", own);
  }
});

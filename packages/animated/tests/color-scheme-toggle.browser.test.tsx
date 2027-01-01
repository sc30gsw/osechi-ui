import { Popover } from "@osechi/core";
import { expect, test, vi } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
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
  const start = /^circle\(0px at ([\d.]+)px ([\d.]+)px\)$/.exec(String(first));
  expect(Number(start?.[1])).toBeCloseTo(x, 3);
  expect(Number(start?.[2])).toBeCloseTo(y, 3);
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

test("a press that is held until the circle has ended counts", async () => {
  const { button, scheme, saved } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  const at = inTheMiddleOf(button);
  await userEvent.click(button);
  await circleGrows();
  await commands.holdPointerAt(at);
  await pageIsStill();
  await commands.releasePointerAt(at);
  await expect.poll(scheme).toBe("light");
  expect(saved).toEqual(["dark", "light"]);
});

test("a drag that starts beside the button and ends on it while the circle grows changes nothing", async () => {
  const { button, scheme } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  const { x, y } = inTheMiddleOf(button);
  await userEvent.click(button);
  await circleGrows();
  await commands.holdPointerAt({ x: x + 200, y: y + 200 });
  await commands.releasePointerAt({ x, y });
  await pageIsStill();
  expect(scheme()).toBe("dark");
});

test("a press that is let go beside the button while the circle grows changes nothing", async () => {
  const { button, scheme } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  const { x, y } = inTheMiddleOf(button);
  await userEvent.click(button);
  await circleGrows();
  await commands.holdPointerAt({ x, y });
  await commands.releasePointerAt({ x: x + 200, y: y + 200 });
  await pageIsStill();
  expect(scheme()).toBe("dark");
});

test("a press that is held until the circle has ended and let go beside the button changes nothing", async () => {
  const { button, scheme } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  const { x, y } = inTheMiddleOf(button);
  await userEvent.click(button);
  await circleGrows();
  await commands.holdPointerAt({ x, y });
  await pageIsStill();
  await commands.releasePointerAt({ x: x + 200, y: y + 200 });
  await pageIsStill();
  expect(scheme()).toBe("dark");
});

test("a click counts while a second circle grows that replaced the first", async () => {
  const { button, scheme, saved } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  await userEvent.click(button);
  await circleGrows();
  await clickTheCoverOver(button);
  await expect.poll(scheme).toBe("light");
  await circleGrows();
  await clickTheCoverOver(button);
  await expect.poll(scheme).toBe("dark");
  await pageIsStill();
  expect(saved).toEqual(["dark", "light", "dark"]);
});

test("a click on the part of the button that is seen counts while the circle grows, when its middle is off the page", async () => {
  const { button, scheme } = mounted(() => (
    <ColorSchemeToggle
      aria-label={buttonName}
      transitionDuration={aWhile}
      style={{ position: "fixed", left: "-30px", top: "0px" }}
    />
  ));
  const { right, top, height } = button.getBoundingClientRect();
  const at = { x: right - 3, y: top + height / 2 };
  await commands.holdPointerAt(at);
  await commands.releasePointerAt(at);
  await circleGrows();
  await commands.holdPointerAt(at);
  await commands.releasePointerAt(at);
  await expect.poll(scheme).toBe("light");
});

test("a click of the right button of the mouse on the picture over the button is not held", async () => {
  const { button } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  const { x, y } = inTheMiddleOf(button);
  button.click();
  await circleGrows();
  const capture = vi.spyOn(button, "setPointerCapture");
  await userEvent.click(document.documentElement, { position: { x, y }, button: "right" });
  await pageIsStill();
  expect(capture).not.toHaveBeenCalled();
});

test("once the circle has ended, a press on the button captures no pointer", async () => {
  const { button } = mounted(() => (
    <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
  ));
  const captured = vi.fn();
  button.addEventListener("gotpointercapture", captured);
  await userEvent.click(button);
  await circleGrows();
  await pageIsStill();
  const at = inTheMiddleOf(button);
  await commands.holdPointerAt(at);
  await commands.releasePointerAt({ x: at.x + 1, y: at.y });
  expect(captured).not.toHaveBeenCalled();
});

test("a click while the circle grows on something that lies over the button changes nothing", async () => {
  const { button, scheme } = mounted(() => (
    <>
      <ColorSchemeToggle aria-label={buttonName} transitionDuration={aWhile} />
      <div style={{ position: "fixed", inset: 0 }} />
    </>
  ));
  const at = inTheMiddleOf(button);
  button.click();
  await circleGrows();
  await commands.holdPointerAt(at);
  await commands.releasePointerAt(at);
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
  const at = inTheMiddleOf(button);
  await commands.holdPointerAt(at);
  const touch = new Event("touchstart", { bubbles: true, cancelable: true });
  document.documentElement.dispatchEvent(touch);
  expect(touch.defaultPrevented, "a prevented touch makes no click").toBe(false);
  await commands.releasePointerAt(at);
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

import type { JSX } from "@solidjs/web";
import { Repeat } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type { CarouselProps } from "#/src/Carousel.tsx";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

function mounted(props: CarouselProps, inside: () => JSX.Element) {
  return drawn(() => (
    <Carousel aria-label="Photos" height={120} {...props}>
      <Repeat count={3}>{() => <Carousel.Slide>{inside()}</Carousel.Slide>}</Repeat>
    </Carousel>
  ));
}

function isKeptFromTheBrowser(target: Element | null | undefined, key: string) {
  if (!target) throw new Error("nothing to press the key on.");
  const pressed = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  target.dispatchEvent(pressed);
  return pressed.defaultPrevented;
}

const sideways = { width: "400px", height: "20px" };
const downwards = { width: "20px", height: "400px" };

test.each([
  { orientation: "horizontal", content: sideways, to: 0, key: "ArrowRight", scrolls: true },
  { orientation: "horizontal", content: sideways, to: 0, key: "ArrowLeft", scrolls: false },
  { orientation: "horizontal", content: sideways, to: 1, key: "ArrowLeft", scrolls: false },
  { orientation: "horizontal", content: sideways, to: 2, key: "ArrowLeft", scrolls: true },
  { orientation: "horizontal", content: sideways, to: 298, key: "ArrowRight", scrolls: true },
  { orientation: "horizontal", content: sideways, to: 299, key: "ArrowRight", scrolls: false },
  { orientation: "horizontal", content: sideways, to: 300, key: "ArrowRight", scrolls: false },
  { orientation: "horizontal", content: downwards, to: 0, key: "ArrowRight", scrolls: false },
  { orientation: "vertical", content: downwards, to: 0, key: "ArrowDown", scrolls: true },
  { orientation: "vertical", content: downwards, to: 0, key: "ArrowUp", scrolls: false },
  { orientation: "vertical", content: downwards, to: 300, key: "ArrowDown", scrolls: false },
  { orientation: "vertical", content: downwards, to: 300, key: "PageUp", scrolls: true },
  { orientation: "vertical", content: sideways, to: 0, key: "ArrowDown", scrolls: false },
] as const)(
  "$key in a box of $content.width by $content.height, scrolled by $to in a slide of a $orientation carousel, is left to the box: $scrolls",
  ({ orientation, content, to, key, scrolls }) => {
    const host = mounted({ orientation, withKeyboardEvents: false }, () => (
      <div data-box style={{ overflow: "auto", width: "100px", height: "100px" }}>
        <div style={content} />
      </div>
    ));
    const box = host.querySelector("[data-box]");
    box?.scrollTo({ left: to, top: to, behavior: "instant" });
    expect(isKeptFromTheBrowser(box, key)).toBe(!scrolls);
  },
);

test.each([
  { to: 0, key: "ArrowRight", scrolls: false },
  { to: 0, key: "ArrowLeft", scrolls: true },
  { to: -300, key: "ArrowRight", scrolls: true },
  { to: -300, key: "ArrowLeft", scrolls: false },
])(
  "$key in a box that reads from right to left, scrolled to $to, is left to the box: $scrolls",
  ({ to, key, scrolls }) => {
    const host = mounted({ withKeyboardEvents: false }, () => (
      <div data-box dir="rtl" style={{ overflow: "auto", width: "100px", height: "100px" }}>
        <div style={sideways} />
      </div>
    ));
    const box = host.querySelector("[data-box]");
    box?.scrollTo({ left: to, behavior: "instant" });
    expect(isKeptFromTheBrowser(box, key)).toBe(!scrolls);
  },
);

test.each([
  { field: "input", orientation: "horizontal", selected: [2, 2], key: "ArrowRight", kept: true },
  { field: "textarea", orientation: "horizontal", selected: [2, 2], key: "ArrowRight", kept: true },
  {
    field: "textarea",
    orientation: "horizontal",
    selected: [1, 1],
    key: "ArrowRight",
    kept: false,
  },
  { field: "input", orientation: "horizontal", selected: [0, 2], key: "ArrowLeft", kept: false },
  { field: "input", orientation: "vertical", selected: [2, 2], key: "ArrowDown", kept: false },
] as const)(
  "$key in a $field with $selected of 2 selected, in a $orientation carousel, is kept from the browser: $kept",
  ({ field, orientation, selected: [from, to], key, kept }) => {
    const host = mounted({ orientation }, () =>
      field === "input" ? <input value="ab" /> : <textarea value="ab" />,
    );
    const element = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(field);
    element?.setSelectionRange(from, to);
    expect(isKeptFromTheBrowser(element, key)).toBe(kept);
  },
);

test("an indicator keeps its arrow keys though an app gives their group a role that takes them", async () => {
  const host = mounted(
    { withIndicators: true, attributes: { indicators: { role: "toolbar" } } },
    () => null,
  );
  const status = () => host.querySelector('[role="status"]')?.textContent;
  await vi.waitFor(() => expect(status()).toBe("Slide 1 of 3"));
  const first = host.querySelector('[aria-label="Go to slide 1"]');
  expect(isKeptFromTheBrowser(first, "ArrowRight")).toBe(true);
  await vi.waitFor(() => expect(status()).toBe("Slide 2 of 3"));
});

test("with the keys off a letter in a slide and an arrow key on a control are left to the browser", () => {
  const host = mounted({ withKeyboardEvents: false }, () => <button>Inside</button>);
  expect(isKeptFromTheBrowser(host.querySelector('[role="group"] button'), "a")).toBe(false);
  const control = host.querySelector('[aria-label="Next slide"]');
  expect(isKeptFromTheBrowser(control, "ArrowRight")).toBe(false);
});

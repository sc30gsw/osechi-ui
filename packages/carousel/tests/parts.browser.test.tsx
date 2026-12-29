import type { JSX } from "@solidjs/web";
import { createSignal, flush, Repeat } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type { CarouselProps } from "#/src/Carousel.tsx";
import type { CarouselApi } from "#/src/types.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");
const { OsechiProvider } = await import("@osechi/core");

await builtStylesheetLoaded();

const threeSlides = () => (
  <Repeat count={3}>
    {(index) => (
      <Carousel.Slide>
        <button>{`In slide ${index + 1}`}</button>
      </Carousel.Slide>
    )}
  </Repeat>
);

async function shown(content: () => JSX.Element) {
  const host = drawn(content);
  const all = (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)];
  const part = (name: string, at = 0) => {
    const element = all(`.osechi-Carousel-${name}`)[at];
    if (element === undefined) throw new Error(`the carousel has no ${name} ${at}.`);
    return element;
  };
  const status = () => host.querySelector('[role="status"]')?.textContent;
  await vi.waitFor(() => expect(status()).toMatch(/^Slide/));
  return { host, all, part, status, slide: (at: number) => part("slide", at) };
}

const mounted = (props: CarouselProps = {}, slides = threeSlides) =>
  shown(() => (
    <Carousel aria-label="Photos" height={120} {...props}>
      {slides()}
    </Carousel>
  ));

function pressed(target: Element | null, init: KeyboardEventInit) {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  target?.dispatchEvent(event);
  return event;
}

test.each(["altKey", "ctrlKey", "metaKey", "shiftKey"] as const)(
  "an arrow key with %s is left to the browser",
  async (modifier) => {
    const { slide, status } = await mounted();
    const button = slide(0).querySelector("button");
    expect(pressed(button, { key: "ArrowRight", [modifier]: true }).defaultPrevented).toBe(false);
    expect(pressed(button, { key: "ArrowRight" }).defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(status()).toBe("Slide 2 of 3"));
  },
);

test("an arrow key on slides inside an element of the app moves them and tells the app", async () => {
  const onNextSlide = vi.fn();
  const { slide, status } = await mounted({ onNextSlide }, () => (
    <div style={{ display: "contents" }}>{threeSlides()}</div>
  ));
  pressed(slide(0).querySelector("button"), { key: "ArrowRight" });
  expect(onNextSlide).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(status()).toBe("Slide 2 of 3"));
});

test("a key that a slide has already answered moves nothing", async () => {
  const onNextSlide = vi.fn();
  const { slide } = await mounted({ onNextSlide });
  slide(0).addEventListener("keydown", (event) => event.preventDefault());
  pressed(slide(0).querySelector("button"), { key: "ArrowRight" });
  expect(onNextSlide).not.toHaveBeenCalled();
});

test("a carousel starts with its initialSlide and asks for the delay of no other slide", async () => {
  const asked: number[] = [];
  const started: number[] = [];
  const { status } = await mounted({
    initialSlide: 1,
    autoplay: {
      delay: (index) => {
        asked.push(index);
        return 100_000;
      },
    },
    getApi: (api: CarouselApi) => started.push(api.selectedScrollSnap()),
  });
  expect(status()).toBe("Slide 2 of 3");
  expect(started).toEqual([1]);
  expect(new Set(asked)).toEqual(new Set([1]));
});

test.each([
  { align: undefined, left: 80 },
  { align: "start", left: 0 },
  { align: "end", left: 160 },
] as const)(
  "a slide of 60% with align $align rests $left from the edge",
  async ({ align, left }) => {
    const { part, slide, all } = await mounted({ slideSize: "60%", options: { align } });
    all('[aria-label="Next slide"]')[0]?.click();
    const offset = () =>
      slide(1).getBoundingClientRect().left - part("viewport").getBoundingClientRect().left;
    await vi.waitFor(() => expect(offset()).toBeCloseTo(left, 0));
  },
);

test("onSlideChange is called with the index of each new slide, from 0", async () => {
  const seen: number[] = [];
  const { part } = await mounted({
    withIndicators: true,
    onSlideChange: (index) => seen.push(index),
  });
  part("control", 1).click();
  await vi.waitFor(() => expect(seen).toEqual([1]));
  part("indicator", 0).click();
  await vi.waitFor(() => expect(seen).toEqual([1, 0]));
});

test("the controls work without onNextSlide and onPreviousSlide", async () => {
  const { part, status } = await mounted();
  const isAnswered = (at: number) => {
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    part("control", at).dispatchEvent(click);
    return click.defaultPrevented;
  };
  expect(isAnswered(1)).toBe(true);
  await vi.waitFor(() => expect(status()).toBe("Slide 2 of 3"));
  expect(isAnswered(0)).toBe(true);
  await vi.waitFor(() => expect(status()).toBe("Slide 1 of 3"));
});

test("with stopOnLastSnap the slides stop at the last one", async () => {
  let api: CarouselApi | undefined;
  const { status } = await mounted({
    autoplay: { delay: 50, stopOnLastSnap: true, playOnInit: false },
    getApi: (given) => (api = given),
  });
  api?.play();
  await vi.waitFor(() => expect(status()).toBe("Slide 3 of 3"), { timeout: 5000 });
  await vi.waitFor(() => expect(api?.isPlaying()).toBe(false));
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(status()).toBe("Slide 3 of 3");
});

test.each([
  { initialSlide: 0, name: "Previous slide", at: 0 },
  { initialSlide: 2, name: "Next slide", at: 1 },
])(
  "$name can be pressed at slide $initialSlide only once the carousel loops",
  async ({ initialSlide, name, at }) => {
    const [loop, setLoop] = createSignal<boolean | undefined>(undefined);
    const { part } = await shown(() => (
      <Carousel
        aria-label="Photos"
        height={120}
        initialSlide={initialSlide}
        options={{ loop: loop() }}
      >
        {threeSlides()}
      </Carousel>
    ));
    const state = (control: HTMLElement) => [
      control.getAttribute("aria-label"),
      control.getAttribute("aria-disabled"),
      control.getAttribute("tabindex"),
      control.dataset.inactive,
    ];
    const other = at === 0 ? "Next slide" : "Previous slide";
    expect(state(part("control", at))).toEqual([name, "true", "-1", ""]);
    expect(state(part("control", 1 - at))).toEqual([other, "false", "0", undefined]);
    setLoop(true);
    flush();
    await vi.waitFor(() => {
      expect(state(part("control", at))).toEqual([name, "false", "0", undefined]);
    });
  },
);

test("a slide that takes focus after a key keeps the tabindex an app gave it, and the page does not scroll", async () => {
  const { host, slide } = await mounted({ height: 400 }, () => (
    <>
      <Carousel.Slide>
        <button>Inside</button>
      </Carousel.Slide>
      <Carousel.Slide tabindex={0}>Two</Carousel.Slide>
      <Carousel.Slide>Three</Carousel.Slide>
    </>
  ));
  host.style.paddingBlock = "3000px";
  window.scrollTo({ top: slide(0).getBoundingClientRect().bottom + scrollY - 40 });
  const before = scrollY;
  const button = slide(0).querySelector("button");
  button?.focus({ preventScroll: true });
  pressed(button, { key: "ArrowRight" });
  expect(document.activeElement).toBe(slide(1));
  expect(scrollY).toBe(before);
  expect(slide(1).getAttribute("tabindex")).toBe("0");
  pressed(slide(1), { key: "ArrowRight" });
  expect(document.activeElement).toBe(slide(2));
  expect(slide(2).getAttribute("tabindex")).toBe("-1");
});

test("a key that shows the slide the focus is already in leaves the focus where it is", async () => {
  const { slide, status } = await mounted({ slideSize: "50%", options: { align: "start" } });
  const button = slide(1).querySelector("button");
  button?.focus({ preventScroll: true });
  pressed(button, { key: "ArrowRight" });
  await vi.waitFor(() => expect(status()).toBe("Slide 2 of 2"));
  expect(document.activeElement).toBe(button);
});

test("a container carousel keys its slide size and gap by its own width", async () => {
  const { slide, part } = await mounted({
    type: "container",
    slideSize: { base: "100%", "300px": "50%", "500px": "25%" },
    slideGap: { base: 0, "300px": 20 },
  });
  expect(slide(0).getBoundingClientRect().width).toBeCloseTo(190, 0);
  expect(getComputedStyle(part("container")).columnGap).toBe("20px");
});

test("a slide size keyed by a breakpoint follows the breakpoints of the theme", async () => {
  const { slide } = await shown(() => (
    <OsechiProvider theme={{ breakpoints: { sm: "1px", md: "9000px" } }}>
      <Carousel aria-label="Photos" slideSize={{ base: "100%", sm: "50%", md: "25%" }}>
        {threeSlides()}
      </Carousel>
    </OsechiProvider>
  ));
  expect(slide(0).getBoundingClientRect().width).toBeCloseTo(200, 0);
});

test("two slides of 50% fill the carousel, gap included", async () => {
  const { slide, part } = await mounted({ slideSize: "50%", slideGap: 20 });
  const end = slide(1).getBoundingClientRect().right;
  expect(end).toBeCloseTo(part("viewport").getBoundingClientRect().right, 0);
});

test("a plain carousel has two controls, no indicators and no play control", async () => {
  const { all, part } = await mounted();
  expect(all("button[aria-label]").map((button) => button.getAttribute("aria-label"))).toEqual([
    "Previous slide",
    "Next slide",
  ]);
  expect(part("viewport").dataset.type).toBe("media");
});

test("an app puts its own icons in the controls and its own props on every control", async () => {
  const { part, all } = await mounted({
    withIndicators: true,
    autoplay: { playOnInit: false },
    previousControlIcon: <b>back</b>,
    nextControlIcon: <b>on</b>,
    previousControlProps: { title: "Back" },
    nextControlProps: { title: "On", "aria-disabled": "false" },
    getIndicatorProps: (index) => ({ title: `Dot ${index}` }),
    getPlayControlProps: (isPlaying) => ({ title: isPlaying ? "Playing" : "Still" }),
  });
  expect(all(".osechi-Carousel-control").map((control) => control.textContent)).toEqual([
    "back",
    "on",
  ]);
  expect(all(".osechi-Carousel-control").map((control) => control.title)).toEqual(["Back", "On"]);
  all(".osechi-Carousel-indicator")[2]?.click();
  await vi.waitFor(() => expect(part("control", 1).dataset.inactive).toBe(""));
  expect(part("control", 1).ariaDisabled).toBe("false");
  expect(all(".osechi-Carousel-indicator").map((dot) => dot.title)).toEqual([
    "Dot 0",
    "Dot 1",
    "Dot 2",
  ]);
  const control = part("playControl");
  const icon = () => control.querySelector("path")?.getTotalLength() ?? 0;
  expect(control.title).toBe("Still");
  const still = icon();
  expect(still).toBeGreaterThan(0);
  control.click();
  await vi.waitFor(() => expect(control.title).toBe("Playing"));
  expect(icon()).toBeGreaterThan(0);
  expect(icon()).not.toBe(still);
});

test("no setting of the carousel becomes an attribute of its element", async () => {
  const { host } = await mounted({
    autoplay: { playOnInit: false },
    controlSize: 40,
    controlsOffset: "md",
    getApi: () => {},
    getIndicatorProps: () => undefined,
    getPlayControlProps: () => undefined,
    includeGapInSize: true,
    initialSlide: 1,
    nextControlIcon: "n",
    nextControlProps: {},
    onNextSlide: () => {},
    onPreviousSlide: () => {},
    onSlideChange: () => {},
    options: { loop: true },
    orientation: "horizontal",
    previousControlIcon: "p",
    previousControlProps: {},
    slideGap: 10,
    slideSize: "50%",
    type: "container",
    withControls: true,
    withIndicators: true,
    withKeyboardEvents: true,
  });
  const names = host.querySelector(".osechi-Carousel-root")?.getAttributeNames().sort();
  expect(names).toEqual([
    "aria-label",
    "aria-roledescription",
    "class",
    "data-include-gap-in-size",
    "data-orientation",
    "data-slot",
    "role",
    "style",
  ]);
});

test.each([
  { orientation: "horizontal", includeGapInSize: true },
  { orientation: "vertical", includeGapInSize: false },
] as const)(
  "every part of a $orientation carousel tells its orientation",
  async ({ orientation, includeGapInSize }) => {
    const { part } = await mounted({
      orientation,
      includeGapInSize,
      withIndicators: true,
      autoplay: { playOnInit: false },
    });
    for (const name of ["root", "slide", "control", "playControl", "indicators", "indicator"]) {
      expect(part(name).dataset.orientation, name).toBe(orientation);
    }
    expect(part("root").hasAttribute("data-include-gap-in-size")).toBe(includeGapInSize);
  },
);

test("the slides are no live region of their own, and the indicators are a group of buttons", async () => {
  const { part, all } = await mounted({ withIndicators: true });
  expect(part("container").getAttribute("aria-live")).toBe("off");
  expect(part("indicators").getAttribute("role")).toBe("group");
  expect(part("indicators").getAttribute("aria-label")).toBe("Slides");
  const dots = all(".osechi-Carousel-indicator");
  for (const dot of dots) {
    expect([
      dot.getAttribute("role"),
      dot.getAttribute("aria-selected"),
      dot.getAttribute("tabindex"),
    ]).toEqual([null, null, null]);
  }
  expect(dots.map((dot) => dot.getAttribute("aria-label"))).toEqual([
    "Go to slide 1",
    "Go to slide 2",
    "Go to slide 3",
  ]);
  expect(dots.map((dot) => dot.dataset.active)).toEqual(["", undefined, undefined]);
  expect(dots.map((dot) => "selected" in dot.dataset)).toEqual([true, false, false]);
  expect(dots.map((dot) => dot.getAttribute("aria-controls"))).toEqual(
    all(".osechi-Carousel-slide").map(({ id }) => id),
  );
  dots[2]?.click();
  await vi.waitFor(() => {
    expect(dots.map((dot) => dot.dataset.active)).toEqual([undefined, undefined, ""]);
  });
});

test("a press of an indicator takes the focus from nothing", async () => {
  const { part } = await mounted({ withIndicators: true });
  const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
  part("indicator").dispatchEvent(press);
  expect(press.defaultPrevented).toBe(true);
});

test.each([
  { count: 3, least: 16, most: 16 },
  { count: 36, least: 1, most: 10 },
])(
  "the indicators of $count slides stay inside the carousel, $least to $most pixels apart",
  async ({ count, least, most }) => {
    const { part, all } = await mounted({ withIndicators: true }, () => (
      <Repeat count={count}>{(index) => <Carousel.Slide>{index}</Carousel.Slide>}</Repeat>
    ));
    const dots = all(".osechi-Carousel-indicator").map((dot) => dot.getBoundingClientRect());
    expect(dots).toHaveLength(count);
    const box = part("root").getBoundingClientRect();
    expect(dots[0]?.left).toBeGreaterThanOrEqual(box.left);
    expect(dots.at(-1)?.right).toBeLessThanOrEqual(box.right);
    const apart = (dots.at(-1)?.left ?? 0) - (dots.at(-2)?.right ?? 0);
    expect(apart).toBeGreaterThanOrEqual(least);
    expect(apart).toBeLessThanOrEqual(most);
  },
);

test("an unstyled carousel leaves its slides unstyled, and classes reach the slides", async () => {
  const styled = await mounted({ classes: { slide: "app-slide" } });
  expect(styled.all(".app-slide")).toHaveLength(3);
  expect(getComputedStyle(styled.slide(0)).position).toBe("relative");
  const plain = await mounted({ unstyled: true });
  expect(getComputedStyle(plain.slide(0)).position).toBe("static");
});

test("the classes of its parts are named for the parts", () => {
  expect(Carousel.classes).toEqual({
    root: "osechi-Carousel-root",
    viewport: "osechi-Carousel-viewport",
    container: "osechi-Carousel-container",
    slide: "osechi-Carousel-slide",
    controls: "osechi-Carousel-controls",
    control: "osechi-Carousel-control",
    playControl: "osechi-Carousel-playControl",
    indicators: "osechi-Carousel-indicators",
    indicator: "osechi-Carousel-indicator",
  });
});

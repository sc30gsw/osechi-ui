import { type JSX, Portal, render } from "@solidjs/web";
import { createSignal, flush, For, onSettled, Repeat, Show } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { Tabs } from "@osechi/core";
import type { CarouselProps } from "#/src/Carousel.tsx";
import type { CarouselApi } from "#/src/types.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

const sized = { width: "var(--carousel-slide-size)" };

const status = () => document.querySelector('[role="status"]')?.textContent;

const longestMove = 600;

const settled = () => new Promise((resolve) => setTimeout(resolve, longestMove));

let leave: (() => void) | undefined;
afterEach(() => leave?.());

function mounted(props: CarouselProps, inside: () => JSX.Element = () => null) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Carousel aria-label="Photos" height={120} {...props}>
        <Repeat count={3}>
          {(index) => (
            <Carousel.Slide>
              <button>{`In slide ${index + 1}`}</button>
              {inside()}
            </Carousel.Slide>
          )}
        </Repeat>
      </Carousel>
    ),
    host,
  );
  flush();
  leave = () => {
    dispose();
    host.remove();
  };
  return host;
}

test.each([
  { key: "{ArrowRight}", shown: 2 },
  { key: "{End}", shown: 3 },
])("$key moves focus with the slides while they are still moving", async ({ key, shown }) => {
  const host = mounted({});
  await expect.element(page.getByRole("status")).toHaveTextContent("Slide 1 of 3");
  await page.getByRole("button", { name: "In slide 1" }).click();
  await userEvent.keyboard(key);
  const slides = host.querySelectorAll('[role="group"]');
  expect(document.activeElement).toBe(slides[shown - 1]);
  await vi.waitFor(() => expect(slides[0]?.hasAttribute("inert")).toBe(true));
  expect(document.activeElement).toBe(slides[shown - 1]);
});

const focusOn = (name: string) => {
  const found = document.querySelector<HTMLElement>(`[aria-label="${name}"]`);
  found?.focus();
  return found;
};

test("an arrow key pressed on a video in a slide is left to it", () => {
  mounted({}, () => <video controls tabindex={0} aria-label="Inside" />);
  const key = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
  focusOn("Inside")?.dispatchEvent(key);
  expect(key.defaultPrevented).toBe(false);
  expect(status()).not.toBe("Slide 2 of 3");
});

const widgets = {
  "a text field": () => <input aria-label="Inside" />,
  "a text area": () => <textarea aria-label="Inside" />,
  "a slider": () => <div role="slider" tabindex={0} aria-label="Inside" />,
  "a list of tabs": () => (
    <div role="tablist">
      <button role="tab" aria-label="Inside" />
    </div>
  ),
};

test.each([
  { name: "a text field", orientation: "horizontal", key: "{ArrowRight}" },
  { name: "a text field", orientation: "vertical", key: "{PageDown}" },
  { name: "a text area", orientation: "horizontal", key: "{ArrowRight}" },
  { name: "a slider", orientation: "horizontal", key: "{ArrowRight}" },
  { name: "a slider", orientation: "vertical", key: "{ArrowDown}" },
  { name: "a list of tabs", orientation: "horizontal", key: "{ArrowRight}" },
  { name: "a list of tabs", orientation: "vertical", key: "{PageDown}" },
] as const)(
  "$key pressed on $name in a slide leaves a $orientation carousel where it is",
  async ({ name, orientation, key }) => {
    mounted({ orientation }, widgets[name]);
    await expect.poll(status).toBe("Slide 1 of 3");
    const inside = focusOn("Inside");
    await userEvent.keyboard(key);
    await settled();
    expect(status()).toBe("Slide 1 of 3");
    expect(document.activeElement).toBe(inside);
  },
);

test.each([
  { dir: "ltr", key: "ArrowRight", caret: 2, moves: false },
  { dir: "ltr", key: "ArrowRight", caret: 1, moves: true },
  { dir: "ltr", key: "ArrowLeft", caret: 0, moves: false },
  { dir: "ltr", key: "ArrowLeft", caret: 2, moves: true },
  { dir: "rtl", key: "ArrowRight", caret: 0, moves: false },
  { dir: "rtl", key: "ArrowRight", caret: 2, moves: true },
] as const)(
  "$key in a $dir text field, with the caret at $caret of 2, is left to the field only where it moves the caret: $moves",
  ({ dir, key, caret, moves }) => {
    mounted({}, () => <input aria-label="Inside" dir={dir} value="ab" />);
    const field = focusOn("Inside");
    if (!(field instanceof HTMLInputElement)) throw new Error("the slide has no text field.");
    field.setSelectionRange(caret, caret);
    const pressed = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    field.dispatchEvent(pressed);
    expect(pressed.defaultPrevented).toBe(!moves);
  },
);

test("an arrow key is left to a text field whose whole text is selected", () => {
  mounted({}, () => <input aria-label="Inside" value="ab" />);
  const field = focusOn("Inside");
  if (!(field instanceof HTMLInputElement)) throw new Error("the slide has no text field.");
  field.select();
  const pressed = new KeyboardEvent("keydown", {
    key: "ArrowRight",
    bubbles: true,
    cancelable: true,
  });
  field.dispatchEvent(pressed);
  expect(pressed.defaultPrevented).toBe(false);
});

test.each([
  { orientation: "vertical", key: "{ArrowDown}", withKeyboardEvents: true },
  { orientation: "vertical", key: "{End}", withKeyboardEvents: false },
  { orientation: "horizontal", key: "{ArrowRight}", withKeyboardEvents: false },
] as const)(
  "$key scrolls a box inside a slide of a $orientation carousel, and at its end nothing",
  async ({ orientation, key, withKeyboardEvents }) => {
    mounted({ orientation, withKeyboardEvents }, () => (
      <div
        tabindex={0}
        aria-label="Inside"
        style={{ overflow: "auto", width: "100px", height: "60px" }}
      >
        <div style={{ width: "400px", height: "400px" }} />
      </div>
    ));
    await expect.poll(status).toBe("Slide 1 of 3");
    const box = focusOn("Inside");
    await userEvent.keyboard(key);
    await expect.poll(() => (box?.scrollTop ?? 0) + (box?.scrollLeft ?? 0)).toBeGreaterThan(0);
    box?.scrollTo(400, 400);
    await userEvent.keyboard(key);
    await settled();
    expect(status()).toBe("Slide 1 of 3");
  },
);

test("a carousel inside a toolbar answers its keys", async () => {
  const host = mounted({});
  host.setAttribute("role", "toolbar");
  await expect.poll(status).toBe("Slide 1 of 3");
  await page.getByRole("button", { name: "In slide 1" }).click();
  await userEvent.keyboard("{End}");
  await expect.poll(status).toBe("Slide 3 of 3");
  expect(document.activeElement).toBe(host.querySelectorAll('[role="group"]')[2]);
});

test("getApi is not called for a carousel that is already gone", async () => {
  const getApi = vi.fn();
  mounted({ getApi });
  leave?.();
  await settled();
  expect(getApi).not.toHaveBeenCalled();
});

test("an unstyled carousel gives its slide size to the page's own rule", () => {
  const host = mounted({ unstyled: true, slideSize: "50%", styles: { slide: sized } });
  const slide = host.querySelector<HTMLElement>('[role="group"]');
  expect(slide?.getBoundingClientRect().width).toBe(host.getBoundingClientRect().width / 2);
});

test("a key pressed in a portal that a slide opened is left to the portal", async () => {
  mounted({}, () => (
    <Portal>
      <button>In the portal</button>
    </Portal>
  ));
  await expect.poll(status).toBe("Slide 1 of 3");
  [...document.querySelectorAll("button")]
    .find((button) => button.textContent === "In the portal")
    ?.focus();
  await userEvent.keyboard("{ArrowRight}");
  await settled();
  expect(status()).toBe("Slide 1 of 3");
});

test.each([
  { orientation: "horizontal", key: "{ArrowRight}" },
  { orientation: "horizontal", key: "{End}" },
  { orientation: "vertical", key: "{ArrowDown}" },
  { orientation: "vertical", key: "{PageDown}" },
  { orientation: "vertical", key: "{End}" },
] as const)(
  "with the keys off, $key inside a slide leaves a $orientation carousel where it is",
  async ({ orientation, key }) => {
    mounted({ orientation, withKeyboardEvents: false });
    await expect.poll(status).toBe("Slide 1 of 3");
    await page.getByRole("button", { name: "In slide 1" }).click();
    await userEvent.keyboard(key);
    await settled();
    expect(status()).toBe("Slide 1 of 3");
  },
);

test("getApi can move the carousel at once", async () => {
  const counts: number[] = [];
  mounted({
    getApi: (api: CarouselApi) => {
      counts.push(api.scrollSnapCount());
      api.scrollTo(2);
    },
  });
  await expect.poll(status).toBe("Slide 3 of 3");
  expect(counts).toEqual([3]);
});

test("a slide size written as a number in a string is a length in pixels", () => {
  const host = mounted({ slideSize: "200" });
  const slide = host.querySelector<HTMLElement>('[role="group"]');
  expect(slide?.getBoundingClientRect().width).toBeCloseTo(200, 0);
});

test("a carousel inside a slide starts from its own size and gap", () => {
  const host = mounted({ slideSize: "70%", slideGap: 40 }, () => (
    <Carousel aria-label="Inner" slideSize={{ xl: "50%" }} slideGap={{ xl: "md" }}>
      <Carousel.Slide>Alone</Carousel.Slide>
    </Carousel>
  ));
  const inner = host.querySelector<HTMLElement>('[aria-label="Inner"]');
  const slide = inner?.querySelector<HTMLElement>('[role="group"]');
  expect(slide?.getBoundingClientRect().width).toBeCloseTo(
    inner?.getBoundingClientRect().width ?? 0,
    0,
  );
});

test.each(["{ArrowRight}", "{End}"])(
  "with the keys off, %s on the viewport itself leaves the carousel where it is",
  async (key) => {
    const host = mounted({ withKeyboardEvents: false });
    await expect.poll(status).toBe("Slide 1 of 3");
    const viewport = host.querySelector('[role="group"]')?.parentElement?.parentElement;
    viewport?.setAttribute("tabindex", "0");
    viewport?.focus();
    await userEvent.keyboard(key);
    await settled();
    expect(status()).toBe("Slide 1 of 3");
  },
);

test("a new delay leaves a carousel that was stopped as it is", async () => {
  const [delay, setDelay] = createSignal(60_000);
  let api: CarouselApi | undefined;
  mounted({
    get autoplay() {
      return { delay: delay() };
    },
    getApi: (given) => (api = given),
  });
  const control = page.getByRole("button", { name: /automatic slide show$/ });
  await expect.element(control).toHaveAccessibleName("Stop automatic slide show");
  await control.click();
  await expect.element(control).toHaveAccessibleName("Start automatic slide show");
  setDelay(50_000);
  flush();
  expect(api?.isPlaying()).toBe(false);
});

test.each([
  { orientation: "horizontal", height: 72 },
  { orientation: "vertical", height: 120 },
] as const)(
  "no control covers another in a $orientation carousel $height px high",
  async ({ orientation, height }) => {
    const host = mounted({ autoplay: true, orientation, height });
    await expect.element(page.getByRole("status")).toHaveTextContent("Slide 1 of 3");
    const buttons = [...host.querySelectorAll<HTMLElement>("button[aria-label]")];
    expect(buttons).toHaveLength(3);
    const covered = buttons.filter((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return !button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
    expect(covered.map((button) => button.getAttribute("aria-label"))).toEqual([]);
  },
);

test.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 31])(
  "a delay of %d, which no timer can wait, leaves each slide its 4000 ms",
  async (delay) => {
    const passed: number[] = [];
    mounted({ autoplay: { delay }, onSlideChange: (index) => passed.push(index) });
    await settled();
    const region = page.getByRole("region").element();
    region.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    await settled();
    expect(passed).toEqual([]);
  },
);

test.each([
  { first: ["a"], place: "alone" },
  { first: ["a", "b"], place: "alone" },
  { first: ["a"], place: "in the panel of an added tab" },
  { first: ["a", "b"], place: "in the panel of an added tab" },
])(
  "initialSlide holds when onSettled grows the slides from $first, $place",
  async ({ first, place }) => {
    const host = document.createElement("div");
    host.style.width = "400px";
    document.body.append(host);
    const [grown, setGrown] = createSignal(false);
    const Photos = () => {
      const [items, setItems] = createSignal(first);
      onSettled(() => {
        setItems(["a", "b", "c", "d"]);
      });
      return (
        <Carousel aria-label="Photos" height={120} initialSlide={2}>
          <For each={items()}>{(item) => <Carousel.Slide>{item}</Carousel.Slide>}</For>
        </Carousel>
      );
    };
    const dispose = render(
      () => (
        <Show when={place !== "alone"} fallback={<Photos />}>
          <Tabs id="album" defaultValue="notes">
            <Tabs.List aria-label="Album">
              <Tabs.Tab value="notes">Notes</Tabs.Tab>
              <Show when={grown()}>
                <Tabs.Tab value="photos">Photos</Tabs.Tab>
              </Show>
            </Tabs.List>
            <Tabs.Panel value="notes">None yet</Tabs.Panel>
            <Show when={grown()}>
              <Tabs.Panel value="photos">
                <Photos />
              </Tabs.Panel>
            </Show>
          </Tabs>
        </Show>
      ),
      host,
    );
    leave = () => {
      dispose();
      host.remove();
    };
    if (place !== "alone") {
      setGrown(true);
      await page.getByRole("tab", { name: "Photos" }).click();
    }
    await settled();
    expect(status()).toBe("Slide 3 of 4");
  },
);

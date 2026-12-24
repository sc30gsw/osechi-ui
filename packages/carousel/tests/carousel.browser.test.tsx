import { type JSX, Portal, render } from "@solidjs/web";
import { flush, Repeat } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import type { CarouselProps } from "#/src/Carousel.tsx";
import type { CarouselApi } from "#/src/types.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

const sized = { width: "var(--carousel-slide-size)" };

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

test.each([
  { name: "a video", inside: () => <video controls tabindex={0} aria-label="Inside" /> },
  { name: "a slider", inside: () => <div role="slider" tabindex={0} aria-label="Inside" /> },
  {
    name: "a list of tabs",
    inside: () => (
      <div role="tablist">
        <button role="tab" aria-label="Inside" />
      </div>
    ),
  },
])("an arrow key pressed on $name in a slide is left to it", async ({ inside }) => {
  const host = mounted({}, inside);
  const within = host.querySelector<HTMLElement>('[aria-label="Inside"]');
  within?.focus();
  const key = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
  within?.dispatchEvent(key);
  expect(key.defaultPrevented).toBe(false);
  expect(document.activeElement).toBe(within);
});

test("an unstyled carousel gives its slide size to the page's own rule", () => {
  const host = mounted({ unstyled: true, slideSize: "50%", styles: { slide: sized } });
  const slide = host.querySelector<HTMLElement>('[role="group"]');
  expect(slide?.getBoundingClientRect().width).toBe(host.getBoundingClientRect().width / 2);
});

const status = () => document.querySelector('[role="status"]')?.textContent;

const settled = () => new Promise((resolve) => setTimeout(resolve, 600));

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

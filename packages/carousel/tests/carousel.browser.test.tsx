import { render } from "@solidjs/web";
import { flush, Repeat } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import type { CarouselProps } from "#/src/Carousel.tsx";

const { Carousel } = await import("#/dist/Carousel.jsx");

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((resolve, reject) => {
  stylesheet.addEventListener("load", resolve);
  stylesheet.addEventListener("error", reject);
  document.head.append(stylesheet);
});

let leave: (() => void) | undefined;
afterEach(() => leave?.());

function mounted(props: CarouselProps) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Carousel aria-label="Photos" height={120} {...props}>
        <Repeat count={3}>
          {(index) => (
            <Carousel.Slide>
              <button>{`In slide ${index + 1}`}</button>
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

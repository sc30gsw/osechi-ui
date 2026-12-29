import { render } from "@solidjs/web";
import { flush, Repeat } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import type { CarouselProps } from "#/src/Carousel.tsx";
import type { CarouselApi } from "#/src/types.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

let leave: (() => void) | undefined;
afterEach(() => leave?.());

async function mounted(props: CarouselProps = {}, count = 3) {
  const host = document.createElement("div");
  document.body.append(host);
  let api: CarouselApi | undefined;
  const dispose = render(
    () => (
      <Carousel aria-label="Photos" height={120} {...props} getApi={(given) => (api = given)}>
        <Repeat count={count}>{(index) => <Carousel.Slide>{index}</Carousel.Slide>}</Repeat>
      </Carousel>
    ),
    host,
  );
  flush();
  leave = () => {
    dispose();
    host.remove();
  };
  await vi.waitFor(() => expect(api).toBeDefined());
  if (api === undefined) throw new Error("the carousel gave no api.");
  return api;
}

const nextFrame = () => new Promise(requestAnimationFrame);

test("the api tells where a carousel without a loop can go and how far it is", async () => {
  const api = await mounted();
  const place = () => ({
    index: api.selectedScrollSnap(),
    next: api.canScrollNext(),
    previous: api.canScrollPrev(),
    progress: api.scrollProgress(),
  });
  expect(place()).toEqual({ index: 0, next: true, previous: false, progress: 0 });
  api.scrollNext();
  await vi.waitFor(() =>
    expect(place()).toEqual({ index: 1, next: true, previous: true, progress: 0.5 }),
  );
  api.scrollTo(2);
  await vi.waitFor(() =>
    expect(place()).toEqual({ index: 2, next: false, previous: true, progress: 1 }),
  );
  api.scrollPrev();
  expect(place().index).toBe(1);
});

test("the api of a carousel without slides goes nowhere", async () => {
  const api = await mounted({ options: { loop: true } }, 0);
  api.scrollTo(2);
  expect(api.selectedScrollSnap()).toBe(0);
  expect(api.scrollSnapCount()).toBe(0);
  expect([api.canScrollNext(), api.canScrollPrev()]).toEqual([false, false]);
});

test("select tells of each new slide and of nothing else, until its listener is taken away", async () => {
  const api = await mounted({ autoplay: { delay: 60_000, playOnInit: false } });
  const seen: number[] = [];
  const stop = api.on("select", () => seen.push(api.selectedScrollSnap()));
  api.play();
  api.stop();
  await nextFrame();
  expect(seen).toEqual([]);
  api.scrollNext();
  await vi.waitFor(() => expect(seen).toEqual([1]));
  api.scrollNext();
  await vi.waitFor(() => expect(seen).toEqual([1, 2]));
  stop();
  api.scrollTo(0);
  await nextFrame();
  expect(seen).toEqual([1, 2]);
});

test("scroll tells of the slides while they move, until its listener is taken away", async () => {
  const api = await mounted();
  const listener = vi.fn();
  const stop = api.on("scroll", listener);
  await nextFrame();
  expect(listener).not.toHaveBeenCalled();
  api.scrollNext();
  await vi.waitFor(() => expect(listener).toHaveBeenCalled());
  await vi.waitFor(() => expect(api.scrollProgress()).toBe(0.5));
  await nextFrame();
  stop();
  listener.mockClear();
  api.scrollNext();
  await vi.waitFor(() => expect(api.scrollProgress()).toBe(1));
  await nextFrame();
  expect(listener).not.toHaveBeenCalled();
});

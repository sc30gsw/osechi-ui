import { render } from "@solidjs/web";
import { createSignal, flush, Repeat } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import { booleanIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import type { CarouselApi } from "#/src/types.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { givenReducedMotion } from "#/tests/support/reduced-motion.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

const model = formalModels.carouselAutoplay;
const delay = 1000;

let leave: (() => void) | undefined;
afterEach(() => {
  leave?.();
  vi.useRealTimers();
});

function mountedCarousel(startsOn: boolean) {
  const [on, setOn] = createSignal(startsOn);
  let api: CarouselApi | undefined;
  const host = document.createElement("div");
  const outside = document.createElement("button");
  document.body.append(outside, host);
  const dispose = render(
    () => (
      <Carousel
        aria-label="Photos"
        autoplay={on() ? { delay } : false}
        height={120}
        getApi={(given) => (api = given)}
      >
        <Repeat count={3}>{(index) => <Carousel.Slide>{index}</Carousel.Slide>}</Repeat>
      </Carousel>
    ),
    host,
  );
  flush();
  const region = host.querySelector('[role="region"]');
  const button = (name: RegExp) =>
    [...host.querySelectorAll("button")].find((found) =>
      name.test(found.getAttribute("aria-label") ?? ""),
    );
  const point = (type: string) =>
    region?.dispatchEvent(new PointerEvent(type, { pointerType: "mouse" }));
  const tabTo = (element: HTMLElement | undefined) => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    element?.focus();
  };
  const actions: Record<string, () => unknown> = {
    wait: () => vi.advanceTimersByTime(delay),
    pointerEnters: () => point("pointerenter"),
    pointerLeaves: () => point("pointerleave"),
    tabIn: () => tabTo(button(/^Next/)),
    tabOut: () => tabTo(outside),
    pressNext: () => button(/^Next/)?.click(),
    pressPlayControl: () => button(/automatic slide show$/)?.click(),
    callNext: () => api?.scrollNext(),
    callPlay: () => api?.play(),
    callStop: () => api?.stop(),
    switchAutoplay: () => setOn(!on()),
  };
  const settled = async () => {
    flush();
    for (let at = 0; at < 4; at += 1) await Promise.resolve();
    flush();
  };
  return {
    settled,
    act: async (label: string) => {
      const run = actions[label];
      if (run === undefined) throw new Error(`the test takes no step ${label}.`);
      run();
      await settled();
    },
    page: () => {
      const status = host.querySelector('[role="status"]');
      return {
        status: status?.textContent,
        spoken: status?.getAttribute("aria-live"),
        control: button(/automatic slide show$/)?.getAttribute("aria-label"),
        playing: api?.isPlaying(),
      };
    },
    leave: () => {
      dispose();
      host.remove();
      outside.remove();
    },
  };
}

function pageOf({ on, playing, index }: Vars) {
  const plays = booleanIn(playing, model);
  const control = `${plays ? "Stop" : "Start"} automatic slide show`;
  return {
    status: `Slide ${Number(index) + 1} of 3`,
    spoken: plays ? "off" : "polite",
    control: booleanIn(on, model) ? control : undefined,
    playing: plays,
  };
}

test.each([
  { calm: false, on: true },
  { calm: true, on: true },
])(
  "a carousel that starts with autoplay $on and reduced motion $calm takes every step of the autoplay model's state graph",
  { tags: ["rule:restated-model-autoplay-tied"] },
  async ({ calm, on }) => {
    givenReducedMotion(calm);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const graph = await modelGraph(model);
    const start = graph.initial.find(({ vars }) => vars.calm === calm && vars.on === on);
    if (start === undefined) throw new Error("the model starts in no such setup.");
    const carousel = mountedCarousel(on);
    leave = carousel.leave;
    await carousel.settled();
    expect(carousel.page()).toEqual(pageOf(start.vars));
    await takeEveryStep(graph, start, async ({ from, to, label }) => {
      await carousel.act(label);
      const told = `${JSON.stringify(varsOf(graph, from))} ${label}`;
      expect(carousel.page(), told).toEqual(pageOf(varsOf(graph, to)));
    });
  },
);

import { render } from "@solidjs/web";
import { createSignal, flush, Repeat } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import type { CarouselApi, CarouselAutoplay } from "#/src/types.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { givenReducedMotion } from "#/tests/support/reduced-motion.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

const model = "formal/carousel/Autoplay.tla.ts";
const delay = 1000;

let leave: (() => void) | undefined;
afterEach(() => {
  leave?.();
  vi.useRealTimers();
});

type Stops = Pick<
  Extract<CarouselAutoplay, object>,
  "stopOnInteraction" | "stopOnFocusIn" | "stopOnLastSnap"
>;

function mountedCarousel(calm: boolean, stops: Stops) {
  givenReducedMotion(calm);
  const [on, setOn] = createSignal(true);
  let api: CarouselApi | undefined;
  const host = document.createElement("div");
  const outside = document.createElement("button");
  document.body.append(outside, host);
  const dispose = render(
    () => (
      <Carousel
        aria-label="Photos"
        autoplay={on() ? { delay, ...stops } : false}
        height={120}
        getApi={(given) => (api = given)}
      >
        <Repeat count={3}>
          {(index) => (
            <Carousel.Slide>
              <button>{index}</button>
            </Carousel.Slide>
          )}
        </Repeat>
      </Carousel>
    ),
    host,
  );
  flush();
  givenReducedMotion(true);
  const region = host.querySelector('[role="region"]');
  const button = (name: RegExp) =>
    [...host.querySelectorAll("button")].find((found) =>
      name.test(found.getAttribute("aria-label") ?? ""),
    );
  const mouse = (type: string) =>
    new PointerEvent(type, { pointerType: "mouse", button: 0, bubbles: /down|up/.test(type) });
  const point = (type: string) => region?.dispatchEvent(mouse(type));
  const shownSlide = () => host.querySelector('[role="group"][data-active]');
  const tabTo = (element: HTMLElement | undefined) => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    element?.focus();
  };
  const actions: Record<string, () => unknown> = {
    wait: () => vi.advanceTimersByTime(delay),
    pointerEnters: () => point("pointerenter"),
    pointerLeaves: () => point("pointerleave"),
    pressSlide: () => shownSlide()?.dispatchEvent(mouse("pointerdown")),
    releaseSlide: () => shownSlide()?.dispatchEvent(mouse("pointerup")),
    tabToControl: () => tabTo(button(/^Next/)),
    tabToSlide: () => tabTo(shownSlide()?.querySelector("button") ?? undefined),
    tabOut: () => tabTo(outside),
    pressNext: () => button(/^Next/)?.click(),
    pressPlayControl: () => button(/automatic slide show$/)?.click(),
    callPlay: () => api?.play(),
    callStop: () => api?.stop(),
    switchAutoplay: () => {
      givenReducedMotion(calm);
      setOn(!on());
      flush();
      givenReducedMotion(true);
    },
  };
  const settled = async () => {
    flush();
    for (let at = 0; at < 4; at += 1) await Promise.resolve();
    flush();
  };
  return {
    settled,
    act: async ({ action, label }: GraphEdge) => {
      const run = actions[action];
      if (run === undefined) throw new Error(`the test takes no step ${label}.`);
      run();
      await settled();
    },
    page: () => {
      const status = host.querySelector('[role="status"]');
      return {
        status: status?.textContent,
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
    control: booleanIn(on, model) ? control : undefined,
    playing: plays,
  };
}

const either = [true, false];

test.each(
  either.flatMap((calm) =>
    either.flatMap((interactionEnds) =>
      either.flatMap((focusStops) =>
        either.map((lastEnds) => ({ calm, interactionEnds, focusStops, lastEnds })),
      ),
    ),
  ),
)(
  "a carousel with reduced motion $calm, stopOnInteraction $interactionEnds, stopOnFocusIn $focusStops and stopOnLastSnap $lastEnds takes every step of the autoplay model's state graph",
  { tags: ["rule:restated-model-autoplay-tied"] },
  async ({ calm, interactionEnds, focusStops, lastEnds }) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const graph = await modelGraph(model);
    const start = graph.initial.find(
      ({ vars }) =>
        vars.on === true &&
        vars.calm === calm &&
        vars.interactionEnds === interactionEnds &&
        vars.focusStops === focusStops &&
        vars.lastEnds === lastEnds,
    );
    if (start === undefined) throw new Error("the model starts in no such setup.");
    const carousel = mountedCarousel(calm, {
      stopOnInteraction: interactionEnds,
      stopOnFocusIn: focusStops,
      stopOnLastSnap: lastEnds,
    });
    leave = carousel.leave;
    await carousel.settled();
    expect(carousel.page()).toEqual(pageOf(start.vars));
    await takeEveryStep(graph, start, async (edge) => {
      await carousel.act(edge);
      const told = `${JSON.stringify(varsOf(graph, edge.from))} ${edge.label}`;
      expect(carousel.page(), told).toEqual(pageOf(varsOf(graph, edge.to)));
    });
  },
);

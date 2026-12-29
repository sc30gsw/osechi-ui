import { render } from "@solidjs/web";
import { createSignal, flush, Repeat } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { modelGraph, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, numberIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import { givenReducedMotion } from "#/tests/support/reduced-motion.ts";
import { takeEveryStepAfterReset } from "#/tests/support/steps-after-reset.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import type { CarouselApi } from "#/src/types.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

const model = "formal/carousel/Carousel.tla.ts";
const most = 3;

let leave: (() => void) | undefined;
afterEach(() => leave?.());

beforeEach(async () => {
  await page.viewport(600, 400);
  givenReducedMotion(true);
});

const measuringTime = 5;
const measured = () => new Promise((resolve) => setTimeout(resolve, measuringTime));
const scrolledToFocus = () => new Promise((resolve) => setTimeout(resolve));
const aFrameLater = () => new Promise(requestAnimationFrame);

function scrollsOf(viewport: Element) {
  const position = () => Math.max(viewport.scrollLeft, viewport.scrollTop);
  let told = position();
  let ended = true;
  viewport.addEventListener("scroll", () => {
    told = position();
    ended = false;
  });
  viewport.addEventListener("scrollend", () => (ended = true));
  const repeatAnEndToldBeforeItsScroll = () => {
    if (!ended) viewport.dispatchEvent(new Event("scrollend"));
  };
  return {
    async rested() {
      if (position() === told && ended) return;
      while (position() !== told) await aFrameLater();
      await aFrameLater();
      repeatAnEndToldBeforeItsScroll();
    },
  };
}

const indexIn = (list: ArrayLike<Element>, inside: Element | null) =>
  Array.from(list).findIndex((element) => element.contains(inside));

function mountedCarousel(setup: Vars) {
  const [slides, setSlides] = createSignal(most);
  let announced = "none";
  let changed = false;
  let api: CarouselApi | undefined;
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Carousel
        aria-label="Photos"
        options={{ loop: booleanIn(setup.loop, model) }}
        orientation={booleanIn(setup.vertical, model) ? "vertical" : "horizontal"}
        withKeyboardEvents={booleanIn(setup.keys, model)}
        height={120}
        withIndicators
        onNextSlide={() => (announced = "next")}
        onPreviousSlide={() => (announced = "previous")}
        onSlideChange={() => (changed = true)}
        getApi={(given) => (api = given)}
      >
        <Repeat count={slides()}>
          {(index) => (
            <Carousel.Slide>
              <button>{`In slide ${index}`}</button>
            </Carousel.Slide>
          )}
        </Repeat>
      </Carousel>
    ),
    host,
  );
  flush();
  const viewport = host.querySelector('[data-slot="carousel-viewport"]');
  if (viewport === null) throw new Error("the carousel has no viewport.");
  const scrolls = scrollsOf(viewport);
  const all = (selector: string) => host.querySelectorAll<HTMLElement>(selector);
  const theApi = () => {
    if (api === undefined) throw new Error("the carousel gave no api.");
    return api;
  };
  const settled = async () => {
    for (let at = 0; at < 4; at += 1) await Promise.resolve();
    flush();
  };
  const press = (type: string) => {
    const control = host.querySelector<HTMLElement>(`button[data-type="${type}"]`);
    control?.focus();
    control?.click();
  };
  const actions: Record<string, (what: string) => void | Promise<void>> = {
    pressNext: () => press("next"),
    pressPrevious: () => press("previous"),
    pressIndicator: (at) => all(".osechi-Carousel-indicator")[Number(at)]?.click(),
    callNext: () => theApi().scrollNext(),
    callPrevious: () => theApi().scrollPrev(),
    focusSlide: async () => {
      await vi.waitFor(() =>
        expect(all('[aria-roledescription="slide"][data-active][data-in-view]')).toHaveLength(1),
      );
      all('[aria-roledescription="slide"][data-active] button')[0]?.focus();
    },
    focusIndicator: () => all('.osechi-Carousel-indicator[aria-current="true"]')[0]?.focus(),
    key: (key) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
    },
    give: (count) => {
      setSlides(Number(count));
    },
  };
  const focus = () => {
    const active = document.activeElement;
    const slide = indexIn(all('[aria-roledescription="slide"]'), active);
    const indicator = indexIn(all(".osechi-Carousel-indicator"), active);
    if (slide !== -1) return { focus: "slide", at: slide };
    if (indicator !== -1) return { focus: "indicator", at: indicator };
    return { focus: host.contains(active) ? "control" : "elsewhere", at: 0 };
  };
  const state = () => ({
    count: theApi().scrollSnapCount(),
    index: theApi().selectedScrollSnap(),
    ...focus(),
    announced,
    changed,
  });
  const page = () => ({
    status: host.querySelector('[role="status"]')?.textContent,
    current: Array.from(all(".osechi-Carousel-indicator"), (indicator) =>
      indicator.getAttribute("aria-current"),
    ),
    ends: ["previous", "next"].map((type) =>
      host.querySelector(`button[data-type="${type}"]`)?.getAttribute("aria-disabled"),
    ),
  });
  return {
    settled,
    state,
    page,
    act: async ({ action, label, parameters }: GraphEdge) => {
      announced = "none";
      changed = false;
      const run = actions[action];
      if (run === undefined) throw new Error(`the test takes no step ${label}.`);
      if (action === "give") await scrolls.rested();
      const focused = document.activeElement;
      await run(parameters.map(String).join());
      await settled();
      if (document.activeElement !== focused) await scrolledToFocus();
      if (action === "give") {
        await scrolls.rested();
        await measured();
      }
    },
    leave: () => {
      dispose();
      host.remove();
    },
  };
}

function stateOf({ loop: _loop, vertical: _vertical, keys: _keys, ...state }: Vars) {
  return state;
}

function pageOf(vars: Vars) {
  const count = numberIn(vars.count, model);
  const index = numberIn(vars.index, model);
  const goesRound = booleanIn(vars.loop, model) && count > 1;
  const slides = Array.from({ length: count }, (_, at) => at);
  return {
    status: count === 0 ? "" : `Slide ${index + 1} of ${count}`,
    current: slides.map((at) => (at === index ? "true" : null)),
    ends: [index > 0 || goesRound, index < count - 1 || goesRound].map((moves) =>
      String(count === 0 || !moves),
    ),
  };
}

const everyPairOfSettings = [
  { loop: false, vertical: false, keys: false },
  { loop: false, vertical: true, keys: true },
  { loop: true, vertical: false, keys: true },
  { loop: true, vertical: true, keys: false },
];

test.each(everyPairOfSettings)(
  "a carousel with loop $loop, vertical $vertical and keys $keys takes every step of the model's state graph",
  { tags: ["rule:restated-model-carousel-tied"] },
  async ({ loop, vertical, keys }) => {
    const graph = await modelGraph(model);
    const start = graph.initial.find(
      ({ vars }) => vars.loop === loop && vars.vertical === vertical && vars.keys === keys,
    );
    if (start === undefined) throw new Error("the model starts in no such setup.");
    const carousel = mountedCarousel(start.vars);
    leave = carousel.leave;
    await carousel.settled();
    await takeEveryStepAfterReset(graph, start, {
      resets: ["announced", "changed"],
      take: async (edge) => {
        await carousel.act(edge);
        const vars = varsOf(graph, edge.to);
        const told = `${JSON.stringify(varsOf(graph, edge.from))} ${edge.label}`;
        expect(carousel.state(), told).toEqual(stateOf(vars));
        expect(carousel.page(), told).toEqual(pageOf(vars));
      },
    });
  },
);

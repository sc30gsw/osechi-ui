import { render } from "@solidjs/web";
import { createSignal, flush, Repeat } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import type { CarouselApi, CarouselAutoplay } from "#/src/types.ts";
import type { CarouselProps } from "#/src/Carousel.tsx";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { givenReducedMotion } from "#/tests/support/reduced-motion.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");

await builtStylesheetLoaded();

const events = [
  "autoplay:play",
  "autoplay:stop",
  "autoplay:select",
  "autoplay:timerset",
  "autoplay:timerstopped",
] as const;

let leave: (() => void) | undefined;
afterEach(() => {
  leave?.();
  vi.useRealTimers();
});

const settled = async () => {
  flush();
  for (let at = 0; at < 4; at += 1) await Promise.resolve();
  flush();
};

async function mounted(autoplay: CarouselAutoplay, given: CarouselProps & { count?: number } = {}) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  givenReducedMotion(false);
  const { count = 3, ...props } = given;
  const [settings, setSettings] = createSignal<{ autoplay: CarouselAutoplay }>({ autoplay });
  let api: CarouselApi | undefined;
  const heard: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Carousel
        aria-label="Photos"
        height={120}
        {...props}
        autoplay={settings().autoplay}
        getApi={(from) => {
          api = from;
          for (const event of events) from.on(event, () => heard.push(event));
        }}
      >
        <Repeat count={count}>{(index) => <Carousel.Slide>{index}</Carousel.Slide>}</Repeat>
      </Carousel>
    ),
    host,
  );
  leave = () => {
    dispose();
    host.remove();
  };
  await settled();
  givenReducedMotion(true);
  if (api === undefined) throw new Error("the carousel gave no api.");
  const region = host.querySelector('[role="region"]');
  return {
    api,
    host,
    heard: () => heard.splice(0),
    after: async (milliseconds: number) => {
      vi.advanceTimersByTime(milliseconds);
      await settled();
    },
    set: async (next: CarouselAutoplay) => {
      setSettings({ autoplay: next });
      await settled();
    },
    point: async (type: string) => {
      region?.dispatchEvent(new PointerEvent(type, { pointerType: "mouse" }));
      await settled();
    },
    press: async (selector: string) => {
      host.querySelector<HTMLElement>(selector)?.click();
      await settled();
    },
    shown: () => host.querySelector('[role="status"]')?.textContent,
    spoken: () => host.querySelector('[role="status"]')?.getAttribute("aria-live"),
  };
}

test("a function gives each slide a delay of its own", async () => {
  const carousel = await mounted({ delay: (index) => (index === 0 ? 1000 : 3000) });
  await carousel.after(1000);
  expect(carousel.shown()).toBe("Slide 2 of 3");
  await carousel.after(2999);
  expect(carousel.shown()).toBe("Slide 2 of 3");
  await carousel.after(1);
  expect(carousel.shown()).toBe("Slide 3 of 3");
});

test("a new delay gives the slide that shows its whole time", async () => {
  const carousel = await mounted({ delay: 8000 });
  await carousel.after(3000);
  await carousel.set({ delay: 1000 });
  await carousel.after(999);
  expect(carousel.shown()).toBe("Slide 1 of 3");
  await carousel.after(1);
  expect(carousel.shown()).toBe("Slide 2 of 3");
});

test("with playOnInit false the slides stand still until play starts them", async () => {
  const carousel = await mounted({ delay: 1000, playOnInit: false });
  await carousel.after(5000);
  expect(carousel.shown()).toBe("Slide 1 of 3");
  carousel.api.play();
  await settled();
  await carousel.after(1000);
  expect(carousel.shown()).toBe("Slide 2 of 3");
});

test("reset gives the slide its whole delay again, and starts nothing that stands still", async () => {
  const carousel = await mounted({ delay: 1000 });
  await carousel.after(600);
  carousel.api.reset();
  await settled();
  expect(carousel.api.timeUntilNext()).toBe(1000);
  await carousel.after(999);
  expect(carousel.shown()).toBe("Slide 1 of 3");
  await carousel.after(1);
  expect(carousel.shown()).toBe("Slide 2 of 3");
  carousel.api.stop();
  carousel.api.reset();
  expect(carousel.api.isPlaying()).toBe(false);
});

test("timeUntilNext counts down, holds under the mouse and is null when nothing is timed", async () => {
  const carousel = await mounted({ delay: 1000 });
  await carousel.after(400);
  expect(carousel.api.timeUntilNext()).toBe(600);
  await carousel.point("pointerenter");
  expect(carousel.api.timeUntilNext()).toBeNull();
  await carousel.after(5000);
  await carousel.point("pointerleave");
  expect(carousel.api.timeUntilNext()).toBe(600);
  await carousel.after(600);
  expect(carousel.shown()).toBe("Slide 2 of 3");
  expect(carousel.api.timeUntilNext()).toBe(1000);
  carousel.api.stop();
  await settled();
  expect(carousel.api.timeUntilNext()).toBeNull();
});

test("the events tell what starts, moves, holds and stops the slides", async () => {
  const carousel = await mounted({ delay: 1000 });
  carousel.heard();
  await carousel.after(1000);
  expect(carousel.heard()).toEqual(["autoplay:select", "autoplay:timerset"]);
  await carousel.point("pointerenter");
  expect(carousel.heard()).toEqual(["autoplay:timerstopped"]);
  await carousel.point("pointerleave");
  expect(carousel.heard()).toEqual(["autoplay:timerset"]);
  carousel.api.reset();
  await settled();
  expect(carousel.heard()).toEqual(["autoplay:timerset"]);
  carousel.api.stop();
  await settled();
  expect(carousel.heard()).toEqual(["autoplay:stop", "autoplay:timerstopped"]);
  carousel.api.play();
  await settled();
  expect(carousel.heard()).toEqual(["autoplay:play", "autoplay:timerset"]);
});

test("a listener that is taken away hears nothing more", async () => {
  const carousel = await mounted({ delay: 1000 });
  const listener = vi.fn();
  carousel.api.on("autoplay:select", listener)();
  await carousel.after(1000);
  expect(carousel.shown()).toBe("Slide 2 of 3");
  expect(listener).not.toHaveBeenCalled();
});

test("a slide that a press shows is spoken while the slides go on, and the next one is not", async () => {
  const carousel = await mounted({ delay: 1000 });
  expect(carousel.spoken()).toBe("off");
  await carousel.press('[aria-label="Next slide"]');
  expect(carousel.shown()).toBe("Slide 2 of 3");
  expect(carousel.spoken()).toBe("polite");
  expect(carousel.api.isPlaying()).toBe(true);
  await carousel.after(1000);
  expect(carousel.shown()).toBe("Slide 3 of 3");
  expect(carousel.spoken()).toBe("off");
});

test("with watchDrag false a press on a slide leaves the slides moving", async () => {
  const carousel = await mounted({ delay: 1000 }, { options: { watchDrag: false } });
  const slide = carousel.host.querySelector('[role="group"]');
  slide?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
  await settled();
  expect(carousel.api.isPlaying()).toBe(true);
});

test("a single slide has no control that moves it", async () => {
  const carousel = await mounted({ delay: 1000 }, { count: 1 });
  expect(carousel.host.querySelector('[aria-label$="automatic slide show"]')).toBeNull();
});

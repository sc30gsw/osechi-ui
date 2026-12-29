import { type JSX, render } from "@solidjs/web";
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

const pointer = (type: string, pointerId = 1) =>
  new PointerEvent(type, { bubbles: true, button: 0, pointerId });

const focusFromTheKeyboard = (element: HTMLElement | null) => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
  element?.focus();
};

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

const nextFrame = () => new Promise(requestAnimationFrame);

const mostFrames = 600;

async function onceDrawnWithTheClockHeld(check: () => void | Promise<void>) {
  for (let frame = 0; frame < mostFrames; frame += 1) {
    try {
      return await check();
    } catch {
      await nextFrame();
    }
  }
  return check();
}

type Given = CarouselProps & {
  count?: number;
  inside?: () => JSX.Element;
  whenGiven?: (api: CarouselApi) => void;
};

async function mounted(autoplay: CarouselAutoplay, given: Given = {}) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  givenReducedMotion(false);
  const { count = 3, inside = () => null, whenGiven, ...props } = given;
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
          whenGiven?.(from);
          for (const event of events) from.on(event, () => heard.push(event));
        }}
      >
        <Repeat count={count}>
          {(index) => (
            <Carousel.Slide>
              <button>{index}</button>
              <input aria-label={`Name ${index}`} />
              {inside()}
            </Carousel.Slide>
          )}
        </Repeat>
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
    slide: (index: number) => {
      const slide = host.querySelectorAll<HTMLElement>('[role="group"]')[index];
      if (slide === undefined) throw new Error(`it has no slide ${index}.`);
      return slide;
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
  expect(carousel.api.timeUntilNext()).toBe(1000);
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

test("the api that a carousel hands over already runs, and starts nothing after that", async () => {
  const given: (number | null)[] = [];
  const carousel = await mounted(
    { delay: 4000 },
    { whenGiven: (api) => given.push(api.timeUntilNext()) },
  );
  expect(given).toEqual([4000]);
  expect(carousel.heard()).toEqual([]);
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
  carousel.slide(0).dispatchEvent(pointer("pointerdown"));
  await settled();
  expect(carousel.api.isPlaying()).toBe(true);
});

test("a single slide has no control that moves it", async () => {
  const carousel = await mounted({ delay: 1000 }, { count: 1 });
  expect(carousel.host.querySelector('[aria-label$="automatic slide show"]')).toBeNull();
});

test("a slide that the browser scrolls into view leaves the slides moving", async () => {
  const carousel = await mounted(
    { delay: mostFrames * 1000, stopOnFocusIn: false },
    { slideSize: "60%", options: { align: "start" } },
  );
  carousel.slide(1).scrollIntoView({ inline: "start" });
  await onceDrawnWithTheClockHeld(async () => {
    await carousel.after(200);
    expect(carousel.shown()).toBe("Slide 2 of 3");
  });
  expect(carousel.api.isPlaying()).toBe(true);
});

test("with stopOnInteraction false the slides move again when the focused element goes away", async () => {
  const carousel = await mounted({ delay: 1000, stopOnInteraction: false });
  const button = carousel.slide(0).querySelector("button");
  focusFromTheKeyboard(button);
  expect(carousel.api.isPlaying()).toBe(false);
  carousel.slide(0).addEventListener("focusout", (event) => event.stopImmediatePropagation(), true);
  button?.remove();
  await onceDrawnWithTheClockHeld(() => expect(carousel.api.isPlaying()).toBe(true));
});

test("with stopOnInteraction false a press that focuses a field holds the slides until focus leaves it", async () => {
  const carousel = await mounted({ delay: 1000, stopOnInteraction: false });
  const field = carousel.slide(0).querySelector("input");
  field?.dispatchEvent(pointer("pointerdown"));
  field?.focus();
  field?.dispatchEvent(pointer("pointerup"));
  expect(carousel.api.isPlaying()).toBe(false);
  field?.blur();
  await onceDrawnWithTheClockHeld(() => expect(carousel.api.isPlaying()).toBe(true));
});

test("with stopOnInteraction false the slides move again after a release that a slide keeps to itself", async () => {
  const carousel = await mounted({ delay: 1000, stopOnInteraction: false });
  carousel.slide(0).addEventListener("pointerup", (event) => event.stopPropagation());
  carousel.slide(0).dispatchEvent(pointer("pointerdown"));
  carousel.slide(0).dispatchEvent(pointer("pointerup"));
  expect(carousel.api.isPlaying()).toBe(true);
});

test("with stopOnInteraction false the release of a second finger leaves the slides held", async () => {
  const carousel = await mounted({ delay: 1000, stopOnInteraction: false });
  carousel.slide(0).dispatchEvent(pointer("pointerdown", 1));
  document.dispatchEvent(pointer("pointerup", 2));
  expect(carousel.api.isPlaying()).toBe(false);
  document.dispatchEvent(pointer("pointerup", 1));
  expect(carousel.api.isPlaying()).toBe(true);
});

test("with stopOnInteraction false the slides stay held until the last of two fingers leaves them", async () => {
  const carousel = await mounted({ delay: 1000, stopOnInteraction: false });
  carousel.slide(0).dispatchEvent(pointer("pointerdown", 1));
  carousel.slide(0).dispatchEvent(pointer("pointerdown", 2));
  document.dispatchEvent(pointer("pointerup", 2));
  expect(carousel.api.isPlaying()).toBe(false);
  document.dispatchEvent(pointer("pointerup", 1));
  expect(carousel.api.isPlaying()).toBe(true);
});

test("a carousel that is gone from the page times nothing more", async () => {
  const carousel = await mounted({ delay: 1000 });
  carousel.api.scrollNext();
  leave?.();
  leave = undefined;
  await settled();
  expect(carousel.api.timeUntilNext()).toBeNull();
});

test("a single slide has no next slide to wait for", async () => {
  const carousel = await mounted({ delay: 1000 }, { count: 1 });
  await carousel.after(1500);
  expect(carousel.api.timeUntilNext()).toBeNull();
});

test("without autoplay the slides stand still", async () => {
  const carousel = await mounted(false);
  expect(carousel.api.isPlaying()).toBe(false);
  await carousel.after(9000);
  expect(carousel.shown()).toBe("Slide 1 of 3");
});

test("autoplay that is turned on later with playOnInit false waits for play", async () => {
  const carousel = await mounted(false);
  givenReducedMotion(false);
  await carousel.set({ playOnInit: false });
  expect(carousel.api.isPlaying()).toBe(false);
  await carousel.set(false);
  await carousel.set(true);
  expect(carousel.api.isPlaying()).toBe(true);
});

test.each([1, 2 ** 31 - 1])("a delay of %d milliseconds is kept", async (delay) => {
  const carousel = await mounted({ delay });
  expect(carousel.api.timeUntilNext()).toBe(delay);
});

test("a delay longer than any timer leaves each slide its 4000 ms", async () => {
  const carousel = await mounted({ delay: 2 ** 31 });
  expect(carousel.api.timeUntilNext()).toBe(4000);
});

test("unless told otherwise a press of a slide stops the slides for good", async () => {
  const carousel = await mounted({ delay: 1000 });
  carousel.slide(0).dispatchEvent(pointer("pointerdown"));
  expect(carousel.api.isPlaying()).toBe(false);
  document.dispatchEvent(pointer("pointerup"));
  expect(carousel.api.isPlaying()).toBe(false);
});

test("a press of the second mouse button leaves the slides moving", async () => {
  const carousel = await mounted({ delay: 1000 });
  carousel
    .slide(0)
    .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 2, pointerId: 1 }));
  expect(carousel.api.isPlaying()).toBe(true);
});

test("a press and its release start no slides that stood still", async () => {
  const carousel = await mounted({ delay: 1000, playOnInit: false, stopOnInteraction: false });
  carousel.slide(0).dispatchEvent(pointer("pointerdown"));
  document.dispatchEvent(pointer("pointerup"));
  expect(carousel.api.isPlaying()).toBe(false);
});

test("with stopOnInteraction false the slides move again after a press that the browser takes over", async () => {
  const carousel = await mounted({ delay: 1000, stopOnInteraction: false });
  carousel.slide(0).addEventListener("pointercancel", (event) => event.stopPropagation());
  carousel.slide(0).dispatchEvent(pointer("pointerdown"));
  expect(carousel.api.isPlaying()).toBe(false);
  carousel.slide(0).dispatchEvent(pointer("pointercancel"));
  expect(carousel.api.isPlaying()).toBe(true);
});

test("slides that wait under the mouse are timed by neither reset nor stop", async () => {
  const carousel = await mounted({ delay: 1000 });
  await carousel.point("pointerenter");
  carousel.heard();
  carousel.api.reset();
  await settled();
  expect(carousel.api.timeUntilNext()).toBeNull();
  expect(carousel.heard()).toEqual([]);
  carousel.api.stop();
  await settled();
  expect(carousel.heard()).toEqual(["autoplay:stop"]);
});

async function jumping(given: Given, transform = "none") {
  const carousel = await mounted({ delay: 1000, jump: true }, { count: 6, ...given });
  carousel.host.style.margin = "2rem";
  carousel.host.style.transform = transform;
  await nextFrame();
  await nextFrame();
  const place = () => {
    const box = carousel.host.querySelector("[data-active][role=group]")?.getBoundingClientRect();
    return {
      shown: carousel.shown(),
      left: Math.round(box?.left ?? 0),
      top: Math.round(box?.top ?? 0),
    };
  };
  const rests = [];
  for (let page = 0; page < carousel.api.scrollSnapCount(); page += 1) {
    carousel.api.scrollTo(page);
    await settled();
    await nextFrame();
    rests.push(place());
  }
  carousel.api.scrollTo(0);
  await settled();
  await nextFrame();
  givenReducedMotion(false);
  return { ...carousel, place, rests };
}

test.for<[string, CarouselProps]>([
  ["one at a time", {}],
  ["round a loop", { options: { loop: true }, slideSize: "50%" }],
  ["down a vertical carousel", { orientation: "vertical" }],
  [
    "down to the end of a vertical carousel",
    { orientation: "vertical", slideSize: "60%", options: { align: "end" } },
  ],
  ["from right to left", { dir: "rtl", slideSize: "60%", options: { align: "start" } }],
  ["from right to left in twos", { dir: "rtl", slideGap: 20, options: { slidesToScroll: 2 } }],
  ["to the start", { slideSize: "60%", slideGap: 20, options: { align: "start" } }],
  ["to the end", { slideSize: "60%", slideGap: 20, options: { align: "end" } }],
  ["past several slides that rest at one end", { slideSize: 40 }],
  ["by as many as fit", { slideSize: 40, options: { slidesToScroll: "auto" } }],
  ["between slides that rest anywhere", { options: { dragFree: true } }],
  [
    "to the start between slides that rest anywhere",
    { slideSize: "60%", slideGap: 20, options: { dragFree: true, align: "start" } },
  ],
])("with jump the slides are at once where a scroll would bring them, %s", async ([, props]) => {
  const carousel = await jumping(props);
  expect(carousel.rests.length).toBeGreaterThan(1);
  for (const rest of [...carousel.rests.slice(1), carousel.rests[0]]) {
    await carousel.after(1000);
    expect(carousel.place()).toEqual(rest);
    await nextFrame();
    await nextFrame();
    expect(carousel.place()).toEqual(rest);
  }
});

test("with jump the first move of the slides is at once too", async () => {
  const carousel = await mounted({ delay: 1000, jump: true });
  await nextFrame();
  await nextFrame();
  givenReducedMotion(false);
  await carousel.after(1000);
  expect(carousel.shown()).toBe("Slide 2 of 3");
  const viewport = carousel.host.querySelector<HTMLElement>(".osechi-Carousel-viewport");
  expect(viewport?.scrollLeft).toBe(viewport?.clientWidth);
  expect(viewport?.style.scrollSnapType).toContain("mandatory");
});

test("with jump the slides of a carousel inside a slide are not taken for its own", async () => {
  const carousel = await jumping({
    inside: () => (
      <Carousel aria-label="Inner" slideSize="50%">
        <Carousel.Slide>One</Carousel.Slide>
        <Carousel.Slide>Two</Carousel.Slide>
      </Carousel>
    ),
    options: { dragFree: true },
    count: 3,
  });
  await carousel.after(1000);
  const viewport = carousel.host.querySelector<HTMLElement>(".osechi-Carousel-viewport");
  expect(viewport?.scrollLeft).toBe(viewport?.clientWidth);
});

test("with jump slides inside a placed element are at once in place", async () => {
  const carousel = await jumping({ count: 3, options: { dragFree: true, align: "start" } });
  const group = document.createElement("div");
  group.style.cssText =
    "display: flex; position: relative; flex: 0 0 100%; min-width: 0; margin-inline-start: 50px";
  carousel.slide(0).before(group);
  group.append(carousel.slide(0), carousel.slide(1), carousel.slide(2));
  await nextFrame();
  await nextFrame();
  await carousel.after(1000);
  const viewport = carousel.host.querySelector<HTMLElement>(".osechi-Carousel-viewport");
  expect(viewport?.scrollLeft).toBe((viewport?.clientWidth ?? 0) + 50);
});

test.for([0, 1, 2, 3])(
  "a press %i frames after a jump shows the slide after it",
  async (frames) => {
    const carousel = await jumping({});
    await carousel.after(1000);
    for (let frame = 0; frame < frames; frame += 1) await nextFrame();
    await carousel.press('[aria-label="Next slide"]');
    await onceDrawnWithTheClockHeld(() => expect(carousel.place()).toEqual(carousel.rests[2]));
  },
);

test("with jump the next control still scrolls to its slide", async () => {
  const carousel = await jumping({});
  await carousel.press('[aria-label="Next slide"]');
  expect(carousel.place()).not.toEqual(carousel.rests[1]);
  await onceDrawnWithTheClockHeld(() => expect(carousel.place()).toEqual(carousel.rests[1]));
});

test("with jump a hidden slide is passed over at once", async () => {
  const carousel = await jumping({ count: 4 });
  carousel.slide(1).style.display = "none";
  carousel.slide(3).style.display = "none";
  await nextFrame();
  await nextFrame();
  for (const [place, shown] of [
    [2, "Slide 2 of 2"],
    [0, "Slide 1 of 2"],
  ] as const) {
    await carousel.after(1000);
    expect(carousel.shown()).toBe(shown);
    expect(carousel.slide(place).getBoundingClientRect().left).toBeCloseTo(
      carousel.rests[0]?.left ?? 0,
      0,
    );
  }
});

test("with jump slides inside an element without a box are at once in place", async () => {
  const carousel = await jumping({ count: 3 });
  const group = document.createElement("div");
  group.style.display = "contents";
  carousel.slide(0).before(group);
  group.append(carousel.slide(0), carousel.slide(1), carousel.slide(2));
  await nextFrame();
  await nextFrame();
  await carousel.after(1000);
  expect(carousel.place()).toEqual(carousel.rests[1]);
});

test("with jump the slides are at once in place in a carousel shown at half its size", async () => {
  const carousel = await jumping({ options: { dragFree: true } }, "scale(0.5)");
  for (const rest of carousel.rests.slice(1)) {
    await carousel.after(1000);
    expect(carousel.place()).toEqual(rest);
  }
});

test("a jump due while the slides still scroll leaves them scrolling", async () => {
  const carousel = await jumping({});
  const viewport = carousel.host.querySelector(".osechi-Carousel-viewport");
  await carousel.press('[aria-label="Next slide"]');
  const before = viewport?.scrollLeft;
  await carousel.after(1000);
  expect(carousel.shown()).toBe("Slide 3 of 6");
  expect(viewport?.scrollLeft).toBe(before);
  await onceDrawnWithTheClockHeld(() => expect(carousel.place()).toEqual(carousel.rests[2]));
});

async function withoutScrollEnd(run: () => Promise<void>) {
  const owners = [Element.prototype, HTMLElement.prototype].flatMap((prototype) => {
    const known = Object.getOwnPropertyDescriptor(prototype, "onscrollend");
    return known === undefined ? [] : [{ prototype, known }];
  });
  for (const { prototype } of owners) Reflect.deleteProperty(prototype, "onscrollend");
  try {
    expect("onscrollend" in document.body).toBe(false);
    await run();
  } finally {
    for (const { prototype, known } of owners) {
      Object.defineProperty(prototype, "onscrollend", known);
    }
  }
}

test("without the scrollend event a press after a jump still shows the slide after it", () =>
  withoutScrollEnd(async () => {
    const carousel = await jumping({});
    await carousel.after(1000);
    expect(Math.abs(carousel.place().left - (carousel.rests[1]?.left ?? 0))).toBeLessThan(3);
    await nextFrame();
    await carousel.press('[aria-label="Next slide"]');
    await carousel.after(200);
    await nextFrame();
    expect(carousel.shown()).toBe("Slide 3 of 6");
    await onceDrawnWithTheClockHeld(() => expect(carousel.place()).toEqual(carousel.rests[2]));
  }));

test.for<[string, CarouselProps]>([
  ["in the center", { slideSize: "60%" }],
  ["at the start", { slideSize: "60%", options: { align: "start" } }],
  ["at the end", { slideSize: "60%", options: { align: "end" } }],
  ["from right to left", { dir: "rtl", slideSize: "60%" }],
  ["down a vertical carousel", { orientation: "vertical", slideSize: "60%" }],
])(
  "without the scrollend event a jump to either end of the slides leaves them ready for a press, %s",
  ([, props]) =>
    withoutScrollEnd(async () => {
      const carousel = await jumping({ count: 3, ...props });
      const viewport = carousel.host.querySelector<HTMLElement>(".osechi-Carousel-viewport");
      carousel.api.scrollTo(1);
      await settled();
      await carousel.after(200);
      await nextFrame();
      await carousel.after(800);
      expect(carousel.shown()).toBe("Slide 3 of 3");
      await onceDrawnWithTheClockHeld(() =>
        expect(viewport?.style.scrollSnapType).toContain("mandatory"),
      );
      expect(carousel.place()).toEqual(carousel.rests[2]);
      await carousel.after(1000);
      expect(carousel.shown()).toBe("Slide 1 of 3");
      await nextFrame();
      await carousel.press('[aria-label="Next slide"]');
      await carousel.after(200);
      await nextFrame();
      expect(carousel.shown()).toBe("Slide 2 of 3");
      await onceDrawnWithTheClockHeld(() => expect(carousel.place()).toEqual(carousel.rests[1]));
    }),
);

test.for([
  ["horizontal", "left"],
  ["vertical", "top"],
] as const)(
  "without the scrollend event each jump in a %s carousel, also back to the first slide, is at once near its slide",
  ([orientation, side]) =>
    withoutScrollEnd(async () => {
      const carousel = await jumping({ orientation, count: 3 });
      for (const rest of [...carousel.rests.slice(1), carousel.rests[0]]) {
        await carousel.after(1000);
        expect(carousel.shown()).toBe(rest?.shown);
        expect(Math.abs(carousel.place()[side] - (rest?.[side] ?? 0))).toBeLessThan(3);
        await onceDrawnWithTheClockHeld(() => expect(carousel.place()).toEqual(rest));
        await carousel.after(200);
        await nextFrame();
      }
    }),
);

test("without the scrollend event slides that all fit in the carousel stay where they are", () =>
  withoutScrollEnd(async () => {
    const carousel = await jumping({ slideSize: 40, count: 3 });
    const viewport = carousel.host.querySelector<HTMLElement>(".osechi-Carousel-viewport");
    for (const rest of carousel.rests.slice(1)) {
      await carousel.after(1000);
      await onceDrawnWithTheClockHeld(() =>
        expect(viewport?.style.scrollSnapType).toContain("mandatory"),
      );
      expect(carousel.place()).toEqual(rest);
    }
  }));

import * as fc from "fast-check";
import { onTestFinished } from "vite-plus/test";
import { resizeSettleMs } from "#/src/internal-scroll.ts";
import { flush } from "#/tests/support/browser-harness.ts";
import { nextTask, reported, stylesheetArrives } from "#/tests/support/dom.ts";
import { replaced } from "#/tests/support/replace.ts";

export type ScrollStub = {
  to: (y: number) => Promise<void>;
  toAtOnce: (y: number) => void;
  resize: () => void;
  restore: () => void;
};

const scrollGrid = 25;

const settleArmedBy = { at: Number.NEGATIVE_INFINITY };
const engineSettle = {
  arming: undefined as ReturnType<typeof setTimeout> | undefined,
  settling: undefined as ReturnType<typeof setTimeout> | undefined,
  done: true,
};
const settleTimerHoldMs = 50;

window.addEventListener("resize", (event) => {
  if (!event.isTrusted) return;
  settleArmedBy.at = performance.now();
  engineSettle.done = false;
  clearTimeout(engineSettle.arming);
  clearTimeout(engineSettle.settling);
  engineSettle.arming = setTimeout(() => {
    settleArmedBy.at = performance.now();
    engineSettle.arming = undefined;
    engineSettle.settling = setTimeout(() => {
      engineSettle.done = true;
      engineSettle.settling = undefined;
    }, resizeSettleMs);
  }, 0);
});

export function holdSettleTimersPastTheClock(): void {
  const schedule = globalThis.setTimeout.bind(globalThis);
  globalThis.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) => {
    const held = delay === resizeSettleMs ? delay + settleTimerHoldMs : delay;
    return schedule(handler, held, ...args);
  }) as typeof setTimeout;
  onTestFinished(() => {
    globalThis.setTimeout = schedule;
  });
}

function engineResizeSettlesIn(): number {
  return settleArmedBy.at + resizeSettleMs - performance.now();
}

async function engineResizeSettled(): Promise<void> {
  do {
    const wait = Math.max(engineResizeSettlesIn() + 1, 0);
    await new Promise((resolve) => setTimeout(resolve, wait));
  } while (!engineSettle.done || engineResizeSettlesIn() > 0);
}

export async function engineResizedBy(cause: () => Promise<void>): Promise<void> {
  let resized = false;
  window.addEventListener(
    "resize",
    () => {
      resized = true;
    },
    { once: true },
  );
  await cause();
  await reported(() => resized, "the resize event of the viewport change");
}

export const testViewport = { width: 414, height: 896 };

export function onScrollGrid(steps: number): fc.Arbitrary<number> {
  return fc.integer({ min: 0, max: steps }).map((step) => step * scrollGrid);
}

export function stubbedScroll(start: number): ScrollStub {
  const restores = [replaced(window, "scrollY", start)];
  const restore = () => {
    for (const undo of restores.splice(0).reverse()) undo();
  };
  onTestFinished(restore);
  const toAtOnce = (y: number) => {
    restores.push(replaced(window, "scrollY", y));
    window.dispatchEvent(new Event("scroll"));
  };
  return {
    to: async (y) => {
      await engineResizeSettled();
      toAtOnce(y);
    },
    toAtOnce,
    resize: () => {
      window.dispatchEvent(new Event("resize"));
    },
    restore,
  };
}

export async function applied(): Promise<void> {
  await nextTask();
  flush();
}

export function tallPage(): HTMLDivElement {
  const spacer = document.createElement("div");
  spacer.style.width = "4000px";
  spacer.style.height = "6000px";
  document.body.append(spacer);
  return spacer;
}

function scrollEventsSeen(): { count: () => number; stop: () => void } {
  const seen = { events: 0 };
  const count = () => {
    seen.events += 1;
  };
  window.addEventListener("scroll", count);
  return { count: () => seen.events, stop: () => window.removeEventListener("scroll", count) };
}

export async function scrolledDownATallPage(y: number): Promise<HTMLDivElement> {
  const spacer = tallPage();
  const seen = scrollEventsSeen();
  try {
    window.scrollTo({ top: y, behavior: "instant" });
    await reported(() => seen.count() > 0, `the scroll event of the window's scroll to ${y}`);
  } finally {
    seen.stop();
  }
  return spacer;
}

const shortenedByTheLateStylesheet = "shortened-by-the-late-stylesheet";

export async function theEngineScrollsAsAStylesheetShortens(spacer: HTMLElement): Promise<void> {
  const seen = scrollEventsSeen();
  try {
    spacer.classList.add(shortenedByTheLateStylesheet);
    stylesheetArrives(`.${shortenedByTheLateStylesheet} { height: 0 !important; }`);
    await reported(
      () => seen.count() > 0,
      "a scroll event for the window's position that the stylesheet's layout clamped",
    );
  } finally {
    seen.stop();
  }
}

import { afterEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { createScrollFold, resizeSettleMs } from "#/src/internal-scroll.ts";
import type { ScrollMove } from "#/src/internal-scroll-decisions.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";
import {
  applied,
  engineResizedBy,
  holdSettleTimersPastTheClock,
  scrolledDownATallPage,
  stubbedScroll,
  testViewport,
  theEngineScrollsAsAStylesheetShortens,
} from "#/tests/support/scroll.ts";

afterEach(() => {
  vi.useRealTimers();
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
});

function moves() {
  return mount(() =>
    createScrollFold<ScrollMove[]>(
      () => [],
      (seen, move) => [...seen, move],
      { loadingValue: [] },
    ),
  );
}

test("the fold starts from the position it goes live at, steps on each scroll of the window, and takes a scroll with no vertical move for no move", async () => {
  const scroll = stubbedScroll(10);
  const seen = moves();

  for (const y of [40, 40, 20]) {
    await scroll.to(y);
    await applied();
  }
  expect(seen()).toEqual([
    { from: 10, to: 40 },
    { from: 40, to: 20 },
  ]);
});

test("scrolls are ignored from a resize until it settles, one just before that is still ignored, and the position is then read again, so the next move starts there", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const scroll = stubbedScroll(0);
  const seen = moves();

  scroll.resize();
  vi.advanceTimersByTime(resizeSettleMs - 1);
  scroll.toAtOnce(600);
  vi.advanceTimersByTime(1);
  scroll.toAtOnce(620);
  vi.useRealTimers();
  await applied();
  expect(seen()).toEqual([{ from: 600, to: 620 }]);
});

test("a second resize before the first settles starts the wait again", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const scroll = stubbedScroll(0);
  const seen = moves();

  scroll.resize();
  vi.advanceTimersByTime(resizeSettleMs - 1);
  scroll.resize();
  vi.advanceTimersByTime(resizeSettleMs - 1);
  scroll.toAtOnce(600);
  vi.advanceTimersByTime(1);
  scroll.toAtOnce(620);
  vi.useRealTimers();
  await applied();
  expect(seen()).toEqual([{ from: 600, to: 620 }]);
});

test("a scroll the drive sends just after the engine resized the page reaches the fold, because the drive waits out the resize's settle", async () => {
  const scroll = stubbedScroll(0);
  const seen = moves();

  await engineResizedBy(() => page.viewport(500, 400));
  onTestFinished(() =>
    engineResizedBy(() => page.viewport(testViewport.width, testViewport.height)),
  );
  await scroll.to(40);
  await applied();
  expect(seen()).toEqual([{ from: 0, to: 40 }]);
});

test("a scroll the drive sends after the engine resized the page still reaches the fold when the settle timer runs after the clock", async () => {
  holdSettleTimersPastTheClock();
  const scroll = stubbedScroll(0);
  const seen = moves();

  await engineResizedBy(() => page.viewport(500, 400));
  onTestFinished(() =>
    engineResizedBy(() => page.viewport(testViewport.width, testViewport.height)),
  );
  await scroll.to(40);
  await applied();
  expect(seen()).toEqual([{ from: 0, to: 40 }]);
});

test("disposing the owner before a resize settles clears the timer", async () => {
  const scroll = stubbedScroll(0);
  moves();

  scroll.resize();
  unmount();
  await scroll.to(10);
  await applied();
});

test(
  "on the real window, once the scroll that put the page at 3000 has reported, a stylesheet that shortens the page clamps the window's position, the engine fires scroll for that move, and the fold steps to where the position went",
  { tags: ["rule:position-createwindowscroll"] },
  async () => {
    const spacer = await scrolledDownATallPage(3000);
    const seen = moves();

    await theEngineScrollsAsAStylesheetShortens(spacer);
    await expect.poll(seen, engineWait).toEqual([{ from: 3000, to: 0 }]);
    expect(window.scrollY).toBe(0);
  },
);

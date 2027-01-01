import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { atRest, framesDrawn } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { refusesDiagnostics, tourPage } from "#/tests/tour-pages.tsx";

const { Tour } = library;

refusesDiagnostics();

test("a tooltip that leaves keeps its step and its place until it is gone", async () => {
  const exited = vi.fn<() => void>();
  using page = tourPage({ tour: { transitionProps: { duration: 150, onExited: exited } } });
  page.start();
  await expect.poll(() => page.part("tooltip")).not.toBeNull();
  page.press("Next");
  await framesDrawn();
  const tooltip = page.partOf("tooltip");
  const { left, top } = tooltip.style;
  page.stop();
  expect(page.partOf("title").textContent).toBe("Title 2");
  expect(page.part("overlay")).not.toBeNull();
  await framesDrawn();
  expect([tooltip.style.left, tooltip.style.top]).toEqual([left, top]);
  await expect.poll(() => page.part("tooltip")).toBeNull();
  await expect.poll(() => page.part("overlay")).toBeNull();
  expect(exited).toHaveBeenCalledTimes(1);
  expect(page.get("tour").matches(":popover-open")).toBe(false);
});

async function framesAskedFor(): Promise<number> {
  const spy = vi.spyOn(window, "requestAnimationFrame");
  const own = 5;
  await framesDrawn(own);
  const { length } = spy.mock.calls;
  spy.mockRestore();
  return length - own;
}

test("a tour follows its target in each frame while a step shows, and asks for no frame once it is over", async () => {
  using page = tourPage();
  page.start();
  await framesDrawn();
  expect(await framesAskedFor()).toBeGreaterThan(0);
  page.stop();
  await expect.poll(() => page.part("tooltip")).toBeNull();
  expect(await framesAskedFor()).toBe(0);
});

test("a tour that ends before it is drawn calls onExited, leaves the top layer and asks for no frame", async () => {
  const entered = vi.fn<() => void>();
  const exited = vi.fn<() => void>();
  using page = tourPage({
    tour: { transitionProps: { duration: 100, onEnter: entered, onExited: exited } },
  });
  page.start();
  page.stop();
  await framesDrawn();
  expect(entered).not.toHaveBeenCalled();
  expect(exited).toHaveBeenCalledTimes(1);
  expect(page.get("tour").matches(":popover-open")).toBe(false);
  expect(await framesAskedFor()).toBe(0);
});

test("a tour that is on from the start calls onExited once, after it has left", async () => {
  const exited = vi.fn<() => void>();
  const [active, setActive] = createSignal(true);
  using _page = shown(() => (
    <Tour active={active()} transitionProps={{ duration: 100, onExited: exited }}>
      <Tour.Step title="On" />
    </Tour>
  ));
  await framesDrawn();
  setActive(false);
  flush();
  await framesDrawn();
  expect(exited).not.toHaveBeenCalled();
  expect(document.querySelector(".osechi-Tour-title")?.textContent).toBe("On");
  await expect.poll(() => document.querySelector(".osechi-Tour-tooltip")).toBeNull();
  expect(exited).toHaveBeenCalledTimes(1);
});

test("a value of transitionProps given as undefined stays at its default", async () => {
  using page = tourPage({
    tour: { transitionProps: { transition: undefined, duration: undefined } },
  });
  page.start();
  await expect.poll(() => page.part("tooltip")?.style.transitionDuration).toBe("200ms");
  expect(page.partOf("tooltip").style.transitionProperty).toContain("transform");
  expect(page.partOf("overlay").style.transitionDuration).toBe("200ms");
});

test("the overlay leaves for as long as the tooltip, by exitDuration", async () => {
  const entered = vi.fn<() => void>();
  using page = tourPage({
    tour: { transitionProps: { duration: 20, exitDuration: 400, onEntered: entered } },
  });
  page.start();
  await expect.poll(() => entered.mock.calls).toHaveLength(1);
  await atRest();
  page.stop();
  await expect.poll(() => page.part("tooltip")?.style.transitionDuration).toContain("400ms");
  expect(page.partOf("overlay").style.transitionDuration).toBe("400ms");
});

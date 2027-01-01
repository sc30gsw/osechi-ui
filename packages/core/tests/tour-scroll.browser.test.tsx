import { createSignal, flush, For } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { framesDrawn } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { places, refusesDiagnostics, tourPage } from "#/tests/tour-pages.tsx";

const { Tour } = library;

refusesDiagnostics();

function scrolls() {
  const spy = vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(() => undefined);
  return { spy, [Symbol.dispose]: () => spy.mockRestore() };
}

test("a prop that changes while a step is open neither takes the focus nor scrolls again", async () => {
  using scrolled = scrolls();
  using page = tourPage({
    tour: { withOverlayInteraction: true },
    targets: [{ left: 0, top: 3000 }],
    beside: () => <input data-testid="field" />,
  });
  page.start();
  await framesDrawn();
  page.get("field").focus();
  page.setTour({ closeOnOverlayClick: true });
  await framesDrawn();
  expect(document.activeElement).toBe(page.get("field"));
  expect(scrolled.spy).toHaveBeenCalledTimes(1);
});

test("a target is scrolled to only when it is not all in view, a scrolling part around it included", async () => {
  using scrolled = scrolls();
  using page = tourPage({
    steps: [
      { target: "#target-1" },
      { target: "#target-2" },
      { target: "#clipped" },
      { target: "#empty" },
    ],
    targets: [places[0], { left: 40, top: 3000 }],
    beside: () => (
      <div style={{ height: "50px", overflow: "hidden", "margin-top": "20px" }}>
        <div style={{ height: "45px" }} />
        <div id="clipped" style={{ height: "20px" }}>
          Clipped
        </div>
        <span id="empty" />
      </div>
    ),
  });
  page.start();
  await framesDrawn();
  expect(scrolled.spy, "in view").toHaveBeenCalledTimes(0);
  page.press("Next");
  await framesDrawn();
  expect(scrolled.spy, "below the window").toHaveBeenCalledTimes(1);
  expect(scrolled.spy).toHaveBeenLastCalledWith({ behavior: "smooth", block: "center" });
  page.press("Next");
  await framesDrawn();
  expect(scrolled.spy, "clipped by the part around it").toHaveBeenCalledTimes(2);
  page.press("Next");
  await framesDrawn();
  expect(scrolled.spy, "of no size").toHaveBeenCalledTimes(3);
});

test("scrollToHandler gets every target, and withScrollIntoView={false} scrolls to none", async () => {
  using scrolled = scrolls();
  const scrollToHandler = vi.fn<(element: HTMLElement) => void>();
  using page = tourPage({
    tour: { scrollToHandler },
    targets: [places[0], { left: 0, top: 3000 }],
  });
  page.start();
  page.press("Next");
  await framesDrawn();
  expect(scrollToHandler.mock.calls.map(([element]) => element.id)).toEqual([
    "target-1",
    "target-2",
  ]);
  page.press("Back");
  page.setTour({ scrollToHandler: undefined, withScrollIntoView: false });
  page.press("Next");
  await framesDrawn();
  expect(scrolled.spy).not.toHaveBeenCalled();
});

test("a step about the same target as the one before brings it into view again", async () => {
  using scrolled = scrolls();
  const scrollToHandler = vi.fn<(element: HTMLElement) => void>();
  using page = tourPage({
    steps: [{ target: "#target-1" }, { target: "#target-1" }],
    targets: [{ left: 0, top: 3000 }],
  });
  page.start();
  await framesDrawn();
  expect(scrolled.spy).toHaveBeenCalledTimes(1);
  page.press("Next");
  await framesDrawn();
  expect(scrolled.spy).toHaveBeenCalledTimes(2);
  page.setTour({ scrollToHandler });
  page.press("Back");
  await framesDrawn();
  expect(scrollToHandler).toHaveBeenCalledTimes(1);
});

const slidingProperties = (element: HTMLElement) =>
  element
    .getAnimations()
    .filter((each) => each instanceof CSSTransition)
    .map((each) => each.transitionProperty)
    .filter((property) => property === "left" || property === "top");

test("the tooltip slides between two steps, and jumps at the start and to a target it scrolls to", async () => {
  using _scrolled = scrolls();
  using page = tourPage({
    tour: { stepTransitionDuration: 400 },
    targets: [places[0], { left: 60, top: 260 }, { left: 40, top: 3000 }],
  });
  page.start();
  await framesDrawn();
  const tooltip = page.partOf("tooltip");
  expect(slidingProperties(tooltip)).toEqual([]);
  page.press("Next");
  await expect.poll(() => slidingProperties(tooltip)).toContain("top");
  for (const animation of tooltip.getAnimations()) animation.finish();
  await expect.poll(() => tooltip.style.transitionProperty).not.toContain("top");
  page.press("Next");
  await framesDrawn();
  expect(slidingProperties(tooltip)).toEqual([]);
});

test("a step that keeps showing at another index is not scrolled to again", async () => {
  const scrollToHandler = vi.fn<(element: HTMLElement) => void>();
  const [given, setGiven] = createSignal({ titles: ["Open"], step: 0 });
  using _page = shown(() => (
    <Tour active scrollToHandler={scrollToHandler} step={given().step}>
      <For each={given().titles}>{(title) => <Tour.Step target="body" title={title} />}</For>
    </Tour>
  ));
  await framesDrawn();
  setGiven({ titles: ["New", "Open"], step: 1 });
  flush();
  await framesDrawn();
  expect(document.querySelector(".osechi-Tour-title")?.textContent).toBe("Open");
  expect(document.querySelector(".osechi-Tour-stepCounter")?.textContent).toBe("2 of 2");
  expect(scrollToHandler).toHaveBeenCalledTimes(1);
});

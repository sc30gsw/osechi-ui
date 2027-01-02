import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { framesDrawn } from "#/tests/moments.ts";
import {
  boxOf,
  middleOf,
  places,
  refusesDiagnostics,
  threeSteps,
  tourPage,
} from "#/tests/tour-pages.tsx";

refusesDiagnostics();

const topAt = (x: number, y: number) => document.elementFromPoint(x, y);

test("the overlay takes the presses on the target, and with withOverlayInteraction only those around the hole", async () => {
  using page = tourPage();
  page.start();
  await framesDrawn();
  const { left, top, width, height } = boxOf(page.target(1));
  const middle = [left + width / 2, top + height / 2] as const;
  const overlay = page.partOf("overlay");
  expect(overlay.contains(topAt(...middle))).toBe(true);
  page.setTour({ withOverlayInteraction: true });
  await framesDrawn();
  expect(topAt(...middle)).toBe(page.target(1));
  expect(overlay.contains(topAt(left - 10, top - 10)), "beside the hole").toBe(true);
  expect(overlay.contains(topAt(left - 7.5, top - 7.5)), "the round corner of the hole").toBe(true);
  expect(overlay.contains(topAt(left - 4, top - 4)), "the padding of the hole").toBe(false);
  expect(overlay.contains(topAt(...middleOf(page.target(2)))), "another target").toBe(true);
});

const spotlight = (part: (name: string) => HTMLElement) => {
  const hole = part("spotlight");
  return ["x", "y", "width", "height", "rx"].map((name) => Number(hole.getAttribute(name)));
};

test("the hole is the target and its padding, the step's before the tour's, and never of a size below nothing", async () => {
  using page = tourPage({
    steps: [threeSteps[0], { ...threeSteps[1], spotlightPadding: 2, spotlightRadius: 6 }],
  });
  page.start();
  await framesDrawn();
  expect(spotlight(page.partOf)).toEqual([32, 52, 116, 56, 4]);
  page.setTour({ spotlightPadding: 0, spotlightRadius: 40 });
  expect(spotlight(page.partOf)).toEqual([40, 60, 100, 40, 20]);
  page.setTour({ spotlightPadding: -30 });
  expect(spotlight(page.partOf)).toEqual([70, 90, 40, 0, 0]);
  page.press("Next");
  await framesDrawn();
  expect(spotlight(page.partOf)).toEqual([198, 58, 104, 44, 6]);
});

test("the tooltip lies 12 pixels from the target, on the side with room, and 8 pixels inside the window", async () => {
  using page = tourPage({ steps: [{ target: "#target-1", title: "Placed" }] });
  page.start();
  await framesDrawn();
  const tooltip = page.partOf("tooltip");
  const gap = () => boxOf(tooltip).top - boxOf(page.target(1)).bottom;
  expect(gap()).toBeCloseTo(12, 0);
  expect(boxOf(tooltip).left).toBe(8);
  page.setTargets([{ left: 150, top: window.innerHeight - 60 }]);
  await framesDrawn();
  expect(boxOf(page.target(1)).top - boxOf(tooltip).bottom).toBeCloseTo(12, 0);
  page.setSteps([{ target: "#target-1", title: "Placed", position: "center" }]);
  page.setTargets([{ left: 100, top: 300, width: 200, height: 100 }]);
  await framesDrawn();
  const [across, down] = middleOf(tooltip);
  expect(down).toBeCloseTo(350, 0);
  expect(across).toBeCloseTo(Math.max(8 + boxOf(tooltip).width / 2, 200), 0);
});

test("left and right change sides in a right-to-left tour", async () => {
  const steps = [{ target: "#target-1", title: "Placed", position: "right" as const }];
  const targets = [{ left: 180, top: 200, width: 50 }];
  const tour = { maxWidth: 120, attributes: {} };
  const gapsIn = async (dir: "ltr" | "rtl") => {
    using page = tourPage({ steps, targets, tour, dir });
    page.start();
    await framesDrawn();
    return boxOf(page.partOf("tooltip")).left - boxOf(page.target(1)).left;
  };
  expect(await gapsIn("ltr")).toBeGreaterThan(0);
  expect(await gapsIn("rtl")).toBeLessThan(0);
});

test("a step with no target is in the middle of the window, and moves to a target that comes late", async () => {
  using page = tourPage({ steps: [{ target: "#target-1", title: "Late" }], targets: [] });
  page.start();
  await framesDrawn();
  const tooltip = page.partOf("tooltip");
  const { clientWidth, clientHeight } = document.documentElement;
  expect(middleOf(tooltip)[0]).toBeCloseTo(clientWidth / 2, 0);
  expect(middleOf(tooltip)[1]).toBeCloseTo(clientHeight / 2, 0);
  expect(tooltip.dataset.centered).toBe("");
  expect(page.part("spotlight")).toBeNull();
  page.setTargets([places[0]]);
  await expect.poll(() => tooltip.dataset.centered).toBeUndefined();
  await framesDrawn();
  expect(boxOf(tooltip).top - boxOf(page.target(1)).bottom).toBeCloseTo(12, 0);
  expect(page.part("spotlight")).not.toBeNull();
  page.setTargets([]);
  await expect.poll(() => tooltip.dataset.centered).toBe("");
  expect(page.part("spotlight")).toBeNull();
});

test("a selector the browser cannot read finds no target", async () => {
  using page = tourPage({ steps: [{ target: "#", title: "Nowhere" }] });
  page.start();
  await framesDrawn();
  expect(page.partOf("tooltip").dataset.centered).toBe("");
});

test("the tooltip takes maxWidth, also one that changes while it is open, and less in a window without room", async () => {
  using page = tourPage({ tour: { maxWidth: 200 } });
  page.start();
  await framesDrawn();
  const tooltip = page.partOf("tooltip");
  expect(boxOf(tooltip).width).toBe(200);
  page.setTour({ maxWidth: 260 });
  expect(boxOf(tooltip).width).toBe(260);
  page.setTour({ maxWidth: 5000 });
  expect(boxOf(tooltip).width).toBe(document.documentElement.clientWidth - 16);
});

test("a target that shrinks under a press moves neither the tooltip nor the hole, also when it stops the release", async () => {
  const style = document.createElement("style");
  style.textContent =
    "#target-1 { transition: transform 60ms } #target-1:active { transform: translateY(20px) scale(0.5) }";
  document.head.append(style);
  using page = tourPage({ tour: { withOverlayInteraction: true } });
  page.start();
  await framesDrawn();
  const target = page.target(1);
  target.addEventListener("pointerup", (event) => event.stopPropagation());
  const seen = new Set<string>();
  const note = () => {
    const { left, top } = boxOf(page.partOf("tooltip"));
    seen.add(`${left},${top},${spotlight(page.partOf).join(",")}`);
  };
  note();
  const lowest: number[] = [];
  let isDone = false;
  const pressed = userEvent.click(target, { delay: 200 }).then(() => (isDone = true));
  while (!isDone) {
    await new Promise(requestAnimationFrame);
    lowest.push(boxOf(target).height);
    note();
  }
  await pressed;
  expect(Math.min(...lowest), "the target shrinks").toBeLessThan(30);
  expect([...seen]).toHaveLength(1);
  page.setTargets([{ left: 90, top: 100 }]);
  await framesDrawn();
  expect(spotlight(page.partOf).slice(0, 2), "it follows again").toEqual([82, 92]);
  style.remove();
});

test("a line lies around the hole with its corners, follows it to the next step and takes no press", async () => {
  using page = tourPage({ tour: { spotlightPadding: 5, spotlightRadius: 6 } });
  page.start();
  await framesDrawn();
  const line = () => page.partOf("overlay").querySelector(':scope > rect[fill="none"]');
  const numbersOf = (element: Element | null) =>
    ["x", "y", "width", "height", "rx"].map((name) => Number(element?.getAttribute(name)));
  const isAroundTheHole = (left: number) => {
    expect(numbersOf(page.partOf("spotlight"))).toEqual([left, 55, 110, 50, 6]);
    expect(numbersOf(line())).toEqual([left - 0.5, 54.5, 111, 51, 6.5]);
  };
  isAroundTheHole(35);
  expect(document.elementFromPoint(34.5, 80)).not.toBe(line());
  expect(document.elementFromPoint(34.5, 80)?.closest("svg")).toBe(page.part("overlay"));
  page.press("Next");
  await framesDrawn();
  isAroundTheHole(195);
  page.setTour({ spotlightRadius: 0 });
  expect(numbersOf(line())[4]).toBe(0);
  page.setSteps([{ title: "No target" }, { title: "No target" }]);
  await expect.poll(line).toBeNull();
});

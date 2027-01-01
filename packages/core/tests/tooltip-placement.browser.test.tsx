import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import type { TooltipProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { boxOf, pointerRestsAway, tooltipPage } from "#/tests/tooltip-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  await pointerRestsAway();
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

test("the arrow points at the target from the side the tooltip is on", async () => {
  using page = tooltipPage({ withArrow: true, arrowSize: 10, position: "bottom", opened: true });
  await page.opens();
  await atRest();
  const target = boxOf(page.get("target"));
  const tooltip = boxOf(page.get("tooltip"));
  const arrow = page.get("tooltip").querySelector('[role="presentation"]');
  if (arrow === null) throw new Error("the tooltip has no arrow.");
  expect(tooltip.top - target.bottom).toBeCloseTo(10, 0);
  expect(boxOf(arrow).left + boxOf(arrow).width / 2).toBeCloseTo(target.left + 50, 0);
});

test("it flips to the side with room and tells onPositionChange", async () => {
  const told: string[] = [];
  using page = tooltipPage(
    { opened: true, onPositionChange: (position) => void told.push(position) },
    { left: 150, top: 0 },
  );
  await page.opens();
  await expect.poll(() => told).toEqual(["bottom"]);
  expect(page.get("tooltip").dataset.position).toBe("bottom");
});

test.for<[name: string, shift: NonNullable<TooltipProps["middlewares"]>["shift"], left: number]>([
  ["nothing given", undefined, 8],
  ["true", true, 8],
  ["another setting", { crossAxis: true }, 8],
  ["a padding", { padding: 20 }, 20],
])(
  "a tooltip slides back from the edge of the window as far as shift says, with %s",
  async ([, shift, left]) => {
    using page = tooltipPage(
      { opened: true, label: "Saves the page and all it holds", middlewares: { shift } },
      { left: 0, top: 200 },
    );
    await page.opens();
    await atRest();
    expect(boxOf(page.get("tooltip")).left).toBeCloseTo(left, 0);
  },
);

test.for([false, { mainAxis: false }] as const)(
  "a tooltip with shift %o stays at the middle of its target, over the edge of the window",
  async (shift) => {
    using page = tooltipPage(
      { opened: true, label: "Saves the page and all it holds", middlewares: { shift } },
      { left: 0, top: 200 },
    );
    await page.opens();
    await atRest();
    const { left, width } = boxOf(page.get("tooltip"));
    expect(left).toBeLessThan(0);
    expect(left + width / 2).toBeCloseTo(50, 0);
  },
);

test("a shown tooltip flips as the page scrolls its side out of room, and flips back once there is room again", async () => {
  using page = tooltipPage({ opened: true }, { left: 150, top: 1500 });
  page.host.style.height = "4000px";
  onTestFinished(() => window.scrollTo(0, 0));
  const side = () => page.get("tooltip").dataset.position;
  window.scrollTo(0, 1400);
  await page.opens();
  await atRest();
  expect(side()).toBe("top");
  window.scrollTo(0, 1495);
  await expect.poll(side).toBe("bottom");
  window.scrollTo(0, 1400);
  await expect.poll(side).toBe("top");
});

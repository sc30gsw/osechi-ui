import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { framesDrawn } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import {
  boxOf,
  focusIsOn,
  middleOf,
  places,
  refusesDiagnostics,
  threeSteps,
  tourPage,
} from "#/tests/tour-pages.tsx";

const { Tour } = library;

refusesDiagnostics();

test("in beacon mode each step has a beacon at its target, which opens it and takes the focus back", async () => {
  const log = logged();
  using page = tourPage({
    log,
    keepsActive: true,
    tour: { mode: "beacon" },
    steps: [threeSteps[0], { ...threeSteps[1], withBeacon: false }, { target: "#target-3" }],
  });
  page.start();
  await expect.poll(() => page.beacons()).toHaveLength(2);
  expect(page.part("tooltip")).toBeNull();
  expect(page.part("overlay")).toBeNull();
  expect(page.beacons().map((beacon) => beacon.getAttribute("aria-label"))).toEqual([
    "Start tour: Title 1",
    "Start tour",
  ]);
  await framesDrawn();
  const [across, down] = middleOf(page.beacons()[0]);
  const corner = boxOf(page.target(1));
  expect(Math.abs(across - corner.right)).toBeLessThan(14);
  expect(Math.abs(down - corner.top)).toBeLessThan(14);
  await userEvent.keyboard("{Escape}");
  expect(log.said).toEqual([]);
  await userEvent.click(page.beacons()[1]);
  expect(page.beacons()).toHaveLength(0);
  expect(page.partOf("stepCounter").textContent).toBe("3 of 3");
  expect(log.said).toEqual(["change2", "open2"]);
  await focusIsOn(() => page.part("tooltip"));
  await userEvent.keyboard("{ArrowLeft}");
  expect(page.partOf("stepCounter").textContent).toBe("3 of 3");
  await userEvent.keyboard("{Escape}");
  await focusIsOn(() => page.beacons()[1]);
  expect(log.said.slice(2)).toEqual(["close2", "ended"]);
});

test("a tour has no beacon for a target that is not there until it comes", async () => {
  using page = tourPage({ tour: { mode: "beacon" }, targets: [places[0]] });
  page.start();
  await expect.poll(() => page.beacons()).toHaveLength(1);
  page.setTargets(places);
  await expect.poll(() => page.beacons()).toHaveLength(3);
});

test("a step that comes leaves the focus on the beacon of another", async () => {
  const [more, setMore] = createSignal(false);
  using _page = shown(() => (
    <Tour active mode="beacon">
      <Tour.Step target="body" title="First" />
      <Show when={more()}>
        <Tour.Step target="body" title="More" />
      </Show>
    </Tour>
  ));
  const beacons = () => [...document.querySelectorAll<HTMLElement>(".osechi-Tour-beacon")];
  await expect.poll(beacons).toHaveLength(1);
  const [first] = beacons();
  first.focus();
  setMore(true);
  flush();
  await expect.poll(beacons).toHaveLength(2);
  expect(document.activeElement).toBe(first);
});

test("a step opened from its beacon starts with the focus and lets Tab leave it", async () => {
  using page = tourPage({ tour: { mode: "beacon" } });
  page.start();
  await expect.poll(() => page.beacons()).toHaveLength(3);
  await userEvent.click(page.beacons()[0]);
  await focusIsOn(() => page.part("tooltip"));
  await userEvent.tab({ shift: true });
  expect(page.partOf("tooltip").contains(document.activeElement)).toBe(false);
});

test("in beacon mode the title of a step is made once, and is the one its tooltip shows", async () => {
  const made: HTMLElement[] = [];
  using _page = shown(() => (
    <Tour active mode="beacon" transitionProps={{ duration: 0 }}>
      <Tour.Step target="body" title={<b ref={(element) => void made.push(element)}>Bold</b>} />
    </Tour>
  ));
  const beacon = () => document.querySelector<HTMLElement>(".osechi-Tour-beacon");
  await expect.poll(beacon).not.toBeNull();
  beacon()?.click();
  flush();
  expect(made).toHaveLength(1);
  expect(document.querySelector(".osechi-Tour-title")?.contains(made[0])).toBe(true);
});

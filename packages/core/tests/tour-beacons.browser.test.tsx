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

test.each([
  ["with the default duration", undefined],
  ["with no duration", { duration: 0 }],
])(
  "%s the title of a beacon's step is made once, and is the one its tooltip shows",
  async (_name, transitionProps) => {
    const made: HTMLElement[] = [];
    const [active, setActive] = createSignal(true);
    using _page = shown(() => (
      <Tour active={active()} mode="beacon" transitionProps={transitionProps}>
        <Tour.Step target="body" title={<b ref={(element) => void made.push(element)}>Bold</b>} />
      </Tour>
    ));
    const beacon = () => document.querySelector<HTMLElement>(".osechi-Tour-beacon");
    await expect.poll(beacon).not.toBeNull();
    beacon()?.click();
    flush();
    const title = () => document.querySelector(".osechi-Tour-title");
    await expect.poll(title).not.toBeNull();
    await framesDrawn();
    expect(title()?.contains(made[0])).toBe(true);
    setActive(false);
    flush();
    await expect.poll(title).toBeNull();
    expect(made).toHaveLength(1);
  },
);

test("a beacon leaves with the Show around its step", async () => {
  const [user, setUser] = createSignal<{ readonly name: string } | undefined>({ name: "Ada" });
  using _page = shown(() => (
    <Tour active mode="beacon">
      <Show when={user()}>
        {(shownUser) => (
          <Tour.Step
            target={shownUser().name === "" ? undefined : "body"}
            title={`For ${shownUser().name}`}
          />
        )}
      </Show>
      <Tour.Step target="body" title="For all" />
    </Tour>
  ));
  const names = () =>
    [...document.querySelectorAll(".osechi-Tour-beacon")].map(({ ariaLabel }) => ariaLabel);
  await expect.poll(names).toEqual(["Start tour: For Ada", "Start tour: For all"]);
  setUser(undefined);
  flush();
  await expect.poll(names).toEqual(["Start tour: For all"]);
});

test("the focus goes back to the beacon that was pressed when a step came before it while it was open", async () => {
  using page = tourPage({ tour: { mode: "beacon" }, keepsActive: true });
  page.start();
  await expect.poll(() => page.beacons()).toHaveLength(3);
  await userEvent.click(page.beacons()[1]);
  await focusIsOn(() => page.part("tooltip"));
  page.setSteps([{ target: "#target-3", title: "New" }, ...threeSteps]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.beacons()).toHaveLength(4);
  await expect.poll(() => document.activeElement?.ariaLabel).toBe("Start tour: Title 2");
});

test("a target that comes back after the beacons did does not take the focus", async () => {
  using page = tourPage({ tour: { mode: "beacon" }, keepsActive: true });
  page.start();
  await expect.poll(() => page.beacons()).toHaveLength(3);
  await userEvent.click(page.beacons()[2]);
  await focusIsOn(() => page.part("tooltip"));
  page.setTargets(places.slice(0, 2));
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.beacons()).toHaveLength(2);
  page.get("opener").focus();
  page.setTargets(places);
  await expect.poll(() => page.beacons()).toHaveLength(3);
  await framesDrawn();
  expect(document.activeElement).toBe(page.get("opener"));
});

function listOfSteps(overflow: "auto" | "clip" = "auto") {
  const page = shown(() => (
    <>
      <button data-testid="before" type="button">
        Before
      </button>
      <div
        data-testid="list"
        style={{ position: "relative", height: "100px", width: "200px", overflow }}
      >
        <div data-testid="row" style={{ height: "40px" }}>
          Row
        </div>
        <div style={{ height: "400px" }} />
      </div>
      <Tour active mode="beacon">
        <Tour.Step target="[data-testid=row]" title="Row" />
      </Tour>
    </>
  ));
  const beacon = () => {
    const found = document.querySelector<HTMLElement>(".osechi-Tour-beacon");
    if (found === null) throw new Error("the row has no beacon.");
    return found;
  };
  return {
    beacon,
    get: page.get,
    visibility: () => getComputedStyle(beacon()).visibility,
    scrollTo: (top: number) => page.get("list").scrollTo({ top, behavior: "instant" }),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test("a beacon is hidden while its target is scrolled all the way out of a list, and takes no press and no focus", async () => {
  using page = listOfSteps();
  await framesDrawn();
  page.scrollTo(39);
  await framesDrawn();
  expect(page.visibility()).toBe("visible");
  page.scrollTo(40);
  await expect.poll(page.visibility).toBe("hidden");
  const [across, down] = middleOf(page.beacon());
  expect(page.beacon().contains(document.elementFromPoint(across, down))).toBe(false);
  page.beacon().focus();
  expect(document.activeElement).not.toBe(page.beacon());
  page.scrollTo(0);
  await expect.poll(page.visibility).toBe("visible");
  await framesDrawn();
  expect(document.activeElement).not.toBe(page.beacon());
});

test("a beacon is hidden with a target that is all outside an ancestor that only clips", async () => {
  using page = listOfSteps("clip");
  await framesDrawn();
  expect(page.visibility()).toBe("visible");
  Object.assign(page.get("row").style, { position: "relative", top: "100px" });
  await expect.poll(page.visibility).toBe("hidden");
});

test("a hidden beacon that had the focus takes it back with its target, unless it went elsewhere", async () => {
  using page = listOfSteps();
  await framesDrawn();
  page.beacon().focus();
  page.scrollTo(200);
  await expect.poll(page.visibility).toBe("hidden");
  await expect.poll(() => document.activeElement).toBe(document.body);
  page.scrollTo(0);
  await focusIsOn(page.beacon);
  page.scrollTo(200);
  await expect.poll(page.visibility).toBe("hidden");
  page.get("before").focus();
  page.scrollTo(0);
  await expect.poll(page.visibility).toBe("visible");
  await framesDrawn();
  expect(document.activeElement).toBe(page.get("before"));
});

test("a beacon stays with a target that is outside the window alone or that its list does not clip", async () => {
  using page = listOfSteps();
  await framesDrawn();
  const row = page.get("row");
  page.get("list").style.position = "static";
  Object.assign(row.style, { position: "absolute", top: "300px", left: "0px" });
  await framesDrawn();
  expect(page.visibility()).toBe("visible");
  row.style.top = `${window.innerHeight + 500}px`;
  await framesDrawn();
  expect(page.visibility()).toBe("visible");
});

import { createSignal, flush, For, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { atRest, framesDrawn } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import { places, threeSteps, tourPage } from "#/tests/tour-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createTour, Tour } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  window.scrollTo(0, 0);
  expect(gate.finishDescribed()).toEqual([]);
});

const boxOf = (element: Element) => element.getBoundingClientRect();

const focusIsOn = (element: () => Element | null | undefined) =>
  expect.poll(() => document.activeElement === element()).toBe(true);

test("the tour shows one step at a time beside its target, and Next, Back, Skip and Close move through it", () => {
  const log = logged();
  using page = tourPage({ log });
  expect(page.part("tooltip")).toBeNull();
  page.start();
  expect(page.partOf("title").textContent).toBe("Title 1");
  expect(page.partOf("body").textContent).toBe("Body 1");
  expect(page.partOf("stepCounter").textContent).toBe("1 of 3");
  expect(page.buttonOf("Back")).toBeUndefined();
  page.press("Next");
  expect(page.partOf("title").textContent).toBe("Title 2");
  page.press("Back");
  page.press("Next");
  page.press("Next");
  expect(page.buttonOf("Next")).toBeUndefined();
  page.press("Close");
  expect(page.isActive()).toBe(false);
  expect(log.said.join(" ")).toBe(
    [
      "open0",
      "change1 close0 open1",
      "change0 close1 open0",
      "change1 close0 open1",
      "change2 close1 open2",
      "close2 ended change0",
    ].join(" "),
  );
  page.start();
  expect(page.partOf("title").textContent).toBe("Title 1");
  page.press("Skip");
  expect(page.isActive()).toBe(false);
});

test("the callbacks of a step run after those of the tour", () => {
  const log = logged();
  using page = tourPage({
    log,
    steps: threeSteps.map((step, index) => ({
      ...step,
      onStepOpen: log.say(`own open${index}`),
      onStepClose: log.say(`own close${index}`),
    })),
  });
  page.start();
  page.press("Next");
  expect(log.said).toEqual([
    "open0",
    "own open0",
    "change1",
    "close0",
    "own close0",
    "open1",
    "own open1",
  ]);
});

test("a tour whose app keeps it active after onClose reports the step closed once and stays", () => {
  const log = logged();
  using page = tourPage({ log, keepsActive: true });
  page.start();
  page.press("Skip");
  page.press("Skip");
  expect(log.said).toEqual(["open0", "close0", "ended", "ended"]);
  expect(page.part("tooltip")).not.toBeNull();
  page.press("Next");
  expect(log.said.slice(4)).toEqual(["change1", "open1"]);
});

test("a given step is the app's: the tour asks for another and keeps its own", () => {
  const log = logged();
  using page = tourPage({ log, tour: { step: 1 } });
  page.start();
  page.press("Next");
  expect(page.partOf("title").textContent).toBe("Title 2");
  expect(log.said).toEqual(["open1", "change2"]);
  page.setTour({ step: 2 });
  expect(page.partOf("title").textContent).toBe("Title 3");
  page.stop();
  page.start();
  expect(page.partOf("title").textContent).toBe("Title 3");
});

test("a step that is not one of the steps shows nothing, and the overlay with it", () => {
  using page = tourPage({ tour: { step: 7 } });
  page.start();
  expect(page.part("tooltip")).toBeNull();
  expect(page.part("overlay")).toBeNull();
});

test("Tour.Step is read through Show, For and a component of the app", () => {
  const Later = () => <Tour.Step title="From a component" />;
  using page = shown(() => (
    <Tour active defaultStep={2} transitionProps={{ duration: 0 }}>
      <Show when={true}>
        <Tour.Step title="From Show" />
      </Show>
      <For each={["From For"]}>{(title) => <Tour.Step title={title} />}</For>
      <Later />
    </Tour>
  ));
  expect(document.querySelector(".osechi-Tour-title")?.textContent).toBe("From a component");
  expect(document.querySelector(".osechi-Tour-stepCounter")?.textContent).toBe("3 of 3");
  expect(page.host.textContent).toBe("");
});

test.each([
  ["ltr", "ArrowRight", "ArrowLeft"],
  ["rtl", "ArrowLeft", "ArrowRight"],
] as const)("in %s %s goes on and %s goes back", async (dir, onward, backward) => {
  const log = logged();
  using page = tourPage({ log, dir });
  page.start();
  await focusIsOn(() => page.part("tooltip"));
  await userEvent.keyboard(`{${onward}}`);
  expect(page.partOf("title").textContent).toBe("Title 2");
  await userEvent.keyboard(`{${backward}}{${backward}}`);
  expect(page.partOf("title").textContent).toBe("Title 1");
  await userEvent.keyboard(`{${onward}}{${onward}}{${onward}}`);
  expect(page.isActive()).toBe(false);
  expect(log.said.filter((said) => said.startsWith("change"))).toEqual([
    "change1",
    "change0",
    "change1",
    "change2",
    "change0",
  ]);
});

test("an arrow key pressed in the target, in a field or with withKeyboardNavigation={false} moves nothing", async () => {
  using page = tourPage({
    tour: { withOverlayInteraction: true },
    beside: () => <input data-testid="field" />,
  });
  page.start();
  await framesDrawn();
  await focusIsOn(() => page.part("tooltip"));
  page.target(1).focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(page.partOf("title").textContent).toBe("Title 1");
  page.get("field").focus();
  expect(document.activeElement).toBe(page.get("field"));
  await userEvent.keyboard("{ArrowRight}");
  expect(page.partOf("title").textContent).toBe("Title 1");
  page.partOf("tooltip").focus();
  page.setTour({ withKeyboardNavigation: false });
  await userEvent.keyboard("{ArrowRight}");
  expect(page.partOf("title").textContent).toBe("Title 1");
  page.setTour({ withKeyboardNavigation: true });
  await userEvent.keyboard("{ArrowRight}");
  expect(page.partOf("title").textContent).toBe("Title 2");
});

test("Escape ends the tour, but not with closeOnEscape={false}, while composing or inside a part that keeps Escape", async () => {
  using page = tourPage({
    tour: { closeOnEscape: false, withOverlayInteraction: true },
    beside: () => (
      <div data-osechi-stop-propagation="true">
        <input data-testid="keeper" />
      </div>
    ),
  });
  page.start();
  await framesDrawn();
  await focusIsOn(() => page.part("tooltip"));
  await userEvent.keyboard("{Escape}");
  expect(page.isActive()).toBe(true);
  page.setTour({ closeOnEscape: true });
  page.get("keeper").focus();
  expect(document.activeElement).toBe(page.get("keeper"));
  await userEvent.keyboard("{Escape}");
  expect(page.isActive()).toBe(true);
  page.partOf("tooltip").focus();
  const composing = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    isComposing: true,
  });
  page.partOf("tooltip").dispatchEvent(composing);
  expect(page.isActive()).toBe(true);
  await userEvent.keyboard("{Escape}");
  expect(page.isActive()).toBe(false);
});

test("the tooltip holds Tab under an overlay, starts with the focus, and gives it back to the opener", async () => {
  using page = tourPage();
  page.get("opener").focus();
  await userEvent.click(page.get("opener"));
  await focusIsOn(() => page.part("tooltip"));
  const inside: boolean[] = [];
  for (let press = 0; press < 5; press += 1) {
    await userEvent.tab();
    inside.push(page.partOf("tooltip").contains(document.activeElement));
  }
  expect(inside).toEqual([true, true, true, true, true]);
  await userEvent.keyboard("{Escape}");
  await focusIsOn(() => page.get("opener"));
});

test.each([
  ["withOverlayInteraction", { withOverlayInteraction: true }],
  ["no overlay", { withOverlay: false }],
])("with %s the focus starts in the tooltip and may leave it", async (_name, tour) => {
  using page = tourPage({ tour });
  page.start();
  await focusIsOn(() => page.part("tooltip"));
  await userEvent.tab({ shift: true });
  expect(page.partOf("tooltip").contains(document.activeElement)).toBe(false);
});

test("a focus that moves as the tooltip opens is left where it is", async () => {
  using page = tourPage({ tour: { withOverlayInteraction: true } });
  page.start();
  page.target(1).focus();
  await framesDrawn();
  expect(document.activeElement).toBe(page.target(1));
});

test("a step that takes the focused button away gives the focus to the tooltip", async () => {
  using page = tourPage();
  page.start();
  page.press("Next");
  await focusIsOn(() => page.part("tooltip"));
  page.buttonOf("Back")?.focus();
  await userEvent.keyboard("{Enter}");
  expect(page.partOf("title").textContent).toBe("Title 1");
  await focusIsOn(() => page.part("tooltip"));
});

test("a press on the overlay keeps the focus, and ends the tour only with closeOnOverlayClick", async () => {
  using page = tourPage();
  page.start();
  page.buttonOf("Next")?.focus();
  await framesDrawn();
  const onTheOverlay = { position: { x: 5, y: 5 } };
  await userEvent.click(page.partOf("overlay"), onTheOverlay);
  expect(document.activeElement).toBe(page.buttonOf("Next"));
  expect(page.isActive()).toBe(true);
  page.setTour({ closeOnOverlayClick: true });
  await userEvent.click(page.partOf("overlay"), onTheOverlay);
  expect(page.isActive()).toBe(false);
});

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

const middleOf = (element: Element): [number, number] => {
  const { left, top, width, height } = boxOf(element);
  return [left + width / 2, top + height / 2];
};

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

function scrolls() {
  const spy = vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(() => undefined);
  return { spy, [Symbol.dispose]: () => spy.mockRestore() };
}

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

test("Tour.Root draws the parts the app places in it, and createTour reads and moves it", async () => {
  const Counter = () => {
    const tour = createTour();
    return (
      <button data-testid="own" onClick={() => tour.setStep(2)} type="button">
        {tour.step()} {tour.stepsCount()} {tour.labels().skip}
      </button>
    );
  };
  const closed = vi.fn<() => void>();
  using page = shown(() => (
    <Tour.Root active labels={{ skip: "Leave" }} onClose={closed} stepsCount={3}>
      <Tour.Overlay targetRect={{ top: 10, left: 20, width: 30, height: 40 }} />
      <Tour.Tooltip mounted transitionProps={{ duration: 0 }}>
        <Tour.CloseButton />
        <Tour.Title>Own title</Tour.Title>
        <Tour.Body id="own-body">Own body</Tour.Body>
        <Tour.Navigation />
        <Counter />
      </Tour.Tooltip>
    </Tour.Root>
  ));
  const dialog = document.querySelector<HTMLElement>("[role=dialog]");
  const title = document.querySelector("h3");
  expect(dialog?.getAttribute("aria-labelledby")).toBe(title?.id);
  expect(dialog?.getAttribute("aria-describedby")).toBe("own-body");
  expect(dialog?.hasAttribute("aria-label")).toBe(false);
  expect(page.get("own").textContent).toBe("0 3 Leave");
  page.get("own").click();
  flush();
  expect(page.get("own").textContent).toBe("2 3 Leave");
  document.querySelector<HTMLElement>("[aria-label=Close]")?.click();
  expect(closed).toHaveBeenCalledTimes(1);
});

test("createTour works in the title and in the content of a Tour.Step", () => {
  const Where = (props: { readonly part: string }) => {
    const tour = createTour();
    return (
      <button data-testid={props.part} onClick={() => tour.setStep(1)} type="button">
        {tour.step()} of {tour.stepsCount()}
      </button>
    );
  };
  using page = shown(() => (
    <Tour active transitionProps={{ duration: 0 }}>
      <Tour.Step title={<Where part="title" />}>
        <Where part="body" />
      </Tour.Step>
      <Tour.Step title="Second" />
    </Tour>
  ));
  expect([page.get("title").textContent, page.get("body").textContent]).toEqual([
    "0 of 2",
    "0 of 2",
  ]);
  page.get("body").click();
  flush();
  expect(document.querySelector(".osechi-Tour-title")?.textContent).toBe("Second");
});

test("a step that comes or goes leaves the text and the focus of a field in the open step", async () => {
  const [more, setMore] = createSignal(false);
  using page = shown(() => (
    <Tour active transitionProps={{ duration: 0 }}>
      <Tour.Step title="Name">
        <input data-testid="name" />
      </Tour.Step>
      <Show when={more()}>
        <Tour.Step title="More" />
      </Show>
    </Tour>
  ));
  await framesDrawn();
  const field = page.get("name");
  field.focus();
  await userEvent.keyboard("Ada");
  for (const count of [2, 1]) {
    setMore(count === 2);
    flush();
    expect(document.querySelector(".osechi-Tour-stepCounter")?.textContent).toBe(`1 of ${count}`);
    expect(page.get("name")).toBe(field);
    expect(field).toHaveProperty("value", "Ada");
    expect(document.activeElement).toBe(field);
  }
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

test("the arrow keys heed the target of the Tour.Tooltip that is mounted, not of one that is not", async () => {
  const changed = vi.fn<(step: number) => void>();
  const [targets, setTargets] = createSignal<readonly HTMLElement[]>([]);
  const [first, setFirst] = createSignal(true);
  using page = shown(() => (
    <>
      <button data-testid="one" type="button">
        One
      </button>
      <button data-testid="two" type="button">
        Two
      </button>
      <Tour.Root active onStepChange={changed} step={0} stepsCount={3} withOverlayInteraction>
        <Tour.Tooltip
          mounted={first()}
          targetElement={targets()[0]}
          transitionProps={{ duration: 0 }}
        />
        <Tour.Tooltip
          mounted={!first()}
          targetElement={targets()[1]}
          transitionProps={{ duration: 0 }}
        />
      </Tour.Root>
    </>
  ));
  setTargets([page.get("one"), page.get("two")]);
  flush();
  await framesDrawn();
  const movesFrom = async (name: string) => {
    changed.mockClear();
    page.get(name).focus();
    await userEvent.keyboard("{ArrowRight}");
    return changed.mock.calls.length;
  };
  expect([await movesFrom("one"), await movesFrom("two")]).toEqual([0, 1]);
  setFirst(false);
  flush();
  await framesDrawn();
  expect([await movesFrom("one"), await movesFrom("two")]).toEqual([1, 0]);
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

test("a dialog with two Tour.Title keeps a name when either one goes", () => {
  const [given, setGiven] = createSignal(["First", "Later"]);
  using _page = shown(() => (
    <Tour.Root active stepsCount={2}>
      <Tour.Tooltip mounted transitionProps={{ duration: 0 }}>
        <For each={given()}>{(title) => <Tour.Title>{title}</Tour.Title>}</For>
      </Tour.Tooltip>
    </Tour.Root>
  ));
  const name = () => {
    const id = document.querySelector("[role=dialog]")?.getAttribute("aria-labelledby");
    return id ? document.getElementById(id)?.textContent : undefined;
  };
  const nameWith = (titles: string[]) => {
    setGiven(titles);
    flush();
    return name();
  };
  expect(["First", "Later"]).toContain(name());
  expect(nameWith(["First"])).toBe("First");
  expect(nameWith(["First", "Later"])).toBeDefined();
  expect(nameWith(["Later"])).toBe("Later");
  expect(nameWith([])).toBeUndefined();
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

test.each([
  ["its own step", undefined],
  ["a step the app keeps", 0],
])(
  "with %s a tour is told of each step asked for in one callback, and ends on the last",
  (_name, step) => {
    const changed = vi.fn<(step: number) => void>();
    const There = () => {
      const tour = createTour();
      const goThereAndBack = () => {
        tour.setStep(2);
        tour.setStep(0);
        tour.setStep(0);
      };
      return (
        <button data-testid="there" onClick={goThereAndBack} type="button">
          {tour.step()}
        </button>
      );
    };
    using page = shown(() => (
      <Tour.Root active onStepChange={changed} step={step} stepsCount={3}>
        <There />
      </Tour.Root>
    ));
    page.get("there").click();
    flush();
    expect(page.get("there").textContent).toBe("0");
    expect(changed.mock.calls).toEqual([[2], [0]]);
  },
);

import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { framesDrawn } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import { focusIsOn, refusesDiagnostics, tourPage } from "#/tests/tour-pages.tsx";

const { Tour } = library;

refusesDiagnostics();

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

test("with two Tour.Tooltips mounted, an arrow key pressed in the target of either moves nothing", async () => {
  const changed = vi.fn<(step: number) => void>();
  const [targets, setTargets] = createSignal<readonly HTMLElement[]>([]);
  using page = shown(() => (
    <>
      <button data-testid="one" type="button">
        One
      </button>
      <button data-testid="two" type="button">
        Two
      </button>
      <button data-testid="other" type="button">
        Other
      </button>
      <Tour.Root active onStepChange={changed} step={0} stepsCount={3} withOverlayInteraction>
        <Tour.Tooltip mounted targetElement={targets()[0]} transitionProps={{ duration: 0 }} />
        <Tour.Tooltip mounted targetElement={targets()[1]} transitionProps={{ duration: 0 }} />
      </Tour.Root>
    </>
  ));
  setTargets([page.get("one"), page.get("two")]);
  flush();
  await framesDrawn();
  const moved: number[] = [];
  for (const name of ["one", "two", "other"]) {
    page.get(name).focus();
    await userEvent.keyboard("{ArrowRight}");
    moved.push(changed.mock.calls.length);
  }
  expect(moved).toEqual([0, 0, 1]);
});

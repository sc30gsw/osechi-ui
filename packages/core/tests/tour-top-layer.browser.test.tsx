import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { ModalProps, TourProps } from "#/src/index.ts";
import { framesDrawn } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Modal, Popover, Tour } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const still = { transitionProps: { duration: 0 } } as const;

function isOnTop(element: HTMLElement): boolean {
  const { left, top, width, height } = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
}

const buttonOf = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(".osechi-Tour-navigationButton")].find(
    (button) => button.textContent === name,
  );

const focusIsOn = (element: () => Element | null | undefined) =>
  expect.poll(() => document.activeElement === element()).toBe(true);

function overAModal({
  modal = {},
  tour = {},
}: { modal?: Partial<ModalProps>; tour?: Partial<TourProps> } = {}) {
  const [opened, setOpened] = createSignal(true);
  const [active, setActive] = createSignal(false);
  const page = shown(() => (
    <>
      <Modal
        {...still}
        data-testid="modal"
        label="Settings"
        onClose={() => setOpened(false)}
        opened={opened()}
        {...modal}
      >
        <button data-testid="save" type="button">
          Save
        </button>
      </Modal>
      <Tour {...still} {...tour} active={active()} onClose={() => setActive(false)}>
        <Tour.Step target='[data-testid="save"]' title="Save" />
        <Tour.Step title="Done" />
      </Tour>
    </>
  ));
  return {
    ...page,
    tooltip: () => document.querySelector<HTMLElement>(".osechi-Tour-tooltip"),
    start: () => {
      setActive(true);
      flush();
    },
    opened,
    active,
  };
}

test("a tour of a Modal lies over it, holds the focus, and a press in it leaves the Modal open", async () => {
  using page = overAModal();
  await framesDrawn();
  page.start();
  await framesDrawn();
  await focusIsOn(page.tooltip);
  const next = buttonOf("Next");
  if (next === undefined) throw new Error("the tour has no Next.");
  expect(isOnTop(next)).toBe(true);
  expect(isOnTop(page.get("save")), "the overlay takes the presses on the target").toBe(false);
  await userEvent.click(next);
  expect(page.opened()).toBe(true);
  expect(document.querySelector(".osechi-Tour-title")?.textContent).toBe("Done");
  for (let press = 0; press < 5; press += 1) {
    await userEvent.tab();
    expect(page.tooltip()?.contains(document.activeElement), `Tab ${press}`).toBe(true);
  }
});

test("Escape ends a tour of a Modal first, and then closes the Modal", async () => {
  using page = overAModal();
  await framesDrawn();
  page.start();
  await framesDrawn();
  await focusIsOn(page.tooltip);
  await userEvent.keyboard("{Escape}");
  expect([page.active(), page.opened()]).toEqual([false, true]);
  await framesDrawn();
  await userEvent.keyboard("{Escape}");
  expect([page.active(), page.opened()]).toEqual([false, false]);
});

test("a target in a Modal that opens after the tour is seen, and the tour goes over it", async () => {
  const [opened, setOpened] = createSignal(false);
  using page = shown(() => (
    <>
      <Modal {...still} label="Settings" onClose={() => setOpened(false)} opened={opened()}>
        <button data-testid="save" type="button">
          Save
        </button>
      </Modal>
      <Tour {...still} active>
        <Tour.Step target='[data-testid="save"]' title="Save" />
        <Tour.Step title="Done" />
      </Tour>
    </>
  ));
  await framesDrawn();
  setOpened(true);
  flush();
  await framesDrawn(5);
  const next = buttonOf("Next");
  expect(next !== undefined && isOnTop(next)).toBe(true);
  expect(page.get("save").getBoundingClientRect().width).toBeGreaterThan(0);
  await userEvent.tab();
  expect(document.querySelector(".osechi-Tour-tooltip")?.contains(document.activeElement)).toBe(
    true,
  );
});

test("a Popover that holds the target lies under the tour, and stays open with closeOnClickOutside={false}", async () => {
  using page = shown(() => (
    <>
      <Popover {...still} closeOnClickOutside={false} defaultOpened>
        <Popover.Target>
          <button type="button">Filter</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <div style={{ width: "120px", height: "60px" }}>Filters</div>
        </Popover.Dropdown>
      </Popover>
      <Tour {...still} active>
        <Tour.Step position="center" target='[data-testid="dropdown"]' title="Filters" />
        <Tour.Step title="Done" />
      </Tour>
    </>
  ));
  await framesDrawn(5);
  const next = buttonOf("Next");
  if (next === undefined) throw new Error("the tour has no Next.");
  expect(isOnTop(next)).toBe(true);
  await userEvent.click(next);
  expect(page.get("dropdown").matches(":popover-open")).toBe(true);
});

test("a Tour.Root that ends starts again on top of the page, and over a Modal", async () => {
  const [active, setActive] = createSignal(false);
  const [target, setTarget] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  using page = shown(() => (
    <>
      <Modal {...still} label="Settings" onClose={() => undefined} opened>
        <button ref={setTarget} type="button">
          Save
        </button>
      </Modal>
      <Tour.Root active={active()} data-testid="tour" stepsCount={1}>
        <Tour.Tooltip {...still} mounted targetElement={target()}>
          <Tour.Title>Save</Tour.Title>
        </Tour.Tooltip>
      </Tour.Root>
    </>
  ));
  await framesDrawn();
  for (const isActive of [true, false, true, false, true]) {
    setActive(isActive);
    flush();
    await framesDrawn();
  }
  expect(page.get("tour").matches(":popover-open")).toBe(true);
  const tooltip = document.querySelector<HTMLElement>(".osechi-TourRoot-tooltip");
  if (tooltip === null) throw new Error("the tour has no tooltip.");
  expect(isOnTop(tooltip)).toBe(true);
});

function besideAModalThatOpensLater(steps: () => JSX.Element, tour: Partial<TourProps> = {}) {
  const [opened, setOpened] = createSignal(false);
  const page = shown(() => (
    <>
      <Modal {...still} label="Settings" onClose={() => setOpened(false)} opened={opened()}>
        <button data-testid="save" type="button">
          Save
        </button>
      </Modal>
      <Tour {...still} active {...tour}>
        {steps()}
      </Tour>
    </>
  ));
  return {
    ...page,
    open: async () => {
      setOpened(true);
      flush();
      await framesDrawn(5);
    },
  };
}

test("a step without a target goes over a Modal that opens later", async () => {
  using page = besideAModalThatOpensLater(() => [
    <Tour.Step title="Welcome" />,
    <Tour.Step title="Done" />,
  ]);
  await framesDrawn();
  await page.open();
  const next = buttonOf("Next");
  expect(next !== undefined && isOnTop(next)).toBe(true);
  await focusIsOn(() => document.querySelector(".osechi-Tour-tooltip"));
});

test("a beacon at a target in a Modal that stays on the page goes over it each time it opens, and the focus stays in the Modal", async () => {
  const [opened, setOpened] = createSignal(false);
  using _page = shown(() => (
    <>
      <Modal
        {...still}
        keepMounted
        label="Settings"
        onClose={() => setOpened(false)}
        opened={opened()}
      >
        <button data-testid="save" type="button">
          Save
        </button>
      </Modal>
      <Tour {...still} active mode="beacon">
        <Tour.Step target='[data-testid="save"]' title="Save" />
      </Tour>
    </>
  ));
  const beacon = () => document.querySelector<HTMLElement>(".osechi-Tour-beacon");
  for (const isOpen of [true, false, true]) {
    setOpened(isOpen);
    flush();
    await framesDrawn(5);
  }
  const shownBeacon = beacon();
  expect(shownBeacon !== null && isOnTop(shownBeacon)).toBe(true);
  await expect.poll(() => document.activeElement?.closest("[role=dialog]")).not.toBeNull();
});

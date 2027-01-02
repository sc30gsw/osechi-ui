import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { ModalProps, TourProps } from "#/src/index.ts";
import { framesDrawn } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { focusIsOn, refusesDiagnostics } from "#/tests/tour-pages.tsx";

const { Drawer, Modal, Popover, Tour } = library;

refusesDiagnostics();

const still = { transitionProps: { duration: 0 } } as const;

function isOnTop(element: HTMLElement): boolean {
  const { left, top, width, height } = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
}

const buttonOf = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(".osechi-Tour-navigationButton")].find(
    (button) => button.textContent === name,
  );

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

const staysStillThenLiesUnder = (Layer: typeof Modal | typeof Drawer) => async () => {
  const [opened, setOpened] = createSignal(false);
  using page = shown(() => (
    <Tour {...still} active data-testid="tour">
      <Tour.Step title="Welcome">
        <Layer
          {...still}
          label="Settings"
          onClose={() => setOpened(false)}
          opened={opened()}
          withinPortal={false}
        >
          <button data-testid="save" type="button">
            Save
          </button>
        </Layer>
      </Tour.Step>
    </Tour>
  ));
  await framesDrawn(5);
  let shows = 0;
  page.get("tour").addEventListener("toggle", ({ target, currentTarget }) => {
    if (target === currentTarget) shows += 1;
  });
  await framesDrawn(10);
  expect(shows, "how often the tour is shown again").toBe(0);
  setOpened(true);
  flush();
  await framesDrawn(5);
  expect(isOnTop(page.get("save"))).toBe(true);
  expect(shows, "how often the tour is shown again").toBe(0);
};

test(
  "a step without a target that holds a Modal stays still while it is closed, and lies under it while it is open",
  staysStillThenLiesUnder(Modal),
);

test(
  "a step without a target that holds a Drawer stays still while it is closed, and lies under it while it is open",
  staysStillThenLiesUnder(Drawer),
);

test("a Modal that covers the target of the open Tour.Tooltip gives it the focus, and Escape in it ends the tour alone, after another Tour.Tooltip has gone", async () => {
  const [second, setSecond] = createSignal(false);
  const [target, setTarget] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [opened, setOpened] = createSignal(false);
  const [active, setActive] = createSignal(true);
  using page = shown(() => (
    <>
      <Modal
        {...still}
        keepMounted
        label="Settings"
        onClose={() => setOpened(false)}
        opened={opened()}
      >
        <button ref={setTarget} type="button">
          Save
        </button>
      </Modal>
      <Tour.Root
        active={active()}
        onClose={() => setActive(false)}
        stepsCount={1}
        withOverlayInteraction
      >
        <Tour.Tooltip {...still} data-testid="first" mounted targetElement={target()} />
        <Tour.Tooltip {...still} data-testid="second" mounted={second()} />
      </Tour.Root>
    </>
  ));
  for (const isMounted of [true, false]) {
    setSecond(isMounted);
    flush();
    await framesDrawn();
  }
  expect(page.find("second")).toBeNull();
  setOpened(true);
  flush();
  await framesDrawn(5);
  await focusIsOn(() => page.find("first"));
  await userEvent.keyboard("{Escape}");
  expect([active(), opened()]).toEqual([false, true]);
});

test("a Modal that covers the target of a Tour.Beacon keeps the focus while a Tour.Tooltip is open", async () => {
  const [target, setTarget] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [outside, setOutside] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [opened, setOpened] = createSignal(false);
  using page = shown(() => (
    <>
      <button ref={setOutside} type="button">
        Outside
      </button>
      <Modal
        {...still}
        keepMounted
        label="Settings"
        onClose={() => setOpened(false)}
        opened={opened()}
      >
        <button ref={setTarget} type="button">
          Save
        </button>
      </Modal>
      <Tour.Root active stepsCount={1} withOverlayInteraction>
        <Tour.Tooltip {...still} data-testid="tooltip" mounted targetElement={outside()} />
        <Tour.Beacon data-testid="beacon" target={target()} />
      </Tour.Root>
    </>
  ));
  await framesDrawn();
  setOpened(true);
  flush();
  await framesDrawn(5);
  expect(isOnTop(page.get("beacon"))).toBe(true);
  expect(document.activeElement?.closest("[data-modal-content]")).not.toBeNull();
});

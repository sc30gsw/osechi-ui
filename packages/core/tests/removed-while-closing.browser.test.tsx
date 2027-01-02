import { type Accessor, createEffect, createSignal, flush, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { framesDrawn, heldPartway } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Accordion, Collapse, Drawer, Menu, Modal, Popover, Tooltip } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

interface Item {
  readonly disabled: boolean;
  readonly opened: boolean;
  readonly onEnd: () => void;
}

const transitionOf = (item: Accessor<Item>) => ({
  duration: 200,
  onEntered: item().onEnd,
  onExited: item().onEnd,
});

const { HoverCard } = library;

function hoverCard(item: Accessor<Item>): JSX.Element {
  let target: HTMLElement | undefined;
  createEffect(
    () => item().opened,
    (opened) => void target?.dispatchEvent(new MouseEvent(opened ? "mouseenter" : "mouseleave")),
  );
  return (
    <HoverCard
      closeDelay={0}
      disabled={item().disabled}
      transitionProps={transitionOf(item)}
      onClose={item().onEnd}
    >
      <HoverCard.Target>
        <button ref={(element) => (target = element)} type="button">
          Target
        </button>
      </HoverCard.Target>
      <HoverCard.Dropdown data-testid="content">Content</HoverCard.Dropdown>
    </HoverCard>
  );
}

const layers: Readonly<Record<string, (item: Accessor<Item>) => JSX.Element>> = {
  Accordion: (item) => (
    <Accordion value={item().opened ? "item" : null} transitionDuration={200}>
      <Accordion.Item value="item">
        <Accordion.Control>Control</Accordion.Control>
        <Accordion.Panel data-testid="content" onTransitionEnd={item().onEnd}>
          Content
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  Collapse: (item) => (
    <Collapse expanded={item().opened} onTransitionEnd={item().onEnd}>
      <p data-testid="content">Content</p>
    </Collapse>
  ),
  Drawer: (item) => (
    <Drawer
      label="Drawer"
      opened={item().opened}
      transitionProps={transitionOf(item)}
      onClose={() => {}}
      onExitTransitionEnd={item().onEnd}
    >
      <p data-testid="content">Content</p>
    </Drawer>
  ),
  HoverCard: hoverCard,
  Menu: (item) => (
    <Menu disabled={item().disabled} opened={item().opened} transitionProps={transitionOf(item)}>
      <Menu.Target>
        <button type="button">Target</button>
      </Menu.Target>
      <Menu.Dropdown data-testid="content">
        <Menu.Item>Item</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ),
  Modal: (item) => (
    <Modal
      label="Modal"
      opened={item().opened}
      transitionProps={transitionOf(item)}
      onClose={() => {}}
      onExitTransitionEnd={item().onEnd}
    >
      <p data-testid="content">Content</p>
    </Modal>
  ),
  Popover: (item) => (
    <Popover disabled={item().disabled} opened={item().opened} transitionProps={transitionOf(item)}>
      <Popover.Target>
        <button type="button">Target</button>
      </Popover.Target>
      <Popover.Dropdown data-testid="content">Content</Popover.Dropdown>
    </Popover>
  ),
  Tooltip: (item) => (
    <Tooltip
      label={<span data-testid="content">Content</span>}
      disabled={item().disabled}
      opened={item().opened}
      transitionProps={transitionOf(item)}
    >
      <button type="button">Target</button>
    </Tooltip>
  ),
};

test.for(Object.entries(layers))(
  "%s removed while it closes reads nothing of the value that the app took away, and tells no end",
  async ([, layer]) => {
    let ends = 0;
    const at = (opened: boolean): Item => ({
      disabled: false,
      opened,
      onEnd: () => void (ends += 1),
    });
    const [item, setItem] = createSignal<Item | undefined>(at(false));
    using page = shown(() => <Show when={item()}>{(held) => layer(held)}</Show>);
    setItem(at(true));
    flush();
    await expect.poll(() => page.find("content")?.checkVisibility()).toBe(true);
    await expect.poll(() => ends).toBeGreaterThan(0);
    setItem(at(false));
    flush();
    await heldPartway(document);
    ends = 0;
    expect(() => {
      setItem(undefined);
      flush();
    }).not.toThrow();
    await framesDrawn();
    expect(page.find("content")).toBeNull();
    expect(ends).toBe(0);
  },
);

async function tellsBothEndsWhenTheFirstRemoves(Layer: typeof Modal | typeof Drawer) {
  const ends: string[] = [];
  const at = (opened: boolean): Item => ({
    disabled: false,
    opened,
    onEnd: () => void ends.push("onExited"),
  });
  const [item, setItem] = createSignal<Item | undefined>(at(false));
  using page = shown(() => (
    <Show when={item()}>
      {(held) => (
        <Layer
          label="Layer"
          opened={held().opened}
          transitionProps={{ duration: 50, onExited: held().onEnd }}
          onClose={() => {}}
          onExitTransitionEnd={() => {
            ends.push("onExitTransitionEnd");
            setItem(undefined);
            flush();
          }}
        >
          <p data-testid="content">Content</p>
        </Layer>
      )}
    </Show>
  ));
  setItem(at(true));
  flush();
  await expect.poll(() => page.find("content")?.checkVisibility()).toBe(true);
  setItem(at(false));
  flush();
  await expect.poll(() => ends).toEqual(["onExitTransitionEnd", "onExited"]);
  expect(page.find("content")).toBeNull();
}

test("a Modal removed by its own onExitTransitionEnd still tells transitionProps.onExited", () =>
  tellsBothEndsWhenTheFirstRemoves(Modal));

test("a Drawer removed by its own onExitTransitionEnd still tells transitionProps.onExited", () =>
  tellsBothEndsWhenTheFirstRemoves(Drawer));

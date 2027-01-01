import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import type { PopoverProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { ActionBar, Editable, Menu, Modal, Popover, Select } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const theNextTask = () => new Promise((resolve) => setTimeout(resolve));

function besideTheBar(view: () => JSX.Element = () => undefined) {
  const heard: string[] = [];
  const page = shown(() => (
    <>
      {view()}
      <ActionBar opened closeOnEscape onClose={() => void heard.push("bar")}>
        3 selected
        <ActionBar.CloseButton />
      </ActionBar>
    </>
  ));
  onTestFinished(() => page[Symbol.dispose]());
  return {
    ...page,
    async escape(within?: string) {
      await atRest();
      if (within !== undefined) page.get(within).focus();
      heard.length = 0;
      await userEvent.keyboard("{Escape}");
      await theNextTask();
      flush();
      return [...heard];
    },
  };
}

const popover = (props: Partial<PopoverProps>, field: () => JSX.Element) => (
  <Popover defaultOpened {...props}>
    <Popover.Target>
      <button type="button">Open</button>
    </Popover.Target>
    <Popover.Dropdown>{field()}</Popover.Dropdown>
  </Popover>
);

test.each([
  ["a Modal", {}],
  ["a Modal that does not trap the focus", { trapFocus: false }],
  ["a Modal that Escape does not close", { closeOnEscape: false }],
])("Escape in %s leaves the bar open, and closes it once the Modal is gone", async (_, given) => {
  const [asked, setAsked] = createSignal(true);
  const page = besideTheBar(() => (
    <Modal label="Sure?" opened={asked()} onClose={() => setAsked(false)} {...given}>
      <input data-testid="inside" />
    </Modal>
  ));

  expect(await page.escape("inside"), "in the Modal").toEqual([]);
  expect(asked(), "the Modal is open").toBe("closeOnEscape" in given);
  setAsked(false);
  flush();
  expect(await page.escape(), "with the Modal gone").toEqual(["bar"]);
});

test.each([
  ["a Popover", {}, undefined],
  ["a Popover that Escape does not close", { closeOnEscape: false }, undefined],
  ["a field that stops it in a Popover", {}, (event: Event) => event.stopPropagation()],
] as const)("Escape in %s leaves the bar open", async (_, given, onKeyDown) => {
  const page = besideTheBar(() =>
    popover(given, () => <input data-testid="inside" onKeyDown={onKeyDown} />),
  );

  expect(await page.escape("inside")).toEqual([]);
});

test("Escape closes an open Menu first, and the bar with the next press", async () => {
  const page = besideTheBar(() => (
    <Menu defaultOpened transitionProps={{ duration: 0 }}>
      <Menu.Target>
        <button type="button">Edit</button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item data-testid="inside">Rename</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ));

  expect(await page.escape("inside"), "the Menu is open").toEqual([]);
  expect(await page.escape(), "the Menu is closed").toEqual(["bar"]);
});

test("Escape closes the dropdown of a Select first, and the bar with the next press", async () => {
  const page = besideTheBar(() => (
    <Select data-testid="fruit" aria-label="Fruit" data={["Apple", "Lemon"]} />
  ));
  page.get("fruit").click();
  flush();

  expect(await page.escape("fruit"), "the dropdown is open").toEqual([]);
  expect(await page.escape("fruit"), "the dropdown is closed").toEqual(["bar"]);
});

test("Escape that cancels an edit leaves the bar open", async () => {
  const page = besideTheBar(() => (
    <Editable defaultValue="Tea" defaultEditing>
      <Editable.Area>
        <Editable.Preview />
        <Editable.Input data-testid="name" aria-label="Name" />
      </Editable.Area>
    </Editable>
  ));

  expect(await page.escape("name")).toEqual([]);
});

test("an Escape pressed just before the bar closes or leaves the page does not call onClose", async () => {
  const [opened, setOpened] = createSignal(true);
  let closes = 0;
  const page = shown(() => (
    <ActionBar opened={opened()} closeOnEscape onClose={() => (closes += 1)}>
      3 selected
    </ActionBar>
  ));
  const press = () =>
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  press();
  setOpened(false);
  flush();
  await theNextTask();
  expect(closes, "closed").toBe(0);

  setOpened(true);
  flush();
  press();
  page[Symbol.dispose]();
  await theNextTask();
  expect(closes, "gone").toBe(0);
});

test.each(["xs", "md", "xl"])(
  "on a touch screen a finger has 40px or more for a close button of the size %s",
  async (size) => {
    using page = shown(() => (
      <ActionBar opened withinPortal={false} transitionProps={{ duration: 0 }}>
        <ActionBar.CloseButton size={size} />
      </ActionBar>
    ));
    const css = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .map(({ cssText }) => cssText)
      .join("\n");
    const { width, height } = await commands.pressAreaOnATouchScreen(
      `<!doctype html><style>${css}</style>${page.host.innerHTML}`,
      "button",
    );

    expect(Math.round(Math.min(width, height))).toBeGreaterThanOrEqual(40);
  },
);

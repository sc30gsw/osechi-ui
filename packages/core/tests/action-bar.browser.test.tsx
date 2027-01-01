import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { PopoverProps, TooltipProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const {
  ActionBar,
  Autocomplete,
  Drawer,
  Editable,
  Menu,
  Modal,
  OsechiProvider,
  Popover,
  Select,
  Tooltip,
  Tree,
} = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const aTaskLater = () => new Promise((resolve) => setTimeout(resolve));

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
      await aTaskLater();
      flush();
      return [...heard];
    },
  };
}

const popover = (props: Partial<PopoverProps>, field: () => JSX.Element) => (
  <Popover defaultOpened {...props}>
    <Popover.Target>
      <button data-testid="target" type="button">
        Open
      </button>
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

test("Escape in a Drawer leaves the bar open", async () => {
  const page = besideTheBar(() => (
    <Drawer label="Filters" opened onClose={() => undefined}>
      <input data-testid="inside" />
    </Drawer>
  ));

  expect(await page.escape("inside")).toEqual([]);
});

test.each([
  ["that Escape closes", {}],
  ["that Escape does not close", { closeOnEscape: false }],
])(
  "Escape on the target of an open Popover %s closes the bar, since the Popover does not answer it there",
  async (_, given) => {
    const page = besideTheBar(() =>
      popover(given, () => <input data-testid="inside" aria-label="Name" />),
    );

    expect(await page.escape("target")).toEqual(["bar"]);
    expect(page.get("inside").checkVisibility(), "the Popover is open").toBe(true);
  },
);

test.each<[string, Partial<TooltipProps>, boolean]>([
  ["a Tooltip, and the Tooltip with it", {}, false],
  ["a Tooltip that Escape does not close", { closeOnEscape: false }, true],
  ["a Tooltip whose app holds it open", { opened: true }, true],
])("Escape closes the bar on the target of %s", async (_, given, stays) => {
  const page = besideTheBar(() => (
    <Tooltip
      label={<span data-testid="label">More</span>}
      events={{ focus: true, hover: false, touch: false }}
      transitionProps={{ duration: 0 }}
      {...given}
    >
      <button data-testid="target" type="button">
        Edit
      </button>
    </Tooltip>
  ));
  page.get("target").focus();
  await expect.poll(() => page.find("label")?.checkVisibility()).toBe(true);

  expect(await page.escape("target")).toEqual(["bar"]);
  await expect.poll(() => page.find("label")?.checkVisibility() ?? false).toBe(stays);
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

test("Escape closes the options of an Autocomplete first, and the bar with the next press", async () => {
  const page = besideTheBar(() => (
    <Autocomplete data-testid="fruit" aria-label="Fruit" data={["Apple", "Lemon"]} />
  ));
  page.get("fruit").focus();
  await userEvent.keyboard("{ArrowDown}");

  expect(await page.escape("fruit"), "the options are shown").toEqual([]);
  expect(await page.escape("fruit"), "the options are gone").toEqual(["bar"]);
});

test("Escape that cancels the move of a Tree's node leaves the bar open, and the next press closes it", async () => {
  const page = besideTheBar(() => (
    <Tree
      data={[
        { value: "tea", label: "Tea" },
        { value: "rice", label: "Rice" },
      ]}
      onDragDrop={() => undefined}
    />
  ));
  page.host.querySelector<HTMLElement>('[role="treeitem"]')?.focus();
  await userEvent.keyboard("{Control>}{ArrowDown}{/Control}");

  expect(await page.escape(), "the node is picked up").toEqual([]);
  expect(await page.escape(), "the move is cancelled").toEqual(["bar"]);
});

test("Escape in a layer inside a shadow root leaves the bar open", async () => {
  const page = besideTheBar(() => <div data-testid="host" />);
  const inside = document.createElement("input");
  const layer = document.createElement("div");
  layer.dataset.osechiStopPropagation = "true";
  layer.append(inside);
  page.get("host").attachShadow({ mode: "open" }).append(layer);
  inside.focus();

  expect(await page.escape()).toEqual([]);
});

test.each([
  ["Editable.Input", "named as usual", Editable.Input, {}],
  ["Editable.Textarea", "named as usual", Editable.Textarea, {}],
  ["Editable.Input", "under another prefix", Editable.Input, { classNamesPrefix: "app" }],
  ["Editable.Textarea", "under another prefix", Editable.Textarea, { classNamesPrefix: "app" }],
  ["Editable.Input", "without static classes", Editable.Input, { withStaticClasses: false }],
  ["Editable.Textarea", "without static classes", Editable.Textarea, { withStaticClasses: false }],
] as const)(
  "Escape that cancels an edit in %s %s leaves the bar open",
  async (_field, _setting, Field, given) => {
    const page = besideTheBar(() => (
      <OsechiProvider {...given}>
        <Editable defaultValue="Tea" defaultEditing>
          <Editable.Area>
            <Editable.Preview />
            <Field data-testid="name" aria-label="Name" />
          </Editable.Area>
        </Editable>
      </OsechiProvider>
    ));

    expect(await page.escape("name")).toEqual([]);
    expect(page.find("name"), "the edit is cancelled").toBeNull();
    expect(await page.escape()).toEqual(["bar"]);
  },
);

test("a Modal that onClose opens stays open after the Escape that asked for it, and the next one closes it", async () => {
  const [asked, setAsked] = createSignal(false);
  const heard: string[] = [];
  using page = shown(() => (
    <>
      <ActionBar
        opened
        closeOnEscape
        onClose={() => {
          heard.push("bar");
          setAsked(true);
        }}
      >
        3 selected
      </ActionBar>
      <Modal
        label="Drop the selection?"
        opened={asked()}
        onClose={() => {
          heard.push("modal");
          setAsked(false);
        }}
      >
        <input data-testid="inside" />
      </Modal>
    </>
  ));

  await userEvent.keyboard("{Escape}");
  await expect.poll(() => heard).toContain("bar");
  await atRest();
  expect(heard, "the Modal is open").toEqual(["bar"]);
  page.get("inside").focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => heard).toEqual(["bar", "modal"]);
});

test("an Escape that the app prevents before the bar hears it leaves the bar open", async () => {
  const first = new AbortController();
  onTestFinished(() => first.abort());
  window.addEventListener("keydown", (event) => event.preventDefault(), {
    capture: true,
    signal: first.signal,
  });
  const page = besideTheBar();

  expect(await page.escape()).toEqual([]);
});

test("an Escape does not call onClose once the bar has left the page, also when it leaves right after the press", async () => {
  const opened = () => {
    let closes = 0;
    const page = shown(() => (
      <ActionBar opened closeOnEscape onClose={() => (closes += 1)}>
        3 selected
      </ActionBar>
    ));
    return { closes: () => closes, leave: () => page[Symbol.dispose]() };
  };
  const press = () =>
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  const stays = opened();
  press();
  await aTaskLater();
  expect(stays.closes(), "on the page").toBe(1);
  stays.leave();
  press();
  await aTaskLater();
  expect(stays.closes(), "gone before the press").toBe(1);

  const leaves = opened();
  press();
  leaves.leave();
  await aTaskLater();
  expect(leaves.closes(), "gone right after the press").toBe(0);
});

import { checkPattern, type Pattern } from "@ui-sdk/core/testing";
import { createSignal, For } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { JSX } from "@solidjs/web";
import { library, shown } from "#/tests/popover-pages.tsx";
import { files } from "#/tests/tree-pages.tsx";

const {
  Accordion,
  Checkbox,
  Combobox,
  createCombobox,
  Menu,
  Modal,
  Popover,
  Radio,
  Switch,
  Tabs,
  Tree,
} = library;

type Case = { readonly view: () => JSX.Element; readonly opensFirst?: boolean };

const names = ["one", "two", "three"];

const tabs = (orientation: "horizontal" | "vertical") => () => (
  <Tabs defaultValue="one" orientation={orientation}>
    <Tabs.List aria-label="Pages">
      <For each={names}>
        {(name) => (
          <Tabs.Tab value={name} disabled={name === "two"}>
            {name}
          </Tabs.Tab>
        )}
      </For>
    </Tabs.List>
    <For each={names}>{(name) => <Tabs.Panel value={name}>{name}</Tabs.Panel>}</For>
  </Tabs>
);

const accordion = (multiple: boolean) => () => (
  <Accordion
    {...(multiple ? { multiple, defaultValue: ["one"] } : { defaultValue: "one" })}
    order={3}
    transitionDuration={0}
  >
    <For each={names}>
      {(name) => (
        <Accordion.Item value={name}>
          <Accordion.Control>{name}</Accordion.Control>
          <Accordion.Panel>{name}</Accordion.Panel>
        </Accordion.Item>
      )}
    </For>
  </Accordion>
);

const popover = (trapFocus: boolean) => () => (
  <Popover trapFocus={trapFocus} transitionProps={{ duration: 0 }}>
    <Popover.Target>
      <button data-testid="opener" type="button">
        Open
      </button>
    </Popover.Target>
    <Popover.Dropdown>
      <input aria-label="Name" />
      <input aria-label="Role" />
    </Popover.Dropdown>
  </Popover>
);

const modal = () => {
  const [opened, setOpened] = createSignal(false);
  return (
    <>
      <button data-testid="opener" type="button" onClick={() => setOpened(true)}>
        Open
      </button>
      <Modal
        label="Profile"
        opened={opened()}
        transitionProps={{ duration: 0 }}
        onClose={() => setOpened(false)}
      >
        <input aria-label="Name" />
      </Modal>
    </>
  );
};

const combobox = (targetType: "input" | "button") => () => {
  const store = createCombobox();
  return (
    <Combobox store={store}>
      <Combobox.Target targetType={targetType}>
        {targetType === "input" ? (
          <input aria-label="Page" />
        ) : (
          <button type="button" aria-label="Page">
            Pick
          </button>
        )}
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Pages">
          <For each={names}>
            {(name) => (
              <Combobox.Option value={name} disabled={name === "two"}>
                {name}
              </Combobox.Option>
            )}
          </For>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
};

const menu = () => (
  <Menu transitionProps={{ duration: 0 }}>
    <Menu.Target>
      <button data-testid="opener" type="button">
        Open
      </button>
    </Menu.Target>
    <Menu.Dropdown>
      <For each={names}>{(name) => <Menu.Item disabled={name === "two"}>{name}</Menu.Item>}</For>
    </Menu.Dropdown>
  </Menu>
);

const radios = () => (
  <Radio.Group defaultValue="one" label="Way">
    <For each={names}>
      {(name) => <Radio disabled={name === "two"} label={name} value={name} />}
    </For>
  </Radio.Group>
);

const radioCards = () => (
  <Radio.Group defaultValue="one" label="Way">
    <For each={names}>
      {(name) => (
        <Radio.Card disabled={name === "two"} value={name}>
          {name}
        </Radio.Card>
      )}
    </For>
  </Radio.Group>
);

const casesOf: Record<Pattern, Readonly<Record<string, Case>>> = {
  accordion: {
    Accordion: { view: accordion(false) },
    "Accordion with multiple": { view: accordion(true) },
  },
  alertdialog: {},
  checkbox: {
    Checkbox: { view: () => <Checkbox label="Agree" /> },
    "Checkbox.Card": { view: () => <Checkbox.Card>Agree</Checkbox.Card> },
  },
  combobox: {
    "Combobox on a field": { view: combobox("input") },
    "Combobox on a button": { view: combobox("button") },
  },
  dialog: {
    Modal: { view: modal, opensFirst: true },
    "Popover with trapFocus": { view: popover(true), opensFirst: true },
  },
  disclosure: { Popover: { view: popover(false) } },
  listbox: {},
  menu: { Menu: { view: menu, opensFirst: true } },
  menubar: {},
  "radio-group": {
    "Radio.Group": { view: radios },
    "Radio.Group of cards": { view: radioCards },
  },
  slider: {},
  switch: { "Switch with a label": { view: () => <Switch label="Alerts" /> } },
  tabs: {
    Tabs: { view: tabs("horizontal") },
    "vertical Tabs": { view: tabs("vertical") },
  },
  toolbar: {},
  tree: { "Tree of files": { view: () => <Tree data={files} aria-label="Files" /> } },
};

const cases = Object.entries(casesOf).flatMap(([pattern, views]) =>
  Object.entries(views).map(([name, given]) => ({ name, pattern: pattern as Pattern, ...given })),
);

const back = "{Shift>}{Tab}{/Shift}";
const tabbedThrough = ["{Tab}", "{Tab}", "{Tab}", back, back, back];

async function openedBy(opener: HTMLElement, role: string): Promise<HTMLElement> {
  await userEvent.click(opener);
  const layer = () => document.querySelector<HTMLElement>(`[role="${role}"]`);
  await expect.poll(() => layer()?.contains(document.activeElement)).toBe(true);
  return layer() as HTMLElement;
}

test.for(cases)("$name keeps the $pattern pattern", async ({ pattern, view, opensFirst }) => {
  using page = shown(view);
  if (opensFirst) {
    const layer = await openedBy(page.get("opener"), pattern);
    for (const key of pattern === "dialog" ? tabbedThrough : []) {
      const before = document.activeElement;
      await userEvent.keyboard(key);
      expect(document.activeElement, `${key} moves the focus`).not.toBe(before);
      expect(layer.contains(document.activeElement), `${key} stays in the dialog`).toBe(true);
    }
  }
  await expect
    .poll(() => document.querySelector('[aria-expanded="true"]:not([aria-controls])'))
    .toBeNull();
  await checkPattern(document.body, pattern);
});

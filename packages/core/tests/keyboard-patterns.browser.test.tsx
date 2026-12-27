import { checkPattern, type Pattern } from "@ui-sdk/core/testing";
import { createSignal, For } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { JSX } from "@solidjs/web";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Accordion, Checkbox, Modal, Popover, Radio, Tabs } = library;

type Case = {
  readonly builtBy: readonly string[];
  readonly view: () => JSX.Element;
  readonly opensFirst?: boolean;
};

const noComponentYet = "no component has it yet";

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

const casesOf: Record<Pattern, Readonly<Record<string, Case>> | string> = {
  accordion: {
    Accordion: { builtBy: ["packages/core/src/Accordion.tsx"], view: accordion(false) },
    "Accordion with multiple": {
      builtBy: ["packages/core/src/Accordion.tsx"],
      view: accordion(true),
    },
  },
  alertdialog: noComponentYet,
  checkbox: {
    Checkbox: {
      builtBy: ["packages/core/src/Checkbox.tsx"],
      view: () => <Checkbox label="Agree" />,
    },
    "Checkbox.Card": {
      builtBy: ["packages/core/src/CheckboxCard.tsx"],
      view: () => <Checkbox.Card>Agree</Checkbox.Card>,
    },
  },
  combobox: noComponentYet,
  dialog: {
    Modal: { builtBy: ["packages/core/src/modal-base.ts"], view: modal, opensFirst: true },
    "Popover with trapFocus": {
      builtBy: ["packages/core/src/popover-base.ts"],
      view: popover(true),
      opensFirst: true,
    },
  },
  disclosure: { Popover: { builtBy: ["packages/core/src/popover-base.ts"], view: popover(false) } },
  listbox: noComponentYet,
  menu: noComponentYet,
  menubar: noComponentYet,
  "radio-group": {
    "Radio.Group": {
      builtBy: ["packages/core/src/Radio.tsx", "packages/core/src/RadioGroup.tsx"],
      view: radios,
    },
    "Radio.Group of cards": {
      builtBy: ["packages/core/src/RadioCard.tsx", "packages/core/src/RadioGroup.tsx"],
      view: radioCards,
    },
  },
  slider: noComponentYet,
  switch: noComponentYet,
  tabs: {
    Tabs: { builtBy: ["packages/core/src/Tabs.tsx"], view: tabs("horizontal") },
    "vertical Tabs": { builtBy: ["packages/core/src/Tabs.tsx"], view: tabs("vertical") },
  },
  toolbar: noComponentYet,
  tree: noComponentYet,
};

const cases = Object.entries(casesOf).flatMap(([pattern, views]) =>
  typeof views === "string"
    ? []
    : Object.entries(views).map(([name, given]) => ({
        name,
        pattern: pattern as Pattern,
        ...given,
      })),
);

const back = "{Shift>}{Tab}{/Shift}";

async function openedDialog(opener: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(opener);
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
  await expect.poll(() => dialog()?.contains(document.activeElement)).toBe(true);
  return dialog() as HTMLElement;
}

test.for(cases)("$name keeps the $pattern pattern", async ({ pattern, view, opensFirst }) => {
  using page = shown(view);
  if (opensFirst) {
    const dialog = await openedDialog(page.get("opener"));
    for (const key of ["{Tab}", "{Tab}", "{Tab}", back, back, back]) {
      const before = document.activeElement;
      await userEvent.keyboard(key);
      expect(document.activeElement, `${key} moves the focus`).not.toBe(before);
      expect(dialog.contains(document.activeElement), `${key} stays in the dialog`).toBe(true);
    }
  }
  await expect
    .poll(() => document.querySelector('[aria-expanded="true"]:not([aria-controls])'))
    .toBeNull();
  await checkPattern(document.body, pattern);
});

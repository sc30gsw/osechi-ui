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
    Accordion: { builtBy: ["core/Accordion.tsx"], view: accordion(false) },
    "Accordion with multiple": { builtBy: ["core/Accordion.tsx"], view: accordion(true) },
  },
  alertdialog: noComponentYet,
  checkbox: {
    Checkbox: { builtBy: ["core/Checkbox.tsx"], view: () => <Checkbox label="Agree" /> },
    "Checkbox.Card": {
      builtBy: ["core/CheckboxCard.tsx"],
      view: () => <Checkbox.Card>Agree</Checkbox.Card>,
    },
  },
  combobox: noComponentYet,
  dialog: {
    Modal: { builtBy: ["core/modal-base.ts"], view: modal, opensFirst: true },
    "Popover with trapFocus": {
      builtBy: ["core/popover-base.ts"],
      view: popover(true),
      opensFirst: true,
    },
  },
  disclosure: { Popover: { builtBy: ["core/popover-base.ts"], view: popover(false) } },
  listbox: noComponentYet,
  menu: noComponentYet,
  menubar: noComponentYet,
  "radio-group": {
    "Radio.Group": { builtBy: ["core/Radio.tsx", "core/RadioGroup.tsx"], view: radios },
    "Radio.Group of cards": {
      builtBy: ["core/RadioCard.tsx", "core/RadioGroup.tsx"],
      view: radioCards,
    },
  },
  slider: noComponentYet,
  switch: noComponentYet,
  tabs: {
    Tabs: { builtBy: ["core/Tabs.tsx"], view: tabs("horizontal") },
    "vertical Tabs": { builtBy: ["core/Tabs.tsx"], view: tabs("vertical") },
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

const withoutPattern: Readonly<Record<string, string>> = {
  "core/button-behaviour.ts": "a button is one control, and the SDK has no pattern for it",
  "core/Toggle.tsx":
    "a button that stays pressed is one control, and the SDK has no pattern for it",
  "core/Collapse.tsx": "it is the region alone, and the app gives the button",
  "core/Divider.tsx": "a separator takes no focus",
  "core/ProgressSection.tsx": "a progress bar takes no focus",
  "core/ScrollArea.tsx": "the browser scrolls it, and the SDK has no pattern for it",
  "core/TabsIndicator.tsx": "it is a mark beside the tabs, which Tabs checks",
  "carousel/Carousel.tsx":
    "its indicators are tabs whose slides have the role group, and the tabs pattern wants a tabpanel",
};

const sources = Object.entries(
  import.meta.glob<string>("../../*/src/**/*.{ts,tsx}", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
).map(([path, source]) => ({
  path,
  name: path.replace("../../", "").replace("../src/", "core/").replace("/src/", "/"),
  source,
}));

const seam = sources.find(({ path }) => path.endsWith("/src/headless.ts"))?.source ?? "";

const primitives = [
  ...seam.matchAll(/^export \{ ([^}]+) \} from "@ui-sdk\/core\/[^"]+";$/gm),
].flatMap(([, names]) => (names ?? "").split(", "));

const patternRoles =
  /(?<!\[)\b(?:role|type)["']?\s*[=:]\s*\{?["'](?:alertdialog|checkbox|combobox|dialog|listbox|menu|menubar|radio|radiogroup|range|slider|switch|tab|tablist|toolbar|tree)["']/;

const importedFromTheSeam =
  /import \{([^}]*)\} from "(?:#\/src\/headless\.ts|@osechi\/core\/[^"]+)"/g;

const buildsAControl = (source: string) =>
  patternRoles.test(source.replaceAll(/^\s*\*.*$/gm, "")) ||
  [...source.matchAll(importedFromTheSeam)].some(([, names]) =>
    (names ?? "").split(",").some((name) => primitives.includes(name.trim())),
  );

test("every file that builds on a control of the SDK, or writes the role of one, has a case or a reason", () => {
  expect(primitives).toContain("tabs");
  const built = sources
    .filter(({ source, path }) => !path.endsWith("/src/headless.ts") && buildsAControl(source))
    .map(({ name }) => name);
  const known = [...cases.flatMap(({ builtBy }) => builtBy), ...Object.keys(withoutPattern)];
  expect({
    withNoCase: built.filter((name) => !known.includes(name)),
    namedForNothing: known.filter((name) => !built.includes(name)),
  }).toEqual({ withNoCase: [], namedForNothing: [] });
});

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

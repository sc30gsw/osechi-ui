import { checkPattern, type Pattern } from "@ui-sdk/core/testing";
import { createSignal, For } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { JSX } from "@solidjs/web";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { files } from "#/tests/tree-pages.tsx";

const {
  Accordion,
  AlphaSlider,
  Cascader,
  Checkbox,
  Chip,
  Combobox,
  createCombobox,
  HueSlider,
  Menu,
  Menubar,
  Modal,
  Popover,
  Radio,
  SegmentedControl,
  Slider,
  Switch,
  Tabs,
  Toolbar,
  Tree,
  Tour,
} = library;
const { ExpandingStatus } = await builtLibraries<LibraryExports>();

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

const toolbar = (orientation: "horizontal" | "vertical") => () => (
  <Toolbar aria-label="Pages" orientation={orientation}>
    <For each={names}>
      {(name) => <Toolbar.Toggle disabled={name === "two"}>{name}</Toolbar.Toggle>}
    </For>
  </Toolbar>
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

const tour = () => {
  const [active, setActive] = createSignal(false);
  return (
    <>
      <button data-testid="opener" type="button" onClick={() => setActive(true)}>
        Open
      </button>
      <Tour active={active()} transitionProps={{ duration: 0 }} onClose={() => setActive(false)}>
        <Tour.Step title="Profile" />
      </Tour>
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

const menubar = () => (
  <Menubar aria-label="Document">
    <For each={names}>
      {(name) => (
        <Menubar.Menu transitionProps={{ duration: 0 }}>
          <Menubar.Target disabled={name === "two"}>{name}</Menubar.Target>
          <Menubar.Dropdown>
            <Menu.Item>{name}</Menu.Item>
          </Menubar.Dropdown>
        </Menubar.Menu>
      )}
    </For>
  </Menubar>
);

const hueSlider = () => {
  const [value, setValue] = createSignal(180);
  return <HueSlider aria-label="Hue" value={value()} onChange={(hue) => setValue(hue)} />;
};

const alphaSlider = () => {
  const [value, setValue] = createSignal(0.5);
  return (
    <AlphaSlider
      aria-label="Opacity"
      color="red"
      value={value()}
      onChange={(alpha) => setValue(alpha)}
    />
  );
};

const radios = () => (
  <Radio.Group defaultValue="one" label="Way">
    <For each={names}>
      {(name) => <Radio disabled={name === "two"} label={name} value={name} />}
    </For>
  </Radio.Group>
);

const chips = () => (
  <Chip.Group defaultValue="one" aria-label="Way">
    <For each={names}>
      {(name) => (
        <Chip disabled={name === "two"} value={name}>
          {name}
        </Chip>
      )}
    </For>
  </Chip.Group>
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
    Chip: { builtBy: ["packages/core/src/Chip.tsx"], view: () => <Chip>Agree</Chip> },
    "Checkbox.Card": {
      builtBy: ["packages/core/src/CheckboxCard.tsx"],
      view: () => <Checkbox.Card>Agree</Checkbox.Card>,
    },
  },
  combobox: {
    "Combobox on a field": {
      builtBy: [
        "packages/core/src/ComboboxOptions.tsx",
        "packages/core/src/create-combobox-target-props.ts",
      ],
      view: combobox("input"),
    },
    "Combobox on a button": {
      builtBy: [
        "packages/core/src/ComboboxOptions.tsx",
        "packages/core/src/create-combobox-target-props.ts",
      ],
      view: combobox("button"),
    },
    Cascader: {
      builtBy: ["packages/core/src/cascader-columns.tsx"],
      view: () => (
        <Cascader
          aria-label="Page"
          data={[
            { value: "one", label: "one", children: [{ value: "four", label: "four" }] },
            { value: "two", label: "two", disabled: true },
            { value: "three", label: "three" },
          ]}
        />
      ),
    },
  },
  dialog: {
    Modal: { builtBy: ["packages/core/src/modal-base.ts"], view: modal, opensFirst: true },
    Tour: { builtBy: ["packages/core/src/TourTooltip.tsx"], view: tour, opensFirst: true },
    "Popover with trapFocus": {
      builtBy: ["packages/core/src/popover-base.ts"],
      view: popover(true),
      opensFirst: true,
    },
  },
  disclosure: {
    ExpandingStatus: {
      builtBy: ["packages/animated/src/ExpandingStatus.tsx"],
      view: () => (
        <ExpandingStatus>
          <ExpandingStatus.Target>Call 0:12</ExpandingStatus.Target>
          <ExpandingStatus.Details>
            <button type="button">Hang up</button>
          </ExpandingStatus.Details>
        </ExpandingStatus>
      ),
    },
    Popover: { builtBy: ["packages/core/src/popover-base.ts"], view: popover(false) },
  },
  listbox: noComponentYet,
  menu: { Menu: { builtBy: ["packages/core/src/MenuDropdown.tsx"], view: menu, opensFirst: true } },
  menubar: {
    "Menubar with a disabled menu": { builtBy: ["packages/core/src/Menubar.tsx"], view: menubar },
  },
  "radio-group": {
    "Radio.Group": {
      builtBy: ["packages/core/src/Radio.tsx", "packages/core/src/RadioGroup.tsx"],
      view: radios,
    },
    "Chip.Group": {
      builtBy: ["packages/core/src/Chip.tsx", "packages/core/src/ChipGroup.tsx"],
      view: chips,
    },
    "Radio.Group of cards": {
      builtBy: ["packages/core/src/RadioCard.tsx", "packages/core/src/RadioGroup.tsx"],
      view: radioCards,
    },
    SegmentedControl: {
      builtBy: [
        "packages/core/src/SegmentedControl.tsx",
        "packages/core/src/segmented-control-segment.tsx",
      ],
      view: () => (
        <SegmentedControl
          aria-label="Pages"
          data={names.map((value) => ({ value, label: value, disabled: value === "two" }))}
        />
      ),
    },
  },
  slider: {
    Slider: {
      builtBy: ["packages/core/src/slider-thumb.tsx"],
      view: () => <Slider defaultValue={40} thumbLabel="Volume" />,
    },
    "vertical Slider": {
      builtBy: ["packages/core/src/slider-thumb.tsx"],
      view: () => <Slider defaultValue={40} orientation="vertical" thumbLabel="Volume" />,
    },
    HueSlider: { builtBy: ["packages/core/src/color-slider.tsx"], view: hueSlider },
    AlphaSlider: { builtBy: ["packages/core/src/color-slider.tsx"], view: alphaSlider },
  },
  switch: {
    "Switch with a label": {
      builtBy: ["packages/core/src/Switch.tsx"],
      view: () => <Switch label="Alerts" />,
    },
  },
  tabs: {
    Tabs: { builtBy: ["packages/core/src/Tabs.tsx"], view: tabs("horizontal") },
    "vertical Tabs": { builtBy: ["packages/core/src/Tabs.tsx"], view: tabs("vertical") },
  },
  toolbar: {
    Toolbar: {
      builtBy: ["packages/core/src/Toolbar.tsx", "packages/core/src/toolbar-fieldset.ts"],
      view: toolbar("horizontal"),
    },
    "vertical Toolbar": {
      builtBy: ["packages/core/src/Toolbar.tsx", "packages/core/src/toolbar-fieldset.ts"],
      view: toolbar("vertical"),
    },
  },
  tree: {
    "Tree of files": {
      builtBy: ["packages/core/src/Tree.tsx", "packages/core/src/tree-item.ts"],
      view: () => <Tree data={files} aria-label="Files" />,
    },
  },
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

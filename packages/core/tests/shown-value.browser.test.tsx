import type { JSX } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  flush,
  For,
  Loading,
  onSettled,
  Show,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { merged, tablesIn } from "#/spec/collected.ts";
import { pullOn } from "#/spec/drawer-actions.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  attribute,
  type Case,
  type Cases,
  type CasesInTheirOwnFiles,
  type Held,
  holding,
  press,
  valueOf,
} from "#/tests/shown-value-case.ts";

const { createShownValue } = await import("#/dist/authoring.js");
const { createAgent } = await import("#/dist/headless.js");
const {
  Accordion,
  AngleSlider,
  Autocomplete,
  Checkbox,
  createStepper,
  Editable,
  Cascader,
  FileInput,
  Combobox,
  ComboboxPopover,
  CompareSlider,
  createAccordion,
  createAutocomplete,
  createCombobox,
  createImageCropper,
  createMenubar,
  createMultiSelect,
  createSelect,
  createTagsInput,
  createVirtualizedCombobox,
  Drawer,
  ImageCropper,
  Input,
  InputBase,
  MaskInput,
  Menu,
  Menubar,
  JsonInput,
  NativeSelect,
  createPinInput,
  PinInput,
  Pagination,
  PillsInput,
  Popover,
  Chip,
  Radio,
  RangeSlider,
  Rating,
  SegmentedControl,
  Select,
  MultiSelect,
  TagsInput,
  Slider,
  Spoiler,
  Stepper,
  Switch,
  Tabs,
  Textarea,
  TextInput,
  Toggle,
  Tooltip,
} = library;
const { TimeGrid } = await builtLibraries<LibraryExports>();

type DefaultsOf<Props> = Props extends unknown ? Extract<keyof Props, `default${string}`> : never;

type ExportWithADefault = {
  [Name in keyof typeof Library]: (typeof Library)[Name] extends (props: infer Props) => unknown
    ? [DefaultsOf<Props>] extends [never]
      ? never
      : Name
    : never;
}[keyof typeof Library];

type NotPressed =
  | "ColorSchemeScript"
  | "ComboboxHiddenInput"
  | "OsechiProvider"
  | "SplitterPane"
  | "createTheme"
  | "mergeThemes";
type HeldByEditable = "EditableInput" | "EditableTextarea" | "createEditable";
type ValueHolder =
  | Exclude<ExportWithADefault, NotPressed | HeldByEditable | keyof CasesInTheirOwnFiles>
  | "TimeGrid";

const upToHundred = (from: number | undefined): [number, number] | undefined =>
  from === undefined ? undefined : [from, 100];

const shownPopover = () => document.querySelector(":popover-open") !== null;

const typed = (view: (held: Held<string>) => JSX.Element): Case => ({
  view: holding<string>("", view),
  act: (target, round) => userEvent.fill(target, "a".repeat(round)),
  state: valueOf,
});

const accordionOf = (view: Case["view"]): Case => ({
  view,
  act: press,
  state: attribute("aria-expanded"),
});

const tabsOf = (given: Partial<Library.TabsProps>): Case => ({
  view: holding<string | null>("a", (held) => (
    <Tabs
      {...given}
      data-testid="target"
      defaultValue="a"
      value={held.given()}
      onChange={held.changed}
    >
      <Tabs.List aria-label="Tabs">
        <Tabs.Tab value="a">A</Tabs.Tab>
        <Tabs.Tab value="b">B</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="a">Panel a</Tabs.Panel>
      <Tabs.Panel value="b">Panel b</Tabs.Panel>
    </Tabs>
  )),
  act: (target, round) =>
    userEvent.click(target.querySelectorAll<HTMLElement>('[role="tab"]')[round % 2]),
  state: (target) => ({
    selected: target.querySelector('[aria-selected="true"]')?.textContent,
    panels: [...target.querySelectorAll('[role="tabpanel"]')]
      .filter((panel) => panel.checkVisibility())
      .map(({ textContent }) => textContent),
  }),
  last: { selected: "A", panels: ["Panel a"] },
});

const popoverOf = (act: Case["act"]): Case => ({
  view: holding(false, ({ given, changed }) => (
    <Popover opened={given()} transitionProps={{ duration: 0 }} onChange={changed}>
      <Popover.Target>
        <button
          data-testid="target"
          type="button"
          onClick={() => {
            const opened = given();
            if (opened !== undefined) changed(!opened);
          }}
        >
          Target
        </button>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">Content</Popover.Dropdown>
    </Popover>
  )),
  act,
  state: (target) => ({
    said: target.getAttribute("aria-expanded"),
    open: shownPopover(),
  }),
});

const menuOf = (act: Case["act"]): Case => ({
  view: holding(false, ({ given, changed }) => (
    <Menu opened={given()} transitionProps={{ duration: 0 }} onChange={changed}>
      <Menu.Target>
        <button data-testid="target" type="button">
          Target
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item>Item</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )),
  act,
  state: (target) => ({
    said: target.getAttribute("aria-expanded"),
    open: shownPopover(),
  }),
});

const menubarOf = (barOf: (held: Held<number | null>) => Library.MenubarProps): Case => ({
  view: holding<number | null>(null, (held) => (
    <Menubar {...barOf(held)}>
      <Menubar.Menu transitionProps={{ duration: 0 }}>
        <Menubar.Target data-testid="target">Target</Menubar.Target>
        <Menubar.Dropdown>
          <Menu.Item>Item</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
    </Menubar>
  )),
  act: press,
  state: (target) => ({
    said: target.getAttribute("aria-expanded"),
    open: shownPopover(),
  }),
});

const inAnOpenMenu = (children: () => JSX.Element) => (
  <Menu defaultOpened transitionProps={{ duration: 0 }} withinPortal={false}>
    <Menu.Target>
      <button type="button">Open</button>
    </Menu.Target>
    <Menu.Dropdown data-testid="target">{children()}</Menu.Dropdown>
  </Menu>
);

const checkedOf: Pick<Case, "act" | "state"> = {
  act: (target, round) => {
    const items = target.querySelectorAll<HTMLElement>("[data-menu-item]");
    return userEvent.click(items[round % items.length]);
  },
  state: (target) =>
    [...target.querySelectorAll("[data-menu-item]")].map((each) =>
      each.getAttribute("aria-checked"),
    ),
};

type HeldDropdown = Pick<Library.ComboboxStoreOptions, "opened" | "onOpenedChange">;

const comboboxOf = (
  storeOf: (held: HeldDropdown) => Library.ComboboxStore,
  act: Case["act"],
): Case => ({
  view: holding(false, ({ given, changed }) => {
    const store = storeOf({ opened: given, onOpenedChange: changed });
    return (
      <Combobox store={store}>
        <Combobox.Target targetType="button">
          <button data-testid="target" type="button" onClick={() => store.toggleDropdown()}>
            Target
          </button>
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Options">
            <Combobox.Option value="a">A</Combobox.Option>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  }),
  act,
  state: (target) => ({
    said: target.getAttribute("aria-expanded"),
    open: document.querySelector(":popover-open") !== null,
  }),
});

type HeldSelect = Held<string | null>;

const hiddenValue = () => document.querySelector<HTMLInputElement>('input[type="hidden"]')?.value;

const pressesAnOption: Case["act"] = async (target, round) => {
  await userEvent.click(target);
  const options = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
  await userEvent.click(options[round % 2]);
};

const typesATag: Case["act"] = async (target, round) => {
  await userEvent.click(target);
  await userEvent.keyboard(`tag ${round}{Enter}`);
};

const selectOf = (view: (held: HeldSelect) => JSX.Element): Case => ({
  view: holding<string | null>("a", view),
  act: pressesAnOption,
  state: valueOf,
});

const listHeldBy = (
  act: Case["act"],
  view: (held: Held<readonly string[]>) => JSX.Element,
): Case => ({
  view: holding<readonly string[]>([], view),
  act,
  state: hiddenValue,
});

const virtualized = (held: HeldDropdown) =>
  createVirtualizedCombobox({
    ...held,
    totalOptionsCount: 1,
    getOptionId: () => null,
    selectedOptionIndex: -1,
    setSelectedOptionIndex: () => {},
    onSelectedOptionSubmit: () => {},
  });

const snapHeights = [0.5, 1] as const;

const pulledToItsNextSnapPoint: Pick<Case, "act" | "state"> = {
  act: async (target, round) => {
    const pull = pullOn(target);
    pull.to(0, (round % 2 === 1 ? -0.4 : 0.4) * innerHeight);
    pull.letGo();
  },
  state: (target) =>
    target.closest<HTMLElement>("[role=dialog]")?.style.getPropertyValue("--drawer-rest"),
};

const arrowThenEscape: Case["act"] = async (target, round) => {
  target.focus();
  await userEvent.keyboard(round % 2 === 1 ? "{ArrowDown}" : "{Escape}");
};

const pageShown: Pick<Case, "act" | "state" | "last"> = {
  act: (target, round) => press(target.querySelectorAll("button")[round % 2]),
  state: (target) => ({
    active: target.querySelector("[data-active]")?.textContent,
    said: target.querySelector('[aria-current="page"]')?.textContent,
  }),
  last: { active: "1", said: "1" },
};

const chosenOf = (selector: string): Pick<Case, "act" | "state"> => ({
  act: (target, round) =>
    userEvent.click(target.querySelectorAll<HTMLElement>('[role="radio"], input')[round % 2]),
  state: (target) =>
    [...target.querySelectorAll('[role="radio"], input')].map((each) => each.matches(selector)),
});

const stepShown: Pick<Case, "act" | "state" | "last"> = {
  act: (target, round) => press(target.querySelectorAll("button")[round % 2]),
  state: (target) => ({
    said: target.querySelector('[aria-current="step"]')?.textContent,
    content: target.lastElementChild?.textContent,
  }),
  last: { said: "1A", content: "Content A" },
};

const twoSteps = () => (
  <>
    <Stepper.Step label="A">Content A</Stepper.Step>
    <Stepper.Step label="B">Content B</Stepper.Step>
  </>
);

const item = () => (
  <Accordion.Item value="a">
    <Accordion.Control data-testid="target">A</Accordion.Control>
    <Accordion.Panel>Panel</Accordion.Panel>
  </Accordion.Item>
);

const cropperOf = (view: Case["view"]): Case => ({
  view,
  act: (target) => press(target.querySelector("button") as HTMLElement),
  state: (target) => getComputedStyle(target.querySelector("img") as HTMLElement).transform,
});

const pinInputOf = (view: Case["view"]): Case => ({
  view,
  act: (target, round) => userEvent.fill(target.querySelectorAll("input")[round - 1], `${round}`),
  state: (target) => {
    const cells = [...target.querySelectorAll("input")];
    return {
      shown: cells.map(({ value }) => value),
      focused: cells.findIndex((cell) => cell === document.activeElement),
    };
  },
});

const cases: Readonly<Record<ValueHolder, Cases>> = {
  Accordion: {
    "one item": accordionOf(
      holding<string | null>(null, ({ given, changed }) => (
        <Accordion value={given()} onChange={changed}>
          {item()}
        </Accordion>
      )),
    ),
    "with multiple": accordionOf(
      holding<string[]>([], ({ given, changed }) => (
        <Accordion multiple value={given()} onChange={changed}>
          {item()}
        </Accordion>
      )),
    ),
  },
  AngleSlider: {
    alone: {
      view: holding(0, ({ given, changed }) => (
        <AngleSlider
          aria-label="Angle"
          attributes={{ thumb: { "data-testid": "target" } }}
          value={given()}
          onChange={changed}
        />
      )),
      act: async (target) => {
        target.focus();
        await userEvent.keyboard("{ArrowRight}");
      },
      state: attribute("aria-valuenow"),
    },
  },
  createAccordion: {
    "one item": accordionOf(
      holding<string | null>(null, ({ given, changed }) => (
        <Accordion controller={createAccordion({ value: given, onChange: changed })}>
          {item()}
        </Accordion>
      )),
    ),
  },
  Checkbox: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Checkbox
          checked={given()}
          data-testid="target"
          label="Checkbox"
          onChange={(event) => changed(event.currentTarget.checked)}
        />
      )),
      act: press,
      state: (target) => (target as HTMLInputElement).checked,
    },
  },
  CheckboxCard: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Checkbox.Card checked={given()} data-testid="target" onChange={changed}>
          Card
        </Checkbox.Card>
      )),
      act: press,
      state: attribute("aria-checked"),
    },
  },
  CheckboxGroup: {
    "of cards": {
      view: holding<string[]>([], ({ given, changed }) => (
        <Checkbox.Group value={given()} onChange={changed}>
          <Checkbox.Card data-testid="target" value="a">
            Card
          </Checkbox.Card>
        </Checkbox.Group>
      )),
      act: press,
      state: attribute("aria-checked"),
    },
  },
  Drawer: {
    "pulled to its next snap point": {
      view: holding<Library.DrawerSnapPoint>(0.5, ({ given, changed }) => (
        <Drawer
          opened
          position="bottom"
          snapPoints={snapHeights}
          defaultActiveSnapPoint={0.5}
          activeSnapPoint={given()}
          transitionProps={{ duration: 0 }}
          label={<span data-testid="target">Drawer</span>}
          onClose={() => undefined}
          onSnapPointChange={changed}
        />
      )),
      ...pulledToItsNextSnapPoint,
    },
  },
  DrawerRoot: {
    "pulled to its next snap point": {
      view: holding<Library.DrawerSnapPoint>(0.5, ({ given, changed }) => (
        <Drawer.Root
          opened
          position="bottom"
          snapPoints={snapHeights}
          defaultActiveSnapPoint={0.5}
          activeSnapPoint={given()}
          transitionProps={{ duration: 0 }}
          onClose={() => undefined}
          onSnapPointChange={changed}
        >
          <Drawer.Content aria-label="Drawer">
            <Drawer.Body data-testid="target">Body</Drawer.Body>
          </Drawer.Content>
        </Drawer.Root>
      )),
      ...pulledToItsNextSnapPoint,
    },
  },
  Editable: {
    "its text": {
      view: holding("", ({ given, changed }) => (
        <Editable
          aria-label="Editable"
          data-testid="target"
          defaultEditing
          submitMode="none"
          value={given()}
          onChange={changed}
        />
      )),
      act: (target, round) =>
        userEvent.fill(target.querySelectorAll("input")[0], "a".repeat(round)),
      state: (target) => target.querySelector("input")?.value,
    },
    "its edit": {
      view: holding(false, ({ given, changed }) => (
        <Editable
          data-testid="target"
          defaultValue="Text"
          editing={given()}
          onEditingChange={changed}
        />
      )),
      act: (target, round) =>
        round % 2 === 1
          ? userEvent.click(target.querySelectorAll('[role="button"]')[0])
          : userEvent.keyboard("{Escape}"),
      state: (target) => [
        target.querySelector("input") !== null,
        document.activeElement?.localName,
      ],
    },
  },
  ComboboxSearch: {
    alone: typed(({ given, changed }) => {
      const store = createCombobox({ opened: true });
      return (
        <Combobox store={store}>
          <Combobox.Target>
            <button type="button">Target</button>
          </Combobox.Target>
          <Combobox.Dropdown>
            <Combobox.Search
              aria-label="Search"
              data-testid="target"
              value={given()}
              onInput={(event) => changed(event.currentTarget.value)}
            />
          </Combobox.Dropdown>
        </Combobox>
      );
    }),
  },
  createCombobox: {
    "pressed on its target": comboboxOf(createCombobox, press),
    "opened and closed by the keys": comboboxOf(createCombobox, arrowThenEscape),
  },
  createVirtualizedCombobox: {
    "pressed on its target": comboboxOf(virtualized, press),
    "opened and closed by the keys": comboboxOf(virtualized, arrowThenEscape),
  },
  createImageCropper: {
    "of a cropper": cropperOf(
      holding(0, ({ given, changed }) => {
        const controller = createImageCropper({ rotation: given, onRotationChange: changed });
        return <ImageCropper controller={controller} data-testid="target" withControls />;
      }),
    ),
  },
  ImageCropper: {
    "the rotation": cropperOf(
      holding(0, ({ given, changed }) => (
        <ImageCropper
          data-testid="target"
          onRotationChange={changed}
          rotation={given()}
          withControls
        />
      )),
    ),
  },
  Input: {
    alone: typed(({ given, changed }) => (
      <Input
        aria-label="Input"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  InputBase: {
    alone: typed(({ given, changed }) => (
      <InputBase
        aria-label="InputBase"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  FileInput: {
    alone: {
      view: holding<File | null>(null, ({ given, changed }) => (
        <FileInput
          aria-label="FileInput"
          data-testid="target"
          placeholder="None"
          value={given()}
          onChange={changed}
        />
      )),
      act: (target, round) =>
        userEvent.upload(
          target
            .closest(".osechi-FileInput-root")
            ?.querySelector('input[type="file"]') as HTMLInputElement,
          new File(["a"], `${round}.png`),
        ),
      state: ({ textContent }) => textContent,
    },
  },
  MaskInput: {
    alone: {
      view: holding("", ({ given, changed }) => (
        <MaskInput
          aria-label="MaskInput"
          data-testid="target"
          mask="99"
          value={given()}
          onChange={changed}
        />
      )),
      act: (target, round) => userEvent.fill(target, `${round}`),
      state: valueOf,
    },
  },
  Menu: {
    "pressed on its target": menuOf(press),
    "pressed on its target and on an item": menuOf((target, round) =>
      round % 2 === 1
        ? press(target)
        : userEvent.click(document.querySelectorAll('[role="menuitem"]')[0]),
    ),
  },
  Menubar: {
    "pressed on its target": menubarOf(({ given, changed }) => ({
      get openIndex() {
        return given();
      },
      onOpenChange: changed,
    })),
  },
  createMenubar: {
    "pressed on its target": menubarOf(({ given, changed }) => ({
      controller: createMenubar({ openIndex: given, onOpenChange: changed }),
    })),
  },
  NativeSelect: {
    alone: {
      view: holding("a", ({ given, changed }) => (
        <NativeSelect
          aria-label="NativeSelect"
          data={["a", "b"]}
          data-testid="target"
          value={given()}
          onChange={(event) => changed(event.currentTarget.value)}
        />
      )),
      act: (target, round) => userEvent.selectOptions(target, round % 2 === 1 ? "b" : "a"),
      state: valueOf,
    },
  },
  PillsInputField: {
    alone: typed(({ given, changed }) => (
      <PillsInput.Field
        aria-label="PillsInputField"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  Pagination: {
    "pressed on its pages": {
      view: holding(1, ({ given, changed }) => (
        <Pagination
          data-testid="target"
          total={3}
          withControls={false}
          value={given()}
          onChange={changed}
        />
      )),
      ...pageShown,
    },
  },
  PaginationRoot: {
    "pressed on its pages": {
      view: holding(1, ({ given, changed }) => (
        <Pagination.Root data-testid="target" total={3} value={given()} onChange={changed}>
          <Pagination.Items />
        </Pagination.Root>
      )),
      ...pageShown,
    },
  },
  PinInput: {
    alone: pinInputOf(
      holding("", ({ given, changed }) => (
        <PinInput data-testid="target" length={4} value={given()} onChange={changed} />
      )),
    ),
  },
  Popover: {
    "pressed on its target": popoverOf(press),
    "pressed on its target and outside it": popoverOf((target, round) =>
      round % 2 === 1
        ? press(target)
        : userEvent.click(document.body, { position: { x: 1, y: 300 } }),
    ),
  },
  Chip: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Chip checked={given()} data-testid="target" onChange={(next) => changed(next)}>
          Tea
        </Chip>
      )),
      act: press,
      state: (target) => (target as HTMLInputElement).checked,
    },
  },
  ChipGroup: {
    "of one": {
      view: holding<string | number | boolean | null>(null, ({ given, changed }) => (
        <Chip.Group data-testid="target" value={given()} onChange={(next) => changed(next)}>
          <Chip value="a">A</Chip>
          <Chip value="b">B</Chip>
        </Chip.Group>
      )),
      ...chosenOf(":checked"),
    },
    "of several": {
      view: holding<string[]>([], ({ given, changed }) => (
        <Chip.Group multiple value={given()} onChange={(next) => changed(next)}>
          <Chip data-testid="target" value="a">
            A
          </Chip>
        </Chip.Group>
      )),
      act: press,
      state: (target) => (target as HTMLInputElement).checked,
    },
  },
  Radio: {
    "two of one name": {
      view: holding<string | null>(null, ({ given, changed }) => {
        const checked = (value: string) => {
          const held = given();
          return held === undefined ? undefined : held === value;
        };
        return (
          <div data-testid="target">
            <Radio checked={checked("a")} label="A" name="two" onChange={() => changed("a")} />
            <Radio checked={checked("b")} label="B" name="two" onChange={() => changed("b")} />
          </div>
        );
      }),
      ...chosenOf(":checked"),
    },
  },
  MenuCheckboxGroup: {
    "of two items": {
      view: holding<readonly string[]>([], ({ given, changed }) =>
        inAnOpenMenu(() => (
          <Menu.CheckboxGroup value={given()} onChange={changed}>
            <Menu.CheckboxItem value="a">A</Menu.CheckboxItem>
            <Menu.CheckboxItem value="b">B</Menu.CheckboxItem>
          </Menu.CheckboxGroup>
        )),
      ),
      ...checkedOf,
    },
  },
  MenuCheckboxItem: {
    alone: {
      view: holding(false, ({ given, changed }) =>
        inAnOpenMenu(() => (
          <Menu.CheckboxItem checked={given()} onChange={changed}>
            A
          </Menu.CheckboxItem>
        )),
      ),
      ...checkedOf,
    },
  },
  MenuRadioGroup: {
    "of two items": {
      view: holding<string | null>(null, ({ given, changed }) =>
        inAnOpenMenu(() => (
          <Menu.RadioGroup value={given()} onChange={changed}>
            <Menu.RadioItem value="a">A</Menu.RadioItem>
            <Menu.RadioItem value="b">B</Menu.RadioItem>
          </Menu.RadioGroup>
        )),
      ),
      ...checkedOf,
    },
  },
  RadioGroup: {
    "of radios": {
      view: holding<string | number | boolean | null>(null, ({ given, changed }) => (
        <Radio.Group data-testid="target" label="Group" value={given()} onChange={changed}>
          <Radio label="A" value="a" />
          <Radio label="B" value="b" />
        </Radio.Group>
      )),
      ...chosenOf(":checked"),
    },
    "of cards": {
      view: holding<string | number | boolean | null>(null, ({ given, changed }) => (
        <Radio.Group data-testid="target" label="Group" value={given()} onChange={changed}>
          <Radio.Card value="a">A</Radio.Card>
          <Radio.Card value="b">B</Radio.Card>
        </Radio.Group>
      )),
      ...chosenOf('[aria-checked="true"]'),
    },
    "of cards by the arrow keys": {
      view: holding<string | number | boolean | null>(null, ({ given, changed }) => (
        <Radio.Group data-testid="target" label="Group" value={given()} onChange={changed}>
          <Radio.Card value="a">A</Radio.Card>
          <Radio.Card value="b">B</Radio.Card>
        </Radio.Group>
      )),
      state: chosenOf('[aria-checked="true"]').state,
      act: (target) => {
        target.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
        return userEvent.keyboard("{ArrowDown}");
      },
    },
  },
  RangeSlider: {
    alone: {
      view: holding(0, ({ given, changed }) => (
        <RangeSlider
          thumbLabel="Slider"
          thumbProps={(index) => (index === 0 ? { "data-testid": "target" } : {})}
          value={upToHundred(given())}
          onChange={([from]) => changed(from)}
        />
      )),
      act: async (target) => {
        target.focus();
        await userEvent.keyboard("{ArrowRight}");
      },
      state: attribute("aria-valuenow"),
    },
  },
  Stepper: {
    "pressed on its steps": {
      view: holding(0, ({ given, changed }) => (
        <Stepper data-testid="target" active={given()} onActiveChange={changed}>
          {twoSteps()}
        </Stepper>
      )),
      ...stepShown,
    },
  },
  createStepper: {
    "pressed on the steps of its Stepper": {
      view: holding(0, ({ given, changed }) => {
        const controller = createStepper({ active: given, onActiveChange: changed });
        return (
          <Stepper data-testid="target" controller={controller}>
            {twoSteps()}
          </Stepper>
        );
      }),
      ...stepShown,
    },
  },
  Rating: {
    alone: {
      view: holding(0, ({ given, changed }) => (
        <Rating aria-label="Rating" data-testid="target" value={given()} onChange={changed} />
      )),
      act: async (target, round) => {
        const radio = target.querySelector<HTMLElement>(`input[value="${round}"]`);
        if (radio === null) throw new Error(`No radio stands for ${round}.`);
        await userEvent.click(radio);
      },
      state: (target) => target.querySelector<HTMLInputElement>("input:checked")?.value,
    },
  },
  SegmentedControl: {
    alone: {
      view: holding("a", ({ given, changed }) => (
        <SegmentedControl
          aria-label="SegmentedControl"
          data={["a", "b"]}
          data-testid="target"
          value={given()}
          onChange={changed}
        />
      )),
      act: (target, round) =>
        userEvent.click(target.querySelectorAll<HTMLElement>("label")[round % 2]),
      state: chosenOf("input:checked").state,
    },
  },
  ComboboxPopover: {
    "its value": {
      view: holding<string | null>("a", ({ given, changed }) => (
        <ComboboxPopover data={["a", "b"]} defaultValue="a" value={given()} onChange={changed}>
          <ComboboxPopover.Target>
            <button type="button" data-testid="target">
              Pick
            </button>
          </ComboboxPopover.Target>
        </ComboboxPopover>
      )),
      act: pressesAnOption,
      state: hiddenValue,
    },
  },
  Cascader: {
    "its value": {
      view: holding<readonly string[] | null>(["a"], ({ given, changed }) => (
        <Cascader
          aria-label="Cascader"
          closeOnSelect
          data={[{ value: "a" }, { value: "b" }]}
          data-testid="target"
          defaultValue={["a"]}
          value={given()}
          onChange={changed}
        />
      )),
      act: pressesAnOption,
      state: valueOf,
    },
  },
  Autocomplete: {
    "its text": typed(({ given, changed }) => (
      <Autocomplete
        aria-label="Autocomplete"
        data={["a"]}
        data-testid="target"
        value={given()}
        onChange={changed}
      />
    )),
  },
  createAutocomplete: {
    "its text": typed(({ given, changed }) => {
      const store = createAutocomplete({ value: given, onChange: changed });
      return (
        <Autocomplete aria-label="Autocomplete" data={["a"]} data-testid="target" store={store} />
      );
    }),
  },
  MultiSelect: {
    "its values": listHeldBy(pressesAnOption, ({ given, changed }) => (
      <MultiSelect
        aria-label="MultiSelect"
        data={["a", "b"]}
        data-testid="target"
        searchable
        value={given()}
        onChange={changed}
      />
    )),
    "its text": typed(({ given, changed }) => (
      <MultiSelect
        aria-label="MultiSelect"
        data={["a"]}
        data-testid="target"
        searchable
        searchValue={given()}
        onSearchChange={changed}
      />
    )),
  },
  createMultiSelect: {
    "its values": listHeldBy(pressesAnOption, ({ given, changed }) => {
      const store = createMultiSelect({ value: given, onChange: changed });
      return (
        <MultiSelect
          aria-label="MultiSelect"
          data={["a", "b"]}
          data-testid="target"
          searchable
          store={store}
        />
      );
    }),
  },
  TagsInput: {
    "its values": listHeldBy(typesATag, ({ given, changed }) => (
      <TagsInput
        aria-label="TagsInput"
        data={["a", "b"]}
        data-testid="target"
        value={given()}
        onChange={changed}
      />
    )),
    "its text": typed(({ given, changed }) => (
      <TagsInput
        aria-label="TagsInput"
        data={["a"]}
        data-testid="target"
        searchValue={given()}
        onSearchChange={changed}
      />
    )),
  },
  createTagsInput: {
    "its values": listHeldBy(typesATag, ({ given, changed }) => {
      const store = createTagsInput({ value: given, onChange: changed });
      return (
        <TagsInput aria-label="TagsInput" data={["a", "b"]} data-testid="target" store={store} />
      );
    }),
  },
  Select: {
    "its value": selectOf(({ given, changed }) => (
      <Select
        aria-label="Select"
        data={["a", "b"]}
        data-testid="target"
        defaultValue="a"
        value={given()}
        onChange={changed}
      />
    )),
    "its text": typed(({ given, changed }) => (
      <Select
        aria-label="Select"
        data={["a"]}
        data-testid="target"
        searchable
        searchValue={given()}
        onSearchChange={changed}
      />
    )),
  },
  createSelect: {
    "its value": selectOf(({ given, changed }) => {
      const store = createSelect({ defaultValue: "a", value: given, onChange: changed });
      return <Select aria-label="Select" data={["a", "b"]} data-testid="target" store={store} />;
    }),
  },
  CompareSlider: {
    alone: {
      view: holding(0, ({ given, changed }) => (
        <CompareSlider
          aria-label="Compare"
          attributes={{ handle: { "data-testid": "target" } }}
          position={given()}
          onPositionChange={changed}
        />
      )),
      act: async (target) => {
        target.focus();
        await userEvent.keyboard("{ArrowRight}");
      },
      state: attribute("aria-valuenow"),
    },
  },
  Slider: {
    alone: {
      view: holding(0, ({ given, changed }) => (
        <Slider
          thumbLabel="Slider"
          thumbProps={{ "data-testid": "target" }}
          value={given()}
          onChange={changed}
        />
      )),
      act: async (target) => {
        target.focus();
        await userEvent.keyboard("{ArrowRight}");
      },
      state: attribute("aria-valuenow"),
    },
  },
  Spoiler: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Spoiler
          data-testid="target"
          expanded={given()}
          hideLabel="Less"
          maxHeight={4}
          onExpandedChange={changed}
          showLabel="More"
        >
          Content
        </Spoiler>
      )),
      act: (target) => press(target.querySelectorAll("button")[0]),
      state: (target) => target.querySelector("button")?.getAttribute("aria-expanded"),
    },
  },
  Switch: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Switch
          checked={given()}
          data-testid="target"
          label="Switch"
          onChange={(event) => changed(event.currentTarget.checked)}
        />
      )),
      act: press,
      state: (target) => (target as HTMLInputElement).checked,
    },
  },
  SwitchGroup: {
    alone: {
      view: holding<string[]>([], ({ given, changed }) => (
        <Switch.Group label="Group" value={given()} onChange={changed}>
          <Switch data-testid="target" label="A" value="a" />
        </Switch.Group>
      )),
      act: press,
      state: (target) => (target as HTMLInputElement).checked,
    },
  },
  Tabs: {
    "with every panel kept": tabsOf({}),
    "with the panels not shown out of the layout": tabsOf({ keepMountedMode: "display-none" }),
    "with only the shown panel on the page": tabsOf({ keepMounted: false }),
  },
  JsonInput: {
    alone: typed(({ given, changed }) => (
      <JsonInput aria-label="JsonInput" data-testid="target" value={given()} onChange={changed} />
    )),
  },
  Textarea: {
    alone: typed(({ given, changed }) => (
      <Textarea
        aria-label="Textarea"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  TextInput: {
    alone: typed(({ given, changed }) => (
      <TextInput
        aria-label="TextInput"
        data-testid="target"
        value={given()}
        onInput={(event) => changed(event.currentTarget.value)}
      />
    )),
  },
  TimeGrid: {
    alone: {
      view: holding<string | null>(null, ({ given, changed }) => (
        <TimeGrid
          data={["10:00", "11:00"]}
          data-testid="target"
          value={given()}
          onChange={changed}
        />
      )),
      act: (target, round) => userEvent.click(target.querySelectorAll("button")[round % 2]),
      state: (target) => target.querySelector('[aria-pressed="true"]')?.textContent,
      last: "10:00",
    },
  },
  Toggle: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <Toggle active={given()} data-testid="target" onActiveChange={changed}>
          Toggle
        </Toggle>
      )),
      act: press,
      state: attribute("aria-pressed"),
    },
  },
  Tooltip: {
    "pressed on its target": {
      view: holding(false, ({ given, changed }) => (
        <Tooltip
          events={{ click: true }}
          label="Tooltip"
          opened={given()}
          transitionProps={{ duration: 0 }}
        >
          <button data-testid="target" type="button" onClick={() => changed(given() !== true)}>
            Target
          </button>
        </Tooltip>
      )),
      act: press,
      state: shownPopover,
    },
  },
  TooltipFloating: {
    "the pointer on and off its target": {
      view: holding(false, ({ changed }) => (
        <Tooltip.Floating label="Tooltip">
          <button
            data-testid="target"
            style={{ position: "absolute", left: "200px", top: "120px" }}
            type="button"
            onClick={() => changed(true)}
          >
            Target
          </button>
        </Tooltip.Floating>
      )),
      act: async (target, round) => {
        if (round === 1) target.click();
        await (round % 2 === 1
          ? userEvent.hover(target)
          : userEvent.hover(document.body, { position: { x: 1, y: 300 } }));
      },
      state: shownPopover,
    },
  },
  createPinInput: {
    "in a PinInput": pinInputOf(
      holding("", ({ given, changed }) => {
        const code = createPinInput({ length: 4, value: given, onChange: changed });
        return <PinInput data-testid="target" controller={code} />;
      }),
    ),
  },
};

const frames = async (count: number) => {
  for (let frame = 0; frame < count; frame += 1) await new Promise(requestAnimationFrame);
};

const inTheirOwnFiles = tablesIn<Readonly<Record<string, Cases>>>(
  "packages/core/tests/shown-value",
  "ShownValue",
  import.meta.glob<Readonly<Record<string, Readonly<Record<string, Cases>>>>>(
    "./shown-value/*.tsx",
    { eager: true },
  ),
);

const everyCase = Object.entries(
  merged<Cases>([["packages/core/tests/shown-value.browser.test.tsx", cases], ...inTheirOwnFiles]),
).flatMap(([name, ways]) =>
  Object.entries(ways).flatMap(([way, held]) =>
    [false, true].map((controlled) => ({
      label: `${name}, ${way}, ${controlled ? "held by an app that starts the load with onFlush" : "uncontrolled"}`,
      controlled,
      ...held,
    })),
  ),
);

const rounds = [1, 2, 3, 4];

test.for(everyCase)(
  "$label shows each change of the user at once while the load that onChange started goes on",
  async ({ view, act, state, last, controlled }) => {
    const load = Promise.withResolvers<string>();
    const [asked, setAsked] = createSignal(false);
    const Page = () => {
      const data = createMemo(() => (asked() ? load.promise : "before"));
      return (
        <>
          {view(controlled, () => setAsked(true))}
          <Loading fallback="...">
            <output data-testid="data">{data()}</output>
          </Loading>
        </>
      );
    };
    using page = shown(() => <Page />);
    await frames(2);
    let seen = state(page.get("target"));
    for (const round of rounds) {
      await act(page.get("target"), round);
      await frames(3);
      expect(page.get("data").textContent, `round ${round}`).toBe("before");
      expect(state(page.get("target")), `round ${round}`).not.toEqual(seen);
      seen = state(page.get("target"));
    }
    if (last !== undefined) expect(seen).toEqual(last);
    load.resolve("after");
    await expect.poll(() => page.get("data").textContent).toBe("after");
    expect(state(page.get("target"))).toEqual(seen);
  },
);

test("a press that a handler makes inside onChange adds to the user's own press", async () => {
  const heard: (readonly string[])[] = [];
  using page = shown(() => (
    <Checkbox.Group
      onChange={(next) => {
        heard.push(next);
        if (next.length === 1) page.get("second").click();
      }}
    >
      <Checkbox.Card data-testid="first" value="a">
        A
      </Checkbox.Card>
      <Checkbox.Card data-testid="second" value="b">
        B
      </Checkbox.Card>
    </Checkbox.Group>
  ));
  await userEvent.click(page.get("first"));
  await frames(3);
  expect(heard).toEqual([["a"], ["a", "b"]]);
  expect(["first", "second"].map((name) => page.get(name).getAttribute("aria-checked"))).toEqual([
    "true",
    "true",
  ]);
});

test("onChange can focus what the press brought to the page, and hears of it before onOpen", async () => {
  const said: string[] = [];
  using page = shown(() => (
    <Popover
      transitionProps={{ duration: 0 }}
      onChange={(opened) => {
        said.push(`change:${opened}`);
        flush();
        page.find("field")?.focus();
      }}
      onOpen={() => said.push("open")}
    >
      <Popover.Target>
        <button data-testid="target" type="button">
          Target
        </button>
      </Popover.Target>
      <Popover.Dropdown>
        <input aria-label="Field" data-testid="field" />
      </Popover.Dropdown>
    </Popover>
  ));
  await userEvent.click(page.get("target"));
  await frames(3);
  expect(document.activeElement).toBe(page.get("field"));
  expect(said).toEqual(["change:true", "open"]);
});

test("a card tells its own onChange though the group's onChange takes the group off the page", async () => {
  const [onPage, setOnPage] = createSignal(true);
  const heard: string[] = [];
  using page = shown(() => (
    <Show when={onPage()}>
      <Checkbox.Group
        onChange={() => {
          heard.push("group");
          setOnPage(false);
        }}
      >
        <Checkbox.Card data-testid="card" value="a" onChange={() => heard.push("card")}>
          A
        </Checkbox.Card>
      </Checkbox.Group>
    </Show>
  ));
  await userEvent.click(page.get("card"));
  await expect.poll(() => page.find("card")).toBeNull();
  expect(heard).toEqual(["group", "card"]);
});

test("an effect on what Accordion's onChange tells the app can focus inside the opened panel", async () => {
  const [open, setOpen] = createSignal<string | null>(null);
  const Page = () => {
    createEffect(open, (item) => {
      if (item !== null) page.get("field").focus();
    });
    return (
      <Accordion transitionDuration={0} onChange={(item) => setOpen(item)}>
        <Accordion.Item value="a">
          <Accordion.Control data-testid="control">A</Accordion.Control>
          <Accordion.Panel>
            <input aria-label="Field" data-testid="field" />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    );
  };
  using page = shown(() => <Page />);
  await userEvent.click(page.get("control"));
  await expect.poll(() => document.activeElement).toBe(page.get("field"));
});

test("an Accordion whose onChange throws still opens and closes with each press", async () => {
  const heard: (string | null)[] = [];
  const failed = (event: ErrorEvent) => event.preventDefault();
  window.addEventListener("error", failed);
  using _ = { [Symbol.dispose]: () => window.removeEventListener("error", failed) };
  using page = shown(() => (
    <Accordion
      transitionDuration={0}
      onChange={(item) => {
        heard.push(item);
        throw new Error("the app's own mistake");
      }}
    >
      {item()}
    </Accordion>
  ));
  for (const said of ["true", "false", "true"]) {
    await userEvent.click(page.get("target"));
    await expect.poll(() => page.get("target").getAttribute("aria-expanded")).toBe(said);
  }
  expect(heard).toEqual(["a", null, "a"]);
});

test("an Accordion that its Control's own onClick takes off the page still tells onChange", async () => {
  const heard: (string | null)[] = [];
  const [gone, setGone] = createSignal(false);
  using page = shown(() => (
    <Show when={!gone()}>
      <Accordion onChange={(item) => heard.push(item)}>
        <Accordion.Item value="a">
          <Accordion.Control data-testid="control" onClick={() => setGone(true)}>
            A
          </Accordion.Control>
          <Accordion.Panel>Body</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </Show>
  ));
  await userEvent.click(page.get("control"));
  await expect.poll(() => page.host.querySelector("button")).toBeNull();
  expect(heard).toEqual(["a"]);
});

test("a press that a handler around an Accordion scripts comes after the user's own", async () => {
  const heard: string[][] = [];
  using page = shown(() => (
    <div
      onClick={(event) => {
        if (event.isTrusted) page.get("b").click();
      }}
    >
      <Accordion multiple transitionDuration={0} onChange={(items) => heard.push(items)}>
        <For each={["a", "b"]}>
          {(name) => (
            <Accordion.Item value={name}>
              <Accordion.Control data-testid={name}>{name}</Accordion.Control>
              <Accordion.Panel>Body</Accordion.Panel>
            </Accordion.Item>
          )}
        </For>
      </Accordion>
    </div>
  ));
  await userEvent.click(page.get("a"));
  await expect.poll(() => page.get("b").getAttribute("aria-expanded")).toBe("true");
  expect(page.get("a").getAttribute("aria-expanded")).toBe("true");
  expect(heard).toEqual([["a"], ["a", "b"]]);
});

test("an agent that opens an item inside a click of the user outlives an onChange that throws", async () => {
  const agent = await createAgent();
  const failed = (event: ErrorEvent) => event.preventDefault();
  window.addEventListener("error", failed);
  using _ = { [Symbol.dispose]: () => window.removeEventListener("error", failed) };
  const heard: (string | null)[] = [];
  const open = () => {
    const ref = agent.snapshot().find((each) => each.component === "accordion")?.ref ?? "";
    void agent.act({ steps: [{ ref, action: "open", args: ["a"] }] });
  };
  using page = shown(() => (
    <>
      <button data-testid="ask" onClick={open}>
        Ask
      </button>
      <Accordion
        transitionDuration={0}
        onChange={(item) => {
          heard.push(item);
          if (item !== null) throw new Error("the app's own mistake");
        }}
      >
        {item()}
      </Accordion>
    </>
  ));
  await userEvent.click(page.get("ask"));
  await expect.poll(() => page.get("target").getAttribute("aria-expanded")).toBe("true");
  await userEvent.click(page.get("target"));
  await expect.poll(() => page.get("target").getAttribute("aria-expanded")).toBe("false");
  expect(heard).toEqual(["a", null]);
});

test("one press that turns a Toggle on and opens a Popover shows both at once while the load that the second started goes on", async () => {
  const load = Promise.withResolvers<string>();
  const [asked, setAsked] = createSignal(false);
  const Page = () => {
    const data = createMemo(() => (asked() ? load.promise : "before"));
    return (
      <>
        <Popover transitionProps={{ duration: 0 }} onChange={() => setAsked(true)}>
          <Popover.Target>
            {(given) => (
              <Toggle {...given} data-testid="target">
                Toggle
              </Toggle>
            )}
          </Popover.Target>
          <Popover.Dropdown>Dropdown</Popover.Dropdown>
        </Popover>
        <Loading fallback="...">
          <output data-testid="data">{data()}</output>
        </Loading>
      </>
    );
  };
  using page = shown(() => <Page />);
  await userEvent.click(page.get("target"));
  await frames(3);
  const says = ["aria-pressed", "aria-expanded"].map((name) =>
    page.get("target").getAttribute(name),
  );
  expect(says).toEqual(["true", "true"]);
  load.resolve("after");
  await expect.poll(() => page.get("data").textContent).toBe("after");
});

test("what an app writes as it hears a key and as it hears the value it holds lands in one go", async () => {
  const [keys, setKeys] = createSignal(0);
  const [value, setValue] = createSignal(10);
  const seen: (readonly number[])[] = [];
  using page = shown(() => {
    createEffect(
      () => [keys(), value()] as const,
      (now) => void seen.push(now),
    );
    return (
      <Slider
        thumbProps={{ "data-testid": "target" }}
        value={value()}
        onChange={(next) => setValue(next)}
        onKeyDown={() => setKeys((count) => count + 1)}
      />
    );
  });
  page.get("target").focus();
  await userEvent.keyboard("{ArrowRight}");
  await frames(2);
  expect(seen).toEqual([
    [0, 10],
    [1, 11],
  ]);
});

test("what a press brings to the page can change another value once it settles", async () => {
  const [second, setSecond] = createShownValue({ finalValue: false });
  const Brought = () => {
    onSettled(() => setSecond(true));
    return "brought";
  };
  using page = shown(() => {
    const [first, setFirst] = createShownValue({ finalValue: false });
    return (
      <button data-testid="target" type="button" onClick={() => setFirst(true)}>
        <Show when={first()}>
          <Brought />
        </Show>
        <Show when={second()}> and settled</Show>
      </button>
    );
  });
  await userEvent.click(page.get("target"));
  await expect.poll(() => page.get("target").textContent).toBe("brought and settled");
});

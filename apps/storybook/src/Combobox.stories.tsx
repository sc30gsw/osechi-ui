import {
  CheckIcon,
  Combobox,
  type ComboboxProps,
  createCombobox,
  createVirtualizedCombobox,
  type FloatingPosition,
  Group,
  InputBase,
  Pill,
  PillsInput,
  ScrollArea,
} from "@osechi/core";
import { createMemo, createSignal, createUniqueId, For, Show, untrack } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const fruits = ["Apple", "Banana", "Cherry", "Lemon", "Yuzu"] as const;

type Shown = ComboboxProps & { readonly startsOpen?: boolean; readonly searchable?: boolean };

function PicksAFruit(props: Shown) {
  const [value, setValue] = createSignal<string>("Pick a fruit");
  const combobox = createCombobox({
    defaultOpened: untrack(() => props.startsOpen),
    onDropdownClose: () => combobox.resetSelectedOption(),
  });
  return (
    <div style={{ padding: "13rem 12rem", "text-align": "center" }}>
      <Combobox
        store={combobox}
        width={200}
        {...props}
        onOptionSubmit={(picked, option) => {
          props.onOptionSubmit?.(picked, option);
          setValue(String(picked));
          combobox.closeDropdown();
        }}
      >
        <Combobox.Target targetType="button">
          <InputBase
            component="button"
            type="button"
            pointer
            aria-label={`Fruit: ${value()}`}
            w={200}
            rightSection={<Combobox.Chevron />}
            rightSectionPointerEvents="none"
            onClick={() => combobox.toggleDropdown()}
          >
            {value()}
          </InputBase>
        </Combobox.Target>
        <Combobox.Dropdown data-testid="dropdown">
          <Show when={props.searchable}>
            <Combobox.Search aria-label="Search" />
          </Show>
          <Combobox.Options aria-label="Fruits">
            <For each={fruits}>
              {(fruit) => <Combobox.Option value={fruit}>{fruit}</Combobox.Option>}
            </For>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    </div>
  );
}

const meta = {
  component: Combobox,
  argTypes: argTypesOf(Combobox),
  render: (args: ComboboxProps) => <PicksAFruit {...args} />,
} satisfies ComponentMeta<typeof Combobox>;

export default meta;

type Story = ComponentStory<typeof meta>;

const startsOpen = (args: ComboboxProps) => <PicksAFruit {...args} startsOpen />;

const target = () => screen.getByRole("combobox", { name: /^Fruit/ });
const dropdown = () => screen.queryByTestId("dropdown");
const option = (name: string) => screen.getByRole("option", { name });
const selected = () => document.querySelector("[data-combobox-selected]")?.textContent;
const part = (name: "arrow" | "overlay") =>
  document.querySelector<HTMLElement>(`.osechi-Popover-${name}`);

const settling = { timeout: 3000 };

async function shown(): Promise<HTMLElement> {
  const found = await screen.findByTestId("dropdown");
  await drawnIn(found);
  return found;
}

const isClosed = () =>
  waitFor(() => expect(dropdown()?.checkVisibility() ?? false).toBe(false), settling);

const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));

function pressesWhatStops(canvasElement: HTMLElement): void {
  const stops = document.createElement("i");
  stops.addEventListener("mousedown", (event) => event.stopPropagation());
  canvasElement.append(stops);
  stops.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  stops.remove();
}

export const Configurator: Story = configuratorOf(meta);

export const PicksWithThePointer: Story = {
  args: { onOptionSubmit: fn(), onOpen: fn() },
  play: async ({ args }) => {
    await userEvent.click(target());
    await shown();
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await userEvent.click(option("Lemon"));
    await isClosed();
    await expect(target()).toHaveTextContent("Lemon");
    await expect(args.onOptionSubmit).toHaveBeenCalledOnce();
  },
};

export const PicksWithTheKeys: Story = {
  args: { readOnly: false },
  play: async () => {
    target().focus();
    await userEvent.keyboard("{ArrowDown}");
    await shown();
    await expect(selected()).toBe("Apple");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(selected()).toBe("Cherry");
    await userEvent.keyboard("{Enter}");
    await isClosed();
    await expect(target()).toHaveTextContent("Cherry");
    await expect(target()).toHaveFocus();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async () => {
    target().focus();
    await userEvent.keyboard("{ArrowDown}");
    await aWhile();
    await isClosed();
  },
};

export const HoldsItsStore: Story = {
  args: {},
  play: async () => {
    await userEvent.click(target());
    await shown();
    await userEvent.click(target());
    await isClosed();
  },
};

export const KeepsAStoreOfItsOwn: Story = {
  args: { store: null },
  play: async () => {
    target().focus();
    await userEvent.keyboard("{ArrowDown}");
    await shown();
    await expect(selected()).toBe("Apple");
  },
};

export const ClosesOnAPressOutside: Story = {
  args: { onClose: fn(), onDismiss: fn() },
  render: startsOpen,
  play: async ({ args, canvasElement }) => {
    await shown();
    await userEvent.click(canvasElement);
    await isClosed();
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

export const KeepsTheSelectionOfTheKeysOnHover: Story = {
  args: { resetSelectionOnOptionHover: false },
  play: async () => {
    target().focus();
    await userEvent.keyboard("{ArrowDown}");
    await shown();
    await userEvent.hover(option("Yuzu"));
    await expect(selected()).toBe("Apple");
  },
};

export const DropsTheSelectionOfTheKeysOnHover: Story = {
  args: { resetSelectionOnOptionHover: true },
  play: async () => {
    target().focus();
    await userEvent.keyboard("{ArrowDown}");
    await shown();
    await userEvent.hover(option("Yuzu"));
    await expect(selected()).toBeUndefined();
  },
};

export const LargeWithARoomierDropdown: Story = {
  args: { size: "lg", dropdownPadding: 16 },
  render: startsOpen,
  play: async () => {
    await expect(getComputedStyle(await shown()).paddingTop).toBe("16px");
    await expect(getComputedStyle(option("Apple")).fontSize).toBe("18px");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await userEvent.click(target());
    await aWhile();
    await isClosed();
  },
};

export const Enabled: Story = {
  args: {
    disabled: false,
    onEnterTransitionEnd: fn(),
    onExitTransitionEnd: fn(),
    transitionProps: { transition: "pop", duration: 50 },
  },
  play: async ({ args }) => {
    await userEvent.click(target());
    await shown();
    await waitFor(() => expect(args.onEnterTransitionEnd).toHaveBeenCalledOnce());
    await userEvent.click(target());
    await isClosed();
    await waitFor(() => expect(args.onExitTransitionEnd).toHaveBeenCalledOnce());
  },
};

export const HearsAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: true },
  render: startsOpen,
  play: async ({ canvasElement }) => {
    await shown();
    pressesWhatStops(canvasElement);
    await isClosed();
  },
};

export const MissesAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: false },
  render: startsOpen,
  play: async ({ canvasElement }) => {
    await shown();
    pressesWhatStops(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

const search = () => screen.getByRole("textbox", { name: "Search" });

const withSearch = (args: ComboboxProps) => <PicksAFruit {...args} searchable />;

async function closesFromTheSearch(): Promise<void> {
  await userEvent.click(target());
  await shown();
  await userEvent.click(search());
  await expect(search()).toHaveFocus();
  await userEvent.click(option("Lemon"));
  await isClosed();
}

export const GivesFocusBack: Story = {
  args: { returnFocus: true },
  render: withSearch,
  play: async () => {
    await closesFromTheSearch();
    await waitFor(() => expect(target()).toHaveFocus());
  },
};

export const GivesNoFocusBack: Story = {
  args: { returnFocus: false },
  render: withSearch,
  play: async () => {
    await closesFromTheSearch();
    await aWhile();
    await expect(target()).not.toHaveFocus();
  },
};

const wideArrow = {
  arrowSize: 12,
  arrowOffset: 16,
  arrowRadius: 2,
  position: "bottom-start",
  withArrow: true,
} as const satisfies Story["args"];

export const WithAnArrowNearItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "side" },
  render: startsOpen,
  play: async () => {
    await shown();
    await expect(part("arrow")?.style.left).toBe("16px");
  },
};

export const WithAnArrowAtTheMiddleOfItsTarget: Story = {
  args: { ...wideArrow, arrowPosition: "center" },
  render: startsOpen,
  play: async () => {
    await shown();
    await expect(part("arrow")?.style.left).toContain("--arrow-offset");
  },
};

export const WithAnArrowMergedIntoItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "merge" },
  render: startsOpen,
  play: async () => {
    await expect(getComputedStyle(await shown()).borderTopLeftRadius).toBe("0px");
  },
};

export const WithAnArrow: Story = {
  args: { withArrow: true },
  render: startsOpen,
  play: async () => {
    await shown();
    await expect(part("arrow")).toBeVisible();
  },
};

export const WithoutAnArrow: Story = {
  args: { withArrow: false },
  render: startsOpen,
  play: async () => {
    await shown();
    await expect(part("arrow")).toBeNull();
  },
};

export const WithAnOverlay: Story = {
  args: { overlayProps: { blur: 2 }, withOverlay: true },
  render: startsOpen,
  play: async () => {
    await shown();
    const overlay = part("overlay");
    await expect(overlay && getComputedStyle(overlay).backdropFilter).toBe("blur(2px)");
  },
};

export const WithoutAnOverlay: Story = {
  args: { withOverlay: false },
  render: startsOpen,
  play: async () => {
    await shown();
    await expect(part("overlay")).toBeNull();
  },
};

export const WithItsOwnLook: Story = {
  args: { radius: "sm", shadow: "xl", width: 280, zIndex: 20 },
  render: startsOpen,
  play: async () => {
    const { borderTopLeftRadius, width, zIndex } = getComputedStyle(await shown());
    await expect({ borderTopLeftRadius, width, zIndex }).toEqual({
      borderTopLeftRadius: "4px",
      width: "280px",
      zIndex: "20",
    });
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    tags: ["play-fn"],
    args: { middlewares: { flip: false, shift: false }, position },
    render: startsOpen,
    play: async () => {
      await expect(await shown()).toHaveAttribute("data-position", position);
    },
  };
}

export const AtTop: Story = { ...placedAt("top"), play: placedAt("top").play };
export const AtTopStart: Story = { ...placedAt("top-start"), play: placedAt("top-start").play };
export const AtTopEnd: Story = { ...placedAt("top-end"), play: placedAt("top-end").play };
export const AtRight: Story = { ...placedAt("right"), play: placedAt("right").play };
export const AtRightStart: Story = {
  ...placedAt("right-start"),
  play: placedAt("right-start").play,
};
export const AtRightEnd: Story = { ...placedAt("right-end"), play: placedAt("right-end").play };
export const AtBottom: Story = { ...placedAt("bottom"), play: placedAt("bottom").play };
export const AtBottomStart: Story = {
  ...placedAt("bottom-start"),
  play: placedAt("bottom-start").play,
};
export const AtBottomEnd: Story = { ...placedAt("bottom-end"), play: placedAt("bottom-end").play };
export const AtLeft: Story = { ...placedAt("left"), play: placedAt("left").play };
export const AtLeftStart: Story = { ...placedAt("left-start"), play: placedAt("left-start").play };
export const AtLeftEnd: Story = { ...placedAt("left-end"), play: placedAt("left-end").play };

export const TwentyPixelsAway: Story = {
  args: { middlewares: { flip: false, shift: false }, offset: 20, position: "right" },
  render: startsOpen,
  play: async () => {
    const found = await shown();
    await waitFor(() =>
      expect(
        Math.round(found.getBoundingClientRect().left - target().getBoundingClientRect().right),
      ).toBe(20),
    );
  },
};

function movesTheTargetTo(top: string): void {
  const root = target().closest<HTMLElement>(".osechi-InputBase-root");
  Object.assign(root?.style ?? {}, { position: "fixed", left: "8rem", top });
  window.dispatchEvent(new Event("resize"));
}

export const KeepsItsSideWhileOpen: Story = {
  args: { onPositionChange: fn(), preventPositionChangeWhenVisible: true },
  render: startsOpen,
  play: async ({ args }) => {
    const found = await shown();
    movesTheTargetTo("20px");
    await aWhile();
    movesTheTargetTo("calc(100vh - 3rem)");
    await aWhile();
    await expect(found).toHaveAttribute("data-position", "bottom");
    await expect(args.onPositionChange).not.toHaveBeenCalled();
  },
};

export const ChangesItsSideWhileOpen: Story = {
  args: { onPositionChange: fn(), preventPositionChangeWhenVisible: false },
  render: startsOpen,
  play: async ({ args }) => {
    const found = await shown();
    movesTheTargetTo("calc(100vh - 3rem)");
    await waitFor(() => expect(found).toHaveAttribute("data-position", "top"));
    await expect(args.onPositionChange).toHaveBeenCalledWith("top");
  },
};

export const HiddenWhileItsTargetIsOutOfView: Story = {
  args: { hideDetached: true },
  render: startsOpen,
  play: async () => {
    const found = await shown();
    movesTheTargetTo("-20rem");
    await waitFor(() => expect(found).not.toBeVisible());
  },
};

export const ShownWhileItsTargetIsOutOfView: Story = {
  args: { hideDetached: false },
  render: startsOpen,
  play: async () => {
    const found = await shown();
    movesTheTargetTo("-20rem");
    await aWhile();
    await expect(found).toBeVisible();
  },
};

export const KeptWhileClosed: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: async () => {
    const found = dropdown();
    await expect(found).not.toBeVisible();
    await expect(found?.style.display).toBe("");
  },
};

export const KeptWhileClosedByItsStyle: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: async () => {
    await expect(dropdown()?.style.display).toBe("none");
  },
};

export const LeavesThePageWhileClosed: Story = {
  args: { keepMounted: false },
  play: async () => {
    await expect(dropdown()).toBeNull();
  },
};

export const InAPortal: Story = {
  args: { portalProps: { reuseTargetNode: false }, withinPortal: true },
  render: startsOpen,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shown())).toBe(false);
  },
};

export const InPlace: Story = {
  args: { withinPortal: false },
  render: startsOpen,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shown())).toBe(true);
  },
};

export const AsHighAsTheRoomItHas: Story = {
  args: { floatingHeight: "viewport" },
  render: (args) => {
    const combobox = createCombobox({ defaultOpened: true });
    return (
      <Combobox {...args} store={combobox}>
        <Combobox.Target>
          <InputBase aria-label="Number" w={200} />
        </Combobox.Target>
        <Combobox.Dropdown data-testid="dropdown">
          <Combobox.Options
            aria-label="Numbers"
            mah="var(--combobox-floating-options-max-height)"
            style={{ overflow: "auto" }}
          >
            <For each={Array.from({ length: 100 }, (_, index) => index + 1)}>
              {(number) => <Combobox.Option value={number}>{number}</Combobox.Option>}
            </For>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  },
  play: async () => {
    const found = await shown();
    await waitFor(() =>
      expect(found.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight),
    );
    await expect(found).toHaveAttribute("data-floating-height", "viewport");
  },
};

const isLike = (text: string) => (fruit: string) =>
  fruit.toLowerCase().includes(text.trim().toLowerCase());

function CompletesWhatIsTyped(props: ComboboxProps) {
  const [text, setText] = createSignal("");
  const combobox = createCombobox();
  const found = createMemo(() => fruits.filter(isLike(text())));
  return (
    <Combobox
      {...props}
      store={combobox}
      onOptionSubmit={(value) => {
        setText(String(value));
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target>
        <InputBase
          aria-label="Fruit"
          w={240}
          value={text()}
          onInput={(event) => {
            setText(event.currentTarget.value);
            combobox.openDropdown();
            combobox.updateSelectedOptionIndex();
          }}
          onFocus={() => combobox.openDropdown()}
          onBlur={() => combobox.closeDropdown()}
          rightSection={
            <Show when={text() !== ""} fallback={<Combobox.Chevron />}>
              <Combobox.ClearButton aria-label="Clear" onClear={() => setText("")} />
            </Show>
          }
          rightSectionPointerEvents={text() === "" ? "none" : "all"}
        />
      </Combobox.Target>
      <Combobox.Dropdown data-testid="dropdown" hidden={found().length === 0}>
        <Combobox.Options aria-label="Fruits">
          <For each={found()}>
            {(fruit) => <Combobox.Option value={fruit}>{fruit}</Combobox.Option>}
          </For>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}

export const Autocomplete: Story = {
  render: (args) => <CompletesWhatIsTyped {...args} />,
  play: async () => {
    const field = screen.getByRole("combobox", { name: "Fruit" });
    await userEvent.type(field, "an");
    await shown();
    await expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(field).toHaveValue("Banana");
    await isClosed();
  },
};

function PicksFromASearch(props: ComboboxProps) {
  const [text, setText] = createSignal("");
  const [value, setValue] = createSignal("Pick a fruit");
  const combobox = createCombobox({
    onDropdownOpen: () => combobox.focusSearchInput(),
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      combobox.focusTarget();
      setText("");
    },
  });
  const found = createMemo(() => fruits.filter(isLike(text())));
  return (
    <Combobox
      {...props}
      store={combobox}
      onOptionSubmit={(picked) => {
        setValue(String(picked));
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target targetType="button">
        <InputBase
          component="button"
          type="button"
          pointer
          aria-label={`Fruit: ${value()}`}
          w={240}
          rightSection={<Combobox.Chevron />}
          rightSectionPointerEvents="none"
          onClick={() => combobox.toggleDropdown()}
        >
          {value()}
        </InputBase>
      </Combobox.Target>
      <Combobox.Dropdown data-testid="dropdown">
        <Combobox.Search
          aria-label="Search"
          placeholder="Search"
          value={text()}
          onInput={(event) => {
            setText(event.currentTarget.value);
            combobox.updateSelectedOptionIndex();
          }}
        />
        <Combobox.Options aria-label="Fruits">
          <For each={found()} fallback={<Combobox.Empty>No fruit has that name</Combobox.Empty>}>
            {(fruit) => <Combobox.Option value={fruit}>{fruit}</Combobox.Option>}
          </For>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}

export const SearchInTheDropdown: Story = {
  render: (args) => <PicksFromASearch {...args} />,
  play: async () => {
    await userEvent.click(target());
    await shown();
    await waitFor(() => expect(search()).toHaveFocus());
    await userEvent.keyboard("durian");
    await expect(screen.getByText("No fruit has that name")).toBeVisible();
    await userEvent.clear(search());
    await userEvent.keyboard("yu{ArrowDown}{Enter}");
    await expect(target()).toHaveTextContent("Yuzu");
    await waitFor(() => expect(target()).toHaveFocus());
  },
};

function PicksSeveral(props: ComboboxProps) {
  const [picked, setPicked] = createSignal<readonly string[]>(["Apple", "Banana"]);
  const [search, setSearch] = createSignal("");
  const combobox = createCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
    onDropdownOpen: () => combobox.updateSelectedOptionIndex("active"),
  });
  const matching = createMemo(() =>
    fruits.filter((fruit) => fruit.toLowerCase().includes(search().trim().toLowerCase())),
  );
  const flip = (fruit: string) =>
    setPicked((before) =>
      before.includes(fruit) ? before.filter((each) => each !== fruit) : [...before, fruit],
    );
  return (
    <Combobox
      {...props}
      store={combobox}
      onOptionSubmit={(value) => {
        flip(String(value));
        if (search() === "") return;
        setSearch("");
        combobox.updateSelectedOptionIndex();
      }}
    >
      <Combobox.DropdownTarget>
        <PillsInput label="Fruits" w={320} onClick={() => combobox.openDropdown()}>
          <Pill.Group>
            <For each={picked()}>
              {(fruit) => (
                <Pill
                  withRemoveButton
                  removeButtonProps={{ "aria-label": `Remove ${fruit}` }}
                  onRemove={() => flip(fruit)}
                >
                  {fruit}
                </Pill>
              )}
            </For>
            <Combobox.EventsTarget>
              <PillsInput.Field
                placeholder="Search fruits"
                value={search()}
                onFocus={() => combobox.openDropdown()}
                onBlur={() => combobox.closeDropdown()}
                onInput={(event) => {
                  setSearch(event.currentTarget.value);
                  combobox.openDropdown();
                  combobox.updateSelectedOptionIndex();
                }}
                onKeyDown={(event) => {
                  if (event.key === "Backspace" && search() === "") {
                    setPicked((before) => before.slice(0, -1));
                  }
                }}
              />
            </Combobox.EventsTarget>
          </Pill.Group>
        </PillsInput>
      </Combobox.DropdownTarget>
      <Combobox.HiddenInput name="fruits" value={picked()} />
      <Combobox.Dropdown data-testid="dropdown">
        <Combobox.Options aria-label="Fruits" aria-multiselectable="true">
          <For each={matching()} fallback={<Combobox.Empty>No fruit has that name</Combobox.Empty>}>
            {(fruit) => (
              <Combobox.Option
                value={fruit}
                active={picked().includes(fruit)}
                aria-selected={picked().includes(fruit) ? "true" : "false"}
              >
                <Group gap="sm">
                  <CheckIcon size={12} style={{ opacity: picked().includes(fruit) ? 1 : 0 }} />
                  <span>{fruit}</span>
                </Group>
              </Combobox.Option>
            )}
          </For>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}

export const SeveralValues: Story = {
  render: (args) => <PicksSeveral {...args} />,
  play: async ({ canvasElement }) => {
    const field = screen.getByRole("combobox", { name: "Fruits" });
    const sent = () => canvasElement.querySelector<HTMLInputElement>("[name=fruits]")?.value;
    await userEvent.click(field);
    await shown();
    await userEvent.click(option("Cherry"));
    await expect(dropdown()).toBeVisible();
    await expect(option("Cherry")).toHaveAttribute("aria-selected", "true");
    await expect(sent()).toBe("Apple,Banana,Cherry");
    await userEvent.keyboard("yu");
    await expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(field).toHaveValue("");
    await expect(sent()).toBe("Apple,Banana,Cherry,Yuzu");
    await expect(screen.getAllByRole("option")).toHaveLength(fruits.length);
    await userEvent.keyboard("{Enter}");
    await expect(sent()).toBe("Apple,Banana,Cherry");
    await userEvent.keyboard("{Enter}");
    await expect(sent()).toBe("Apple,Banana,Cherry,Yuzu");
    await userEvent.keyboard("{Backspace}{Backspace}");
    await expect(sent()).toBe("Apple,Banana");
    await userEvent.keyboard("durian");
    await expect(screen.getByText("No fruit has that name")).toBeVisible();
    await userEvent.clear(field);
  },
};

function PicksOneOfMany(props: ComboboxProps) {
  const rows = 10_000;
  const height = 36;
  const listed = createUniqueId();
  const idOf = (index: number) => `${listed}-${index}`;
  const [selectedIndex, setSelectedIndex] = createSignal(-1);
  const [top, setTop] = createSignal(0);
  const [value, setValue] = createSignal("Pick a number");
  let viewport: HTMLDivElement | undefined;
  const combobox = createVirtualizedCombobox({
    totalOptionsCount: rows,
    getOptionId: idOf,
    selectedOptionIndex: selectedIndex,
    setSelectedOptionIndex: (index) => {
      setSelectedIndex(index);
      if (index !== -1) viewport?.scrollTo({ top: Math.max(0, index - 2) * height });
    },
    onSelectedOptionSubmit: (index) => {
      setValue(`Number ${index + 1}`);
      combobox.closeDropdown();
    },
  });
  const inView = createMemo(() => {
    const first = Math.max(0, Math.floor(top() / height) - 3);
    return Array.from({ length: Math.min(13, rows - first) }, (_, index) => first + index);
  });
  return (
    <Combobox
      {...props}
      store={combobox}
      onOptionSubmit={(index) => {
        setValue(`Number ${Number(index) + 1}`);
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target targetType="button">
        <InputBase
          component="button"
          type="button"
          pointer
          aria-label={`Number: ${value()}`}
          w={240}
          onClick={() => combobox.toggleDropdown()}
        >
          {value()}
        </InputBase>
      </Combobox.Target>
      <Combobox.Dropdown data-testid="dropdown">
        <Combobox.Options aria-label="Numbers">
          <ScrollArea.Autosize
            mah={220}
            viewportRef={(element) => {
              viewport = element;
            }}
            onScrollPositionChange={({ y }) => setTop(y)}
          >
            <div style={{ height: `${rows * height}px`, position: "relative" }}>
              <For each={inView()}>
                {(index) => (
                  <Combobox.Option
                    value={index}
                    id={idOf(index)}
                    selected={selectedIndex() === index}
                    aria-setsize={rows}
                    aria-posinset={index + 1}
                    pos="absolute"
                    top={index * height}
                    left={0}
                    right={0}
                    h={height}
                  >
                    {`Number ${index + 1}`}
                  </Combobox.Option>
                )}
              </For>
            </div>
          </ScrollArea.Autosize>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}

export const TenThousandOptions: Story = {
  render: (args) => <PicksOneOfMany {...args} />,
  play: async () => {
    const button = screen.getByRole("combobox", { name: /^Number/ });
    await userEvent.click(button);
    await shown();
    await userEvent.keyboard("{ArrowUp}");
    await waitFor(() => expect(selected()).toBe("Number 10000"));
    await userEvent.keyboard("{Enter}");
    await expect(button).toHaveTextContent("Number 10000");
  },
};

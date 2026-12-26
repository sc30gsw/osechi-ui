import {
  Combobox,
  createCombobox,
  createVirtualizedCombobox,
  InputBase,
  ScrollArea,
  TextInput,
} from "@osechi/core";
import { createMemo, createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const citrus = ["Lemon", "Orange", "Yuzu"] as const;
const orchard = ["Apple", "Cherry", "Pear"] as const;
const soldOut = "Orange";

const contains = (text: string) => (fruit: string) =>
  fruit.toLowerCase().includes(text.trim().toLowerCase());

const toggles = ["Large", "Read only", "Reset on hover", "Room for more"] as const;

type Toggle = (typeof toggles)[number];

function SearchableSelect() {
  const { has, flip } = createToggles<Toggle>([]);
  const [text, setText] = createSignal("");
  const [value, setValue] = createSignal<string | null>(null);
  const combobox = createCombobox({
    onDropdownOpen: () => combobox.focusSearchInput(),
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      combobox.focusTarget();
      setText("");
    },
  });
  const groups = createMemo(() =>
    (
      [
        ["Citrus", citrus],
        ["Orchard", orchard],
      ] as const
    )
      .map(([label, fruits]) => ({ label, fruits: fruits.filter(contains(text())) }))
      .filter(({ fruits }) => fruits.length > 0),
  );
  return (
    <form data-testid="combobox-select" style={{ padding: "1rem 1rem 22rem" }}>
      <Combobox
        store={combobox}
        size={has("Large") ? "lg" : "sm"}
        readOnly={has("Read only")}
        resetSelectionOnOptionHover={has("Reset on hover")}
        dropdownPadding={has("Room for more") ? 16 : undefined}
        portalProps={{ id: "combobox-portal", reuseTargetNode: false }}
        onOptionSubmit={(picked) => {
          setValue(String(picked));
          combobox.closeDropdown();
        }}
      >
        <Combobox.Target targetType="button" withExpandedAttribute>
          <InputBase
            component="button"
            type="button"
            pointer
            aria-label={`Fruit: ${value() ?? "Pick a fruit"}`}
            w={260}
            rightSection={
              <Show when={value() !== null} fallback={<Combobox.Chevron />}>
                <Combobox.ClearButton data-testid="combobox-clear" onClear={() => setValue(null)} />
              </Show>
            }
            rightSectionPointerEvents={value() === null ? "none" : "all"}
            onClick={() => {
              if (!has("Read only")) combobox.toggleDropdown();
            }}
          >
            {value() ?? "Pick a fruit"}
          </InputBase>
        </Combobox.Target>
        <Combobox.HiddenInput name="fruit" value={value()} />
        <Combobox.Dropdown ref={refOf("ComboboxDropdown")} data-testid="combobox-select-dropdown">
          <Combobox.Header ref={refOf("ComboboxHeader")}>Fruits in season</Combobox.Header>
          <Combobox.Search
            ref={refOf("ComboboxSearch")}
            aria-label="Search fruits"
            placeholder="Search"
            value={text()}
            onInput={(event) => {
              setText(event.currentTarget.value);
              combobox.updateSelectedOptionIndex();
            }}
          />
          <Combobox.Options ref={refOf("ComboboxOptions")} aria-label="Fruits">
            <Show when={groups().length === 0}>
              <Combobox.Empty>No fruit has that name</Combobox.Empty>
            </Show>
            <For each={groups()} keyed={({ label }) => label}>
              {(group) => (
                <Combobox.Group label={group().label}>
                  <For each={group().fruits}>
                    {(fruit) => (
                      <Combobox.Option
                        value={fruit}
                        active={fruit === value()}
                        disabled={fruit === soldOut}
                      >
                        {fruit}
                      </Combobox.Option>
                    )}
                  </For>
                </Combobox.Group>
              )}
            </For>
          </Combobox.Options>
          <Combobox.Footer ref={refOf("ComboboxFooter")}>Prices change every day</Combobox.Footer>
        </Combobox.Dropdown>
      </Combobox>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </form>
  );
}

function CompletedField() {
  const [text, setText] = createSignal("");
  const combobox = createCombobox({ loop: false });
  const fruits = createMemo(() => [...citrus, ...orchard].filter(contains(text())));
  return (
    <div data-testid="combobox-field" style={{ padding: "1rem 1rem 16rem" }}>
      <Combobox
        store={combobox}
        withinPortal={false}
        onOptionSubmit={(picked) => {
          setText(String(picked));
          combobox.closeDropdown();
        }}
      >
        <Combobox.Target>
          {(target) => (
            <TextInput
              {...target}
              label="Any fruit"
              w={260}
              value={text()}
              onInput={(event) => {
                setText(event.currentTarget.value);
                combobox.openDropdown();
                combobox.updateSelectedOptionIndex();
              }}
              onFocus={() => combobox.openDropdown()}
              onBlur={() => combobox.closeDropdown()}
            />
          )}
        </Combobox.Target>
        <Combobox.Dropdown data-testid="combobox-field-dropdown" hidden={fruits().length === 0}>
          <Combobox.Options aria-label="Matching fruits">
            <Combobox.Group ref={refOf("ComboboxGroup")} label="Suggestions">
              <For each={fruits()}>
                {(fruit) => <Combobox.Option value={fruit}>{fruit}</Combobox.Option>}
              </For>
            </Combobox.Group>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    </div>
  );
}

function NewBasket() {
  const [name, setName] = createSignal("");
  const [made, setMade] = createSignal("");
  const combobox = createCombobox();
  return (
    <div data-testid="combobox-basket" style={{ padding: "1rem 1rem 9rem" }}>
      <Combobox
        store={combobox}
        withinPortal={false}
        onOptionSubmit={() => {
          setMade(name());
          combobox.closeDropdown();
        }}
      >
        <Combobox.DropdownTarget>
          <div style={{ display: "flex", "align-items": "center", gap: "0.5rem", width: "20rem" }}>
            <Combobox.EventsTarget>
              <TextInput
                aria-label="Basket"
                w={200}
                value={name()}
                onInput={(event) => {
                  setName(event.currentTarget.value);
                  combobox.openDropdown();
                }}
                onBlur={() => combobox.closeDropdown()}
              />
            </Combobox.EventsTarget>
            <Combobox.ClearButton
              ref={refOf("ComboboxClearButton")}
              aria-label="Clear the basket"
              aria-hidden="false"
              onClear={() => setName("")}
            />
            <Combobox.Chevron ref={refOf("ComboboxChevron")} error={name() === ""} />
          </div>
        </Combobox.DropdownTarget>
        <Combobox.Dropdown data-testid="combobox-basket-dropdown">
          <Combobox.Empty ref={refOf("ComboboxEmpty")}>You have no basket yet</Combobox.Empty>
          <Combobox.Options aria-label="Baskets">
            <Combobox.Option ref={refOf("ComboboxOption")} value="new">
              {`Make the basket ${name()}`}
            </Combobox.Option>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
      <output data-testid="combobox-basket-made">{made()}</output>
    </div>
  );
}

const rowHeight = 36;
const numbers = 10_000;

function LongList() {
  const [selected, setSelected] = createSignal(-1);
  const [top, setTop] = createSignal(0);
  const [value, setValue] = createSignal("Pick a number");
  let viewport: HTMLDivElement | undefined;
  const pick = (index: number) => {
    setValue(`Number ${index + 1}`);
    combobox.closeDropdown();
  };
  const combobox = createVirtualizedCombobox({
    totalOptionsCount: numbers,
    getOptionId: (index) => `combobox-number-${index}`,
    selectedOptionIndex: selected,
    setSelectedOptionIndex: (index) => {
      setSelected(index);
      if (index !== -1) viewport?.scrollTo({ top: Math.max(0, index - 2) * rowHeight });
    },
    onSelectedOptionSubmit: pick,
  });
  const inView = createMemo(() => {
    const first = Math.max(0, Math.floor(top() / rowHeight) - 3);
    return Array.from({ length: Math.min(13, numbers - first) }, (_, index) => first + index);
  });
  return (
    <div data-testid="combobox-long" style={{ padding: "1rem 1rem 17rem" }}>
      <Combobox
        store={combobox}
        withinPortal={false}
        onOptionSubmit={(index) => pick(Number(index))}
      >
        <Combobox.Target targetType="button" withExpandedAttribute>
          <InputBase
            component="button"
            type="button"
            pointer
            aria-label={`Number: ${value()}`}
            w={260}
            onClick={() => combobox.toggleDropdown()}
          >
            {value()}
          </InputBase>
        </Combobox.Target>
        <Combobox.Dropdown data-testid="combobox-long-dropdown">
          <Combobox.Options aria-label="Numbers">
            <ScrollArea.Autosize
              mah={220}
              viewportRef={(element) => {
                viewport = element;
              }}
              onScrollPositionChange={({ y }) => setTop(y)}
            >
              <div style={{ height: `${numbers * rowHeight}px`, position: "relative" }}>
                <For each={inView()}>
                  {(index) => (
                    <Combobox.Option
                      value={index}
                      id={`combobox-number-${index}`}
                      selected={selected() === index}
                      aria-setsize={numbers}
                      aria-posinset={index + 1}
                      pos="absolute"
                      top={index * rowHeight}
                      left={0}
                      right={0}
                      h={rowHeight}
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
    </div>
  );
}

export function ComboboxSection() {
  return (
    <section id="combobox" aria-label="Combobox">
      <h2>Combobox</h2>
      <SearchableSelect />
      <CompletedField />
      <NewBasket />
      <LongList />
    </section>
  );
}

placeOnPage(ComboboxSection, 206);

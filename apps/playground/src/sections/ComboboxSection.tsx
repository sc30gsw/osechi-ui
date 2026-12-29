import {
  Button,
  Combobox,
  createCombobox,
  createComboboxTargetProps,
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
const market = ["Blueberry", "Fig", "Grape", "Mango", "Peach", "Plum"] as const;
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
        <Combobox.Target targetType="button">
          <InputBase
            component="button"
            type="button"
            pointer
            aria-label={`Fruit: ${value() ?? "Pick a fruit"}`}
            w={260}
            rightSection={
              <Show when={value()} fallback={<Combobox.Chevron />}>
                <Combobox.ClearButton
                  data-testid="combobox-clear"
                  aria-label="Clear the fruit"
                  aria-hidden="false"
                  tabindex={0}
                  onClear={() => {
                    setValue(null);
                    combobox.focusTarget();
                  }}
                />
              </Show>
            }
            rightSectionPointerEvents={value() ? "all" : "none"}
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
            rootRef={refOf("ComboboxSearch")}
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

const fieldToggles = [
  "Keys off",
  "ARIA off",
  "Open state off",
  "Offer my own names",
  "Outline",
] as const;

type FieldToggle = (typeof fieldToggles)[number];

function NewBasket() {
  const { has, flip } = createToggles<FieldToggle>([]);
  const [name, setName] = createSignal("");
  const [made, setMade] = createSignal("");
  const combobox = createCombobox();
  return (
    <div data-testid="combobox-basket" style={{ padding: "1rem" }}>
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
            <Combobox.EventsTarget
              class={{ outlined: has("Outline") }}
              autocomplete={has("Offer my own names") ? "nickname" : "off"}
              withAriaAttributes={!has("ARIA off")}
              withExpandedAttribute={!has("Open state off")}
              withKeyboardNavigation={!has("Keys off")}
            >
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
      <div style={{ "margin-top": "8rem" }}>
        <output data-testid="combobox-basket-made">{made()}</output>
        <ToggleButtons names={fieldToggles} has={has} flip={flip} />
      </div>
    </div>
  );
}

const severalToggles = [
  "Large icons",
  "Blue arrow",
  "Clear button off",
  "Error",
  "Success",
  "No keys",
  "No ARIA",
  "Fill the page",
  "Slashes in the form",
] as const;

type SeveralToggle = (typeof severalToggles)[number];

function CountButton(props: { count: number; onPress: () => void }) {
  const target = createComboboxTargetProps<HTMLButtonElement>({
    targetType: "button",
    withAriaAttributes: true,
    withExpandedAttribute: true,
    withKeyboardNavigation: true,
    onClick: () => props.onPress(),
  });
  return (
    <Button {...target} variant="default" aria-label={`Fruits: ${props.count} in the basket`}>
      {`${props.count} in the basket`}
    </Button>
  );
}

function SeveralFruits() {
  const { has, flip } = createToggles<SeveralToggle>([]);
  const [text, setText] = createSignal("");
  const [picked, setPicked] = createSignal<readonly string[]>([]);
  const [closings, setClosings] = createSignal(0);
  const combobox = createCombobox({ onDropdownClose: () => combobox.resetSelectedOption() });
  const fruits = createMemo(() => [...citrus, ...orchard, ...market].filter(contains(text())));
  const iconSize = () => (has("Large icons") ? "lg" : "sm");
  return (
    <div data-testid="combobox-several" style={{ padding: "1rem 1rem 38rem" }}>
      <Combobox
        store={combobox}
        withinPortal={false}
        floatingHeight={has("Fill the page") ? "viewport" : undefined}
        onClose={() => setClosings((count) => count + 1)}
        onOptionSubmit={(fruit) =>
          setPicked((now) =>
            now.includes(String(fruit))
              ? now.filter((each) => each !== fruit)
              : [...now, String(fruit)],
          )
        }
      >
        <Combobox.DropdownTarget>
          <div style={{ display: "flex", "align-items": "center", gap: "0.5rem", width: "20rem" }}>
            <CountButton count={picked().length} onPress={() => combobox.toggleDropdown()} />
            <Combobox.Chevron size={iconSize()} color={has("Blue arrow") ? "blue" : undefined} />
            <Combobox.ClearButton
              aria-label="Empty the basket"
              aria-hidden="false"
              size={iconSize()}
              variant="subtle"
              disabled={has("Clear button off")}
              onClear={() => setPicked([])}
            />
          </div>
        </Combobox.DropdownTarget>
        <Combobox.HiddenInput
          name="fruits"
          value={picked()}
          valuesDivider={has("Slashes in the form") ? "/" : ","}
        />
        <Combobox.Dropdown data-testid="combobox-several-dropdown">
          <Combobox.Header id="combobox-several-label">Pick any number</Combobox.Header>
          <Combobox.Search
            aria-label="Search the basket"
            value={text()}
            onInput={(event) => {
              setText(event.currentTarget.value);
              combobox.updateSelectedOptionIndex();
            }}
            error={has("Error")}
            success={has("Success")}
            withAriaAttributes={!has("No ARIA")}
            withKeyboardNavigation={!has("No keys")}
          />
          <Combobox.Options
            labelledBy="combobox-several-label"
            style={
              has("Fill the page")
                ? {
                    "max-height": "calc(var(--combobox-floating-options-max-height) - 6rem)",
                    overflow: "auto",
                  }
                : undefined
            }
          >
            <For each={fruits()}>
              {(fruit) => (
                <Combobox.Option value={fruit} active={picked().includes(fruit)}>
                  {fruit}
                </Combobox.Option>
              )}
            </For>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
      <output data-testid="combobox-several-closings">{`Closed from outside or by Escape in the list: ${closings()}`}</output>
      <ToggleButtons names={severalToggles} has={has} flip={flip} />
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
        <Combobox.Target targetType="button">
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
      <SeveralFruits />
      <LongList />
    </section>
  );
}

placeOnPage(ComboboxSection, 206);

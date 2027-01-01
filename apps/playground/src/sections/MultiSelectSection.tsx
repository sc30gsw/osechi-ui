import { Button, createMultiSelect, MultiSelect, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dishesByTheFirstLetters,
  multiSelectNames,
  multiSelectPortals,
  multiSelectSearchToggles,
  multiSelectSectionId,
  multiSelectToggles,
  tables,
} from "#/src/sections/multi-select-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toppings = [
  "Nori",
  {
    group: "Greens",
    items: ["Negi", "Corn", { value: "Menma", label: "Menma (sold out)", disabled: true }],
  },
  "Chashu",
];

const dishes = [
  { value: "gyoza", label: "Gyoza" },
  { value: "karaage", label: "Karaage" },
  { value: "kimchi", label: "Kimchi" },
  { value: "edamame", label: "Edamame" },
];

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

export function MultiSelectSection() {
  const { has, flip } = createToggles<(typeof multiSelectToggles)[number]>([]);
  const search = createToggles<(typeof multiSelectSearchToggles)[number]>([]);
  const [chosen, setChosen] = createSignal<readonly string[]>(["Nori", "Menma"]);
  const [heard, setHeard] = createSignal("nothing yet");
  const [sought, setSought] = createSignal("Table");
  const order = createMultiSelect({ defaultValue: ["gyoza", "kimchi"] });
  return (
    <section id={multiSelectSectionId} aria-label="MultiSelect">
      <h2>MultiSelect</h2>
      <ToggleButtons names={multiSelectToggles} has={has} flip={flip} />
      <form style={{ "max-width": "24rem", "padding-bottom": "16rem" }}>
        <Stack>
          <MultiSelect
            rootRef={refOf("MultiSelect")}
            label={multiSelectNames.live}
            description="Each choice becomes a pill"
            placeholder="Add a topping"
            data={toppings}
            value={chosen()}
            onChange={(next) => {
              setHeard(next.join(", ") || "no topping");
              if (!has("Refuse the toppings")) setChosen(next);
            }}
            onRemove={(topping) => setHeard(`without ${topping}`)}
            maxValues={has("Allow three toppings at most") ? 3 : undefined}
            onMaxValues={() => setHeard("no more than three")}
            hidePickedOptions={has("Hide what is chosen")}
            clearable={has("Let the toppings be cleared")}
            clearButtonProps={{ "aria-label": "Clear the toppings" }}
            readOnly={has("Only show the toppings")}
            disabled={has("Turn the toppings off")}
            wrapPills={!has("Keep the pills on one line")}
            maxDisplayedValues={has("Show two pills at most") ? 2 : undefined}
            maxDisplayedValuesContent={(hidden) => `and ${hidden} more`}
            renderPill={
              has("Draw my own pills")
                ? ({ option, onRemove, disabled }) => (
                    <Button
                      type="button"
                      size="compact-xs"
                      variant="light"
                      disabled={disabled}
                      onClick={onRemove}
                    >
                      {option.label}
                    </Button>
                  )
                : undefined
            }
            error={has("Say a topping is missing") ? "Choose one more topping" : undefined}
            size={has("Enlarge the toppings") ? "xl" : "sm"}
            comboboxProps={inThePortal(multiSelectPortals.live)}
          />
          <p>
            Toppings asked for: <output aria-label="Toppings asked for">{heard()}</output>
          </p>
          <ToggleButtons names={multiSelectSearchToggles} has={search.has} flip={search.flip} />
          <MultiSelect
            store={order}
            searchable
            withPillsReorder
            label={multiSelectNames.search}
            placeholder="Find a dish"
            data={dishes}
            clearSearchOnChange={!search.has("Keep the text after a choice")}
            filter={
              search.has("Find a dish by its first letters") ? dishesByTheFirstLetters : undefined
            }
            limit={3}
            nothingFoundMessage="No dish has this name"
            selectFirstOptionOnChange={search.has("Mark the first dish")}
            selectFirstOptionOnDropdownOpen={search.has("Mark the first dish")}
            openOnFocus={!search.has("Stay shut on the focus")}
            checkIconPosition={search.has("Move the ticks to the end") ? "right" : "left"}
            withCheckIcon={!search.has("Take the ticks away")}
            withAlignedLabels={search.has("Line the dishes up")}
            renderOption={
              search.has("Write the dishes in my way")
                ? ({ option, checked }) => `${option.label}${checked ? ", ordered" : ""}`
                : undefined
            }
            comboboxProps={inThePortal(multiSelectPortals.search)}
          />
          <Button type="button" onClick={() => order.setValue(["edamame"])}>
            Order only edamame
          </Button>
          <MultiSelect
            label={multiSelectNames.form}
            name="drinks"
            data={["Mugicha", "Ramune", "Calpis"]}
            defaultValue={["Mugicha", "Ramune"]}
            searchable
            defaultSearchValue="Ca"
            hiddenInputValuesDivider=" + "
            hiddenInputProps={{ id: "drinks-sent" }}
            clearable
            clearSectionMode="clear"
            onClear={() => setHeard("no drink")}
            chevronColor="blue"
            comboboxProps={inThePortal(multiSelectPortals.form)}
          />
          <MultiSelect
            searchable
            label={multiSelectNames.long}
            data={tables}
            searchValue={sought()}
            onSearchChange={(text) => {
              setHeard(`text ${text}`);
              setSought(text);
            }}
            onOptionSubmit={(table) => setHeard(`pressed ${table}`)}
            onDropdownOpen={(source) => setHeard(`opened by ${source}`)}
            onDropdownClose={(source) => setHeard(`closed by ${source}`)}
            defaultDropdownOpened={false}
            withScrollArea
            maxDropdownHeight={160}
            scrollAreaProps={{ type: "always" }}
            floatingHeight="viewport"
            scrollBehavior="instant"
            comboboxProps={inThePortal(multiSelectPortals.long)}
          />
        </Stack>
      </form>
    </section>
  );
}

placeOnPage(MultiSelectSection, 135.7);

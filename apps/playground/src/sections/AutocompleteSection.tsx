import { Autocomplete, Button, createAutocomplete, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  autocompleteNames,
  autocompletePortals,
  autocompleteSectionId,
  autocompleteToggles,
  streets,
} from "#/src/sections/autocomplete-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const towns = [
  "Hakone",
  {
    group: "Nagano",
    items: [
      "Karuizawa",
      "Hakuba",
      { value: "Togakushi", label: "Togakushi (full)", disabled: true },
    ],
  },
];

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

export function AutocompleteSection() {
  const { has, flip } = createToggles<(typeof autocompleteToggles)[number]>([]);
  const [town, setTown] = createSignal("Hakone");
  const [asked, setAsked] = createSignal("");
  const [pressed, setPressed] = createSignal("nothing");
  const street = createAutocomplete();
  return (
    <section id={autocompleteSectionId} aria-label="Autocomplete">
      <h2>Autocomplete</h2>
      <form style={{ "max-width": "24rem", "padding-bottom": "16rem" }}>
        <Stack>
          <Autocomplete
            rootRef={refOf("Autocomplete")}
            label={autocompleteNames.live}
            description="Any text will do, and the list helps"
            data={towns}
            value={town()}
            onChange={(next) => {
              setAsked(next || "no text");
              if (!has("Refuse the town")) setTown(next);
            }}
            clearable={has("Let the town be cleared")}
            clearButtonProps={{ "aria-label": "Clear the town" }}
            comboboxProps={inThePortal(autocompletePortals.live)}
            disabled={has("Turn the town off")}
            error={has("Show what is wrong with the town") ? "Nobody lives there" : undefined}
            readOnly={has("Only show the town")}
            selectFirstOptionOnChange={has("Mark the first town")}
            size={has("Enlarge the town") ? "xl" : "sm"}
          />
          <p>
            Asked for: <output aria-label="Asked for">{asked()}</output>
          </p>
          <Autocomplete
            store={street}
            label={autocompleteNames.store}
            data={streets}
            openOnFocus={!has("Keep the streets shut on focus")}
            filter={
              has("Find a street by its start")
                ? ({ options, search }) =>
                    options.filter((option) => "label" in option && option.label.startsWith(search))
                : undefined
            }
            renderOption={
              has("Write the streets with a number")
                ? ({ option }) => `${streets.indexOf(option.label) + 1}. ${option.label}`
                : undefined
            }
            onOptionSubmit={(value) => setPressed(String(value))}
            comboboxProps={inThePortal(autocompletePortals.store)}
          />
          <p>
            Pressed street: <output aria-label="Pressed street">{pressed()}</output>
          </p>
          <Button type="button" onClick={() => street.setValue("Take street 3")}>
            Write my street
          </Button>
          <Autocomplete
            label={autocompleteNames.form}
            name="dish"
            data={["Udon", "Tempura"]}
            defaultValue="Udon"
            comboboxProps={inThePortal(autocompletePortals.form)}
          />
        </Stack>
      </form>
      <ToggleButtons names={autocompleteToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(AutocompleteSection, 135);

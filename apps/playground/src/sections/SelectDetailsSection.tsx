import { Select, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  bowls,
  byTheFirstLetters,
  seats,
  selectDetailsNames,
  selectDetailsPortals,
  selectDetailsSectionId,
  selectDetailsToggles,
  teas,
} from "#/src/sections/select-details-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

export function SelectDetailsSection() {
  const { has, flip } = createToggles<(typeof selectDetailsToggles)[number]>([]);
  const [text, setText] = createSignal("");
  const [heard, setHeard] = createSignal("nothing");
  return (
    <section id={selectDetailsSectionId} aria-label="Select details">
      <h2>Select details</h2>
      <div style={{ "max-width": "24rem", "padding-bottom": "16rem" }}>
        <Stack>
          <Select
            label={selectDetailsNames.text}
            data={teas}
            searchable
            searchValue={text()}
            onSearchChange={(next) => setText(next)}
            openOnFocus={!has("Stay shut on focus")}
            selectFirstOptionOnChange={has("Mark the first tea")}
            selectFirstOptionOnDropdownOpen={has("Mark the first tea")}
            autoSelectOnBlur={has("Take the marked tea on leaving")}
            filter={has("Find by the first letters") ? byTheFirstLetters : undefined}
            limit={has("Show two teas at most") ? 2 : undefined}
            comboboxProps={inThePortal(selectDetailsPortals.text)}
          />
          <p>
            Text: <output aria-label="Text">{text()}</output>
          </p>
          <Select
            label={selectDetailsNames.look}
            data={bowls}
            defaultValue="Soup bowl"
            searchable
            defaultSearchValue="Soup"
            clearable
            clearButtonProps={{ "aria-label": "Clear the bowl" }}
            clearSectionMode={has("Show only the clear button") ? "clear" : "both"}
            loading={has("Load the bowls")}
            withCheckIcon={!has("Hide the tick")}
            withAlignedLabels={has("Line the bowls up")}
            chevronColor={has("Colour the arrow") ? "red" : undefined}
            renderOption={
              has("Write the bowls in my way")
                ? ({ option, checked }) => `${option.label}${checked ? ", on the table" : ""}`
                : undefined
            }
            hiddenInputProps={{ id: "select-details-hidden" }}
            onClear={() => setHeard("cleared")}
            onOptionSubmit={(bowl) => setHeard(`pressed ${bowl}`)}
            onDropdownOpen={(source) => setHeard(`opened by ${source}`)}
            onDropdownClose={(source) => setHeard(`closed by ${source}`)}
            comboboxProps={inThePortal(selectDetailsPortals.look)}
          />
          <p>
            Heard: <output aria-label="Heard">{heard()}</output>
          </p>
          <Select
            label={selectDetailsNames.long}
            data={seats}
            defaultDropdownOpened={false}
            dropdownOpened={has("Hold the seats open") ? true : undefined}
            withScrollArea={!has("Show every seat at once")}
            maxDropdownHeight={has("Show more seats") ? 320 : 160}
            scrollAreaProps={{ type: "always" }}
            floatingHeight={has("Take the room of the window") ? "viewport" : undefined}
            scrollBehavior={has("Move to a seat smoothly") ? "smooth" : "instant"}
            comboboxProps={inThePortal(selectDetailsPortals.long)}
          />
        </Stack>
      </div>
      <ToggleButtons names={selectDetailsToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(SelectDetailsSection, 135.5);

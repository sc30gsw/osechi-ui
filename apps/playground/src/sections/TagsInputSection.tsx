import { Button, createTagsInput, Stack, TagsInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  shelves,
  tagsInputNames,
  tagsInputPortals,
  tagsInputSectionId,
  tagsInputSuggestToggles,
  tagsInputToggles,
} from "#/src/sections/tags-input-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const seasonings = [
  "Shoyu",
  { group: "Sour", items: ["Ponzu", { value: "Yuzu", label: "Yuzu", disabled: true }] },
  "Shichimi",
  "Sansho",
];

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

export function TagsInputSection() {
  const { has, flip } = createToggles<(typeof tagsInputToggles)[number]>([]);
  const suggest = createToggles<(typeof tagsInputSuggestToggles)[number]>([]);
  const [labels, setLabels] = createSignal<readonly string[]>(["Quick", "Winter"]);
  const [heard, setHeard] = createSignal("nothing yet");
  const [sought, setSought] = createSignal("");
  const guests = createTagsInput({
    defaultValue: ["ume@example.com"],
    isValidTag: (address) => address.includes("@"),
    onInvalidTag: (address) => setHeard(`no address: ${address}`),
  });
  return (
    <section id={tagsInputSectionId} aria-label="TagsInput">
      <h2>TagsInput</h2>
      <ToggleButtons names={tagsInputToggles} has={has} flip={flip} />
      <form style={{ "max-width": "24rem", "padding-bottom": "16rem" }}>
        <Stack>
          <TagsInput
            rootRef={refOf("TagsInput")}
            label={tagsInputNames.live}
            description="Press Enter or type a comma after each one"
            placeholder="Add a label"
            value={labels()}
            onChange={(next) => {
              setHeard(next.join(", ") || "no label");
              if (!has("Refuse the labels")) setLabels(next);
            }}
            onRemove={(label) => setHeard(`without ${label}`)}
            maxTags={has("Allow four labels at most") ? 4 : undefined}
            onMaxTags={(label) => setHeard(`no room for ${label}`)}
            allowDuplicates={has("Let a label be there twice")}
            isDuplicate={
              has("Tell capitals apart") ? (label, all) => all.includes(label) : undefined
            }
            onDuplicate={(label) => setHeard(`${label} again`)}
            splitChars={has("End a label with a space") ? [" "] : undefined}
            acceptValueOnBlur={!has("Leave the text on the way out")}
            clearable={has("Let the labels be cleared")}
            clearButtonProps={{ "aria-label": "Clear the labels" }}
            readOnly={has("Only show the labels")}
            disabled={has("Turn the labels off")}
            wrapPills={!has("Keep the labels on one line")}
            maxDisplayedValues={has("Show two labels at most") ? 2 : undefined}
            maxDisplayedValuesContent={(hidden) => `and ${hidden} more`}
            renderPill={
              has("Draw my own labels")
                ? ({ value, onRemove, disabled }) => (
                    <Button
                      type="button"
                      size="compact-xs"
                      variant="light"
                      disabled={disabled}
                      onClick={onRemove}
                    >
                      {value}
                    </Button>
                  )
                : undefined
            }
            error={has("Say a label is missing") ? "Add one more label" : undefined}
            size={has("Enlarge the labels") ? "xl" : "sm"}
            comboboxProps={inThePortal(tagsInputPortals.live)}
          />
          <p>
            Labels asked for: <output aria-label="Labels asked for">{heard()}</output>
          </p>
          <ToggleButtons names={tagsInputSuggestToggles} has={suggest.has} flip={suggest.flip} />
          <TagsInput
            withPillsReorder
            label={tagsInputNames.suggest}
            placeholder="Add a seasoning"
            data={seasonings}
            searchValue={sought()}
            onSearchChange={(text) => setSought(text)}
            onOptionSubmit={(seasoning) => setHeard(`chose ${seasoning}`)}
            filter={
              suggest.has("Find a seasoning by its first letters")
                ? ({ options, search }) =>
                    options.filter(
                      (option) =>
                        "label" in option &&
                        option.label.toLowerCase().startsWith(search.toLowerCase()),
                    )
                : undefined
            }
            limit={4}
            selectFirstOptionOnChange={suggest.has("Mark the first seasoning")}
            selectFirstOptionOnDropdownOpen={suggest.has("Mark the first seasoning")}
            openOnFocus={!suggest.has("Stay shut until pressed")}
            renderOption={
              suggest.has("Write the seasonings in my way")
                ? ({ option }) => `A pinch of ${option.label}`
                : undefined
            }
            comboboxProps={inThePortal(tagsInputPortals.suggest)}
          />
          <TagsInput
            store={guests}
            label={tagsInputNames.mail}
            placeholder="Add an address"
            comboboxProps={inThePortal(tagsInputPortals.mail)}
          />
          <Button
            type="button"
            onClick={() => guests.addSplittedTags("matsu@example.com, take@example.com")}
          >
            Invite two more
          </Button>
          <TagsInput
            label={tagsInputNames.form}
            name="allergies"
            data={shelves}
            defaultValue={["Soba", "Ebi"]}
            defaultSearchValue="Spice"
            hiddenInputValuesDivider=" + "
            hiddenInputProps={{ id: "allergies-sent" }}
            clearable
            clearSectionMode="clear"
            onClear={() => setHeard("no allergy")}
            onDropdownOpen={(source) => setHeard(`opened by ${source}`)}
            onDropdownClose={(source) => setHeard(`closed by ${source}`)}
            defaultDropdownOpened={false}
            withScrollArea
            maxDropdownHeight={160}
            scrollAreaProps={{ type: "always" }}
            floatingHeight="viewport"
            scrollBehavior="instant"
            comboboxProps={inThePortal(tagsInputPortals.form)}
          />
        </Stack>
      </form>
    </section>
  );
}

placeOnPage(TagsInputSection, 135.8);

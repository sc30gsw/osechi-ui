import { Button, createSelect, Select, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  selectNames,
  selectPortals,
  selectSectionId,
  selectToggles,
} from "#/src/sections/select-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const cities = [
  "Tokyo",
  {
    group: "Kansai",
    items: ["Osaka", "Kyoto", { value: "Nara", label: "Nara (closed)", disabled: true }],
  },
];

const airports = [
  { value: "HND", label: "Haneda" },
  { value: "NRT", label: "Narita" },
  { value: "KIX", label: "Kansai" },
  { value: "CTS", label: "Chitose" },
  { value: "FUK", label: "Fukuoka" },
  { value: "OKA", label: "Naha" },
];

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

export function SelectSection() {
  const { has, flip } = createToggles<(typeof selectToggles)[number]>([]);
  const [city, setCity] = createSignal<string | null>("Osaka");
  const [asked, setAsked] = createSignal("");
  const airport = createSelect({ defaultValue: "HND" });
  return (
    <section id={selectSectionId} aria-label="Select">
      <h2>Select</h2>
      <form style={{ "max-width": "24rem", "padding-bottom": "16rem" }}>
        <Stack>
          <Select
            rootRef={refOf("Select")}
            label={selectNames.live}
            description="The library draws the list"
            data={cities}
            value={city()}
            onChange={(next) => {
              setAsked(next ?? "nothing");
              if (!has("Refuse the city")) setCity(next);
            }}
            allowDeselect={!has("Keep the chosen city")}
            checkIconPosition={has("Tick at the end") ? "right" : "left"}
            clearable={has("Let the city be cleared")}
            clearButtonProps={{ "aria-label": "Clear the city" }}
            comboboxProps={inThePortal(selectPortals.live)}
            disabled={has("Turn the field off")}
            error={has("Show what is wrong") ? "No flight goes there" : undefined}
            readOnly={has("Only show the city")}
            size={has("Enlarge the field") ? "xl" : "sm"}
          />
          <p>
            Asked for: <output>{asked()}</output>
          </p>
          <Select
            store={airport}
            searchable
            label={selectNames.search}
            data={airports}
            nothingFoundMessage="No airport has that name"
            comboboxProps={inThePortal(selectPortals.search)}
          />
          <Button type="button" onClick={() => airport.setValue("KIX")}>
            Fly from Kansai
          </Button>
          <Select
            label={selectNames.form}
            name="meal"
            data={["Bento", "Soba"]}
            defaultValue="Bento"
            comboboxProps={inThePortal(selectPortals.form)}
          />
        </Stack>
      </form>
      <ToggleButtons names={selectToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(SelectSection, 135);

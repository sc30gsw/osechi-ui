import { Button, Checkbox, CheckIcon, Group, Stack } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  checkboxCities,
  checkboxExtras,
  checkboxNames,
  checkboxSectionId,
  checkboxToggles,
} from "#/src/sections/checkbox-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function CheckboxSection() {
  const { has, flip } = createToggles<(typeof checkboxToggles)[number]>([]);
  const [wanted, setWanted] = createSignal(false);
  const [asked, setAsked] = createSignal("nothing");
  const [cities, setCities] = createSignal<string[]>(["Osaka"]);
  return (
    <section id={checkboxSectionId} aria-label="Checkbox">
      <h2>Checkbox</h2>
      <form style={{ "max-width": "24rem" }}>
        <Stack>
          <Checkbox
            rootRef={refOf("Checkbox")}
            label={checkboxNames.live}
            description="Once a month"
            checked={wanted()}
            onChange={(event) => {
              setAsked(event.currentTarget.checked ? "ticked" : "not ticked");
              if (!has("Refuse the tick")) setWanted(event.currentTarget.checked);
            }}
            indeterminate={has("Tick it partly")}
            readOnly={has("Make it read-only")}
            disabled={has("Turn it off")}
            error={has("Show its error") ? "We need an address first" : undefined}
            labelPosition={has("Put its label at the left") ? "left" : "right"}
            variant={has("Outline it") ? "outline" : "filled"}
            size={has("Enlarge it") ? "xl" : "sm"}
          />
          <p>
            Asked for: <output aria-label="Asked for">{asked()}</output>
          </p>
          <Checkbox label={checkboxNames.own} name="device" defaultChecked />
          <Checkbox label={checkboxNames.held} checked />
          <Checkbox.Group
            ref={refOf("CheckboxGroup")}
            label={checkboxNames.group}
            description="In the order you choose them"
            name="cities"
            value={cities()}
            onChange={(next) => setCities(next)}
            maxSelectedValues={has("Take two cities at most") ? 2 : undefined}
          >
            <Stack>
              <For each={checkboxCities}>{(city) => <Checkbox label={city} value={city} />}</For>
            </Stack>
          </Checkbox.Group>
          <p>
            <CheckIcon size={14} /> Chosen:{" "}
            <output aria-label="Chosen">{cities().join(", ")}</output>
          </p>
          <Checkbox.Group label={checkboxNames.cards} defaultValue={["Breakfast"]}>
            <Stack>
              <For each={checkboxExtras}>
                {(extra, index) => (
                  <Checkbox.Card
                    ref={(element) => {
                      if (index() === 0) refOf("CheckboxCard")(element);
                    }}
                    value={extra}
                    p="sm"
                  >
                    <Group>
                      <Checkbox.Indicator
                        ref={(element) => {
                          if (index() === 0) refOf("CheckboxIndicator")(element);
                        }}
                      />
                      {extra}
                    </Group>
                  </Checkbox.Card>
                )}
              </For>
            </Stack>
          </Checkbox.Group>
          <Button type="reset">Bring the first ticks back</Button>
        </Stack>
      </form>
      <ToggleButtons names={checkboxToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(CheckboxSection, 138);

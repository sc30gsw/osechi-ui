import { Button, Checkbox, Group, Link, Stack } from "@osechi/core";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createSignal, For, omit } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  checkboxSettingsNames,
  checkboxSettingsSectionId,
  checkboxSettingsToggles,
  meals,
} from "#/src/sections/checkbox-settings-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

function Star(props: ComponentProps<"svg"> & { indeterminate?: boolean }): JSX.Element {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="currentColor"
      aria-hidden="true"
      {...omit(props, "indeterminate")}
    >
      <path d="M6 1l1.5 3.2 3.5.4-2.6 2.4.7 3.5L6 8.8 2.9 10.5l.7-3.5L1 4.6l3.5-.4z" />
    </svg>
  );
}

export function CheckboxSettingsSection() {
  const { has, flip } = createToggles<(typeof checkboxSettingsToggles)[number]>([]);
  const [insured, setInsured] = createSignal(false);
  const [sent, setSent] = createSignal("nothing");
  return (
    <section id={checkboxSettingsSectionId} aria-label="Checkbox settings">
      <h2>Checkbox settings</h2>
      <form
        style={{ "max-width": "24rem" }}
        onSubmit={(event) => {
          event.preventDefault();
          const chosen = new FormData(event.currentTarget).get("meals");
          setSent(typeof chosen === "string" ? chosen : "nothing");
        }}
      >
        <Stack>
          <Checkbox
            label={
              <>
                I accept the{" "}
                <Link href={`#${checkboxSettingsSectionId}`}>{checkboxSettingsNames.link}</Link>
              </>
            }
            error={has("Show the error") ? "Accept them to go on" : undefined}
            withErrorStyles={!has("Hide the error's colours")}
            wrapperProps={
              has("Give the box a frame")
                ? { title: "Framed", style: { outline: "1px dashed currentColor" } }
                : undefined
            }
          />
          <Checkbox
            label={checkboxSettingsNames.star}
            defaultChecked
            icon={has("Use a star") ? Star : undefined}
            iconColor={has("Colour the mark") ? "yellow.3" : undefined}
          />
          <Checkbox.Card
            aria-label={checkboxSettingsNames.card}
            checked={insured()}
            onChange={(chosen) => setInsured(chosen)}
            indeterminate={has("Choose it partly")}
            withBorder={!has("Take its line away")}
            p="sm"
          >
            <Group>
              <Checkbox.Indicator />
              {checkboxSettingsNames.card}
            </Group>
          </Checkbox.Card>
          <Group>
            <Checkbox.Indicator
              role="img"
              aria-label={checkboxSettingsNames.indicator}
              checked={insured()}
              indeterminate={has("Choose it partly")}
            />
            {insured() ? "Insured" : "Not insured"}
          </Group>
          <Checkbox.Group
            label={checkboxSettingsNames.group}
            description="Choose any of them"
            name="meals"
            defaultValue={["Breakfast", "Dinner"]}
            required={has("Mark the group as required")}
            withAsterisk={has("Mark it with an asterisk") || undefined}
            error={has("Show the group's error") ? "Lunch is sold out" : undefined}
            readOnly={has("Make the group read-only")}
            hiddenInputValuesSeparator={has("Part the values with a slash") ? "/" : ","}
            hiddenInputProps={{ disabled: has("Turn the hidden field off") }}
          >
            <Stack>
              <For each={meals}>{(meal) => <Checkbox label={meal} value={meal} />}</For>
            </Stack>
          </Checkbox.Group>
          <Button type="submit">Send the meals</Button>
          <p>
            Sent: <output aria-label={checkboxSettingsNames.sent}>{sent()}</output>
          </p>
        </Stack>
      </form>
      <ToggleButtons names={checkboxSettingsToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(CheckboxSettingsSection, 139);

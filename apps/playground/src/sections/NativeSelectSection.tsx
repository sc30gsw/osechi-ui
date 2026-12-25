import { Button, NativeSelect, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  nativeSelectNames,
  nativeSelectSectionId,
  nativeSelectToggles,
} from "#/src/sections/native-select-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const cities = [
  "Tokyo",
  {
    group: "Kansai",
    items: ["Osaka", "Kyoto", { value: "Nara", label: "Nara (closed)", disabled: true }],
  },
];

export function NativeSelectSection() {
  const { has, flip } = createToggles<(typeof nativeSelectToggles)[number]>([]);
  const [city, setCity] = createSignal("Osaka");
  const [asked, setAsked] = createSignal("");
  return (
    <section id={nativeSelectSectionId} aria-label="NativeSelect">
      <h2>NativeSelect</h2>
      <form style={{ "max-width": "24rem" }}>
        <Stack>
          <NativeSelect
            rootRef={refOf("NativeSelect")}
            label={nativeSelectNames.live}
            description="The browser draws the list"
            data={cities}
            value={city()}
            onChange={(event) => {
              setAsked(event.currentTarget.value);
              if (!has("Refuse the choice")) setCity(event.currentTarget.value);
            }}
            disabled={has("Turn the select off")}
            error={has("Show the error") ? "We do not deliver there" : undefined}
            variant={has("Fill the select") ? "filled" : "default"}
            size={has("Enlarge the select") ? "xl" : "sm"}
            rightSection={has("Put a pin at the right") ? "📍" : undefined}
          />
          <p>
            Asked for: <output>{asked()}</output>
          </p>
          <NativeSelect
            label={nativeSelectNames.default}
            name="pickup"
            data={cities}
            defaultValue="Kyoto"
          />
          <NativeSelect
            label={nativeSelectNames.multiple}
            multiple
            multiline
            data={["Sapporo", "Sendai", "Fukuoka"]}
            defaultValue={["Sapporo", "Fukuoka"]}
            rightSection=" "
          />
          <NativeSelect label={nativeSelectNames.children} defaultValue="ja">
            <option value="en">English</option>
            <option value="ja">Japanese</option>
          </NativeSelect>
          <Button type="reset">Bring the first choices back</Button>
        </Stack>
      </form>
      <ToggleButtons names={nativeSelectToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(NativeSelectSection, 134);

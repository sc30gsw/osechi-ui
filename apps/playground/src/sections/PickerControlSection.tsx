import { PickerControl } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  pickerControlNames,
  pickerControlSectionId,
  pickerControlSettings,
} from "#/src/sections/picker-control-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function PickerControlSection() {
  const [chosen, setChosen] = createSignal(false);
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const settings = () =>
    Object.assign(
      {},
      ...pickerControlSettings
        .filter(({ name }) => given().includes(name))
        .map((setting) => setting.given),
    );

  return (
    <section id={pickerControlSectionId} aria-label="PickerControl">
      <h2>PickerControl</h2>
      <PickerControl
        ref={refOf("PickerControl")}
        selected={chosen()}
        onClick={() => setChosen((selected) => !selected)}
      >
        {pickerControlNames.chosen}
      </PickerControl>
      <PickerControl class="danger" px="md">
        {pickerControlNames.own}
      </PickerControl>
      <div
        dir="rtl"
        role="group"
        aria-label={pickerControlNames.rightToLeft}
        style={{ display: "flex" }}
      >
        <PickerControl selected inRange firstInRange>
          April
        </PickerControl>
        <PickerControl inRange>May</PickerControl>
        <PickerControl selected inRange lastInRange>
          June
        </PickerControl>
      </div>
      <div role="group" aria-label={pickerControlNames.settings}>
        <For each={pickerControlSettings}>
          {({ name }) => (
            <label>
              <input
                type="checkbox"
                checked={given().includes(name)}
                onChange={(event) => {
                  const { checked } = event.currentTarget;
                  setGiven((names) =>
                    checked ? [...names, name] : names.filter((other) => other !== name),
                  );
                }}
              />
              {name}
            </label>
          )}
        </For>
        <div style={{ width: "12rem" }}>
          <PickerControl {...settings()}>{pickerControlNames.tried}</PickerControl>
        </div>
      </div>
    </section>
  );
}

placeOnPage(PickerControlSection, 136);

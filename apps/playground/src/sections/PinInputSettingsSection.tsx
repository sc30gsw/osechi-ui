import { Button, PinInput, Stack } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  pinInputSettingsNames,
  pinInputSettingsSectionId,
  pinInputSettingsToggles,
} from "#/src/sections/pin-input-settings-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function PinInputSettingsSection() {
  const { has, flip } = createToggles<(typeof pinInputSettingsToggles)[number]>([]);
  const keyboard = () => {
    if (has("Ask for a decimal keyboard")) return "decimal";
    return has("Use the phone's dial pad") ? "tel" : undefined;
  };
  const [late, setLate] = createSignal(false);
  return (
    <section id={pinInputSettingsSectionId} aria-label="PinInput settings">
      <h2>PinInput settings</h2>
      <Stack>
        <PinInput
          aria-label={pinInputSettingsNames.live}
          oneTimeCode={!has("Offer no code from a message")}
          inputType={has("Use the phone's dial pad") ? "tel" : undefined}
          inputMode={keyboard()}
          placeholder={has("Show a mark in empty cells") ? "○" : undefined}
          ariaLabel={has("Name every cell") ? "One character of the bank code" : undefined}
        />
        <ToggleButtons names={pinInputSettingsToggles} has={has} flip={flip} />
        <Button aria-pressed={late() ? "true" : "false"} onClick={() => setLate((on) => !on)}>
          {pinInputSettingsNames.latePlace}
        </Button>
        <Show when={late()}>
          <PinInput aria-label={pinInputSettingsNames.late} autoFocus />
        </Show>
      </Stack>
    </section>
  );
}

placeOnPage(PinInputSettingsSection, 137);

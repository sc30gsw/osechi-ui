import { Button, Group, PinInput, Stack } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  pinDetailsNames,
  pinDetailsSectionId,
  pinDetailsSettings,
} from "#/src/sections/pin-input-details-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function PinInputDetailsSection() {
  const { has, flip } = createToggles<(typeof pinDetailsSettings)[number]>([]);
  const [asked, setAsked] = createSignal(false);
  const [sent, setSent] = createSignal("");
  let first: HTMLInputElement | undefined;
  return (
    <section id={pinDetailsSectionId} aria-label="PinInput details">
      <h2>PinInput details</h2>
      <Stack>
        <Group>
          <Button onClick={() => setAsked(true)}>{pinDetailsNames.ask}</Button>
          <Button onClick={() => first?.focus()}>{pinDetailsNames.first}</Button>
        </Group>
        <Show when={asked()}>
          <PinInput
            aria-label={pinDetailsNames.group}
            ariaLabel={pinDetailsNames.cell}
            autoFocus
            ref={(element) => {
              first = element;
            }}
            name="code"
            form={pinDetailsNames.form}
            hiddenInputProps={{ id: pinDetailsNames.hidden }}
            placeholder={has("Show a dash in each cell") ? "-" : ""}
            radius={has("Square the cells") ? 0 : undefined}
            oneTimeCode={has("Offer the code of a message")}
            inputMode={has("Show the telephone keys") ? "tel" : undefined}
            inputType={has("Make the cells passwords") ? "password" : undefined}
          />
        </Show>
        <form
          id={pinDetailsNames.form}
          onSubmit={(event) => {
            event.preventDefault();
            const code = new FormData(event.currentTarget).get("code");
            setSent(typeof code === "string" ? code : "");
          }}
        >
          <Button type="submit">{pinDetailsNames.send}</Button>
          <p>
            Sent: <output aria-label="Sent">{sent()}</output>
          </p>
        </form>
        <ToggleButtons names={pinDetailsSettings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(PinInputDetailsSection, 136.5);

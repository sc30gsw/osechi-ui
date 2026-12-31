import { Stack, Textarea, TextInput } from "@osechi/core";
import { Day } from "@osechi/dates";
import { Show } from "solid-js";
import { pageHasParameter } from "#/src/page-parameter.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  autofocusNames,
  autofocusSectionId,
  autofocusToggles,
  replyParameter,
} from "#/src/sections/autofocus-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function AutofocusSection() {
  const { has, flip } = createToggles<(typeof autofocusToggles)[number]>(
    pageHasParameter(replyParameter) ? ["Write a reply"] : [],
  );
  return (
    <section id={autofocusSectionId} aria-label="Autofocus">
      <h2>Autofocus</h2>
      <Stack>
        <TextInput label={autofocusNames.subject} />
        <ToggleButtons names={autofocusToggles} has={has} flip={flip} />
        <Show when={has("Write a reply")}>
          <Textarea label={autofocusNames.text} autofocus />
        </Show>
        <Show when={has("Pick a day")}>
          <Day date="2026-12-24" aria-label={autofocusNames.date} autofocus />
        </Show>
      </Stack>
    </section>
  );
}

placeOnPage(AutofocusSection, 137);

import { StatusIcon, type WorkStatus } from "@osechi/animated";
import { Button, Group, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  statusIconButtons,
  statusIconSectionId,
  type StatusIconToggle,
  statusIconToggles,
} from "#/src/sections/status-icon-setups.ts";
import { createToggles, namesOf, ToggleButtons } from "#/src/toggles.tsx";

export function StatusIconSection() {
  const [status, setStatus] = createSignal<WorkStatus>("waiting");
  const { has, flip } = createToggles<StatusIconToggle>([]);
  return (
    <section id={statusIconSectionId} aria-label="StatusIcon">
      <h2>StatusIcon</h2>
      <Stack>
        <Group>
          <StatusIcon
            ref={refOf("StatusIcon")}
            status={status()}
            label={has("Text tells it") ? undefined : `Upload ${status()}`}
            value={has("At 60%") ? 60 : undefined}
            size={has("Large") ? 64 : "xl"}
            color={has("Own colour") ? "violet" : undefined}
          />
          <Text>{`The upload is ${status()}.`}</Text>
        </Group>
        <Group>
          <For each={namesOf(statusIconButtons)}>
            {(name) => <Button onClick={() => setStatus(statusIconButtons[name])}>{name}</Button>}
          </For>
        </Group>
        <ToggleButtons names={statusIconToggles} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(StatusIconSection, 531);

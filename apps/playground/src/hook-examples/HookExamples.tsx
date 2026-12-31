import { Stack, Title } from "@osechi/core";
import type { Component } from "solid-js";
import { For } from "solid-js";

export type HookExampleSet = Readonly<Record<string, Component>>;

export function HookExamples(props: { of: HookExampleSet }) {
  return (
    <Stack gap="xl">
      <For each={Object.entries(props.of)}>
        {([hook, Example]) => (
          <div role="group" aria-label={hook}>
            <Title order={3}>{hook}</Title>
            <Example />
          </div>
        )}
      </For>
    </Stack>
  );
}

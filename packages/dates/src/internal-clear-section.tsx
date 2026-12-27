import type { JSX } from "@solidjs/web";
import { Group } from "@osechi/core";
import { rendersSomething } from "@osechi/core/authoring";
import { children, Show } from "solid-js";

export type ClearSectionMode = "both" | "rightSection" | "clear";

type ClearSectionProps = {
  readonly mode: ClearSectionMode;
  readonly clears: boolean;
  readonly button: JSX.Element;
  readonly rightSection: JSX.Element;
};

export function ClearSection(props: ClearSectionProps): JSX.Element {
  const section = children(() => (props.mode === "clear" ? undefined : props.rightSection));
  const showsButton = () => props.clears && props.mode !== "rightSection";
  const showsBoth = () => showsButton() && rendersSomething(section());
  return (
    <Show when={showsBoth()} fallback={showsButton() ? props.button : section()}>
      <Group gap={2} wrap="nowrap" pe="0.5rem">
        {props.button}
        {section()}
      </Group>
    </Show>
  );
}

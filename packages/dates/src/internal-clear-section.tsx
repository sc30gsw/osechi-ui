import type { JSX } from "@solidjs/web";
import { Group } from "@osechi/core";
import { rendersSomething } from "@osechi/core/authoring";
import { children, Show } from "solid-js";

export type ClearSectionMode = "both" | "rightSection" | "clear";

type ClearSectionProps = {
  readonly mode: ClearSectionMode;
  readonly clears: boolean;
  readonly button: JSX.Element;
  readonly loader: (place: { readonly beside: boolean }) => JSX.Element;
  readonly rightSection: JSX.Element;
};

export function ClearSection(props: ClearSectionProps): JSX.Element {
  const showsButton = () => props.clears && props.mode !== "rightSection";
  const given = children(() => (props.mode === "clear" ? undefined : props.rightSection));
  const loader = children(() => props.loader({ beside: showsButton() }));
  const section = () => (rendersSomething(loader()) ? loader() : given());
  const showsBoth = () => showsButton() && props.mode !== "clear" && rendersSomething(section());
  return (
    <Show when={showsBoth()} fallback={showsButton() ? props.button : section()}>
      <Group gap={2} wrap="nowrap" pe={8}>
        {props.button}
        {section()}
      </Group>
    </Show>
  );
}

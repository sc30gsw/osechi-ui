import type { JSX } from "@solidjs/web";
import { Group, Loader, type LoaderProps } from "@osechi/core";
import { rendersSomething } from "@osechi/core/authoring";
import { children, Show } from "solid-js";

export type ClearSectionMode = "both" | "rightSection" | "clear";

type ClearSectionProps = {
  readonly mode: ClearSectionMode;
  readonly clears: boolean;
  readonly button: JSX.Element;
  readonly loader: LoaderProps | undefined;
  readonly rightSection: JSX.Element;
};

export function ClearSection(props: ClearSectionProps): JSX.Element {
  const section = children(() =>
    props.mode === "clear" ? undefined : (
      <Show when={props.loader} fallback={props.rightSection}>
        {(loader) => <Loader {...loader()} />}
      </Show>
    ),
  );
  const showsBoth = () => props.clears && rendersSomething(section());
  return (
    <Show when={showsBoth()} fallback={props.clears ? props.button : section()}>
      <Group gap={2} wrap="nowrap" pe={8}>
        {props.button}
        {section()}
      </Group>
    </Show>
  );
}

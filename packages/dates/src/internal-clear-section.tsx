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
  const given = children(() => (props.mode === "clear" ? undefined : props.rightSection));
  const loader = () => (props.mode === "clear" ? undefined : props.loader);
  const isBesideAnother = () => Boolean(loader()) || rendersSomething(given());
  return (
    <Show when={props.clears} fallback={given()}>
      <Group
        gap={2}
        wrap="nowrap"
        justify={isBesideAnother() ? undefined : "center"}
        pe={isBesideAnother() ? 8 : undefined}
      >
        {props.button}
        <Show when={loader()} fallback={given()}>
          {(shown) => <Loader {...shown()} />}
        </Show>
      </Group>
    </Show>
  );
}

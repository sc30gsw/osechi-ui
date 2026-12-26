import type { JSX } from "@solidjs/web";
import { Group } from "@osechi/core";
import { rendersSomething } from "@osechi/core/authoring";
import { children, Match, Switch } from "solid-js";

export type ClearSectionMode = "both" | "rightSection" | "clear";

type ClearSectionProps = {
  readonly mode: ClearSectionMode;
  readonly clears: boolean;
  readonly button: JSX.Element;
  readonly rightSection: JSX.Element;
};

type ClearSectionShows = "button" | "section" | "both" | "nothing";

function clearSectionShows(
  mode: ClearSectionMode,
  clears: boolean,
  hasSection: boolean,
): ClearSectionShows {
  const button = clears && mode !== "rightSection";
  const section = hasSection && mode !== "clear";
  if (button) return section ? "both" : "button";
  return section ? "section" : "nothing";
}

export function ClearSection(props: ClearSectionProps): JSX.Element {
  const section = children(() => (props.mode === "clear" ? undefined : props.rightSection));
  const shows = () => clearSectionShows(props.mode, props.clears, rendersSomething(section()));
  return (
    <Switch>
      <Match when={shows() === "both"}>
        <Group gap={2} wrap="nowrap" pe="0.5rem">
          {props.button}
          {section()}
        </Group>
      </Match>
      <Match when={shows() === "button"}>{props.button}</Match>
      <Match when={shows() === "section"}>{section()}</Match>
    </Switch>
  );
}

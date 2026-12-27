import { Button, Group } from "@osechi/core";
import { createSignal, For } from "solid-js";

export function createToggles<Name extends string>(initial: readonly Name[]) {
  const [on, setOn] = createSignal<ReadonlySet<Name>>(new Set(initial));
  const flip = (name: Name) =>
    setOn((current) => {
      const next = new Set(current);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  const has = (name: Name) => on().has(name);
  return { has, flip };
}

export function ToggleButtons<Name extends string>(props: {
  names: readonly Name[];
  has: (name: Name) => boolean;
  flip: (name: Name) => void;
}) {
  return (
    <Group>
      <For each={props.names}>
        {(name) => (
          <Button
            aria-pressed={props.has(name) ? "true" : "false"}
            onClick={() => props.flip(name)}
          >
            {name}
          </Button>
        )}
      </For>
    </Group>
  );
}

export function propsOf<Name extends string, Props extends object>(
  setups: Readonly<Record<Name, Props>>,
  has: (name: Name) => boolean,
): Partial<Props> {
  return namesOf(setups)
    .filter(has)
    .reduce<Partial<Props>>((given, name) => ({ ...given, ...setups[name] }), {});
}

export const namesOf = <Name extends string>(setups: Readonly<Record<Name, unknown>>) =>
  Object.keys(setups) as Name[];

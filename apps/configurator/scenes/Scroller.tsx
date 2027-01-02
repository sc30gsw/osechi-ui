import { Button, Group, Scroller, type ScrollerProps } from "@osechi/core";
import { For } from "solid-js";

const teas = ["Sencha", "Gyokuro", "Matcha", "Hojicha", "Genmaicha", "Bancha", "Kukicha"];

export function Demo(props: ScrollerProps) {
  return (
    <Scroller {...props}>
      <Group gap="xs" wrap="nowrap">
        <For each={teas}>{(tea) => <Button variant="default">{tea}</Button>}</For>
      </Group>
    </Scroller>
  );
}

import { Button, Group, Stack } from "@osechi/core";
import { createListState } from "@osechi/primitives";
import { For } from "solid-js";
import { Readout } from "#/src/Readout.tsx";

const startingList = [
  { name: "Rice", amount: 1 },
  { name: "Miso", amount: 2 },
  { name: "Tofu", amount: 3 },
];

export function ListStateExample() {
  const [items, list] = createListState(startingList);
  const holds = (name: string) => items().some((item) => item.name === name);

  return (
    <Stack gap="sm">
      <ul>
        <For each={items()} keyed={(item) => item.name}>
          {(item, index) => (
            <li>
              <Group gap="xs">
                {item().amount} × {item().name}
                <Button
                  size="xs"
                  variant="default"
                  disabled={index() === 0}
                  onClick={() => list.reorder({ from: index(), to: index() - 1 })}
                >
                  Move {item().name} up
                </Button>
                <Button
                  size="xs"
                  variant="default"
                  onClick={() => list.setItemProp(index(), "amount", item().amount + 1)}
                >
                  One more {item().name}
                </Button>
                <Button size="xs" variant="default" onClick={() => list.remove(index())}>
                  Remove {item().name}
                </Button>
              </Group>
            </li>
          )}
        </For>
      </ul>
      <Group>
        <Button disabled={holds("Nori")} onClick={() => list.append({ name: "Nori", amount: 1 })}>
          Add Nori last
        </Button>
        <Button disabled={holds("Soba")} onClick={() => list.prepend({ name: "Soba", amount: 1 })}>
          Add Soba first
        </Button>
        <Button
          disabled={holds("Kombu")}
          onClick={() => list.insert(1, { name: "Kombu", amount: 1 })}
        >
          Add Kombu second
        </Button>
        <Button
          disabled={holds("Udon")}
          onClick={() => list.setItem(0, { name: "Udon", amount: 1 })}
        >
          Replace the first with Udon
        </Button>
        <Button onClick={() => list.swap({ from: 0, to: items().length - 1 })}>
          Swap first and last
        </Button>
        <Button onClick={list.shift}>Drop the first</Button>
        <Button onClick={list.pop}>Drop the last</Button>
        <Button onClick={() => list.apply((item) => ({ ...item, amount: item.amount * 2 }))}>
          Double every amount
        </Button>
        <Button
          onClick={() =>
            list.applyWhere(
              ({ amount }) => amount > 2,
              (item) => ({ ...item, amount: 2 }),
            )
          }
        >
          Lower amounts over 2 to 2
        </Button>
        <Button onClick={() => list.filter(({ amount }) => amount > 1)}>Keep amounts over 1</Button>
        <Button variant="default" onClick={() => list.setState(startingList)}>
          Start over
        </Button>
      </Group>
      <Readout
        label="List"
        value={items()
          .map(({ name, amount }) => `${amount} ${name}`)
          .join(", ")}
      />
    </Stack>
  );
}

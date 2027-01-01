import { Button, createVirtualRows, Group, Table } from "@osechi/core";
import { For, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

type Plant = { name: string; care?: string };
const plants = [
  { name: "Basil" },
  { name: "Carrot", care: "Thin in May" },
  { name: "Lettuce" },
  { name: "Mint" },
  { name: "Radish", care: "Water every day" },
  { name: "Spinach", care: "Sow again in June" },
  { name: "Tomato", care: "Tie to a stake" },
] satisfies readonly Plant[];
const plantAt = (index: number): Plant | undefined => plants[index % plants.length];
const keys = Array.from({ length: 5000 }, (_, index) => String(index + 1));
const headerRows = 1;

export function LongTableSection() {
  const { entries, scrollerRef, showRow } = createVirtualRows({
    keys: () => keys,
    estimateHeight: 45,
    headerHeight: 36,
  });
  return (
    <section id="long-table" aria-label="Long table">
      <h2>Long table</h2>
      <Table.ScrollContainer
        data-testid="long-table"
        minWidth={300}
        maxHeight={400}
        scrollAreaProps={{ viewportRef: scrollerRef }}
        mb="lg"
      >
        <Table
          aria-label="Every plant"
          aria-rowcount={keys.length + headerRows}
          layout="fixed"
          stickyHeader
          striped
        >
          <Table.Thead>
            <Table.Tr aria-rowindex={1}>
              <Table.Th scope="col">Number</Table.Th>
              <Table.Th scope="col">Plant</Table.Th>
              <Table.Th scope="col">Bed</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            <For each={entries()}>
              {(entry) =>
                entry.kind === "space" ? (
                  <tr aria-hidden="true">
                    <td colspan={3} style={{ height: `${entry.height}px`, padding: 0 }} />
                  </tr>
                ) : (
                  <Table.Tr ref={entry.ref} aria-rowindex={entry.index + 1 + headerRows}>
                    <Table.Td>{entry.key}</Table.Td>
                    <Table.Td>
                      {plantAt(entry.index)?.name}
                      <Show when={plantAt(entry.index)?.care}>{(care) => <div>{care()}</div>}</Show>
                    </Table.Td>
                    <Table.Td>{(entry.index % 12) + 1}</Table.Td>
                  </Table.Tr>
                )
              }
            </For>
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <Group>
        <Button onClick={() => showRow("2500", "start")}>Show plant 2500</Button>
        <Button onClick={() => showRow(String(keys.length))}>Show the last plant</Button>
      </Group>
    </section>
  );
}

placeOnPage(LongTableSection, 69);

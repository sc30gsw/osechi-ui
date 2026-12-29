import { Button, createVirtualRows, Table } from "@osechi/core";
import { For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const plants = ["Basil", "Carrot", "Lettuce", "Mint", "Radish", "Spinach", "Tomato"] as const;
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
                    <Table.Td>{plants[entry.index % plants.length]}</Table.Td>
                    <Table.Td>{(entry.index % 12) + 1}</Table.Td>
                  </Table.Tr>
                )
              }
            </For>
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <Button onClick={() => showRow("2500", "start")}>Show plant 2500</Button>
    </section>
  );
}

placeOnPage(LongTableSection, 69);

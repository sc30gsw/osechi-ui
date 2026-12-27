import { Table, type TableData } from "@osechi/core";
import { For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Transparent",
  "Line around",
  "Column lines",
  "No row lines",
  "Green lines",
  "Stripes",
  "Second row first",
  "Yellow stripes",
  "Fill on hover",
  "Blue on hover",
  "More space",
  "Even digits",
  "Fixed columns",
  "Caption on top",
  "Header stays",
  "Lower header",
  "Browser scrollbars",
  "Second harvest",
] as const;

type Toggle = (typeof toggles)[number];

const crops = [
  { name: "Basil", sown: "3 March", days: 60, weight: 1.1 },
  { name: "Carrot", sown: "10 March", days: 75, weight: 11.4 },
  { name: "Lettuce", sown: "17 March", days: 45, weight: 7.8 },
  { name: "Mint", sown: "24 March", days: 90, weight: 2.6 },
  { name: "Radish", sown: "31 March", days: 28, weight: 4.1 },
  { name: "Spinach", sown: "7 April", days: 40, weight: 5.9 },
  { name: "Tomato", sown: "14 April", days: 80, weight: 18.7 },
  { name: "Turnip", sown: "21 April", days: 55, weight: 9.3 },
] as const;

const heading = ["Crop", "Sown", "Days to harvest", "Kilograms"] as const;

function CropRows(props: { readonly count: number }) {
  return (
    <For each={crops.slice(0, props.count)}>
      {(crop) => (
        <Table.Tr>
          <Table.Td>{crop.name}</Table.Td>
          <Table.Td>{crop.sown}</Table.Td>
          <Table.Td>{crop.days}</Table.Td>
          <Table.Td>{crop.weight}</Table.Td>
        </Table.Tr>
      )}
    </For>
  );
}

function CropHeading() {
  return (
    <Table.Tr>
      <For each={heading}>{(name) => <Table.Th scope="col">{name}</Table.Th>}</For>
    </Table.Tr>
  );
}

const harvests = {
  first: {
    caption: "The first harvest",
    head: ["Bed", "Picked on", "Kilograms"],
    body: [
      ["North", "2 June", 14],
      ["South", "4 June", 21],
    ],
    foot: ["Both", "", 35],
  },
  second: {
    caption: "The second harvest",
    head: ["Bed", "Picked on", "Kilograms"],
    body: [
      ["North", "8 July", 9],
      ["South", "9 July", 16],
      ["East", "11 July", 12],
    ],
    foot: ["All three", "", 37],
  },
} satisfies Record<string, TableData>;

export function TableSection() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <section id="table" aria-label="Table">
      <h2>Table</h2>
      <Table
        ref={refOf("Table")}
        data-testid="table-live"
        variant={has("Transparent") ? "transparent" : undefined}
        withTableBorder={has("Line around")}
        withColumnBorders={has("Column lines")}
        withRowBorders={!has("No row lines")}
        borderColor={has("Green lines") ? "green" : undefined}
        striped={has("Second row first") ? "even" : has("Stripes")}
        stripedColor={has("Yellow stripes") ? "#fef08a" : undefined}
        highlightOnHover={has("Fill on hover")}
        highlightOnHoverColor={has("Blue on hover") ? "#bfdbfe" : undefined}
        horizontalSpacing={has("More space") ? "xl" : undefined}
        verticalSpacing={has("More space") ? "xl" : undefined}
        tabularNums={has("Even digits")}
        layout={has("Fixed columns") ? "fixed" : undefined}
        captionSide={has("Caption on top") ? "top" : undefined}
        mb="lg"
      >
        <Table.Caption ref={refOf("TableCaption")} data-testid="table-caption">
          What grows in the garden
        </Table.Caption>
        <Table.Thead ref={refOf("TableThead")} data-testid="table-head">
          <Table.Tr>
            <Table.Th ref={refOf("TableTh")} scope="col">
              Crop
            </Table.Th>
            <Table.Th scope="col">Sown</Table.Th>
            <Table.Th scope="col">Days to harvest</Table.Th>
            <Table.Th scope="col">Kilograms</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody ref={refOf("TableTbody")} data-testid="table-body">
          <CropRows count={3} />
          <Table.Tr ref={refOf("TableTr")}>
            <Table.Td ref={refOf("TableTd")}>Mint</Table.Td>
            <Table.Td>24 March</Table.Td>
            <Table.Td>90</Table.Td>
            <Table.Td>2.6</Table.Td>
          </Table.Tr>
        </Table.Tbody>
        <Table.Tfoot ref={refOf("TableTfoot")}>
          <Table.Tr>
            <Table.Th scope="row" colspan={3}>
              Together
            </Table.Th>
            <Table.Td>22.9</Table.Td>
          </Table.Tr>
        </Table.Tfoot>
      </Table>
      <Table.ScrollContainer
        ref={refOf("TableScrollContainer")}
        data-testid="table-scroller"
        minWidth={500}
        maxHeight={200}
        type={has("Browser scrollbars") ? "native" : "scrollarea"}
        tabindex={has("Browser scrollbars") ? 0 : undefined}
        scrollAreaProps={{ type: "auto" }}
        aria-label="Every crop"
        role="group"
        mb="lg"
      >
        <Table
          variant={has("Transparent") ? "transparent" : undefined}
          stickyHeader={has("Header stays")}
          stickyHeaderOffset={has("Lower header") ? 8 : undefined}
        >
          <Table.Thead data-testid="table-scrolled-head">
            <CropHeading />
          </Table.Thead>
          <Table.Tbody>
            <CropRows count={crops.length} />
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <Table variant="vertical" layout="fixed" withTableBorder mb="lg" data-testid="table-vertical">
        <Table.Tbody>
          <Table.Tr>
            <Table.Th scope="row" w={160}>
              Garden
            </Table.Th>
            <Table.Td>Behind the school</Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Th scope="row">Beds</Table.Th>
            <Table.Td>Three, facing south</Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Th scope="row">Watered</Table.Th>
            <Table.Td>Twice a day</Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>
      <Table
        data-testid="table-data"
        data={has("Second harvest") ? harvests.second : harvests.first}
        mb="lg"
      />
      <Table variant="transparent" withRowBorders={false} data-testid="table-renderer" mb="lg">
        <Table.DataRenderer
          data={{
            body: [
              ["Tools", "In the shed"],
              ["Water", "At the gate"],
            ],
          }}
        />
      </Table>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(TableSection, 68);

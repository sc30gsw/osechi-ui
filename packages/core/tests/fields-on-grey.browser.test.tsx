import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const {
  Accordion,
  Card,
  Checkbox,
  Combobox,
  createDataGrid,
  DataGrid,
  Input,
  Menu,
  Pill,
  PillsInput,
  Table,
  Tree,
} = library;

beforeAll(linkLibraryStylesheets);

const painted = (layers: readonly string[]) => {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  for (const layer of layers) {
    pen.fillStyle = layer;
    pen.fillRect(0, 0, 1, 1);
  }
  return [...pen.getImageData(0, 0, 1, 1).data];
};

function groundsOf(element: Element): readonly string[] {
  const behind = element.parentElement;
  return behind === null
    ? ["white"]
    : [...groundsOf(behind), getComputedStyle(behind).backgroundColor];
}

const standsOut = (element: Element) => {
  const { backgroundColor, boxShadow } = getComputedStyle(element);
  const grounds = groundsOf(element);
  const ground = painted(grounds);
  const difference = Math.max(
    ...painted([...grounds, backgroundColor]).map((level, channel) =>
      Math.abs(level - ground[channel]),
    ),
  );
  return boxShadow !== "none" || difference >= 10;
};

const box = () => <Checkbox.Indicator data-seen="" />;
const files = [{ value: "a", label: "A" }];

const scenes: Readonly<Record<string, () => JSX.Element>> = {
  "a pill in a PillsInput": () => (
    <PillsInput label="Skills">
      <Pill data-seen="">Solid</Pill>
    </PillsInput>
  ),
  "a box in the head of a Table": () => (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>{box()}</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td>Tea</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
  "a box in the head of a transparent Table": () => (
    <Table variant="transparent">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>{box()}</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td>Tea</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
  "the box that selects all rows of a DataGrid": () => (
    <DataGrid
      store={createDataGrid({
        data: [{ name: "Ada" }],
        columns: [{ id: "name", accessorKey: "name", header: "Name" }],
        withRowSelection: true,
      })}
    />
  ),
  "an input in the head of a Table": () => (
    <Table>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>
            <Input aria-label="Search" data-seen="" />
          </Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td>Tea</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
  "an input in the head of a DataGrid": () => (
    <DataGrid
      data={[{ name: "Ada" }]}
      columns={[
        {
          id: "name",
          accessorKey: "name",
          header: () => <Input aria-label="Search" data-seen="" />,
        },
      ]}
    />
  ),
  "an input in a striped row of a transparent Table": () => (
    <Table variant="transparent" striped highlightOnHover>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td>
            <Input aria-label="Name" data-seen="" />
          </Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
  "an input in a row of a Tree": () => (
    <Tree
      data={files}
      aria-label="Files"
      renderNode={() => <Input aria-label="Name" data-seen="" />}
    />
  ),
  "a box in the control of an Accordion": () => (
    <Accordion variant="contained">
      <Accordion.Item value="a">
        <Accordion.Control icon={box()}>Tea</Accordion.Control>
        <Accordion.Panel>Green</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  "a box in a row of a Tree": () => <Tree data={files} aria-label="Files" renderNode={box} />,
  "a box in a selected option": () => (
    <Combobox>
      <Combobox.Options>
        <Combobox.Option value="tea" selected>
          {box()}
        </Combobox.Option>
      </Combobox.Options>
    </Combobox>
  ),
  "a box in an option": () => (
    <Combobox>
      <Combobox.Options>
        <Combobox.Option value="tea">{box()}</Combobox.Option>
      </Combobox.Options>
    </Combobox>
  ),
  "a box in a Card that is a button": () => <Card component="button">{box()}</Card>,
  "a box in an item of a Menu": () => (
    <Menu opened withinPortal={false}>
      <Menu.Dropdown>
        <Menu.Item leftSection={box()}>Tea</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ),
};

const cases = Object.entries(scenes).flatMap(([name, view]) =>
  (["light", "dark"] as const).map((scheme) => [name, scheme, view] as const),
);

function shown(scheme: "light" | "dark", view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  host.dataset.osechiColorScheme = scheme;
  const dispose = render(() => <Card>{view()}</Card>, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
}

test.for(cases)(
  "%s inside a Card stands out at rest and under the mouse, %s",
  async ([, scheme, view]) => {
    const host = shown(scheme, view);
    await atRest();
    const seen = host.querySelector(
      "[data-seen], thead input, [role=columnheader] input",
    ) as HTMLElement;

    expect(standsOut(seen), "at rest").toBe(true);
    await userEvent.hover(seen, { force: true });
    await atRest();
    expect(standsOut(seen), "under the mouse").toBe(true);
  },
);

test.for(["light", "dark"] as const)(
  "a pill in a focused PillsInput inside a Card takes another colour and stands out while the pointer is on its remove button, %s",
  async (scheme) => {
    const host = shown(scheme, () => (
      <PillsInput label="Skills">
        <Pill withRemoveButton data-seen="">
          Solid
        </Pill>
        <PillsInput.Field />
      </PillsInput>
    ));
    const pill = host.querySelector("[data-seen]") as HTMLElement;
    await userEvent.unhover(pill);
    await atRest();
    const resting = getComputedStyle(pill).backgroundColor;
    host.querySelector("input")?.focus();
    await userEvent.hover(host.querySelector("button") as HTMLButtonElement);
    await atRest();

    expect(getComputedStyle(pill).backgroundColor).not.toBe(resting);
    expect(standsOut(pill)).toBe(true);
  },
);

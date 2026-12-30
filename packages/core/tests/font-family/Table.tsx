import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Table } = library;

const read = (name: string): Read[] => [["root", theApps, byTestId(name)]];

const reads = {
  Table: read("Table"),
  TableCaption: read("Table.Caption"),
  TableScrollContainer: read("Table.ScrollContainer"),
  TableTbody: read("Table.Tbody"),
  TableTd: read("Table.Td"),
  TableTfoot: read("Table.Tfoot"),
  TableTh: read("Table.Th"),
  TableThead: read("Table.Thead"),
  TableTr: read("Table.Tr"),
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const tableFontFamily: FontFamilySection = {
  markup: () => (
    <Table.ScrollContainer minWidth={100} data-testid="Table.ScrollContainer">
      <Table data-testid="Table">
        <Table.Caption data-testid="Table.Caption">Caption</Table.Caption>
        <Table.Thead data-testid="Table.Thead">
          <Table.Tr data-testid="Table.Tr">
            <Table.Th data-testid="Table.Th">Heading</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody data-testid="Table.Tbody">
          <Table.Tr>
            <Table.Td data-testid="Table.Td">Cell</Table.Td>
          </Table.Tr>
        </Table.Tbody>
        <Table.Tfoot data-testid="Table.Tfoot">
          <Table.Tr>
            <Table.Td>Foot</Table.Td>
          </Table.Tr>
        </Table.Tfoot>
      </Table>
    </Table.ScrollContainer>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}

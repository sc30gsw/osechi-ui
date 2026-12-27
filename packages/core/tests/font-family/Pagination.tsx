import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Pagination } = library;

const reads = {
  Pagination: [["root", theApps, byTestId("Pagination")]],
  PaginationControl: [["root", theToken, byTestId("Pagination.Control")]],
  PaginationDots: [["root", theToken, byTestId("Pagination.Dots")]],
  PaginationFirst: [["root", theToken, byTestId("Pagination.First")]],
  PaginationItems: [["root", theApps, byTestId("Pagination.Items")]],
  PaginationLabel: [["root", theToken, byTestId("Pagination.Label")]],
  PaginationLast: [["root", theToken, byTestId("Pagination.Last")]],
  PaginationNext: [["root", theToken, byTestId("Pagination.Next")]],
  PaginationPrevious: [["root", theToken, byTestId("Pagination.Previous")]],
  PaginationRoot: [["root", theApps, byTestId("Pagination.Root")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const paginationFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Pagination data-testid="Pagination" total={5} />
      <Pagination.Root data-testid="Pagination.Root" total={5} defaultValue={3}>
        <Pagination.First data-testid="Pagination.First" />
        <Pagination.Previous data-testid="Pagination.Previous" />
        <Pagination.Control data-testid="Pagination.Control">1</Pagination.Control>
        <Pagination.Dots data-testid="Pagination.Dots" />
        <Pagination.Items data-testid="Pagination.Items" />
        <Pagination.Label data-testid="Pagination.Label" />
        <Pagination.Next data-testid="Pagination.Next" />
        <Pagination.Last data-testid="Pagination.Last" />
      </Pagination.Root>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}

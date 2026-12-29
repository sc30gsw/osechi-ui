import type { JSX } from "@solidjs/web";
import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Pagination } = library;

const inAPagination = (control: () => JSX.Element) => ({
  view: () => <Pagination.Root total={3}>{control()}</Pagination.Root>,
});

export const paginationTouch: TouchCases = {
  "Pagination.Control": inAPagination(() => <Pagination.Control>1</Pagination.Control>),
  "Pagination.Control of the active page": inAPagination(() => (
    <Pagination.Control active>1</Pagination.Control>
  )),
  "Pagination.Next": inAPagination(() => <Pagination.Next />),
};

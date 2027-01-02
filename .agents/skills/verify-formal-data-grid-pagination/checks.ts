import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/data-grid-pagination/DataGridPagination.tla.ts";
const kernel = "packages/data-grid/src/internal-page-decisions.ts";
const pages = "packages/data-grid/src/internal-pagination.ts";
const replay = "packages/data-grid/tests/pagination-model.browser.test.tsx";
const settings = "packages/data-grid/tests/pagination.browser.test.tsx";
const everyStep =
  "a grid takes every step of the paging model: its page, the size of it and the numbers of the rows it shows are the model's";

const ruleBreak =
  (file: string) => (name: string, why: string, replace: string, by: string, rule: string) => ({
    name,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
    ],
  });
const kernelBreak = ruleBreak(kernel);
const modelBreak = ruleBreak(model);

const pageBreak = (name: string, why: string, file: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [replay] },
      expect: { fail: [{ file: replay, test: everyStep }] },
    },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    {
      tool: "vitest",
      files: ["tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [replay, settings] },
  ],
  breaks: [
    kernelBreak(
      "a page that has gone stays",
      "When the rows no longer reach the page, the grid shows the last page there is.",
      "Math.min(page, change.pageCount - 1)",
      "page",
      "aPageShowsARowWhileThereAreAny",
    ),
    kernelBreak(
      "a change of the rows leaves the page",
      "New records or another order show the first page again.",
      "if (change.startsAgain) return 0;",
      "",
      "aChangeOfTheRowsStartsAgain",
    ),
    kernelBreak(
      "a grid without rows goes to its first page",
      "Without rows there is no last page to go to, so the page waits for rows.",
      "change.pageCount > 0",
      "change.pageCount >= 0",
      "aPageStaysWhileThereAreNoRows",
    ),
    modelBreak(
      "the model's new size keeps the number of the page",
      "The model's rule on a new size must fail when the page keeps its number and not its first row.",
      "settle(Math.floor(first / size), false)",
      "settle(page, false)",
      "aNewSizeKeepsTheFirstRowInView",
    ),
    modelBreak(
      "the model's change goes back a page",
      "The model's rule that a page with rows stays must fail when a change moves it.",
      "page = settle(page, true);",
      "page = settle(Math.max(page - 1, 0), true);",
      "aPageThatStillHasRowsStays",
    ),
    modelBreak(
      "the model's change leaves a page that has gone",
      "The model's rule on a page that has gone must fail when a change does not settle the page.",
      "page = settle(page, true);",
      "page = startsAgain ? 0 : page;",
      "aPageThatHasGoneGivesTheLast",
    ),
    pageBreak(
      "a sort leaves the page",
      "The grid sees another order of the same records as a change.",
      pages,
      "(data !== before.data || sorting !== before.sorting)",
      "data !== before.data",
    ),
    pageBreak(
      "a new pageSize goes back to the first page",
      "A new size keeps the first row of the page in view.",
      pages,
      "table.setPageSize(pageSize)",
      "table.setPagination({ pageIndex: 0, pageSize })",
    ),
    pageBreak(
      "row numbers start again on each page",
      "The numbers go on over the pages.",
      "packages/data-grid/src/internal-pinning.ts",
      "const before = store.pagination.pageIndex * store.pagination.pageSize;",
      "const before = 0;",
    ),
  ],
});

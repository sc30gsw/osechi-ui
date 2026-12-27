import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.pagination;
const kernel = "packages/core/src/pagination-states.ts";
const edge = "packages/core/src/create-pagination-edge.ts";
const differential = "tests/formal-pagination-differential.test.ts";
const page = "packages/core/tests/pagination-model.browser.test.tsx";
const replay =
  "the pagination model takes, from each state it reaches, the steps that the kernel in packages/core/src/pagination-states.ts gives for a press, a page the app writes, a change of the pages, a switch and a move of focus";
const pageReplay = "a Pagination whose app holds the page takes every step of its model";

const modelBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

const pageBreak = (name: string, why: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file: edge, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [page] },
      expect: { fail: [{ file: page, test: pageReplay }] },
    },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    {
      name: "a blurred edge control that was not pressed takes focus",
      why: "Focus that sits nowhere is taken only for the control the user pressed.",
      edits: [
        {
          file: kernel,
          replace: '(edge.focus === "nowhere" && edge.pressed)',
          with: 'edge.focus === "nowhere"',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    pageBreak(
      "a press is remembered after focus moved on",
      "A press counts only while focus has not moved to another control or into the app.",
      ' && now.focusBefore !== "elsewhere"',
      "",
    ),
    pageBreak(
      "a disabled control keeps focus",
      "The active page takes the focus of an edge control that ends.",
      "        focusActivePage(edge, root);\n",
      "",
    ),
    modelBreak(
      "the model's ended control loses its focus",
      "The model's rule that the active page takes focus must fail when focus is lost.",
      'focus = edge \\/ (focus = "nowhere" /\\ owed = edge)',
      'focus = "nowhere" /\\ owed = edge',
      "Action property aFocusedEdgeThatEndsGivesItsFocusToTheActivePage is violated",
    ),
    modelBreak(
      "the model's pages take the focus of the app",
      "The model's rule that focus in the app is never taken must fail when a page takes it.",
      'focus = edge \\/ (focus = "nowhere" /\\ owed = edge)',
      'focus = edge \\/ (focus \\in {"nowhere", "elsewhere"} /\\ owed = edge)',
      "Action property focusInTheAppIsNeverTaken is violated",
    ),
    modelBreak(
      "the model's refused page moves",
      "The model's rule that only the app moves the page it holds must fail when a refused press moves it.",
      "  /\\ Become(page, total, disabled, OwedBy(focus))",
      "  /\\ Become(AskedBy(focus), total, disabled, OwedBy(focus))",
      "Action property onlyTheAppMovesThePageItHolds is violated",
    ),
  ],
});

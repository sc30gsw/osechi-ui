import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.pagination;
const kernel = "packages/core/src/pagination-states.ts";
const edge = "packages/core/src/create-pagination-edge.ts";
const focus = "packages/core/src/pagination-focus.ts";
const pressed = "packages/core/src/pagination-pressed.ts";
const differential = "tests/formal-pagination-differential.test.ts";
const page = "packages/core/tests/pagination-model.browser.test.tsx";
const replay =
  "the pagination model takes, from each state it reaches, the steps that the kernel in packages/core/src/pagination-states.ts gives for a press, a page the app writes, a change of the pages, a switch and a move of focus";
const pageReplay = "a Pagination whose app holds the page takes every step of its model";
const presses = "packages/core/tests/pagination.browser.test.tsx";
const refusedPressForgotten = (after: string) =>
  `a press on the next control that the app refuses is forgotten after ${after}, so a page the app gives later takes no focus`;

const modelBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

const pageBreak = (
  name: string,
  why: string,
  file: string,
  replace: string,
  fails: { readonly file: string; readonly test: string },
) => ({
  name,
  why,
  edits: [{ file, replace, with: "" }],
  steps: [
    { run: { tool: "vitest" as const, files: [fails.file] }, expect: { fail: [fails] } },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page, presses] },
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
      "A press counts only until focus moves to another control or into the app.",
      pressed,
      '      page.addEventListener("focusin", forget, { capture: true, signal });\n',
      { file: presses, test: refusedPressForgotten("a blur and a visit to a field") },
    ),
    pageBreak(
      "a press is remembered after a press on the page",
      "A press counts only until the user presses elsewhere.",
      pressed,
      '      page.addEventListener("pointerdown", forget, { capture: true, signal });\n',
      { file: presses, test: refusedPressForgotten("a press on the page around it") },
    ),
    pageBreak(
      "a press is remembered after focus moved on in a shadow root",
      "The document hears no move of focus between two elements of one shadow root.",
      pressed,
      "          if (relatedTarget !== null) forget();\n",
      {
        file: presses,
        test: "inside a shadow root a refused press is forgotten once focus moves to a field of that root",
      },
    ),
    pageBreak(
      "a disabled control keeps focus",
      "The active page takes the focus of an edge control that ends.",
      edge,
      "        focusActivePage(edge, root);\n",
      { file: page, test: pageReplay },
    ),
    pageBreak(
      "a page that goes loses its focus",
      "The page in its place, or the last one, takes the focus of a page that goes.",
      focus,
      "    next?.focus({ preventScroll: true });\n",
      { file: page, test: pageReplay },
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
      'focus = edge \\/ (focus = "elsewhere") \\/ (focus = "nowhere" /\\ owed = edge)',
      "Action property focusInTheAppIsNeverTaken is violated",
    ),
    modelBreak(
      "the model's refused press is remembered after focus moved on",
      "The model's rule that a move of focus ends the wait must fail when the press stays remembered.",
      '  /\\ owed\' = IF place = "nowhere" THEN owed ELSE "none"',
      "  /\\ owed' = owed",
      "Action property aRefusedPressIsForgottenOnceFocusMovesOn is violated",
    ),
    modelBreak(
      "the model's page that goes loses its focus",
      "The model's rule that the last page takes the focus of a page that goes must fail when focus is lost.",
      "  ELSE IF focus \\in Pages /\\ ~off /\\ NumberOf(focus) > end THEN ControlOf(end)\n",
      "",
      "Action property aFocusedPageThatGoesGivesItsFocusToTheLastPage is violated",
    ),
    modelBreak(
      "the model's refused page moves",
      "The model's rule that a refused press moves nothing must fail when a refused press moves it.",
      "  /\\ Become(page, total, disabled, OwedBy(focus))",
      "  /\\ Become(AskedBy(focus), total, disabled, OwedBy(focus))",
      "Action property aRefusedPressMovesNothing is violated",
    ),
  ],
});

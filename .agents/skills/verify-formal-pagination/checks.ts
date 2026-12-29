import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/pagination/Pagination.tla.ts";
const kernel = "packages/core/src/pagination-states.ts";
const edge = "packages/core/src/create-pagination-edge.ts";
const focus = "packages/core/src/pagination-focus.ts";
const pressed = "packages/core/src/pagination-pressed.ts";
const page = "packages/core/tests/pagination-model.browser.test.tsx";
const pageReplay = "a Pagination whose app holds the page takes every step of its model";
const presses = "packages/core/tests/pagination.browser.test.tsx";
const refusedPressForgotten = (after: string) =>
  `a press on the next control that the app refuses is forgotten after ${after}, so a page the app gives later takes no focus`;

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
    {
      tool: "vitest",
      files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [page, presses] },
  ],
  breaks: [
    kernelBreak(
      "a blurred edge control that was not pressed takes focus",
      "Focus that sits nowhere is taken only for the control the user pressed.",
      '(edge.focus === "nowhere" && edge.pressed)',
      'edge.focus === "nowhere"',
      "focusThatNobodyIsOwedStaysNowhere",
    ),
    kernelBreak(
      "an edge control that ends keeps no focus for the active page",
      "The active page takes the focus of an edge control that ends.",
      'edge.focus === "control" || ',
      "",
      "aFocusedEdgeThatEndsGivesItsFocusToTheActivePage",
    ),
    kernelBreak(
      "the focus of a page that goes is lost",
      "The page in its place, or the last one, takes the focus of a page that goes.",
      "controls[place] ?? controls.at(-1)",
      "controls[place]",
      "aFocusedPageThatGoesGivesItsFocusToTheLastPage",
    ),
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
      "the model's pages take the focus of the app",
      "The model's rule that focus in the app is never taken must fail when a page takes it.",
      'return focus === "nowhere" ? "nowhere" : "elsewhere";',
      'if (focus === "elsewhere") return "control";\n  return focus === "nowhere" ? "nowhere" : "elsewhere";',
      "focusInTheAppIsNeverTaken",
    ),
    modelBreak(
      "the model's refused press is remembered after focus moved on",
      "The model's rule that a move of focus ends the wait must fail when the press stays remembered.",
      '  if (place !== "nowhere") owed = "none";\n',
      "",
      "onlyAPressThatWaitsIsOwed",
    ),
    modelBreak(
      "the model's refused page moves",
      "The model's rule that a refused press moves nothing must fail when a refused press moves it.",
      "  press(page);\n",
      "  press(asked());\n",
      "aRefusedPressMovesNothing",
    ),
  ],
});

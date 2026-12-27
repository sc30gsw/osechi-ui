import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.heldText;
const kernel = "packages/core/src/held-text-states.ts";
const hook = "packages/core/src/create-held-text.ts";
const differential = "tests/formal-held-text-differential.test.ts";
const page = "packages/core/tests/held-text-model.browser.test.tsx";
const replay =
  "the held text model takes, from each state it reaches, the steps that the kernel in packages/core/src/held-text-states.ts gives for typing, leaving the field, a composition, a look, a write and leaving the page";
const pageReplay =
  "a TextInput takes every step of its model from every state, reached from every start: the text that shows, also while it is composed and once the field has left";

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
  edits: [{ file: hook, replace, with: by }],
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
      name: "an app that hears no edit loses the text",
      why: "An app that gives an onChange or no onInput hears of the whole text when the user leaves the field, so the field keeps it until then.",
      edits: [
        { file: kernel, replace: "!looksAfterEdits || unfinished", with: "unfinished" },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the shown text wins",
      why: "A look shows the text the app holds.",
      edits: [{ file: kernel, replace: "return sameNumber ? shown : text;", with: "return shown;" }],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    pageBreak(
      "refused text stays",
      "The field looks at the app's text after an edit, so text the app refuses goes.",
      'if (when === "now") queueMicrotask(() => look(control, erasesAhead(event)));',
      "",
    ),
    pageBreak(
      "a look writes over text being composed",
      "A look that comes while text is composed leaves it alone.",
      "if (composedIn === control || !control.isConnected) return;",
      "if (!control.isConnected) return;",
    ),
    pageBreak(
      "a field that left is written",
      "A look that comes after the field has left writes nothing.",
      "if (composedIn === control || !control.isConnected) return;",
      "if (composedIn === control) return;",
    ),
    modelBreak(
      "the model's edit owes no look",
      "The model's rule that a field at rest shows the app's text must fail when an edit owes no look.",
      "owedNow' = (hears = \"input\" /\\ ~composing)",
      "owedNow' = FALSE",
      "Invariant aFieldAtRestShowsTheHeldText is violated",
    ),
    modelBreak(
      "the model's composition owes no look",
      "The model's rule that a field at rest shows the app's text must fail when the end of a composition owes no look.",
      "owedLater' = (owedLater \\/ hears = \"input\")",
      "owedLater' = owedLater",
      "Invariant aFieldAtRestShowsTheHeldText is violated",
    ),
  ],
});

import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/held-text/HeldText.tla.ts";
const kernel = "packages/core/src/held-text-states.ts";
const hook = "packages/core/src/create-held-text.ts";
const page = "packages/core/tests/held-text-model.browser.test.tsx";
const pageReplay =
  "a TextInput takes every step of its model from every state, reached from every start: the text that shows, also while it is composed and once the field has left";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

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
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    {
      name: "an app that hears no edit loses the text",
      why: "An app that gives an onChange hears of the whole text when the user leaves the field, so the field keeps it until then.",
      edits: [
        { file: kernel, replace: "!looksAfterEdits || unfinished", with: "unfinished" },
      ],
      steps: [modelRun("onlyAnEditTheAppHearsOwesALookAtOnce")],
    },
    {
      name: "the shown text wins",
      why: "A look shows the text the app holds.",
      edits: [{ file: kernel, replace: "return sameNumber ? shown : text;", with: "return shown;" }],
      steps: [modelRun("aLookShowsTheHeldTextAndLeavesTheRest")],
    },
    {
      name: "a look comes in the middle of a composition",
      why: "Text being composed is looked at once the composition ends, and not before.",
      edits: [{ file: kernel, replace: '  if (composing) return "none";\n', with: "" }],
      steps: [modelRun("onlyAnEditTheAppHearsOwesALookAtOnce")],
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
    {
      name: "the model's look is never taken",
      why: "The model's rule that an owed look comes must fail when nothing makes the look happen.",
      edits: [{ file: model, replace: "/** @fair */\nexport const look", with: "export const look" }],
      steps: [modelRun("aLookOwedNowComes")],
    },
    {
      name: "the model's field still owes a look after it left",
      why: "The model's rule that a field that left owes nothing must fail when the look stays owed.",
      edits: [{ file: model, replace: "  composing = false;\n  owedLater = false;", with: "  composing = false;" }],
      steps: [modelRun("aFieldThatLeftOwesNothing")],
    },
  ],
});

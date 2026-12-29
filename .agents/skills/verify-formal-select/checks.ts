import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/select/Select.tla.ts";
const kernel = "packages/core/src/select-states.ts";
const component = "packages/core/src/Select.tsx";
const store = "packages/core/src/create-select.ts";
const page = "packages/core/tests/select-model.browser.test.tsx";
const replayWith = (settings: string) =>
  `a Select takes every step of its model with ${settings}: what it shows, sends and tells, and whether it is open`;

const taking = replayWith(
  "searchable true, allowDeselect true, readOnly false and an app that takes each choice",
);
const refusing = replayWith(
  "searchable true, allowDeselect true, readOnly false and an app that refuses each choice",
);

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (...tests: readonly string[]) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: tests.map((test) => ({ file: page, test })) },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    {
      tool: "vitest",
      files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "another value keeps the typed text",
      why: "The label of a new value takes the place of the text that was typed.",
      edits: [
        {
          file: kernel,
          replace: "    typed: isStillAbout ? before.typed : undefined,",
          with: "    typed: before.typed,",
        },
      ],
      steps: [modelRun("anotherValueDropsTheTypedText")],
    },
    {
      name: "a read-only field takes typing",
      why: "Nothing the user does changes a read-only field.",
      edits: [{ file: kernel, replace: '  if (readOnly) return "refuse";\n', with: "" }],
      steps: [modelRun("onlyASearchableFieldTakesTyping")],
    },
    {
      name: "a refused choice leaves the typed text",
      why: "The label of the kept value comes back when the app refuses a choice.",
      edits: [
        {
          file: component,
          replace: "    store.resetSearch();\n    closeApartFromTheChoice(store);\n  };",
          with: "    closeApartFromTheChoice(store);\n  };",
        },
      ],
      steps: [pageRun(refusing)],
    },
    {
      name: "the app is not told that the label came back",
      why: "An app that keeps the text it hears must hear the label take its place again.",
      edits: [
        {
          file: store,
          replace: "    if (wanted !== undefined) untrack(() => options.onSearchChange?.(wanted));",
          with: "    if (wanted === undefined) return;",
        },
      ],
      steps: [pageRun(taking, refusing)],
    },
    {
      name: "the model's options drop the typed text as they arrive",
      why: "Options that load while the user types must leave the text.",
      edits: [
        {
          file: model,
          replace: "  settle(wasTyped, value, undefined);",
          with: "  settle(undefined, value, undefined);",
        },
      ],
      steps: [modelRun("optionsThatLoadLeaveTheTypedText")],
    },
  ],
});

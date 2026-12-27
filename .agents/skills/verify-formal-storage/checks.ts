import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.storage;
const kernel = "packages/primitives/src/internal-storage-decisions.ts";
const primitive = "packages/primitives/src/internal-storage.ts";
const differential = "tests/formal-storage-differential.test.ts";
const page = "packages/primitives/tests/create-local-storage.browser.test.ts";
const replay =
  "the storage model takes, from each state it reaches, the steps that storageStep in packages/primitives/src/internal-storage-decisions.ts gives for a start, a settle, a set, a removal and a change heard";
const pageReplay = "every step the storage model takes with the storage allowed";
const refusedReplay = "every step the storage model takes with the storage refused";

const pageRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [page], testNamePattern: "storage model takes" },
    expect: { fail: [{ file: page, test }] },
  }) as const;
const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "storage model takes" },
  ],
  breaks: [
    {
      name: "setting undefined with no default stores a value",
      why: "undefined has no text in JSON, so the entry must be removed.",
      edits: [
        {
          file: kernel,
          replace: 'stores: value === undefined ? "removal" : "value"',
          with: 'stores: "value"',
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "a settle stores what the hook started with",
      why: "A hook that settles after another one set the key would put the older value back.",
      edits: [
        {
          file: kernel,
          replace: "orDefault(signal.read())",
          with: "orDefault(signal.held.value)",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "a hook tells no other hook of its page",
      why: "The browser sends no storage event to the page that made the change, so the hooks must tell each other.",
      edits: [
        {
          file: primitive,
          replace: "    window.dispatchEvent(new CustomEvent(toldAs[name], { detail }));",
          with: "    void detail;",
        },
      ],
      steps: [pageRun(pageReplay), pageRun(refusedReplay)],
    },
    {
      name: "a write with no hook tells no hook of its page",
      why: "A page that saves a value from an event handler expects the hooks that show it to follow.",
      edits: [
        {
          file: primitive,
          replace: "      tellHooks(name, { key, value });\n    },\n    () => undefined,",
          with: "    },\n    () => undefined,",
        },
      ],
      steps: [pageRun(pageReplay), pageRun(refusedReplay)],
    },
    {
      name: "a hook ignores the other tab",
      why: "A change in another tab reaches this one only through the storage event.",
      edits: [
        {
          file: primitive,
          replace: "        if (!concerns || event.storageArea === null || !followsNow()) return;",
          with: "        if (concerns || event.storageArea === null || !followsNow()) return;",
        },
      ],
      steps: [pageRun(pageReplay)],
    },
    {
      name: "the model stores what a tab hears",
      why: "The model's rule that hearing stores nothing must fail when an arrival writes the storage.",
      edits: [
        {
          file: model,
          replace: "  /\\ UNCHANGED <<setup, stored>>",
          with: '  /\\ UNCHANGED setup\n  /\\ stored\' = "a"',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "hearingStoresNothing" }] },
        },
      ],
    },
  ],
});

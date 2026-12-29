import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/storage/Storage.tla.ts";
const kernel = "packages/primitives/src/internal-storage-decisions.ts";
const primitive = "packages/primitives/src/internal-storage.ts";
const page = "packages/primitives/tests/create-local-storage.browser.test.ts";
const pageReplay = "every step the storage model takes with the storage allowed";
const refusedReplay = "every step the storage model takes with the storage refused";

const pageRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [page], testNamePattern: "storage model takes" },
    expect: { fail: [{ file: page, test }] },
  }) as const;
const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("onlyAValueIsStoredAsOne")],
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
      steps: [modelRun("aHookThatSettlesTakesWhatIsStoredOrItsDefault")],
    },
    {
      name: "a hook tells no other hook of its page",
      why: "The browser sends no storage event to the page that made the change, so the hooks must tell each other.",
      edits: [
        {
          file: primitive,
          replace: "    tellHooks(name, { key, value: held.value });",
          with: "    void tellHooks;",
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
      name: "a hook stores what it hears",
      why: "Two tabs that store what they hear answer each other without end.",
      edits: [
        {
          file: kernel,
          replace: '      return { held: { value: orDefault(signal.value), owes: false }, stores: "nothing" };',
          with: '      return { held: { value: orDefault(signal.value), owes: false }, stores: "value" };',
        },
      ],
      steps: [modelRun("hearingStoresNothing")],
    },
    {
      name: "a hook that heard of a removal still owes its default",
      why: "A removal stays a removal, so a hook that heard of one must not store its default again.",
      edits: [
        {
          file: kernel,
          replace: '      return { held: { value: orDefault(signal.value), owes: false }, stores: "nothing" };',
          with: '      return { held: { value: orDefault(signal.value), owes: true }, stores: "nothing" };',
        },
      ],
      steps: [modelRun("aHookThatHearsKeepsTheValueOrItsDefault")],
    },
  ],
});

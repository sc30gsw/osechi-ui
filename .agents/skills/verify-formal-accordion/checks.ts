import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/accordion/Accordion.tla.ts";
const kernel = "packages/core/src/roving-step.ts";
const replayFiles = ["apps/playground/tests/accordion.model.e2e.ts"];
const agentTest = "packages/core/tests/accordion-agent.browser.test.tsx";
const agentReplay = {
  tool: "e2e",
  config: "e2e.agents.config.ts",
  files: ["apps/playground/tests/dev/accordion-agent.model.e2e.ts"],
  timeoutMs: 600_000,
} as const;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "e2e", files: replayFiles, timeoutMs: 600_000 },
    { tool: "vitest", files: [agentTest] },
    agentReplay,
  ],
  breaks: [
    {
      name: "an agent closes the item disableCollapse keeps open",
      why: "With disableCollapse and one item at most, no request closes the open item, whoever makes it.",
      edits: [{ file: "packages/core/src/accordion-request.ts", replace: "  return multiple || !disableCollapse || open.length === 0 || next.length > 0;", with: "  return true;" }],
      steps: [
        modelRun("anAgentClosesTheLastItemUnlessOneStaysOpen"),
        { run: { tool: "vitest", files: [agentTest] }, expect: { fail: [{ file: agentTest, test: "with disableCollapse, an agent that sets no open item leaves open the item a press opened" }] } },
        { run: agentReplay, expect: { fail: [{ file: "apps/playground/tests/dev/accordion-agent.model.e2e.ts", test: "in the kept accordion, with Postage open and focus on Postage, an agent closes every item: with Postage open and focus on Postage" }] } },
      ],
    },
    {
      name: "Accordion lets a request through without asking the kernel",
      why: "Accordion cancels the request that acceptsTheRequest refuses, so an agent cannot close the item disableCollapse keeps open.",
      edits: [{ file: "packages/core/src/Accordion.tsx", replace: "      if (!acceptsTheRequest(openListOf(value()), next, multiple(), props.disableCollapse)) {", with: "      if (openListOf(value()).includes(\"\")) {" }],
      steps: [{ run: { tool: "vitest", files: [agentTest] }, expect: { fail: [{ file: agentTest, test: "with disableCollapse, an agent that sets no open item leaves open the item a press opened" }] } }],
    },
    {
      name: "End lands on the first control",
      why: "Accordion 3: End moves focus to the last enabled control.",
      edits: [{ file: kernel, replace: "  if (key === \"End\") return all.toReversed();", with: "  if (key === \"End\") return all;" }],
      steps: [
        modelRun("aKeyMovesFocusToTheNextEnabledControl"),
        { run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: replayFiles[0], test: "in the modelled accordion, with Shipping open and focus on Shipping, press End: with Shipping open and focus on Returns" }] } },
      ],
    },
    {
      name: "Accordion handles a key and leaves focus where it was",
      why: "Accordion 3: a key the kernel handles moves focus to the control it steps to.",
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "    next.focus();\n", with: "" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: replayFiles[0], test: "in the modelled accordion, with Shipping open and focus on Shipping, press ArrowDown: with Shipping open and focus on Returns" }] } }],
    },
    {
      name: "Home lands on a disabled first control",
      why: "Accordion 3: Home moves focus to the first enabled control.",
      edits: [{ file: kernel, replace: "  if (key === \"Home\") return all;", with: "  if (key === \"Home\") return [0];" }],
      steps: [modelRun("aKeyMovesFocusToTheNextEnabledControl")],
    },
    {
      name: "the arrows wrap without loop",
      why: "Accordion 3: ArrowDown and ArrowUp wrap only with loop.",
      edits: [{ file: kernel, replace: "layout.loop ? (reached + count) % count : reached", with: "(reached + count) % count" }],
      steps: [modelRun("aKeyMovesFocusToTheNextEnabledControl")],
    },
    {
      name: "the model opens two items without multiple",
      why: "Accordion 1: one item is open at most unless multiple.",
      edits: [{ file: model, replace: "return multiple ? [...open, control] : [control];", with: "return [...open, control];" }],
      steps: [modelRun("oneItemAtMostUnlessMultiple")],
    },
    {
      name: "the model closes the item disableCollapse keeps open",
      why: "Accordion 1: with disableCollapse, a press on the open item leaves it open.",
      edits: [{ file: model, replace: "  if (!multiple && keepsOne) return open;\n", with: "" }],
      steps: [modelRun("disableCollapseKeepsAnItemOpenOncePressed")],
    },
    {
      name: "the model presses a disabled control",
      why: "A disabled control never opens its item.",
      edits: [{ file: model, replace: "  if (!isEnabled(control)) return;\n", with: "" }],
      steps: [modelRun("focusRestsOnAnEnabledControl")],
    },
  ],
});

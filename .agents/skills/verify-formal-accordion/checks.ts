import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.accordion;
const kernel = "packages/core/src/roving-step.ts";
const differential = "tests/formal-differential.test.ts";
const replayFiles = ["apps/playground/tests/accordion.model.e2e.ts"];
const component = "packages/core/src/Accordion.tsx";
const replay = "the accordion model takes, from each state it reaches, the focus step of stepPastDisabled in packages/core/src/roving-step.ts, and the open set of a press, which toggled in packages/core/src/accordion-request.ts gives, and of an agent, each where acceptsTheRequest beside it lets the request through";
const agentTest = "packages/core/tests/accordion-agent.browser.test.tsx";
const pressTest = "packages/core/tests/accordion.browser.test.tsx";
const agentReplay = {
  tool: "e2e",
  config: "e2e.agents.config.ts",
  files: ["apps/playground/tests/dev/accordion-agent.model.e2e.ts"],
  timeoutMs: 600_000,
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "e2e", files: replayFiles, timeoutMs: 600_000 },
    { tool: "vitest", files: [agentTest, pressTest] },
    agentReplay,
  ],
  breaks: [
    {
      name: "an agent closes the item disableCollapse keeps open",
      why: "With disableCollapse and one item at most, no request closes the open item, whoever makes it.",
      edits: [{ file: "packages/core/src/accordion-request.ts", replace: "  return multiple || !disableCollapse || open.length === 0 || next.length > 0;", with: "  return true;" }],
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } },
        { run: { tool: "vitest", files: [agentTest] }, expect: { fail: [{ file: agentTest, test: "with disableCollapse, an agent that sets no open item leaves open the item a press opened" }] } },
        { run: agentReplay, expect: { fail: [{ file: "apps/playground/tests/dev/accordion-agent.model.e2e.ts", test: "in the kept accordion, with Postage open and focus on Postage, an agent closes every item: with Postage open and focus on Postage" }] } },
      ],
    },
    {
      name: "the model lets an agent close the kept item",
      why: "The model must state that disableCollapse keeps an item open against an agent too.",
      edits: [{ file: model, replace: "IF AcceptsTheRequest(request) THEN request ELSE open", with: "request" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant disableCollapseKeepsAnItemOpenOncePressed is violated" }] } }],
    },
    {
      name: "the model refuses every request of an agent",
      why: "The model must state that an agent's request that leaves an item open is taken, so a model that refuses it fails.",
      edits: [{ file: model, replace: "IF AcceptsTheRequest(request) THEN request ELSE open", with: "open" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant anAgentsRequestThatLeavesAnItemOpenIsTaken is violated" }] } }],
    },
    {
      name: "Accordion lets a request through without asking the kernel",
      why: "Accordion leaves its value as it was on the request that acceptsTheRequest refuses, so an agent cannot close the item disableCollapse keeps open.",
      edits: [{ file: "packages/core/src/Accordion.tsx", replace: "      if (!acceptsTheRequest(open, next, multiple(), props.disableCollapse)) return staged;", with: "" }],
      steps: [{ run: { tool: "vitest", files: [agentTest] }, expect: { fail: [{ file: agentTest, test: "with disableCollapse, an agent that sets no open item leaves open the item a press opened" }] } }],
    },
    {
      name: "a press with multiple closes the other items",
      why: "Accordion 1: with multiple, a press on a closed item leaves the open ones open.",
      edits: [{ file: "packages/core/src/accordion-request.ts", replace: "  return multiple ? [...open, item] : [item];", with: "  return [item];" }],
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } },
        { run: { tool: "vitest", files: [pressTest] }, expect: { fail: [{ file: pressTest, test: "in one tick, in an uncontrolled accordion with multiple, a press on every control opens every item" }] } },
      ],
    },
    {
      name: "a press forgets the presses before it in the same tick",
      why: "Each press starts from the open items the requests before it in the same tick asked for.",
      edits: [{ file: component, replace: "      const open = earlierThisTick ?? openListOf(value());", with: "      const open = openListOf(value());" }],
      steps: [{ run: { tool: "vitest", files: [pressTest] }, expect: { fail: [{ file: pressTest, test: "in one tick, in an uncontrolled accordion with multiple, a press on every control opens every item" }] } }],
    },
    {
      name: "End lands on the first control",
      why: "Accordion 3: End moves focus to the last enabled control.",
      edits: [{ file: kernel, replace: "  if (key === \"End\") return all.toReversed();", with: "  if (key === \"End\") return all;" }],
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } },
        { run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: replayFiles[0], test: "in the modelled accordion, with Shipping open and focus on Shipping, press End: with Shipping open and focus on Returns" }] } },
      ],
    },
    {
      name: "Accordion handles a key and leaves focus where it was",
      why: "Accordion 3: a key the kernel handles moves focus to the control it steps to.",
      edits: [{ file: "packages/core/src/step-over-disabled.ts", replace: "      next?.focus();", with: "" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: replayFiles[0], test: "in the modelled accordion, with Shipping open and focus on Shipping, press ArrowDown: with Shipping open and focus on Returns" }] } }],
    },
    {
      name: "Home lands on a disabled first control",
      why: "Accordion 3: Home moves focus to the first enabled control.",
      edits: [{ file: kernel, replace: "  if (key === \"Home\") return all;", with: "  if (key === \"Home\") return [0];" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the arrows wrap without loop",
      why: "Accordion 3: ArrowDown and ArrowUp wrap only with loop.",
      edits: [{ file: kernel, replace: "  if (layout.loop) return all.map(", with: "  return all.map(" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the model opens two items without multiple",
      why: "Accordion 1: one item is open at most unless multiple.",
      edits: [{ file: model, replace: "  ELSE IF multiple THEN open \\cup {control} ELSE {control}", with: "  ELSE open \\cup {control}" }],
      steps: [
        { run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant oneItemAtMostUnlessMultiple is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } },
      ],
    },
    {
      name: "the model wraps ArrowDown without loop",
      why: "Without loop, ArrowDown never moves focus back to the first control.",
      edits: [{ file: model, replace: "  IF After(from) # {} THEN Least(After(from)) ELSE IF loop THEN Least(Enabled) ELSE from", with: "  IF After(from) # {} THEN Least(After(from)) ELSE Least(Enabled)" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Action property withoutLoopTheArrowsStopAtTheEnds is violated" }] } }],
    },
    {
      name: "the model lets a key close the items",
      why: "Accordion 3: a key moves focus and leaves the items as they were.",
      edits: [{ file: model, replace: "  /\\ UNCHANGED <<size, disabled, multiple, keepsOne, loop, open>>", with: "  /\\ open' = {}\n  /\\ UNCHANGED <<size, disabled, multiple, keepsOne, loop>>" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Action property aKeyMovesFocusAndLeavesTheItems is violated" }] } }],
    },
  ],
});

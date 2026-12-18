import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/accordion/Accordion.tla";
const kernel = "packages/core/src/accordion-focus.ts";
const differential = "tests/formal-differential.test.ts";
const replayFiles = ["apps/playground/tests/accordion.model.e2e.ts"];
const component = "packages/core/src/Accordion.tsx";
const replay = "the accordion model takes, from each state it reaches, the open set that toggled in tests/support/formal-successors.ts restates for a press and the focus step of focusStep in packages/core/src/accordion-focus.ts";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "e2e", files: replayFiles, timeoutMs: 600_000 },
  ],
  breaks: [
    {
      name: "End lands on the first control",
      why: "Accordion 3: End moves focus to the last enabled control.",
      edits: [{ file: kernel, replace: "  if (key === \"End\") return indexes(last, 0);", with: "  if (key === \"End\") return indexes(0, last);" }],
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } },
        { run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: replayFiles[0], test: "in the modelled accordion, with Shipping open and focus on Shipping, press End: with Shipping open and focus on Returns" }] } },
      ],
    },
    {
      name: "Accordion handles a key and leaves focus where it was",
      why: "Accordion 3: a key the kernel handles moves focus to the control it steps to.",
      edits: [{ file: component, replace: "    controls[step.to]?.focus();", with: "" }],
      steps: [{ run: { tool: "e2e", files: replayFiles, timeoutMs: 600_000 }, expect: { fail: [{ file: replayFiles[0], test: "in the modelled accordion, with Shipping open and focus on Shipping, press ArrowDown: with Shipping open and focus on Returns" }] } }],
    },
    {
      name: "Home lands on a disabled first control",
      why: "Accordion 3: Home moves focus to the first enabled control.",
      edits: [{ file: kernel, replace: "  if (key === \"Home\") return indexes(0, last);", with: "  if (key === \"Home\") return [0];" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the arrows wrap without loop",
      why: "Accordion 3: ArrowDown and ArrowUp wrap only with loop.",
      edits: [{ file: kernel, replace: "...(loop ? around : [])", with: "...around" }],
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

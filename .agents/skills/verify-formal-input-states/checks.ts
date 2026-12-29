import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/input-states/InputStates.tla.ts";
const kernel = "packages/core/src/input-states.ts";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "the last Input mounted takes the field",
      why: "The first Input created under a wrapper holds its field until it unmounts, so a later Input never takes its id and messages.",
      edits: [{ file: kernel, replace: "  return alive[0];", with: "  return alive.at(-1);" }],
      steps: [modelRun("theFirstMountedInputAloneHoldsTheField")],
    },
    {
      name: "an Input that unmounted keeps the field",
      why: "An Input lets go of the field when it unmounts, so the label never names an input no element has.",
      edits: [{ file: kernel, replace: '"joins" in change ? [...alive, change.joins] : alive.filter((each) => each !== change.leaves);', with: '"joins" in change ? [...alive, change.joins] : alive;' }],
      steps: [modelRun("anInputLeavesAlone")],
    },
    {
      name: "the wrapper misses a change of the Input holding its field",
      why: "The wrapper renders again only when the holder changes, so a missed change leaves the label naming an Input that no longer holds the field.",
      edits: [{ file: kernel, replace: "  return { alive: next, holderChanged: fieldHolderOf(next) !== fieldHolderOf(alive) };", with: "  return { alive: next, holderChanged: next.length > alive.length && alive.length === 0 };" }],
      steps: [modelRun("theLabelNamesTheHolder")],
    },
    {
      name: "an Input that does not hold the field shows the wrapper's asterisk as aria-required",
      why: "Only the Input holding the field takes the wrapper's required mark; another one is required by its own prop alone.",
      edits: [{ file: kernel, replace: "    marked: false,\n    withAsterisk: undefined,\n", with: "    marked: true,\n    withAsterisk: undefined,\n" }],
      steps: [modelRun("onlyTheHolderIsWiredAndOnlyWithAria")],
    },
    {
      name: "a required Input is also marked aria-required",
      why: "An Input is required natively or by aria-required, never both.",
      edits: [{ file: kernel, replace: "    ariaRequired: props.withAria && !props.required && asterisk,", with: "    ariaRequired: props.withAria && asterisk," }],
      steps: [modelRun("onlyTheHolderIsWiredAndOnlyWithAria")],
    },
    {
      name: "a success is announced beside an error",
      why: "An error takes the place of the success message, so an Input is never described by both.",
      edits: [{ file: kernel, replace: "  if (given(props.error)) return rendersSomething(props.error) ? \"error\" : undefined;\n", with: "  if (given(props.error) && !rendersSomething(props.success)) return \"error\";\n" }],
      steps: [modelRun("onlyTheHolderIsWiredAndOnlyWithAria")],
    },
    {
      name: "withAria={false} leaves a required Input optional to the browser",
      why: "withAria turns off the accessibility attributes the library writes; the native required attribute drives form validation and stays.",
      edits: [{ file: kernel, replace: "    required: props.required,\n    ariaRequired", with: "    required: props.withAria && props.required,\n    ariaRequired" }],
      steps: [modelRun("everyRequiredInputIsRequiredNatively")],
    },
    {
      name: "a newly mounted Input takes the field",
      why: "A holder keeps the field until it unmounts, so an Input that mounts after it joins at the end.",
      edits: [{ file: kernel, replace: "[...alive, change.joins]", with: "[change.joins, ...alive]" }],
      steps: [modelRun("anInputJoinsAtTheEnd")],
    },
    {
      name: "the model keeps the asterisk it started with",
      why: "The model's rule on the asterisk must fail when a change of withAsterisk is not rendered.",
      edits: [{ file: model, replace: "  asterisk = heldWiring().asterisk;\n", with: "" }],
      steps: [modelRun("theAsteriskIsAsGivenOrAsMarked")],
    },
  ],
});

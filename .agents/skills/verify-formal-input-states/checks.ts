import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.inputStates;
const kernel = "packages/core/src/input-states.ts";
const differential = "tests/formal-differential.test.ts";
const replay = "the input states model takes, from each state it reaches, the steps that the kernel in packages/core/src/input-states.ts gives";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "the last Input mounted takes the field",
      why: "The first Input created under a wrapper holds its field until it unmounts, so a later Input never takes its id and messages.",
      edits: [{ file: kernel, replace: "  return alive[0];", with: "  return alive.at(-1);" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "an Input that unmounted keeps the field",
      why: "An Input lets go of the field when it unmounts, so the label never names an input no element has.",
      edits: [{ file: kernel, replace: '"joins" in change ? [...alive, change.joins] : alive.filter((each) => each !== change.leaves);', with: '"joins" in change ? [...alive, change.joins] : alive;' }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the wrapper misses a change of the Input holding its field",
      why: "The wrapper renders again only when the holder changes, so a missed change leaves the label naming an Input that no longer holds the field.",
      edits: [{ file: kernel, replace: "  return { alive: next, holderChanged: fieldHolderOf(next) !== fieldHolderOf(alive) };", with: "  return { alive: next, holderChanged: next.length > alive.length && alive.length === 0 };" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "an Input that does not hold the field shows the wrapper's asterisk as aria-required",
      why: "Only the Input holding the field takes the wrapper's required mark; another one is required by its own prop alone.",
      edits: [{ file: kernel, replace: "    marked: false,\n    withAsterisk: undefined,\n", with: "    marked: true,\n    withAsterisk: undefined,\n" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "a required Input is also marked aria-required",
      why: "An Input is required natively or by aria-required, never both.",
      edits: [{ file: kernel, replace: "    ariaRequired: props.withAria && !props.required && asterisk,", with: "    ariaRequired: props.withAria && asterisk," }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "a success is announced beside an error",
      why: "An error takes the place of the success message, so an Input is never described by both.",
      edits: [{ file: kernel, replace: "  if (given(props.error)) return rendersSomething(props.error) ? \"error\" : undefined;\n", with: "  if (given(props.error) && !rendersSomething(props.success)) return \"error\";\n" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "withAria={false} leaves a required Input optional to the browser",
      why: "withAria turns off the accessibility attributes the library writes; the native required attribute drives form validation and stays.",
      edits: [{ file: kernel, replace: "    required: props.required,\n    ariaRequired", with: "    required: props.withAria && props.required,\n    ariaRequired" }],
      steps: [{ run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } }],
    },
    {
      name: "the model hands the field to the last Input mounted",
      why: "The model's rule that the first mounted Input holds the field must fail when its holder is the last one.",
      edits: [{ file: model, replace: "FieldHolder(list) == IF list = <<>> THEN 0 ELSE Head(list)", with: "FieldHolder(list) == IF list = <<>> THEN 0 ELSE list[Len(list)]" }],
      steps: [
        { run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant theFirstMountedInputHoldsTheField is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: replay }] } },
      ],
    },
    {
      name: "the model lets a newly mounted Input take the field",
      why: "The model's rule that a holder keeps the field until it unmounts must fail when a mount puts the new Input first.",
      edits: [{ file: model, replace: "JoinedBy(list, input) == Append(list, input)", with: "JoinedBy(list, input) == <<input>> \\o list" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Action property aHolderKeepsTheFieldUntilItUnmounts is violated" }] } }],
    },
    {
      name: "the model marks a required Input aria-required",
      why: "The model's rule that an Input is never required both natively and by aria-required must fail when it marks both.",
      edits: [{ file: model, replace: "   ariaRequired |-> withAria /\\ ~required /\\ Asterisk(withAsterisk, marked),", with: "   ariaRequired |-> withAria /\\ Asterisk(withAsterisk, marked)," }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant requiredIsNativeOrAriaNeverBoth is violated" }] } }],
    },
    {
      name: "the model describes an Input by a success beside an error",
      why: "The model's rule that an error leaves no success in aria-describedby must fail when both are listed.",
      edits: [{ file: model, replace: "  (IF isError THEN <<\"error\">> ELSE IF isSuccess THEN <<\"success\">> ELSE <<>>)", with: "  (IF isError THEN <<\"error\">> ELSE <<>>) \\o (IF isSuccess THEN <<\"success\">> ELSE <<>>)" }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant noInputIsDescribedByASuccessBesideAnError is violated" }] } }],
    },
    {
      name: "the model drops required without withAria",
      why: "The model's rule that every required Input is required natively must fail when withAria={false} drops it.",
      edits: [{ file: model, replace: "  [id |-> FALSE,\n   required |-> required,", with: "  [id |-> FALSE,\n   required |-> withAria /\\ required," }],
      steps: [{ run: { tool: "tlc", model }, expect: { fail: [{ file: model, saying: "Invariant everyRequiredInputIsRequiredNatively is violated" }] } }],
    },
  ],
});

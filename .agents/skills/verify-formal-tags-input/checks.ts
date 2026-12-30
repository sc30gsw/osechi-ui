import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/tags-input/TagsInput.tla.ts";
const kernel = "packages/core/src/tags-input-states.ts";
const page = "packages/core/tests/tags-input-model.browser.test.tsx";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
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
      name: "one tag over maxTags is added",
      why: "maxTags is the most tags that the user can add.",
      edits: [{ file: kernel, replace: "held.length >= rules.most", with: "held.length > rules.most" }],
      steps: [modelRun("eachTagIsToldWhatBecameOfIt")],
    },
    {
      name: "a refused tag leaves the field",
      why: "The user corrects a refused tag, so its text has to stay.",
      edits: [
        { file: kernel, replace: 'change === "invalid" ? asked.tag : ""', with: 'change === "invalid" ? "" : ""' },
      ],
      steps: [modelRun("aTagThatIsNotTakenStaysInTheField")],
    },
  ],
});

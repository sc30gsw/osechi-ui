import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { composeBody } from "#/scripts/pull-request-body.ts";
import { imagesEnd, imagesStart } from "#/scripts/pull-request-cases.ts";
import { title } from "#/tests/pull-request-text-cases.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const needed = { "specification.md": "Spec.", "scope.md": "Scope.\n", "verification.md": "Ran." };

async function composed(parts: Readonly<Record<string, string>>) {
  let result: Awaited<ReturnType<typeof composeBody>> | undefined;
  await inTemporaryTree(parts, async (root) => {
    result = await composeBody(title, root, []);
  });
  return result;
}

test("the command writes the headings, their order and the image markers, and leaves out an empty part", async () => {
  expect(
    await composed({
      ...needed,
      "images.md": "![Tabs](https://example.com/tabs.png)",
      "blast-radius.md": "\n",
      "why.md": "Because.",
      "lead.md": "_Requested by someone_",
      "tradeoffs.md": "None.",
      "what-changed.md": "This.",
    }),
  ).toEqual({
    problems: [],
    body: `_Requested by someone_

## Why

Because.

## What changed

This.

## Specification

Spec.

## Scope

Scope.

## Tradeoffs

None.

## Verification

Ran.

${imagesStart}

![Tabs](https://example.com/tabs.png)

${imagesEnd}
`,
  });
});

test.for([
  ["a needed part that is empty", { "scope.md": " \n" }, "Every body needs scope.md."],
  ["a missing Specification, and says what to write", { "specification.md": "" }, "in Japanese"],
  ["a file that is no part", { "notes.md": "Text." }, "notes.md is no part of a body."],
  ["a part with a section heading", { "why.md": "## Scope\n\nText." }, "why.md holds a heading"],
  ["a part that leaves a code block open", { "why.md": "```ts\ncode" }, "leaves a code block open"],
  ["a part that leaves a comment open", { "why.md": "Text. <!-- todo" }, "leaves a comment open"],
  [
    "a review line written by hand, since its hash can be one the reviewer never read",
    { "verification.md": "Ran.\n\n- Thermos: no Medium or higher at 0123abc" },
    "verification.md holds a Thermos line. Take it out",
  ],
  [
    "a review line written by hand in the images, which stand in the same section",
    { "images.md": "- comment-sicko: clean at 0123abc" },
    "images.md holds a comment-sicko line. Take it out",
  ],
  ["a folder with the name of a part", { "why.md/tabs.txt": "Text." }, "why.md is no part"],
  ["a folder among the parts", { "img/tabs.txt": "Text." }, "img is no part of a body."],
] as const)("refuses %s", async ([, parts, said]) => {
  expect((await composed({ ...needed, ...parts }))?.problems).toEqual([
    expect.stringContaining(said),
  ]);
});

test("passes a code block that starts on the line of a list item, a code span of three backticks, and an example address", async () => {
  const listed = "- ```sh\n  vp test\n  ```\n\n10. ~~~ts\n    code\n    ~~~\n";
  const spans = "- ```vp test``` runs the tests.\n1. ```a``` and b\n\n```c``` too.\n";
  const typed = "- Type `aya@example.com` in the field.";

  expect(
    (await composed({ ...needed, "why.md": listed, "tradeoffs.md": spans, "scope.md": typed }))
      ?.problems,
  ).toEqual([]);
});

test(
  "refuses a mermaid chart that GitHub cannot render, naming the line the parser stops on, and passes the same regions inside their state",
  { tags: ["rule:pull-request-text-one-minute"] },
  async () => {
    const chartNamed = (name: string) =>
      readFileSync(join(repositoryRoot, "tests/fixtures/region-charts", `${name}.mmd`), "utf8");
    const problemsWith = async (chart: string) =>
      (
        await composed({
          ...needed,
          "verification.md": `\`\`\`mermaid\n${chart.trimEnd()}\n\`\`\``,
        })
      )?.problems.join("\n");
    const outside = await problemsWith(chartNamed("regions-outside-a-state"));
    const brokenFlowchart = await problemsWith("flowchart LR\n  A --> B -->");

    expect(outside).toContain("mermaid chart number 1 of the body does not parse");
    expect(outside).toContain("Error at line 11, column 3");
    expect(outside).toContain("the statechart of the tla skill");
    expect(await problemsWith(chartNamed("regions-inside-a-state"))).toBe("");
    expect(await problemsWith("not a diagram")).toContain("does not parse");
    expect(brokenFlowchart).toContain("does not parse");
    expect(brokenFlowchart).not.toContain("the statechart of the tla skill");
  },
);

test("write-pull-request-body.ts writes the body for an edit, and writes nothing when a part is wrong", async () => {
  await inTemporaryTree(
    Object.fromEntries(Object.entries(needed).map(([file, text]) => [`body/${file}`, text])),
    (root) => {
      const to = join(root, "body.md");
      gitInScratchRepository(root, ["init", "--quiet", "--initial-branch=change"]);
      gitInScratchRepository(root, ["commit", "--quiet", "--allow-empty", "--message=base"]);
      gitInScratchRepository(root, ["update-ref", "refs/remotes/origin/main", "HEAD"]);
      const madeUpTerm = "zorblatt";
      const write = (subject: string) =>
        spawnSync(
          process.execPath,
          [
            join(repositoryRoot, "scripts/write-pull-request-body.ts"),
            "--title",
            subject,
            "--body",
            join(root, "body"),
            "--to",
            to,
          ],
          {
            cwd: root,
            encoding: "utf8",
            env: { ...process.env, OSECHI_PRIVATE_TERMS: madeUpTerm },
          },
        );

      expect(write("no type")).toMatchObject({
        status: 1,
        stderr: expect.stringContaining("is not a Conventional Commit"),
      });
      expect(write(`docs: add ${madeUpTerm}`)).toMatchObject({
        status: 1,
        stderr: expect.stringMatching(/^The title or the body holds a term (?!.*zorblatt)/),
      });
      expect(existsSync(to)).toBe(false);
      expect(write(title)).toMatchObject({ status: 0, stderr: "" });
      expect(readFileSync(to, "utf8")).toBe(
        "## Specification\n\nSpec.\n\n## Scope\n\nScope.\n\n## Verification\n\nRan.\n",
      );
    },
  );
});

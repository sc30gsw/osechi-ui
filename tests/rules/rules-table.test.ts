import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  enabledLintRulesOf,
  holdingProblems,
  taggedTestsIn,
  untaggedRootTestFiles,
  type HoldingWorld,
  type TaggedTest,
} from "#/scripts/rule-holdings.ts";
import {
  levels,
  maxEnforcedByCellLength,
  maxRuleCellLength,
  ruleTag,
  rulesOf,
  uncompactRowsOf,
  type Level,
  type Rule,
  type RuleId,
} from "#/scripts/rules-table.ts";
import { exportsOf, parse } from "#/scripts/syntax.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";
import viteConfig from "#/vite.config.ts";

const validTable = [
  "# AGENTS.md",
  "",
  "| Id | Rule | Level | Enforced by |",
  "| --- | --- | --- | --- |",
  "| one-rule | A rule. | test | `tests/a.test.ts`. |",
  "| two-rule | Another rule. | prose | Prose, because it happens outside the repository. |",
].join("\n");

function rule(id: string, level: Level, enforcedBy: string, line = 10): Rule {
  return { id: id as RuleId, line, rule: "A rule.", level, enforcedBy };
}

function worldOf(overrides: Partial<HoldingWorld> = {}): HoldingWorld {
  return {
    tagged: [],
    lintRules: new Set(),
    skills: new Set(),
    storyExports: () => [],
    ...overrides,
  };
}

test("rulesOf parses a valid 4-column rules table and builds rule:<id> tags", () => {
  expect(levels).toEqual(["type", "lint", "test", "verification", "prose"]);
  const { rules, problems } = rulesOf(validTable);
  expect(problems).toEqual([]);
  expect(rules).toHaveLength(2);
  const first: Rule | undefined = rules[0];
  const level: Level | undefined = first?.level;
  const id: RuleId | undefined = first?.id;
  expect(level).toBe("test");
  expect(id).toBe("one-rule");
  expect(first).toEqual({
    id: "one-rule",
    line: 5,
    rule: "A rule.",
    level: "test",
    enforcedBy: "`tests/a.test.ts`.",
  });
  expect(rules.map((entry) => ruleTag(entry.id))).toEqual(["rule:one-rule", "rule:two-rule"]);
});

test("rulesOf refuses missing table, bad header, bad separator, missing cells, extra pipes, invalid ids, duplicate ids, empty cells, and unknown levels", () => {
  expect(rulesOf("# No table here\n").problems).toEqual(["AGENTS.md has no rules table."]);
  expect(rulesOf("| Rule | Enforced by |\n| --- | --- |\n").problems).toEqual([
    "AGENTS.md:1: header must be `| Id | Rule | Level | Enforced by |`.",
  ]);
  expect(rulesOf("| Id | Rule | Level | Enforced by |\n| a | b | c | d |\n").problems).toEqual([
    "AGENTS.md:2: separator row must have 4 `---` cells.",
  ]);

  const broken = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    "| good-id | First rule. | test | `tests/a.test.ts`. |",
    "| good-id | Duplicate id. | test | `tests/b.test.ts`. |",
    "| Bad_Id | Invalid id. | test | `tests/c.test.ts`. |",
    "| bad-level | Bad level. | magic | `tests/d.test.ts`. |",
    "| missing-cell | Only three cells. | test |",
    "| extra-pipe | Has | extra pipe. | test | `tests/e.test.ts`. |",
    "| empty-rule |  | test | `tests/f.test.ts`. |",
    "| empty-enforced | Has rule. | test |  |",
  ].join("\n");

  const { rules, problems } = rulesOf(broken);
  expect(rules.map((entry) => entry.id)).toEqual(["good-id"]);
  expect(problems).toEqual([
    expect.stringContaining("AGENTS.md:4: duplicate rule id `good-id` (already used on line 3)"),
    expect.stringContaining('AGENTS.md:5: invalid rule id "Bad_Id"'),
    expect.stringContaining('AGENTS.md:6 (`bad-level`): invalid level "magic"'),
    expect.stringContaining("AGENTS.md:7: expected 4 cells"),
    expect.stringContaining("AGENTS.md:8: expected 4 cells"),
    expect.stringContaining("AGENTS.md:9 (`empty-rule`): empty Rule cell."),
    expect.stringContaining("AGENTS.md:10 (`empty-enforced`): empty Enforced by cell."),
  ]);
});

test(
  "rulesOf refuses a Rule cell or an Enforced by cell over its length limit and names the fix",
  { tags: ["rule:rules-table-holdings"] },
  () => {
    const row = (rule: string, enforcedBy: string) =>
      [
        "| Id | Rule | Level | Enforced by |",
        "| --- | --- | --- | --- |",
        `| long-row | ${rule} | test | ${enforcedBy} |`,
      ].join("\n");
    expect(
      rulesOf(row("a".repeat(maxRuleCellLength), "b".repeat(maxEnforcedByCellLength))).problems,
    ).toEqual([]);
    expect(rulesOf(row("a".repeat(maxRuleCellLength + 1), "`tests/a.test.ts`.")).problems).toEqual([
      `AGENTS.md:3 (\`long-row\`): the Rule cell is ${maxRuleCellLength + 1} characters, over the limit of ${maxRuleCellLength}. State what the check guards and what it does not see, and move any other detail into the title of a test tagged \`rule:long-row\`.`,
    ]);
    expect(rulesOf(row("A rule.", "b".repeat(maxEnforcedByCellLength + 1))).problems).toEqual([
      expect.stringContaining("the Enforced by cell is"),
    ]);
    expect(
      rulesOf(row("a".repeat(maxRuleCellLength + 1), "b".repeat(maxEnforcedByCellLength + 1)))
        .problems,
    ).toEqual([
      expect.stringContaining("the Rule cell is"),
      expect.stringContaining("the Enforced by cell is"),
    ]);
  },
);

test("uncompactRowsOf flags padded, tight, or tabbed cell borders", () => {
  const mixed = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    "| ok | Good. | test | `tests/a.test.ts`. |",
    "|  padded | Too many spaces. | test | `tests/a.test.ts`. |",
    "|tight| No spaces. | test | `tests/a.test.ts`. |",
    "|\ttabbed | Tab border. | test | `tests/a.test.ts`. |",
  ].join("\n");

  expect(uncompactRowsOf(mixed, "AGENTS.md")).toEqual([
    "AGENTS.md:4",
    "AGENTS.md:5",
    "AGENTS.md:6",
  ]);
});

test("rulesOf treats escaped pipes as cell content, and compaction ignores them", () => {
  const escaped = validTable.replace("A rule.", "Use string\\|number.");
  const { rules, problems } = rulesOf(escaped);

  expect(problems).toEqual([]);
  expect(rules[0]?.rule).toBe("Use string\\|number.");
  expect(uncompactRowsOf(escaped, "AGENTS.md")).toEqual([]);
});

test("rulesOf reports rule rows left outside an interrupted table", () => {
  const interrupted = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    "| one-rule | A rule. | test | `tests/a.test.ts`. |",
    "",
    "| two-rule | Another rule. | prose | Prose, because it happens outside the repository. |",
  ].join("\n");

  const { rules, problems } = rulesOf(interrupted);
  expect(rules.map((entry) => entry.id)).toEqual(["one-rule"]);
  expect(problems).toEqual(["AGENTS.md:5: rule row is outside the contiguous rules table."]);
});

test("rulesOf reports malformed rule rows left outside an interrupted table", () => {
  const interrupted = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    "| one-rule | A rule. | test | `tests/a.test.ts`. |",
    "",
    "| Bad_Id | Invalid id. | test | `tests/c.test.ts`. |",
    "| bad-level | Bad level. | magic | `tests/d.test.ts`. |",
  ].join("\n");

  const { rules, problems } = rulesOf(interrupted);
  expect(rules.map((entry) => entry.id)).toEqual(["one-rule"]);
  expect(problems).toEqual([
    "AGENTS.md:5: rule row is outside the contiguous rules table.",
    expect.stringContaining('AGENTS.md:5: invalid rule id "Bad_Id"'),
    "AGENTS.md:6: rule row is outside the contiguous rules table.",
    expect.stringContaining('AGENTS.md:6 (`bad-level`): invalid level "magic"'),
  ]);
});

test("rulesOf reports arity-malformed rule rows left outside an interrupted table", () => {
  const interrupted = [
    "| Id | Rule | Level | Enforced by |",
    "| --- | --- | --- | --- |",
    "| one-rule | A rule. | test | `tests/a.test.ts`. |",
    "",
    "| missing-cell | Only three cells. | test |",
    "| extra-pipe | Has | extra pipe. | test | `tests/e.test.ts`. |",
  ].join("\n");

  const { rules, problems } = rulesOf(interrupted);
  expect(rules.map((entry) => entry.id)).toEqual(["one-rule"]);
  expect(problems).toEqual([
    "AGENTS.md:5: rule row is outside the contiguous rules table.",
    expect.stringContaining("AGENTS.md:5: expected 4 cells"),
    "AGENTS.md:6: rule row is outside the contiguous rules table.",
    expect.stringContaining("AGENTS.md:6: expected 4 cells"),
  ]);
});

test("holdingProblems enforces refusal 2: per-file tag coverage (the 16cb85e chart-row proof) and exported stories", () => {
  const chartRow = rule("formal-no-copy", "test", "`tests/chart-model.test.ts`.", 42);
  const onlyElsewhere = worldOf({
    tagged: [
      {
        file: "tests/repository-conventions.test.ts",
        title: "checks formal skills",
        tags: ["rule:formal-no-copy"],
        assertsTypes: false,
      },
    ],
  });
  expect(holdingProblems(chartRow, onlyElsewhere)).toEqual([
    expect.stringContaining(
      "AGENTS.md:42 (`formal-no-copy`) names `tests/chart-model.test.ts`, which holds no test tagged `rule:formal-no-copy`",
    ),
  ]);
  expect(holdingProblems(chartRow, worldOf())).toEqual([
    expect.stringContaining(
      "AGENTS.md:42 (`formal-no-copy`): no test is tagged `rule:formal-no-copy`",
    ),
    expect.stringContaining(
      "AGENTS.md:42 (`formal-no-copy`) names `tests/chart-model.test.ts`, which holds no test tagged `rule:formal-no-copy`",
    ),
  ]);

  const storyOnly = rule(
    "provider-manager",
    "test",
    "The stories `KeepsManager` and `SharesManager` in `apps/storybook/src/OsechiProvider.stories.tsx`.",
    143,
  );
  expect(
    holdingProblems(storyOnly, worldOf({ storyExports: () => ["KeepsManager", "SharesManager"] })),
  ).toEqual([]);
  expect(holdingProblems(storyOnly, worldOf({ storyExports: () => ["KeepsManager"] }))).toEqual([
    expect.stringContaining(
      "AGENTS.md:143 (`provider-manager`) names story `SharesManager` in `apps/storybook/src/OsechiProvider.stories.tsx`, which does not export it",
    ),
  ]);
});

test(
  "holdingProblems enforces refusals 3, 4, 5, 6, 7 and untaggedRootTestFiles enforces refusal 8",
  { tags: ["rule:rules-table-holdings"] },
  () => {
    const typeRule = rule("type-only", "type", "`packages/core/tests/colors.test.tsx`.");
    expect(
      holdingProblems(
        typeRule,
        worldOf({
          tagged: [
            {
              file: "packages/core/tests/colors.test.tsx",
              title: "runtime only",
              tags: ["rule:type-only"],
              assertsTypes: false,
            },
          ],
        }),
      ),
    ).toEqual([expect.stringContaining("holds a type assertion")]);
    expect(
      holdingProblems(
        typeRule,
        worldOf({
          tagged: [
            {
              file: "packages/core/tests/colors.test.tsx",
              title: "checks types",
              tags: ["rule:type-only"],
              assertsTypes: true,
            },
          ],
        }),
      ),
    ).toEqual([]);

    const lintRule = rule("no-var-rule", "lint", "`no-var` in `vite.config.ts`.");
    expect(holdingProblems(lintRule, worldOf({ lintRules: new Set(["eqeqeq"]) }))).toEqual([
      expect.stringContaining("names no configured lint rule or true compiler option"),
    ]);
    expect(holdingProblems(lintRule, worldOf({ lintRules: new Set(["no-var"]) }))).toEqual([]);

    const verifyRule = rule("tabs-formal", "verification", "`verify-formal-tabs`.");
    expect(
      holdingProblems(verifyRule, worldOf({ skills: new Set(["verify-playground"]) })),
    ).toEqual([expect.stringContaining("names no existing `verify-*` skill")]);
    expect(
      holdingProblems(verifyRule, worldOf({ skills: new Set(["verify-formal-tabs"]) })),
    ).toEqual([]);

    expect(holdingProblems(rule("empty-prose", "prose", "Prose, because "), worldOf())).toEqual([
      expect.stringContaining('must start with "Prose, because " followed by a reason'),
    ]);
    expect(
      holdingProblems(
        rule("prose-names-test", "prose", "Prose, because reasons in `tests/a.test.ts`."),
        worldOf(),
      ),
    ).toEqual([expect.stringContaining("may not name test file `tests/a.test.ts`")]);
    expect(
      holdingProblems(
        rule("prose-has-tag", "prose", "Prose, because it happens outside the repository."),
        worldOf({
          tagged: [
            {
              file: "tests/a.test.ts",
              title: "holds it",
              tags: ["rule:prose-has-tag"],
              assertsTypes: false,
            },
          ],
        }),
      ),
    ).toEqual([expect.stringContaining("set its level to `test`")]);

    expect(
      untaggedRootTestFiles(
        ["tests/private-terms.test.ts", "tests/a.test.ts"],
        [{ file: "tests/a.test.ts", title: "ok", tags: ["rule:one"], assertsTypes: false }],
      ),
    ).toEqual([expect.stringContaining("tests/private-terms.test.ts: holds no test tagged")]);
  },
);

test("taggedTestsIn reads test, it, describe, test.each, test.for, test.runIf, ignores comments, strings, skipped suites/tests, and leading @ts-expect-error", () => {
  const source = [
    'import { describe, expect, expectTypeOf, it, test } from "vite-plus/test";',
    '// test("commented", { tags: ["rule:fake-comment"] }, () => {});',
    'const decoy = `test("in string", { tags: ["rule:fake-string"] }, () => {})`;',
    "// @ts-expect-error outside any test",
    'test("plain", { tags: ["rule:one"] }, /* @ts-expect-error before body */ () => { expect(1).toBe(1); });',
    'it("with expectTypeOf", { tags: ["rule:two"] }, () => { expectTypeOf(1).toBeNumber(); });',
    'test.each([1, 2])("each %s", { tags: ["rule:three"] }, () => { /* @ts-expect-error ok */ });',
    'test.for([1])("for %s", { tags: ["rule:four"] }, () => { assertType<number>(1); });',
    'test.each`a\n${1}`("template each", { tags: ["rule:five"] }, () => {});',
    'test.runIf(true)("conditional", { tags: ["rule:six"] }, () => {});',
    'describe("suite", { tags: ["rule:seven"] }, () => {});',
    'describe.skip("skipped suite", () => { test("nested", { tags: ["rule:nested-skip"] }, () => {}); });',
    'test.skip("skipped", { tags: ["rule:skipped"] }, () => {});',
    'test.todo("todo", { tags: ["rule:todo"] }, () => {});',
  ].join("\n");

  expect(taggedTestsIn("tests/sample.test.ts", source)).toEqual([
    { file: "tests/sample.test.ts", title: "plain", tags: ["rule:one"], assertsTypes: false },
    {
      file: "tests/sample.test.ts",
      title: "with expectTypeOf",
      tags: ["rule:two"],
      assertsTypes: true,
    },
    { file: "tests/sample.test.ts", title: "each %s", tags: ["rule:three"], assertsTypes: true },
    { file: "tests/sample.test.ts", title: "for %s", tags: ["rule:four"], assertsTypes: true },
    {
      file: "tests/sample.test.ts",
      title: "template each",
      tags: ["rule:five"],
      assertsTypes: false,
    },
    {
      file: "tests/sample.test.ts",
      title: "conditional",
      tags: ["rule:six"],
      assertsTypes: false,
    },
    { file: "tests/sample.test.ts", title: "suite", tags: ["rule:seven"], assertsTypes: false },
  ]);
});

test("enabledLintRulesOf excludes disabled rules and storyListInFile handles Oxford commas and CRLF", () => {
  const enabled = enabledLintRulesOf(
    {
      rules: {
        eqeqeq: "error",
        "no-var": "off",
        "no-console": 0,
        "func-style": ["error", "declaration"],
      },
      overrides: [
        {
          rules: {
            "no-unassigned-vars": "off",
            "import/extensions": ["error", "always"],
            "no-alert": ["off"],
          },
        },
      ],
    },
    { erasableSyntaxOnly: true, skipLibCheck: false },
  );
  expect([...enabled].sort()).toEqual([
    "eqeqeq",
    "erasableSyntaxOnly",
    "func-style",
    "import/extensions",
  ]);

  const oxford = rule(
    "oxford-stories",
    "test",
    "The stories `First`, `Second`, and `Third` in `apps/storybook/src/Demo.stories.tsx`.",
    10,
  );
  expect(holdingProblems(oxford, worldOf({ storyExports: () => ["First", "Second"] }))).toEqual([
    expect.stringContaining("names story `Third`"),
  ]);

  const crlf = validTable.replaceAll("\n", "\r\n");
  expect(rulesOf(crlf).problems).toEqual([]);
  expect(rulesOf(crlf).rules).toHaveLength(2);
});

function expectedTestHoldingCount(
  level: "test" | "type",
  namedFiles: readonly string[],
  namedStories: readonly string[],
  matching: readonly TaggedTest[],
  exportedStories: readonly string[],
): number {
  let count = namedStories.filter((name) => !exportedStories.includes(name)).length;
  const heldOnlyByStories = level === "test" && namedFiles.length === 0 && namedStories.length > 0;
  if (matching.length === 0 && !heldOnlyByStories) count += 1;
  count += namedFiles.filter((file) => !matching.some((entry) => entry.file === file)).length;
  if (level === "type" && matching.length > 0 && !matching.some((entry) => entry.assertsTypes)) {
    count += 1;
  }
  return count;
}

function expectedHoldingCount(
  level: Level,
  enforcedBy: string,
  namedFiles: readonly string[],
  namedStories: readonly string[],
  namedLints: readonly string[],
  namedSkills: readonly string[],
  matching: readonly TaggedTest[],
  configuredLints: readonly string[],
  existingSkills: readonly string[],
  exportedStories: readonly string[],
): number {
  if (level === "test" || level === "type") {
    return expectedTestHoldingCount(level, namedFiles, namedStories, matching, exportedStories);
  }
  if (level === "lint") {
    return namedLints.some((name) => configuredLints.includes(name)) ? 0 : 1;
  }
  if (level === "verification") {
    return namedSkills.some((name) => existingSkills.includes(name)) ? 0 : 1;
  }
  const hasReason =
    enforcedBy.startsWith("Prose, because ") &&
    enforcedBy.slice("Prose, because ".length).trim().length > 0;
  return (hasReason ? 0 : 1) + namedFiles.length + (matching.length > 0 ? 1 : 0);
}

test("holdingProblems agrees with the set-membership model across generated rules and worlds", async (context) => {
  const idArb = fc.constantFrom("rule-a", "rule-b", "rule-c");
  const fileArb = fc.constantFrom("tests/a.test.ts", "tests/b.test.ts", "tests/c.test.ts");
  const taggedTestArb: fc.Arbitrary<TaggedTest> = fc.record({
    file: fileArb,
    title: fc.constant("generated test"),
    tags: fc.subarray(["rule:rule-a", "rule:rule-b", "rule:rule-c"]),
    assertsTypes: fc.boolean(),
  });

  await assertProperty(
    context,
    fc.property(
      idArb,
      fc.constantFrom(...levels),
      fc.subarray(["tests/a.test.ts", "tests/b.test.ts", "tests/c.test.ts"]),
      fc.subarray(["Primary", "Broken", "Missing"]),
      fc.subarray(["eqeqeq", "no-var", "erasableSyntaxOnly"]),
      fc.subarray(["verify-playground", "verify-primitives", "verify-formal-tabs"]),
      fc.constantFrom("Prose, because external.", "Prose, because ", "No prefix."),
      fc.array(taggedTestArb, { maxLength: 5 }),
      fc.subarray(["eqeqeq", "no-var", "erasableSyntaxOnly"]),
      fc.subarray(["verify-playground", "verify-primitives", "verify-formal-tabs"]),
      fc.subarray(["Primary", "Broken", "Missing"]),
      (
        id,
        level,
        namedFiles,
        namedStories,
        namedLints,
        namedSkills,
        proseText,
        tagged,
        configuredLints,
        existingSkills,
        exportedStories,
      ) => {
        const parts = [
          ...(level === "prose" ? [proseText] : []),
          ...(namedFiles.length > 0 ? [namedFiles.map((file) => `\`${file}\``).join(", ")] : []),
          ...(namedStories.length > 0
            ? [
                `the stories ${namedStories.map((name) => `\`${name}\``).join(", ")} in \`apps/storybook/src/Demo.stories.tsx\``,
              ]
            : []),
          ...(namedLints.length > 0 ? [namedLints.map((name) => `\`${name}\``).join(", ")] : []),
          ...(namedSkills.length > 0 ? [namedSkills.map((name) => `\`${name}\``).join(", ")] : []),
        ];
        const enforcedBy = parts.join(" ");
        const candidate = rule(id, level, enforcedBy, 25);
        const world = worldOf({
          tagged,
          lintRules: new Set(configuredLints),
          skills: new Set(existingSkills),
          storyExports: () => exportedStories,
        });
        const matching = tagged.filter((entry) => entry.tags.includes(ruleTag(candidate.id)));
        const expectedCount = expectedHoldingCount(
          level,
          enforcedBy,
          namedFiles,
          namedStories,
          namedLints,
          namedSkills,
          matching,
          configuredLints,
          existingSkills,
          exportedStories,
        );
        expect(holdingProblems(candidate, world)).toHaveLength(expectedCount);
      },
    ),
    { numRuns: 300 },
  );
});

function configuredLintRules(): Set<string> {
  const tsconfig: unknown = JSON.parse(
    readFileSync(join(repositoryRoot, "tsconfig.base.json"), "utf8"),
  );
  const compilerOptions: unknown =
    typeof tsconfig === "object" && tsconfig !== null
      ? Reflect.get(tsconfig, "compilerOptions")
      : undefined;
  return enabledLintRulesOf(viteConfig.lint, compilerOptions);
}

function existingVerifySkills(): Set<string> {
  const directory = join(repositoryRoot, ".agents/skills");
  return new Set(
    readdirSync(directory, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() &&
          entry.name.startsWith("verify-") &&
          existsSync(join(directory, entry.name, "SKILL.md")),
      )
      .map((entry) => entry.name),
  );
}

test(
  "every row of AGENTS.md has a valid id, level, and holder at that level, and every root test file holds a tagged test",
  { tags: ["rule:rules-table-holdings"] },
  () => {
    const markdown = readFileSync(join(repositoryRoot, "AGENTS.md"), "utf8");
    const { rules, problems } = rulesOf(markdown);
    expect(problems).toEqual([]);
    expect(rules.length).toBeGreaterThan(0);

    const testFilePattern = /\.(?:test|e2e)\.(?:ts|tsx|mjs|js)$/;
    const allTestFiles = trackedFiles().filter(
      (file) => testFilePattern.test(file) && !file.startsWith("tests/fixtures/"),
    );
    const tagged = allTestFiles.flatMap((file) =>
      taggedTestsIn(file, readFileSync(join(repositoryRoot, file), "utf8")),
    );
    const storyCache = new Map<string, readonly string[]>();
    const storyExports = (file: string): readonly string[] => {
      const cached = storyCache.get(file);
      if (cached !== undefined) return cached;
      const fullPath = join(repositoryRoot, file);
      if (!existsSync(fullPath)) return [];
      const found = exportsOf(parse(fullPath));
      const names = [...found.functions, ...found.others];
      storyCache.set(file, names);
      return names;
    };

    const world: HoldingWorld = {
      tagged,
      lintRules: configuredLintRules(),
      skills: existingVerifySkills(),
      storyExports,
    };

    const ruleProblems = rules.flatMap((entry) => holdingProblems(entry, world));
    const rootTestFiles = allTestFiles.filter(
      (file) => file.startsWith("tests/") && file.endsWith(".test.ts"),
    );
    const untaggedRoot = untaggedRootTestFiles(rootTestFiles, tagged);

    expect(ruleProblems).toEqual([]);
    expect(untaggedRoot).toEqual([]);
  },
);

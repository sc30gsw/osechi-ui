import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { fixesWithoutATest, verificationFiles } from "#/scripts/fixes-carry-tests.ts";
import type { Commit } from "#/scripts/git.ts";
import { parseMarkdown } from "#/scripts/markdown.ts";
import {
  agentTools,
  claudeCode,
  breakLine,
  chartLineCap,
  chartLinesCap,
  footer,
  lineLimit,
  type PullRequestChanges,
  problemsOf,
  reviewedHeadNote,
  reviewLines,
  sectionOrder,
  caseLine,
  videoLine,
} from "#/scripts/pull-request-text.ts";
import {
  featureMapIndex,
  pathsReachingTheMap,
  verificationSkillKind,
} from "#/scripts/verification-skills.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import {
  bodyWith,
  fixCheck,
  inVerification,
  minimal,
  reviewed,
  session,
  title,
  withoutSession,
} from "#/tests/pull-request-text-cases.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot, trackedFiles, workflowFiles } from "#/tests/support/workspace.ts";

const gitModule = join(repositoryRoot, "scripts/git.ts");
const realGit = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();

const withoutTheUsersConfig = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
};

function withStubGit(root: string, script: string): NodeJS.ProcessEnv {
  const git = join(root, "bin/git");
  writeFileSync(git, `#!/bin/sh\n${script}\n`);
  chmodSync(git, 0o755);
  return { ...withoutTheUsersConfig, PATH: `${join(root, "bin")}:${process.env.PATH}` };
}

function runInNode(root: string, code: string, env: NodeJS.ProcessEnv): string {
  const run = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `const git = await import(${JSON.stringify(gitModule)});\n${code}`,
    ],
    { cwd: join(root, "repository"), encoding: "utf8", env },
  );
  expect(run.stderr).toBe("");
  return run.stdout;
}

function filesBySubject(
  root: string,
  base: string,
  head: string,
  env: NodeJS.ProcessEnv = withoutTheUsersConfig,
  directory = ".",
): Record<string, unknown> {
  return JSON.parse(
    runInNode(
      root,
      `process.chdir(${JSON.stringify(directory)});\nconsole.log(JSON.stringify(Object.fromEntries(git.commitsBetween(${JSON.stringify(base)}, ${JSON.stringify(head)}).map(({ subject, files }) => [subject, files]))));`,
      env,
    ),
  );
}

const workflowFile = ".github/workflows/pull-request.yml";
const textCheck = "scripts/check-pull-request-text.ts";
const openPullRequestSkill = ".agents/skills/open-pull-request/SKILL.md";
const chart =
  "```mermaid\nstateDiagram-v2\n  [*] --> Closed\n  Closed --> Open: you press open\n```";

function shaOf(prefix: string): string {
  return prefix.padEnd(40, "0");
}

type After = readonly string[] | { merge: readonly string[] };

function pullRequestCommit(
  sha: string,
  parents: readonly string[],
  files: readonly string[],
): Commit {
  return {
    sha,
    subject: "change",
    parents,
    committerEmail: claudeCode.committerEmail,
    sessions: [session],
    files,
  };
}

function changesOf(
  files: readonly string[],
  after: readonly After[] = [],
  extra: readonly Commit[] = [],
): PullRequestChanges {
  const commits: Commit[] = [pullRequestCommit(shaOf(reviewed), [shaOf("b")], files)];
  for (const [index, changed] of after.entries()) {
    const sha = shaOf(`a${index}`);
    const parent = commits.at(-1)?.sha ?? "";
    if ("merge" in changed) {
      commits.push(pullRequestCommit(sha, [parent, shaOf("c")], changed.merge));
    } else {
      commits.push(pullRequestCommit(sha, [parent], changed));
    }
  }
  const touched = after.flatMap((each) => ("merge" in each ? each.merge : each));
  return {
    files: [...new Set([...files, ...touched])],
    commits: [...commits, ...extra],
    coverage: [],
    appSkills: [],
  };
}

const unchanged = changesOf([]);

function changesBy(...committerEmails: readonly string[]): PullRequestChanges {
  const changes = changesOf(
    [],
    committerEmails.slice(1).map(() => []),
  );
  return {
    ...changes,
    commits: changes.commits.map((commit, index) => ({
      ...commit,
      committerEmail: committerEmails[index] ?? "",
    })),
  };
}

function realEnding(file: string): string {
  return readFileSync(join(repositoryRoot, "tests/fixtures/pull-request-footers", file), "utf8");
}

const claudeCodeEnding = realEnding("claude-code-55.txt");
const cursorEnding = realEnding("cursor-27.txt");
const cursorEmail = "cursoragent@cursor.com";
const footerOf = (tool: string) =>
  `The body does not end with the footer of ${tool}, whose commits`;

describe("the markdown of a body", () => {
  test("is read once into sections, fenced blocks of either fence and the prose outside them", () => {
    const parsed = parseMarkdown(
      "## Why \n\nText.\n\n~~~\n```mermaid\n## Scope\n```\n~~~\n\n## Verification\n\n````mermaid\nstateDiagram-v2\n```\n````\n- a\n",
    );

    expect(parsed.sections.map(({ level, heading }) => [level, heading])).toEqual([
      [2, "Why"],
      [2, "Verification"],
    ]);
    expect(parsed.blocks.map(({ fence, info, closed }) => [fence, info, closed])).toEqual([
      ["~~~", "", true],
      ["````", "mermaid", true],
    ]);
    expect(parsed.sections[1]?.prose).toEqual(["", "- a", ""]);
  });

  test("ends a section at a heading of level 1 or 2, and reads no text inside an HTML comment", () => {
    const parsed = parseMarkdown(
      "## Verification\n\n- a <!-- hidden -->\n<!--\n- b\n-->\n- c\n# Notes\n\n- d\n### Deeper\n",
    );

    expect(parsed.sections.map(({ level, heading }) => [level, heading])).toEqual([
      [2, "Verification"],
      [1, "Notes"],
    ]);
    expect(parsed.sections[0]?.prose).toEqual(["", "- a ", "- c"]);
    expect(parsed.sections[1]?.prose).toEqual(["", "- d", "### Deeper", ""]);
  });

  test("ends a section at a heading indented by up to three spaces and at a paragraph underlined with =, but not at a list item or quote so underlined", () => {
    const parsed = parseMarkdown(
      "## Verification\n\n- a\n   # Notes\n- b\n  ## Why\n\nA title\nin two lines\n===\n\n    # code\n- c\n==\n> d\n===\n",
    );

    expect(parsed.sections.map(({ level, heading }) => [level, heading])).toEqual([
      [2, "Verification"],
      [1, "Notes"],
      [2, "Why"],
      [1, "A title in two lines"],
    ]);
    expect(parsed.sections[2]).toMatchObject({ prose: [""], lastProseLine: undefined });
    expect(parsed.sections[3]?.prose).toEqual(["", "    # code", "- c", "==", "> d", "===", ""]);
  });

  test("reads no comment marker inside a code span whose backticks hold a shorter run of backticks", () => {
    const parsed = parseMarkdown("## Verification\n\n- ``<!--`x`` c\n- d\n");

    expect(parsed.sections[0]?.prose).toEqual(["", "- ``<!--`x`` c", "- d", ""]);
  });
});

describe("the text of a pull request", () => {
  test("reads no heading inside fenced code", () => {
    const body = bodyWith(minimal).replace(
      "## Verification\n\nText.\n",
      "## Verification\n\n```md\n## Notes\n## Why\n```\n\n~~~\n## Scope\n~~~\n",
    );

    expect(problemsOf({ title, body }, unchanged)).toEqual([]);
  });

  test("passes with a Conventional title, its sections in order and the footer last, with any section but Scope and Verification dropped", () => {
    expect(problemsOf({ title, body: bodyWith(sectionOrder) }, unchanged)).toEqual([]);
    expect(problemsOf({ title: "fix(core)!: x", body: bodyWith(minimal) }, unchanged)).toEqual([]);
    expect(
      problemsOf({ title, body: bodyWith(sectionOrder).replaceAll("\n", "\r\n") }, unchanged),
    ).toEqual([]);
  });

  test("passes with every heading of pstack's opening-a-pr playbook and Specification in their order, Specification after What changed, Blast Radius between Tradeoffs and Verification, and with Blast Radius dropped", () => {
    const playbook = [
      "Why",
      "What changed",
      "Specification",
      "Scope",
      "Tradeoffs",
      "Blast Radius",
      "Verification",
    ];
    const withoutBlastRadius = playbook.filter((section) => section !== "Blast Radius");

    expect(problemsOf({ title, body: bodyWith(playbook) }, unchanged)).toEqual([]);
    expect(problemsOf({ title, body: bodyWith(withoutBlastRadius) }, unchanged)).toEqual([]);
  });

  test("reads a heading with trailing spaces as the section it names", () => {
    const body = bodyWith(minimal).replace("## Verification\n", "## Verification  \n");

    expect(problemsOf({ title, body }, unchanged)).toEqual([]);
  });

  test.each([
    [
      "a title with no type",
      "Check the text of every pull request",
      "is not a Conventional Commit",
    ],
    [
      "a title with an unknown type",
      "feature: check pull requests",
      "is not a Conventional Commit",
    ],
    [
      "a title with no space after the colon",
      "ci:check pull requests",
      "is not a Conventional Commit",
    ],
  ])("fails %s", (_, badTitle, said) => {
    expect(
      problemsOf({ title: badTitle, body: bodyWith(sectionOrder) }, unchanged).join("\n"),
    ).toContain(said);
  });

  test.each([
    ["no Scope", bodyWith(["Why", "What changed", "Verification"]), 'has no "## Scope"'],
    ["no Verification", bodyWith(["Why", "Scope"]), 'has no "## Verification"'],
    ["Scope before Why", bodyWith(["Scope", "Why", "Verification"]), "in the order Scope, Why"],
    [
      "Verification before Tradeoffs",
      bodyWith(["Scope", "Verification", "Tradeoffs"]),
      "Put them in the order",
    ],
    [
      "Blast Radius before Tradeoffs",
      bodyWith(["Scope", "Blast Radius", "Tradeoffs", "Verification"]),
      "Put them in the order",
    ],
    [
      "Blast Radius after Verification",
      bodyWith(["Scope", "Verification", "Blast Radius"]),
      "Put them in the order",
    ],
    ["a section of its own", bodyWith([...minimal, "Notes"]), 'the section "## Notes"'],
    ["a section twice", bodyWith(["Scope", ...minimal]), 'has "## Scope" more than once'],
    ["no footer", bodyWith(minimal, ""), "does not end with the footer of Claude Code"],
    [
      "the footer without the session URL",
      bodyWith(minimal, `${footer}\n`),
      "does not end with the footer of Claude Code",
    ],
    [
      "the session URL with no footer",
      bodyWith(minimal, `${session}\n`),
      "does not end with the footer of Claude Code",
    ],
    [
      "the footer and then a link that is not a session URL",
      bodyWith(minimal, `${footer}\n\nhttps://claude.ai/code\n`),
      "does not end with the footer of Claude Code",
    ],
    [
      "the session URL before the footer",
      bodyWith(minimal, `${session}\n\n${footer}\n`),
      "does not end with the footer of Claude Code",
    ],
    [
      "text after the footer",
      bodyWith(minimal, `${footer}\n\n${session}\n\nMore.\n`),
      "does not end with the footer of Claude Code",
    ],
  ])("fails a body with %s", (_, body, said) => {
    expect(problemsOf({ title, body }, unchanged).join("\n")).toContain(said);
  });

  test(`fails a body of ${lineLimit} lines or more, leaving out the lines of each closed mermaid chart up to ${chartLineCap}`, () => {
    const filler = (lines: number) => "Text.\n".repeat(lines);
    const spare = lineLimit - bodyWith(minimal).trimEnd().split("\n").length;
    const withScope = (text: string) =>
      bodyWith(minimal).replace("## Scope\n\nText.\n", `## Scope\n\n${text}`);
    const chartOf = (arrows: number, fence = "```") =>
      [
        `${fence}mermaid`,
        "stateDiagram-v2",
        ...Array.from({ length: arrows }, () => "  Open --> Closed: you press close"),
        fence,
      ].join("\n");
    const atLimit = withScope(filler(spare + 1));
    const underLimit = withScope(filler(spare));
    const counted = (body: string) =>
      problemsOf({ title, body }, unchanged).filter((problem) => problem.includes("lines"));

    expect(atLimit.trimEnd().split("\n").length).toBe(lineLimit);
    expect(counted(atLimit).join("\n")).toContain(`under ${lineLimit} lines`);
    expect(counted(underLimit)).toEqual([]);
    expect(counted(inVerification(underLimit, chartOf(30)))).toEqual([]);
    expect(counted(inVerification(underLimit, chartOf(30, "~~~")))).toEqual([]);
    expect(counted(inVerification(underLimit, chartOf(chartLineCap)))).toHaveLength(1);
    expect(counted(inVerification(underLimit, "```\na\n```"))).toHaveLength(1);
    expect(counted(inVerification(underLimit, "```mermaid\nnot a diagram\n```"))).toHaveLength(1);
    expect(
      counted(inVerification(underLimit, "~~~\n```mermaid\nstateDiagram-v2\n```\n~~~")),
    ).toHaveLength(1);
    expect(counted(`${underLimit}\n${"```mermaid\nstateDiagram-v2\n".repeat(1)}`)).toHaveLength(1);
    const fiveCharts = Array.from({ length: 5 }, () => chartOf(50)).join("\n");
    expect(counted(inVerification(underLimit, fiveCharts))).toHaveLength(1);
    const twoCharts = Array.from({ length: 2 }, () => chartOf(50)).join("\n");
    expect(counted(inVerification(underLimit, twoCharts))).toEqual([]);
    expect(chartLinesCap).toBeGreaterThanOrEqual(2 * 53);
    const withFrontmatter = chartOf(30).replace("mermaid\n", "mermaid\n---\ntitle: Tabs\n---\n");
    const withInit = chartOf(30).replace(
      "mermaid\n",
      "mermaid\n%%{init: {'theme': 'neutral'}}%%\n",
    );
    expect(counted(inVerification(underLimit, withFrontmatter))).toEqual([]);
    expect(counted(inVerification(underLimit, withInit))).toEqual([]);
    const withLongInit = chartOf(30).replace(
      "mermaid\n",
      "mermaid\n%%{\n  init: { 'theme': 'neutral' }\n}%%\n",
    );
    expect(counted(inVerification(underLimit, withLongInit))).toEqual([]);
  });

  test("reads the review lines after a comment marker written inside a code span", () => {
    const body = inVerification(bodyWith(minimal), "A comment opens with `<!--`.");

    expect(problemsOf({ title, body }, unchanged)).toEqual([]);
  });

  test.each([
    ["the comment-sicko line", reviewLines["comment-sicko"]],
    ["the Thermos line", reviewLines.Thermos],
  ])(
    "fails a Verification section without %s, or with a placeholder in place of the commit",
    (_, line) => {
      const without = bodyWith(minimal)
        .split("\n")
        .filter((each) => !each.startsWith(line))
        .join("\n");
      const pending = bodyWith(minimal).replace(`${line}${reviewed}`, `${line}PENDING`);
      const elsewhere = `## Why\n\n${line}${reviewed}.\n\n${without}`;

      for (const body of [without, elsewhere]) {
        expect(problemsOf({ title, body }, unchanged).join("\n")).toContain(
          `## Verification has no line that starts "${line}"`,
        );
      }
      expect(problemsOf({ title, body: pending }, unchanged).join("\n")).toContain(
        `gives "PENDING`,
      );
    },
  );

  test(
    "fails each commit the agent made whose session trailers give no session URL, a merge commit among them, and names it",
    { tags: ["rule:commit-pull-request-adds"] },
    () => {
      const body = bodyWith(minimal);
      const subject = "Merge branch 'main' into topic";
      const mergeWith = (sessions: readonly string[], committerEmail = claudeCode.committerEmail) =>
        changesOf(
          [],
          [],
          [
            {
              ...pullRequestCommit(shaOf("d1"), [shaOf("b"), shaOf("c")], []),
              subject,
              committerEmail,
              sessions,
            },
          ],
        );

      expect(problemsOf({ title, body }, mergeWith([session]))).toEqual([]);
      for (const sessions of [[], ["https://example.com/code/session_01AbCdEf"]]) {
        expect(problemsOf({ title, body }, mergeWith(sessions))).toEqual([
          withoutSession(shaOf("d1"), subject),
        ]);
      }
      for (const committerEmail of ["noreply@github.com", "owner@example.com"]) {
        expect(problemsOf({ title, body }, mergeWith([], committerEmail))).toEqual([]);
      }
    },
  );

  test("reads a reviewed commit written in backticks or upper case", () => {
    for (const written of [`\`${reviewed}\``, reviewed.toUpperCase()]) {
      expect(problemsOf({ title, body: bodyWith(minimal, undefined, written) }, unchanged)).toEqual(
        [],
      );
    }
  });

  test("fails a review line that names no commit of the pull request, or a prefix that more than one commit has", () => {
    const twins = changesOf(
      [],
      [],
      [`${reviewed}1`, `${reviewed}2`].map((prefix) =>
        pullRequestCommit(shaOf(prefix), [shaOf("b")], []),
      ),
    );

    expect(
      problemsOf({ title, body: bodyWith(minimal, undefined, "fedcba9") }, unchanged).join("\n"),
    ).toContain("names fedcba9, which is not a commit of this pull request");
    expect(problemsOf({ title, body: bodyWith(minimal) }, twins).join("\n")).toContain(
      "names 0123abc, which is the start of 3 commits of this pull request",
    );
  });

  test(
    "fails a pull request whose own commits after the reviewed one change anything, a merge's own resolution included, and leaves out files the pull request does not change",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const body = bodyWith(minimal);
      const skill = ".agents/skills/verify-tabs/SKILL.md";
      const notInTheDiff = changesOf(["src/a.ts"], [["src/a.ts"]]);
      const after = (changes: PullRequestChanges) => problemsOf({ title, body }, changes);

      expect(after(changesOf(["src/a.ts"], [[skill]]))).toHaveLength(2);
      expect(after(changesOf(["src/a.ts"], [{ merge: [] }]))).toEqual([]);
      expect(after({ ...notInTheDiff, files: [] })).toEqual([]);
      expect(after(changesOf(["src/a.ts"], [[skill]])).join("\n")).toContain(
        `own commits after it change ${skill}`,
      );
      expect(after(changesOf(["src/a.ts"], [{ merge: ["src/a.ts"] }])).join("\n")).toContain(
        "own commits after it change src/a.ts",
      );
      expect(after(changesOf(["src/a.ts"], [["src/a.ts", "AGENTS.md"]]))).toEqual([
        "The comment-sicko line names 0123abc, but the pull request's own commits after it change src/a.ts, AGENTS.md. Run comment-sicko again on those commits and name the last one.",
        "The Thermos line names 0123abc, but the pull request's own commits after it change src/a.ts, AGENTS.md. Run Thermos again on those commits and name the last one.",
      ]);
    },
  );

  test(
    "passes review lines that name the one commit after the reviewed head when it changes only AGENTS.md and .agents/rules and the lines state that head beside it, and fails any other commit written so",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const statements: After = ["AGENTS.md"];
      const fixedAfter = (
        line: string,
        after: readonly After[] = [statements],
        extra: readonly Commit[] = [],
      ) =>
        problemsOf(
          { title, body: bodyWith(minimal, undefined, line) },
          changesOf(["src/a.ts"], after, extra),
        );
      const eachReview = (problem: (review: string) => string) =>
        ["comment-sicko", "Thermos"].map(problem);
      const twins = [`${reviewed}1`, `${reviewed}2`].map((prefix) =>
        pullRequestCommit(shaOf(prefix), [shaOf("b")], []),
      );

      expect(fixedAfter(`a000000${reviewedHeadNote}${reviewed})`)).toEqual([]);
      expect(
        fixedAfter(`a000000${reviewedHeadNote}${reviewed})`, [
          ["AGENTS.md", ".agents/rules/a-rule.md"],
        ]),
      ).toEqual([]);
      expect(fixedAfter(`\`a000000\`${reviewedHeadNote}${reviewed})`)).toEqual([]);
      expect(fixedAfter(`a000000${reviewedHeadNote}\`${reviewed}\`)`)).toEqual([]);
      expect(
        fixedAfter(`a000000${reviewedHeadNote}${reviewed})`, [["AGENTS.md", "src/a.ts"]]),
      ).toEqual(
        eachReview(
          (review) =>
            `The ${review} line names a000000 beside the head its round reviewed, ${reviewed}, but a000000 changes src/a.ts, not only AGENTS.md and .agents/rules. Run ${review} again on it and name it alone.`,
        ),
      );
      expect(
        fixedAfter(`a100000${reviewedHeadNote}${reviewed})`, [["src/b.ts"], statements]),
      ).toEqual(
        eachReview(
          (review) =>
            `The ${review} line names a100000 beside the head its round reviewed, ${reviewed}, but a100000 is not the one commit after ${reviewed}. Run ${review} again on the commits after ${reviewed} and name the last one alone.`,
        ),
      );
      expect(
        fixedAfter(`a000000${reviewedHeadNote}${reviewed})`, [{ merge: ["AGENTS.md"] }]),
      ).toEqual(
        eachReview(
          (review) =>
            `The ${review} line names a000000 beside the head its round reviewed, ${reviewed}, but a000000 is not the one commit after ${reviewed}. Run ${review} again on the commits after ${reviewed} and name the last one alone.`,
        ),
      );
      expect(fixedAfter(`a000000${reviewedHeadNote}fedcba9)`)).toEqual(
        eachReview(
          (review) =>
            `The ${review} line says it reviewed fedcba9, which is not a commit of this pull request. Name the head its round reviewed.`,
        ),
      );
      expect(fixedAfter(`a000000${reviewedHeadNote}${reviewed})`, [statements], twins)).toEqual(
        eachReview(
          (review) =>
            `The ${review} line says it reviewed ${reviewed}, which is the start of 3 commits of this pull request. Write more of its hash.`,
        ),
      );
    },
  );

  test.for([
    `a000000 ${reviewedHeadNote}${reviewed})`,
    `a000000${reviewedHeadNote}${reviewed.slice(0, 6)})`,
    `a000000 (Reviewed at ${reviewed})`,
    `a000000${reviewedHeadNote}HEAD~1)`,
    `a000000${reviewedHeadNote}${reviewed}`,
    `a000000 (reviewed at${reviewed})`,
    `a000000 (reviewed at${reviewed}0)`,
    `a000000, reviewed atdeadbeef`,
  ])(
    "fails a review line that says reviewed at but does not write it as the note the check reads: %s",
    (line) => {
      expect(
        problemsOf(
          { title, body: bodyWith(minimal, undefined, line) },
          changesOf(["src/a.ts"], [["AGENTS.md"]]),
        ),
      ).toEqual(
        ["comment-sicko", "Thermos"].map(
          (review) =>
            `The ${review} line names a000000 and says "reviewed at" beside it, but not as "${reviewedHeadNote.trimStart()}<head>)" right after the commit, with the head's hash in 7 to 40 hexadecimal digits. Write it so, or name the last commit alone.`,
        ),
      );
    },
  );

  test.for([
    `${reviewed} reviewed attachment handling`,
    `${reviewed}, which reviewed atomic writes`,
    `${reviewed} prereviewed at length`,
    `${reviewed} reviewed attached`,
    `${reviewed} reviewed acceptance`,
    `${reviewed} reviewed atdeadbeefs`,
    `${reviewed} reviewed atabc`,
  ])("reads no reviewed-head note in a word that only starts or ends like one: %s", (line) => {
    expect(problemsOf({ title, body: bodyWith(minimal, undefined, line) }, unchanged)).toEqual([]);
  });

  test.for([`${reviewed}zz`, `${reviewed}_1`])(
    "fails a review line whose hash runs on into a word: %s",
    (written) => {
      expect(problemsOf({ title, body: bodyWith(minimal, undefined, written) }, unchanged)).toEqual(
        [
          `The comment-sicko line gives "${written}." where it needs the hash of the commit it reviewed, 7 to 40 hexadecimal digits.`,
          `The Thermos line gives "${written}," where it needs the hash of the commit it reviewed, 7 to 40 hexadecimal digits.`,
        ],
      );
    },
  );

  test("still runs every check of the text alone when git cannot read the changes", () => {
    const problems = problemsOf(
      { title: "no type", body: bodyWith(minimal, undefined, "PENDING") },
      undefined,
    ).join("\n");

    expect(problems).toContain("is not a Conventional Commit");
    expect(problems).toContain('gives "PENDING.');
  });

  test.each([
    ["inside an HTML comment", (line: string) => `<!--\n${line}\n-->`],
    ["under a level-1 heading after Verification", (line: string) => `# Notes\n\n${line}`],
  ])("reads no review line %s", (_, hide) => {
    const line = `${reviewLines["comment-sicko"]}${reviewed}.`;
    const body = bodyWith(minimal)
      .replace(line, "")
      .replace(`${footer}`, `${hide(line)}\n\n${footer}`);

    expect(problemsOf({ title, body }, unchanged).join("\n")).toContain(
      `## Verification has no line that starts "${reviewLines["comment-sicko"]}"`,
    );
  });

  test("fails a footer inside an HTML comment or an unclosed fence", () => {
    const commented = bodyWith(minimal)
      .replace(footer, `<!--\n${footer}`)
      .replace(session, `${session}\n-->`);
    const unclosed = bodyWith(minimal).replace(footer, `\`\`\`\n${footer}`);
    const repeatedBeforeComment = bodyWith(minimal).replace(
      footer,
      `${session}\n\n<!--\n${footer}`,
    );
    const repeatedBeforeFence = bodyWith(minimal).replace(
      footer,
      `${session}\n\n\`\`\`\n${footer}`,
    );

    for (const body of [commented, unclosed, repeatedBeforeComment, repeatedBeforeFence]) {
      expect(problemsOf({ title, body }, unchanged).join("\n")).toContain(
        "does not end with the footer of Claude Code",
      );
    }

    const cursorDiv = cursorEnding.trim().split("\n").at(-1) ?? "";
    const cursorRepeatedBeforeFence = bodyWith(minimal, `${cursorDiv}\n\n\`\`\`\n${cursorEnding}`);
    expect(
      problemsOf({ title, body: cursorRepeatedBeforeFence }, changesBy(cursorEmail)).join("\n"),
    ).toContain("does not end with the footer of Cursor");
  });

  test(
    "asks for the footer of each tool whose commits the pull request holds, read by the email it commits as, from the endings of #55 and #27",
    { tags: ["rule:pull-request-body-ends"] },
    () => {
      const footerProblems = (ending: string, changes: PullRequestChanges) =>
        problemsOf({ title, body: bodyWith(minimal, ending) }, changes).filter((problem) =>
          problem.startsWith("The body does not end with the footer"),
        );
      const claudeOnly = changesBy(claudeCode.committerEmail);
      const cursorOnly = changesBy(cursorEmail);
      const both = changesBy(claudeCode.committerEmail, cursorEmail);

      expect(footerProblems(claudeCodeEnding, claudeOnly)).toEqual([]);
      expect(footerProblems(cursorEnding, claudeOnly)).toEqual([
        expect.stringContaining(footerOf("Claude Code")),
      ]);
      expect(footerProblems(cursorEnding, cursorOnly)).toEqual([]);
      expect(footerProblems(claudeCodeEnding, cursorOnly)).toEqual([
        expect.stringContaining(footerOf("Cursor")),
      ]);
      for (const ending of [claudeCodeEnding, cursorEnding]) {
        expect(footerProblems(ending, both)).toEqual([]);
      }
      expect(footerProblems("_Generated by an agent_\n", both)).toEqual([
        `${footerOf("Claude Code or Cursor")} the pull request holds: ${agentTools.map(({ footerText }) => footerText).join(", or ")}. \`agentTools\` in scripts/pull-request-text.ts gives each tool's footer by the email it commits as, and lists only the tools with a real pull request in this repository. Add a tool's entry from its first real pull request.`,
      ]);
    },
  );

  test("asks for no footer when no tool of agentTools made a commit, as on a person's own pull request or one by a tool not in the table", () => {
    for (const committerEmail of ["owner@example.com", "devin@example.invalid"]) {
      expect(problemsOf({ title, body: bodyWith(minimal, "") }, changesBy(committerEmail))).toEqual(
        [],
      );
    }
  });

  test("keeps the section, length and review rules for a body with Cursor's footer", () => {
    const body = bodyWith(["Scope", "Verification"], cursorEnding).replace("## Scope", "## Notes");

    expect(problemsOf({ title, body }, changesBy(cursorEmail)).join("\n")).toContain(
      'the section "## Notes"',
    );
  });

  test.each([
    [".agents/skills/verify-formal-tabs/SKILL.md", false],
    ["models/Tabs.tla", true],
    ["models/Tabs.cfg", true],
  ])(
    "fails a pull request that changes %s with no mermaid chart in Verification, or without naming the model there",
    (file, isModel) => {
      const changes = changesOf([file]);
      const charted = inVerification(bodyWith(minimal), chart);
      const named = inVerification(charted, `\`${file}\`:`);
      const namedElsewhere = charted.replace("## Scope\n\nText.", `## Scope\n\n\`${file}\``);
      const chartElsewhere = bodyWith(minimal).replace("## Scope\n\nText.", `## Scope\n\n${chart}`);

      expect(problemsOf({ title, body: bodyWith(minimal) }, changes).join("\n")).toContain(
        "## Verification has no mermaid chart",
      );
      expect(problemsOf({ title, body: chartElsewhere }, changes).join("\n")).toContain(
        "## Verification has no mermaid chart",
      );
      const unnamed = `The pull request changes the model ${file}, but ## Verification does not name it in backticks beside its chart.`;
      expect(problemsOf({ title, body: charted }, changes)).toEqual(isModel ? [unnamed] : []);
      expect(problemsOf({ title, body: namedElsewhere }, changes)).toEqual(
        isModel ? [unnamed] : [],
      );
      expect(problemsOf({ title, body: named }, changes)).toEqual([]);
      expect(problemsOf({ title, body: bodyWith(minimal) }, changesOf(["models/tabs.ts"]))).toEqual(
        [],
      );
    },
  );

  const skill = ".agents/skills/verify-formal-tabs/SKILL.md";
  const redChart = (name: string) =>
    `\`\`\`mermaid\n${readFileSync(join(repositoryRoot, "tests/fixtures/red-charts", `${name}.mmd`), "utf8").trimEnd()}\n\`\`\``;
  const unstated = (rule: string) =>
    `A chart in the body marks where ${rule} breaks, but ## Verification has no line that starts "${breakLine}" and names \`${rule}\`. Fix the rule, or write that line with the reader's sentence for it, the path as the report numbers it, and why it remains.`;
  const invariants = [
    "focusRestsOnAnEnabledTab",
    "selectionRestsOnAnEnabledTab",
    "theTabStopIsAnEnabledTab",
  ];

  test.each([
    ["invariant", invariants],
    ["action-property", ["theValueChangesOnlyAsTheAppDecides"]],
    ["temporal-property", ["theAppHearsEveryRequest"]],
  ])(
    "fails the plugin's chart of a broken %s until Verification names each rule it marks",
    (name, rules) => {
      const changes = changesOf([skill]);
      const short = bodyWith(minimal)
        .replace("## Specification\n\nText.\n", "## Specification\nText.\n")
        .replace("## Scope\n\nText.\n", "## Scope\nText.\n")
        .replace("## Verification\n\nText.\n\n", "## Verification\n\n");
      const charted = inVerification(short, redChart(name));
      const stating = `${breakLine}${rules.map((rule) => `\`${rule}\``).join(" and ")}, left for the owner.`;

      expect(problemsOf({ title, body: charted }, changes)).toEqual(rules.map(unstated));
      expect(problemsOf({ title, body: inVerification(charted, stating) }, changes)).toEqual([]);
    },
  );

  test.each([
    ["only the kernel a model checks", ["packages/core/src/roving-step.ts"]],
    ["only a module a model imports", ["formal/tabs/roving-list.ts"]],
    ["nothing formal", ["src/a.ts"]],
  ])(
    "fails a red chart until Verification names each rule it marks, when the pull request changes %s",
    (_, files) => {
      const changes = changesOf(files);
      const charted = inVerification(bodyWith(minimal), redChart("invariant"));
      const stating = `${breakLine}${invariants.map((rule) => `\`${rule}\``).join(" and ")}, left for the owner.`;

      expect(problemsOf({ title, body: charted }, changes)).toEqual(invariants.map(unstated));
      expect(problemsOf({ title, body: inVerification(charted, stating) }, changes)).toEqual([]);
    },
  );

  test("fails a chart that marks where a rule breaks in some cases until Verification names the rule", () => {
    const changes = changesOf([skill]);
    const somePaths = [
      "```mermaid",
      "stateDiagram-v2",
      '  state "Legend" as legend {',
      "    lg0: Breaks focusRestsOnAnEnabledTab in some cases",
      "  }",
      "  class lg0 mayBreak",
      "  s0: no tab selected",
      "  s1: Archive selected",
      "  [*] --> s0",
      "  s0 --> s1: you click Archive",
      "  classDef mayBreak fill:#fff3e6,stroke:#e8730c,stroke-width:2.5px,color:#b85a06",
      "  class s1 mayBreak",
      "```",
    ].join("\n");
    const charted = inVerification(bodyWith(minimal), somePaths);
    const stating = `${breakLine}\`focusRestsOnAnEnabledTab\`, left for the owner.`;

    expect(problemsOf({ title, body: charted }, changes)).toEqual([
      unstated("focusRestsOnAnEnabledTab"),
    ]);
    expect(problemsOf({ title, body: inVerification(charted, stating) }, changes)).toEqual([]);
  });

  test("the Statechart step of open-pull-request counts only the refusal that names the rule its red chart breaks", () => {
    const step =
      /^## 6\. Statechart\n[\s\S]*?(?=^## )/m.exec(
        readFileSync(join(repositoryRoot, ".agents/skills/open-pull-request/SKILL.md"), "utf8"),
      )?.[0] ?? "";

    expect(step).toContain(`\`${unstated("<rule>").split(",")[0]}\``);
  });

  test("passes a chart that marks no break", () => {
    expect(
      problemsOf({ title, body: inVerification(bodyWith(minimal), chart) }, changesOf([skill])),
    ).toEqual([]);
  });

  test("reports each rule a Breaks line joins with or, and stops reporting a rule once it is stated", () => {
    const changes = changesOf([skill]);
    const charted = inVerification(bodyWith(minimal), redChart("invariant"));
    const stating = (rule: string) =>
      inVerification(charted, `${breakLine}\`${rule}\`, the list has no tab stop.`);

    expect(problemsOf({ title, body: stating("selectionRestsOnAnEnabledTab") }, changes)).toEqual(
      ["focusRestsOnAnEnabledTab", "theTabStopIsAnEnabledTab"].map(unstated),
    );
    expect(problemsOf({ title, body: stating("theTabStopIsAnEnabledTab") }, changes)).toEqual(
      ["focusRestsOnAnEnabledTab", "selectionRestsOnAnEnabledTab"].map(unstated),
    );
  });

  test("fails a red chart outside Verification, which only a line in Verification states", () => {
    const changes = changesOf([skill]);
    const elsewhere = inVerification(bodyWith(minimal), chart).replace(
      "## Scope\n\nText.",
      `## Scope\n\n${redChart("temporal-property")}`,
    );
    const stating = `${breakLine}\`theAppHearsEveryRequest\`, left for the owner.`;

    expect(problemsOf({ title, body: elsewhere }, changes)).toEqual([
      unstated("theAppHearsEveryRequest"),
    ]);
    expect(
      problemsOf(
        { title, body: elsewhere.replace("## Scope\n\n", `## Scope\n\n${stating}\n`) },
        changes,
      ),
    ).toEqual([unstated("theAppHearsEveryRequest")]);
    expect(problemsOf({ title, body: inVerification(elsewhere, stating) }, changes)).toEqual([]);
  });

  test("fails a chart that marks a break whose rule its legend does not name", () => {
    const changes = changesOf([skill]);
    const unnamed = "```mermaid\nstateDiagram-v2\n  s0: open\n  [*] --> s0\n  class s0 breaks\n```";

    expect(
      problemsOf({ title, body: inVerification(bodyWith(minimal), unnamed) }, changes),
    ).toEqual([
      `A chart in the body marks where a rule breaks, but ## Verification has no line that starts "${breakLine}". Fix the rule, or write that line with the rule, the reader's sentence for it, the path as the report numbers it, and why it remains.`,
    ]);
    expect(
      problemsOf(
        { title, body: inVerification(bodyWith(minimal), `${unnamed}\n${breakLine}it stays.`) },
        changes,
      ),
    ).toEqual([]);
  });
});

describe("the Specification section of a pull request", () => {
  const asks =
    "Say in it, in Japanese and in the words of someone who uses the library, what they can now do: one bullet per feature, each with an example call or a sentence about what the screen shows.";
  const sections = ["Why", "What changed", "Specification", "Scope", "Verification"];
  const specified = bodyWith(sections).replace(
    "## Specification\n\nText.\n",
    '## Specification\n\n- `createField({ initialValue: "" })` で 1 つの入力欄を作れます。\n',
  );

  test(
    "is asked of every body, after What changed, with a line of prose outside code spans",
    { tags: ["rule:pull-request-specification-section"] },
    () => {
      const unspecified = bodyWith(sections.filter((section) => section !== "Specification"));
      const onlyCode = specified.replace(
        /## Specification\n\n.*\n/,
        "## Specification\n\n- `createField()`\n<!-- 例 -->\n\n```ts\ncreateField();\n```\n",
      );
      const beforeWhatChanged = bodyWith([
        "Why",
        "Specification",
        "What changed",
        "Scope",
        "Verification",
      ]);

      expect(problemsOf({ title, body: specified }, unchanged)).toEqual([]);
      expect(problemsOf({ title, body: unspecified }, unchanged)).toEqual([
        `The body has no "## Specification" section. Every pull request has one, after ## What changed. ${asks}`,
      ]);
      expect(problemsOf({ title, body: onlyCode }, unchanged)).toEqual([
        `The "## Specification" section has no line of prose outside code spans. ${asks}`,
      ]);
      expect(problemsOf({ title, body: beforeWhatChanged }, unchanged)).toEqual([
        "The body has its sections in the order Why, Specification, What changed, Scope, Verification. Put them in the order Why, What changed, Specification, Scope, Tradeoffs, Blast Radius, Verification, dropping any but Specification, Scope and Verification that has nothing to say.",
      ]);
    },
  );
});

describe("the hard words of a pull request", () => {
  const unexplained = (word: string, sentence: string) =>
    `The body uses "${word}" in the sentence "${sentence}" without saying what it means. Write the plain word, or explain it in the same sentence: in parentheses right after it, after a dash, or with つまり or すなわち, or put it in parentheses right after the plain words. Only the first use of each word that scripts/pull-request-jargon.ts lists needs this.`;
  const inScope = (text: string) =>
    problemsOf(
      { title, body: bodyWith(minimal).replace("## Scope\n\nText.\n", `## Scope\n\n${text}\n`) },
      unchanged,
    );

  test(
    "asks the first use of each listed word to be glossed in its own sentence, outside code spans, links and fenced code",
    { tags: ["rule:pull-request-jargon-glossed"] },
    () => {
      expect(inScope("値は store に入ります。")).toEqual([
        unexplained("store", "値は store に入ります。"),
      ]);
      expect(inScope("- Case: 値を消す → store は空になり、入れ物（箱）は残る")).toEqual([
        unexplained("store", "- Case: 値を消す → store は空になり、入れ物（箱）は残る"),
      ]);
      expect(inScope("[store](./docs/store.md) を使います。")).toEqual([
        unexplained("store", "[store](…) を使います。"),
      ]);
      expect(inScope("It reads the store.")).toEqual([unexplained("store", "It reads the store.")]);
      expect(inScope("### Store\n\n値は store に入ります。")).toEqual([
        unexplained("store", "値は store に入ります。"),
      ]);
      expect(inScope("値は store に入ります。入れ物（箱）です。")).toEqual([
        unexplained("store", "値は store に入ります。"),
      ]);
      expect(inScope("store に入ります。store（入れ物）は消えます。")).toEqual([
        unexplained("store", "store に入ります。"),
      ]);
      expect(
        inScope("A Provider wraps it. The run was Superseded. Resuming waits. A one-shot skip."),
      ).toEqual([
        unexplained("Superseded", "The run was Superseded."),
        unexplained("one-shot", "A one-shot skip."),
        unexplained("Provider", "A Provider wraps it."),
        unexplained("Resuming", "Resuming waits."),
      ]);
      for (const glossed of [
        "値は store（値の入れ物）に入ります。store は消えます。",
        "値は値の入れ物（store）に入ります。",
        "The kernel — the pure step function — runs once.",
        "The shim - a thin wrapper - calls it.",
        "値は store、つまり値の入れ物に入ります。",
        "値は store すなわち値の入れ物に入ります。",
        "`createStore` と `FormProvider` と FormProvider と verify-store を使います。",
        "[the docs](https://example.com/store/snapshot) を読みます。",
        "```ts\nconst store = createStore();\n```",
        "- See [docs](./docs/snapshot.md).",
        "- createStore を solid-js/store から読めるようになった。",
        "src/store.ts",
        "### Store\n\n#### The kernel\n\n   ###### Snapshot",
        ".snapshot/ と mirror.d.ts と ../island と shim/ を足しました。",
      ]) {
        expect(inScope(glossed)).toEqual([]);
      }
    },
  );
});

describe("the video lines of a pull request", () => {
  const aCase = `${caseLine}press Save → the page shows Saved`;
  const url = "https://example.com/evidence/0123abc/chromium.mp4";
  const appSkills = [
    { skill: "verify-playground", paths: ["packages/core/src", "e2e.config.ts"] },
    { skill: "verify-storybook", paths: ["apps/storybook"] },
  ];
  const changing = (files: readonly string[], after: readonly After[] = []) => ({
    ...changesOf(files, after),
    appSkills,
  });
  const marker = "<!-- evidence-video -->";
  const marked = (lines: readonly string[]) =>
    inVerification(bodyWith(minimal), [...lines, marker].join("\n"));
  const videoProblems = (lines: readonly string[], changes: PullRequestChanges) =>
    problemsOf({ title, body: marked(lines) }, changes).filter(
      (problem) => /video/i.test(problem) && !problem.includes(caseLine),
    );
  const core = ["packages/core/src/Tabs.tsx"];

  test(
    "asks for the evidence-video marker line when a Video line links a video or the body holds an attached video block",
    { tags: ["rule:pull-request-video-marker"] },
    () => {
      const recorded = `${videoLine}verify-playground ${reviewed} ${url}`;
      const notRecorded = `${videoLine}verify-playground not recorded: no drive reaches it`;
      const notRecordedWithALink = `${videoLine}verify-playground not recorded: the runner broke, see https://github.com/o/r/issues/1`;
      const attached =
        "<!-- evidence-video:sha=0123abc name=tabs -->\n\nhttps://github.com/user-attachments/assets/1\n\n<!-- /evidence-video -->";
      const unmarked = `The body has a recorded "${videoLine.trim()}" line, one that names a skill, a commit and an https URL, or an "<!-- evidence-video:sha=… -->" block, but no line "${marker}". Put that line right after the Video line, so the owner's bot attaches the video. This check cannot read the docs repository, so it asks for the line whenever the body links or holds a video.`;
      const markerProblems = (lines: readonly string[]) =>
        problemsOf(
          { title, body: inVerification(bodyWith(minimal), lines.join("\n")) },
          changing(core),
        ).filter((problem) => problem.includes(marker));

      expect(markerProblems([aCase, recorded])).toEqual([unmarked]);
      expect(markerProblems([aCase, notRecorded, attached])).toEqual([unmarked]);
      expect(markerProblems([aCase, recorded, marker])).toEqual([]);
      expect(markerProblems([aCase, recorded, `  ${marker}`, attached])).toEqual([]);
      expect(markerProblems([aCase, notRecorded])).toEqual([]);
      expect(markerProblems([aCase, notRecordedWithALink])).toEqual([]);
    },
  );

  test(
    "asks a case line, as steps, an arrow and a result, when an app skill owes a video line, and refuses a case line with no arrow",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const problems = (lines: readonly string[], changes: PullRequestChanges) =>
        problemsOf({ title, body: marked(lines) }, changes);
      const video = `${videoLine}verify-playground ${reviewed} ${url}`;

      expect(problems([video], changing(core))).toEqual([
        expect.stringContaining(`has no line that starts "${caseLine}"`),
      ]);
      expect(
        problems([`${videoLine}verify-playground not recorded: no browser`], changing(core)),
      ).toEqual([expect.stringContaining(`has no line that starts "${caseLine}"`)]);
      expect(problems([video, `${caseLine}press \`Next → Finish\``], changing(core))).toEqual([
        expect.stringContaining("is not"),
      ]);
      expect(
        problems(
          [video, `${caseLine}press \`Next → Finish\` → the page shows Done`],
          changing(core),
        ),
      ).toEqual([]);
      expect(problems([video, aCase], changing(core))).toEqual([]);
      expect(problems([video, `${caseLine}press Save, nothing is said`], changing(core))).toEqual([
        expect.stringContaining("is not"),
      ]);
      expect(problems([], changing(["docs/notes.md"]))).toEqual([]);
      expect(
        problems([`${caseLine}press Save, nothing is said`], changing(["docs/notes.md"])),
      ).toEqual([expect.stringContaining("is not")]);
    },
  );

  test(
    "asks a video line of each app skill whose listed paths the pull request changes, and of no other",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      expect(videoProblems([], changing(core))).toEqual([
        expect.stringMatching(
          /^verify-playground owes a video line, because the pull request changes packages\/core\/src\/Tabs.tsx/,
        ),
      ]);
      expect(videoProblems([], changing(["e2e.config.ts", "apps/storybook/main.ts"]))).toHaveLength(
        2,
      );
      expect(videoProblems([], changing(["docs/notes.md"]))).toEqual([]);
      expect(
        videoProblems([`${videoLine}verify-playground ${reviewed} ${url}`], changing(core)),
      ).toEqual([]);
      expect(
        videoProblems(
          [`${videoLine}verify-playground not recorded: the segment could not be finalized`],
          changing(core),
        ),
      ).toEqual([]);
      expect(
        videoProblems(
          [
            `${videoLine}verify-playground ${reviewed} ${url}`,
            `${videoLine}verify-storybook not recorded: its drive runs under Vitest`,
          ],
          changing(core),
        ),
      ).toEqual([
        "verify-storybook has a video line, but the pull request changes no path that its features/README.md lists. Drop the line, so the body states nothing stale.",
      ]);
    },
  );

  test(
    "reads the paths that each app skill of the repository lists as reaching its map, each a path that exists",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const skills = join(repositoryRoot, ".agents/skills");
      const maps = readdirSync(skills)
        .filter((skill) => verificationSkillKind(join(skills, skill)) === "app")
        .map((skill) => readFileSync(join(skills, skill, featureMapIndex), "utf8"));

      expect(maps.length).toBeGreaterThan(0);
      for (const map of maps) {
        const paths = pathsReachingTheMap(map);
        const bullets = (
          parseMarkdown(map).sections.find(
            ({ level, heading }) =>
              level === 2 && heading === "A change to any of these reaches this map",
          )?.prose ?? []
        ).filter((line) => line.trimStart().startsWith("- "));

        expect(paths.length).toBeGreaterThan(0);
        expect(paths).toHaveLength(bullets.length);
        expect(paths.filter((path) => !existsSync(join(repositoryRoot, path)))).toEqual([]);
      }
    },
  );

  test.each([
    ["names no commit", `verify-playground ${url}`, "is not written as"],
    ["gives no link", `verify-playground ${reviewed}`, "is not written as"],
    [
      "links over http",
      `verify-playground ${reviewed} http://example.com/v.mp4`,
      "which is not an https URL. Give one https URL of the folder or index that holds the packed .mp4 and .txt files",
    ],
    ["links no URL", `verify-playground ${reviewed} https://`, "which is not an https URL"],
    ["gives no reason", "verify-playground not recorded: ", "gives no reason"],
    [
      "names a commit outside the pull request",
      `verify-playground fedcba9 ${url}`,
      "names fedcba9, which is not a commit of this pull request",
    ],
  ])("fails a video line that %s", (_, line, said) => {
    expect(videoProblems([`${videoLine}${line}`], changing(core)).join("\n")).toContain(said);
  });

  test.each([
    [`\`verify-playground\` ${reviewed} ${url}`],
    ["`verify-playground` not recorded: its drive runs under Vitest"],
  ])("fails a video line that writes the skill name in backticks with one message: %s", (line) => {
    expect(videoProblems([`${videoLine}${line}`], changing(core))).toEqual([
      `The video line "${videoLine}${line}" writes verify-playground in backticks. Write the skill name without backticks, as "${videoLine}<skill> <commit> <https URL>" or "${videoLine}<skill> not recorded: <reason>".`,
    ]);
  });

  test("fails two video lines for one skill, and a prefix that more than one commit has", () => {
    const twins = {
      ...changesOf(
        core,
        [],
        [`${reviewed}1`, `${reviewed}2`].map((prefix) =>
          pullRequestCommit(shaOf(prefix), [shaOf("b")], []),
        ),
      ),
      appSkills,
    };
    const line = `${videoLine}verify-playground ${reviewed} ${url}`;

    expect(videoProblems([line, line], changing(core))).toEqual([
      "verify-playground has more than one video line. Keep the one for the last recording.",
    ]);
    expect(videoProblems([line], twins).join("\n")).toContain(
      "names 0123abc, which is the start of 3 commits of this pull request",
    );
  });

  test(
    "fails a video whose commit is older than a later change to a path its skill lists, and keeps a video that no such change follows",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const line = `${videoLine}verify-playground ${reviewed} ${url}`;
      const reason = `${videoLine}verify-playground not recorded: its drive runs under Vitest`;

      expect(videoProblems([line], changing(core, [["packages/core/src/Modal.tsx"]]))).toEqual([
        "The video line of verify-playground names 0123abc, but the pull request's own commits after it change packages/core/src/Modal.tsx, which its features/README.md lists. Record the drive again on the last of those commits and name it.",
      ]);
      expect(videoProblems([line], changing(core, [["docs/notes.md"]]))).toEqual([]);
      expect(videoProblems([reason], changing(core, [["packages/core/src/Modal.tsx"]]))).toEqual(
        [],
      );
    },
  );
});

describe("a fix carries its test", () => {
  test.each([
    ["fix: a", ["src/a.ts"], true],
    ["fix(core): a", ["packages/core/src/a.ts", "AGENTS.md"], true],
    ["fix(core)!: a", ["packages/core/src/a.ts"], true],
    ["fix: a", ["src/a.ts", "packages/core/tests/a.test.ts"], false],
    ["fix: a", ["apps/storybook/src/A.stories.tsx"], false],
    ["fix: a", ["tests/support/served-app.ts"], false],
    ["fix(skills): a", [".agents/skills/verify-x/checks.ts"], false],
    ["feat: a", ["src/a.ts"], false],
    ["docs: fix a typo", ["README.md"], false],
    ['Revert "fix: a"', ["src/a.ts"], false],
    ["fix(tests): a", ["scripts/expected-values.ts"], false],
    ["fix(spec): a", ["packages/core/spec/Button.ts"], false],
    [
      "fix(tabs): a",
      ["packages/core/src/TabsTab.tsx", "apps/playground/tests/support/tabs.ts"],
      false,
    ],
  ])("%j changing %j is flagged: %s", (subject, files, flagged) => {
    expect(fixesWithoutATest([{ sha: "0123456789", subject, files }]).length > 0).toBe(flagged);
  });

  test("every pattern of verificationFiles matches a tracked file, so the list cannot hold a pattern that no longer means anything", () => {
    const tracked = trackedFiles();
    const unmatched = verificationFiles.filter(
      (pattern) => !tracked.some((file) => matchesGlob(file, pattern)),
    );

    expect(unmatched).toEqual([]);
  });

  test("the check says what git said when git cannot read a commit", async () => {
    await inTemporaryTree({ "src/a.ts": "a\n" }, (root) => {
      gitInScratchRepository(root, ["init", "--quiet", "--initial-branch=main"]);
      gitInScratchRepository(root, ["add", "."]);
      gitInScratchRepository(root, ["commit", "--quiet", "--message=base"]);
      const run = spawnSync(process.execPath, [fixCheck, "no-such-base", "HEAD"], {
        cwd: root,
        encoding: "utf8",
      });

      expect(run.status).not.toBe(0);
      expect(run.stderr).toContain("no-such-base..HEAD failed with status 128:");
      expect(run.stderr).toContain("'no-such-base..HEAD': unknown revision");
    });
  });

  test("the check says why when git cannot start, instead of failing on the output it lacks", async () => {
    await inTemporaryTree({ "bin/.keep": "" }, (root) => {
      const run = spawnSync(process.execPath, [fixCheck, "a", "b"], {
        cwd: root,
        encoding: "utf8",
        env: { PATH: join(root, "bin") },
      });

      expect(run.status).not.toBe(0);
      expect(run.stderr).toContain("a..b could not run:");
      expect(run.stderr).toContain("ENOENT");
      expect(run.stderr).not.toContain("TypeError");
    });
  });

  test("the check says that git's output outgrew the buffer, instead of saying git could not start", async () => {
    await inTemporaryTree({ "bin/.keep": "" }, (root) => {
      const git = join(root, "bin/git");
      writeFileSync(
        git,
        `#!/bin/sh\nexec "${process.execPath}" -e 'process.stdout.write(Buffer.alloc(65 * 1024 * 1024, 97))'\n`,
      );
      chmodSync(git, 0o755);
      const run = spawnSync(process.execPath, [fixCheck, "a", "b"], {
        cwd: root,
        encoding: "utf8",
        env: { PATH: join(root, "bin") },
      });

      expect(run.status).not.toBe(0);
      expect(run.stderr).toContain(
        "a..b printed more than the 67108864 bytes its output buffer holds",
      );
    });
  });

  test(
    "the check reads the commits a pull request adds, and passes over merge commits whatever their message",
    { tags: ["rule:commit-conventional-type-fix"] },
    async () => {
      await inTemporaryTree({ "src/a.ts": "a\n" }, (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        const commit = (file: string, subject: string) => {
          writeFileSync(join(root, file), `${subject}\n`);
          git("add", ".");
          git("commit", "--quiet", `--message=${subject}`);
        };
        git("init", "--quiet", "--initial-branch=main");
        git("add", ".");
        git("commit", "--quiet", "--message=base");
        const base = git("rev-parse", "HEAD");
        git("switch", "--quiet", "--create", "side");
        commit("side.ts", "feat: side");
        git("switch", "--quiet", "main");
        commit("src/b.test.ts", "fix: b, with its test");
        git("merge", "--quiet", "--no-ff", "--message=fix: merge the side branch", "side");
        const carried = git("rev-parse", "HEAD");
        commit("src/a.ts", "fix: a, with no test");
        const run = (head: string) =>
          spawnSync(process.execPath, [fixCheck, base, head], { cwd: root, encoding: "utf8" });

        expect([run(carried).status, run(carried).stderr]).toEqual([0, ""]);
        const flagged = run("HEAD");
        expect(flagged.status).toBe(1);
        expect(flagged.stderr).toContain(
          '"fix: a, with no test" is a fix that changes no file of verificationFiles',
        );
        expect(flagged.stderr).not.toContain("merge the side branch");
      });
    },
  );
});

describe("the git runner of scripts/git.ts", () => {
  test("commitsBetween runs git as often for five merges as for one", async () => {
    await inTemporaryTree({ "bin/.keep": "", "repository/a.ts": "a\n" }, (root) => {
      const repository = join(root, "repository");
      const git = (...args: string[]) => gitInScratchRepository(repository, args).trim();
      git("init", "--quiet", "--initial-branch=main");
      git("add", ".");
      git("commit", "--quiet", "--message=base");
      for (const index of [1, 2, 3, 4, 5]) {
        git("tag", `before-${index}`);
        git("switch", "--quiet", "--create", `side-${index}`);
        writeFileSync(join(repository, `side-${index}.ts`), `${index}\n`);
        git("add", ".");
        git("commit", "--quiet", `--message=side ${index}`);
        git("switch", "--quiet", "main");
        writeFileSync(join(repository, "a.ts"), `${index}\n`);
        git("commit", "--quiet", "--all", `--message=change ${index}`);
        git("merge", "--quiet", "--no-ff", `--message=merge ${index}`, `side-${index}`);
      }
      const calls = join(root, "calls");
      const env = withStubGit(root, `echo run >> "${calls}"\nexec "${realGit}" "$@"`);
      const runsFor = (base: string) => {
        writeFileSync(calls, "");
        const subjects = Object.keys(filesBySubject(root, base, "HEAD", env)).toSorted();
        return { subjects, runs: readFileSync(calls, "utf8").split("\n").length - 1 };
      };
      const subjectsOf = (indices: readonly number[]) =>
        indices
          .flatMap((index) => [`change ${index}`, `merge ${index}`, `side ${index}`])
          .toSorted();

      const one = runsFor("before-5");
      const five = runsFor("before-1");

      expect(one.subjects).toEqual(subjectsOf([5]));
      expect(five.subjects).toEqual(subjectsOf([1, 2, 3, 4, 5]));
      expect(five.runs).toBe(one.runs);
    });
  });

  test("commitsBetween lists the files of each commit alone, after a merge whose remerge diff shows only a conflict header, an empty commit and an octopus merge", async () => {
    await inTemporaryTree(
      { "repository/a.ts": "1\n2\n3\n4\n5\n6\n7\n8\n", "repository/x.txt": "x\n" },
      (root) => {
        const repository = join(root, "repository");
        const git = (...args: string[]) => gitInScratchRepository(repository, args);
        const write = (file: string, text: string) => writeFileSync(join(repository, file), text);
        git("init", "--quiet", "--initial-branch=main");
        git("add", ".");
        git("commit", "--quiet", "--message=base");
        git("switch", "--quiet", "--create", "topic");
        write("a.ts", "1\ntwo\n3\n4\n5\n6\n7\n8\n");
        write("x.txt", "y\n");
        git("commit", "--quiet", "--all", "--message=topic");
        git("switch", "--quiet", "main");
        write("a.ts", "1\n2\n3\n4\n5\n6\n7\neight\n");
        git("commit", "--quiet", "--all", "--message=main");
        git("switch", "--quiet", "topic");
        git("merge", "--quiet", "--message=clean merge", "main");
        git("switch", "--quiet", "main");
        git("rm", "--quiet", "x.txt");
        git("commit", "--quiet", "--message=remove x");
        git("switch", "--quiet", "topic");
        gitInScratchRepository(repository, ["merge", "--quiet", "main"], 1);
        git("add", "x.txt");
        git("commit", "--quiet", "--message=conflict merge");
        git("commit", "--quiet", "--allow-empty", "--message=empty");
        for (const side of ["s1", "s2"]) {
          git("switch", "--quiet", "--create", side, "main");
          write(`${side}.txt`, `${side}\n`);
          git("add", ".");
          git("commit", "--quiet", `--message=${side}`);
        }
        git("switch", "--quiet", "topic");
        git("merge", "--quiet", "--no-commit", "s1", "s2");
        write("o.txt", "o\n");
        git("add", "o.txt");
        git("commit", "--quiet", "--message=octopus");

        expect(filesBySubject(root, "main", "topic")).toEqual({
          octopus: ["o.txt"],
          s1: ["s1.txt"],
          s2: ["s2.txt"],
          empty: [],
          "conflict merge": [],
          "clean merge": [],
          topic: ["a.ts", "x.txt"],
        });
      },
    );
  });

  test("commitsBetween names each file from the repository's root when run from a folder under diff.relative", async () => {
    await inTemporaryTree({ "repository/src/a.ts": "a\n", "repository/b.ts": "b\n" }, (root) => {
      const repository = join(root, "repository");
      const git = (...args: string[]) => gitInScratchRepository(repository, args);
      git("init", "--quiet", "--initial-branch=main");
      git("add", ".");
      git("commit", "--quiet", "--message=base");
      writeFileSync(join(repository, "src/a.ts"), "a2\n");
      writeFileSync(join(repository, "b.ts"), "b2\n");
      git("commit", "--quiet", "--all", "--message=change");
      const relative = {
        ...withoutTheUsersConfig,
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: "diff.relative",
        GIT_CONFIG_VALUE_0: "true",
      };

      expect(filesBySubject(root, "HEAD~1", "HEAD", relative, "src")).toEqual({
        change: ["b.ts", "src/a.ts"],
      });
    });
  });

  test("commitsBetween reads a range with no merge from a git that has no remerge diff", async () => {
    await inTemporaryTree({ "bin/.keep": "", "repository/a.ts": "a\n" }, (root) => {
      const repository = join(root, "repository");
      const git = (...args: string[]) => gitInScratchRepository(repository, args);
      git("init", "--quiet", "--initial-branch=main");
      git("add", ".");
      git("commit", "--quiet", "--message=base");
      writeFileSync(join(repository, "a.ts"), "a2\n");
      git("commit", "--quiet", "--all", "--message=change");
      const beforeRemergeDiff = withStubGit(
        root,
        `case "$*" in *--remerge-diff*) echo "fatal: unrecognized argument: --remerge-diff" >&2; exit 128;; esac\nexec "${realGit}" "$@"`,
      );

      expect(filesBySubject(root, "HEAD~1", "HEAD", beforeRemergeDiff)).toEqual({
        change: ["a.ts"],
      });
    });
  });

  test("gitRun runs git in the C locale, so git's messages are never translated", async () => {
    await inTemporaryTree({ "bin/.keep": "", "repository/.keep": "" }, (root) => {
      const env = withStubGit(root, 'printf "%s" "$LC_ALL"');

      const locale = runInNode(root, 'process.stdout.write(git.gitRun(["status"]).stdout);', {
        ...env,
        LC_ALL: "de_DE.UTF-8",
        LANG: "de_DE.UTF-8",
      });

      expect(locale).toBe("C");
    });
  });
});

test(
  "the pull request workflow reads every commit the pull request adds for a raised timeout with no Measured: line, and passes over merge commits",
  { tags: ["rule:commit-raises-timeout-measured"] },
  async () => {
    const timeoutCheck = join(repositoryRoot, "scripts/check-raised-timeouts.ts");
    await inTemporaryTree({ "checks.ts": "export const timeoutMs = 600_000;\n" }, (root) => {
      const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
      const commit = (timeoutMs: string, message: string) => {
        writeFileSync(join(root, "checks.ts"), `export const timeoutMs = ${timeoutMs};\n`);
        git("add", ".");
        git("commit", "--quiet", `--message=${message}`);
      };
      git("init", "--quiet", "--initial-branch=main");
      git("add", ".");
      git("commit", "--quiet", "--message=base");
      const base = git("rev-parse", "HEAD");
      commit("700_000", "test: give the replay 700 s\n\nMeasured: 640 s on a 4-core runner");
      git("switch", "--quiet", "--create", "side");
      commit("800_000", "test: give the replay 800 s on the side");
      git("switch", "--quiet", "main");
      git(
        "merge",
        "--quiet",
        "--no-ff",
        "--strategy=ours",
        "--message=merge the side branch",
        "side",
      );
      const measured = git("rev-parse", "HEAD");
      commit("900_000", "test: give the replay 900 s");
      const run = (from: string, head: string) =>
        spawnSync(process.execPath, [timeoutCheck, from, head], { cwd: root, encoding: "utf8" });

      expect([run(base, "HEAD~2").status, run(base, "HEAD~2").stderr]).toEqual([0, ""]);
      const flagged = run(measured, "HEAD");
      expect(flagged.status).toBe(1);
      expect(flagged.stderr).toContain(
        '"test: give the replay 900 s" raises timeoutMs from 700000 to 900000 in checks.ts with no measurement',
      );
      expect(run(base, measured).stderr).toContain("give the replay 800 s on the side");
      expect(run(base, measured).stderr).not.toContain("merge the side branch");
    });
    const workflow = readFileSync(join(repositoryRoot, workflowFile), "utf8");
    expect(workflow).toContain(
      '      - run: node scripts/check-raised-timeouts.ts "$PULL_REQUEST_BASE" "$PULL_REQUEST_HEAD" "$DEFAULT_BRANCH"\n        env:\n          PULL_REQUEST_BASE: ${{ github.event.pull_request.base.sha }}\n          PULL_REQUEST_HEAD: ${{ github.event.pull_request.head.sha }}\n          DEFAULT_BRANCH: refs/remotes/origin/${{ github.event.repository.default_branch }}\n',
    );
  },
);

test(
  "both steps of the fixes-carry-tests job leave out every commit the default branch holds, so a stacked branch that merges main is not refused for 28bf3dc8, 3666eb4 and the other commits already there",
  { tags: ["rule:commit-raises-timeout-measured", "rule:commit-conventional-type-fix"] },
  async () => {
    const timeoutCheck = join(repositoryRoot, "scripts/check-raised-timeouts.ts");
    await inTemporaryTree({ "checks.ts": "export const timeoutMs = 600_000;\n" }, (root) => {
      const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
      git("init", "--quiet", "--initial-branch=main");
      git("add", ".");
      git("commit", "--quiet", "--message=base");
      git("switch", "--quiet", "--create", "parent");
      git("commit", "--quiet", "--allow-empty", "--message=feat: the parent pull request");
      const parent = git("rev-parse", "HEAD");
      git("switch", "--quiet", "--create", "child");
      git("switch", "--quiet", "main");
      writeFileSync(join(root, "checks.ts"), "export const timeoutMs = 900_000;\n");
      git("add", ".");
      git(
        "commit",
        "--quiet",
        "--message=fix(skills): give the model replay of verify-formal-tabs 15 minutes",
      );
      git("switch", "--quiet", "child");
      git("merge", "--quiet", "--no-ff", "--message=merge main", "main");
      const run = (check: string, ...range: string[]) =>
        spawnSync(process.execPath, [check, ...range], { cwd: root, encoding: "utf8" });

      for (const [check, refusal] of [
        [timeoutCheck, "raises timeoutMs from 600000 to 900000"],
        [fixCheck, "is a fix that changes no file of verificationFiles"],
      ] as const) {
        const stacked = run(check, parent, "HEAD");
        expect(stacked.status).toBe(1);
        expect(stacked.stderr).toContain(
          `"fix(skills): give the model replay of verify-formal-tabs 15 minutes" ${refusal}`,
        );
        expect(run(check, parent, "HEAD", "main")).toMatchObject({ status: 0, stderr: "" });
      }
    });
  },
);

test("the pull request workflow runs the fixes check on every open, edit, push and reopening, in a step that only calls the script, and only the pull request text workflow runs the text check, without the footer, while open-pull-request step 7 runs it whole locally before the pull request opens and again before every later push and every edit of its text", () => {
  const workflow = readFileSync(join(repositoryRoot, workflowFile), "utf8");

  expect(workflow).toContain(
    "  pull_request:\n    types: [opened, edited, synchronize, reopened]\n",
  );
  expect(workflow).toContain(
    '      - run: node scripts/check-fixes-carry-tests.ts "$PULL_REQUEST_BASE" "$PULL_REQUEST_HEAD" "$DEFAULT_BRANCH"\n        env:\n          PULL_REQUEST_BASE: ${{ github.event.pull_request.base.sha }}\n          PULL_REQUEST_HEAD: ${{ github.event.pull_request.head.sha }}\n          DEFAULT_BRANCH: refs/remotes/origin/${{ github.event.repository.default_branch }}\n',
  );
  expect(
    workflowFiles.filter((file) =>
      readFileSync(join(repositoryRoot, file), "utf8").includes(textCheck),
    ),
  ).toEqual([".github/workflows/pull-request-text.yml"]);
  const skill = readFileSync(join(repositoryRoot, openPullRequestSkill), "utf8");
  expect(skill).toContain(`node ${textCheck} --file <file> --base <base branch>`);
  expect(skill).toContain("CI's `text` job runs it too");
  expect(skill).toContain("This local run, without that option, is the only check of the footer.");
  expect(skill).toContain(
    "So run it again, on the text the pull request will carry, before every later push to it, a review round's fixes and a merge of `main` among them, and before every edit of its title or body.",
  );
  expect(skill).not.toContain("as CI will check the opened pull request");
});

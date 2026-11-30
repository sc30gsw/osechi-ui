import { spawnSync } from "node:child_process";
import { readFileSync, renameSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, matchesGlob } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { fixesWithoutATest, verificationFiles } from "#/scripts/fixes-carry-tests.ts";
import type { ChangedLines } from "#/scripts/git.ts";
import { parseMarkdown } from "#/scripts/markdown.ts";
import {
  agentCommitterEmail,
  breakLine,
  chartLineCap,
  chartLinesCap,
  footer,
  lineLimit,
  type PullRequestChanges,
  type PullRequestCommit,
  problemsOf,
  reviewLines,
  sectionOrder,
  sessionTrailer,
} from "#/scripts/pull-request-text.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const workflowFile = ".github/workflows/pull-request.yml";
const textCheck = join(repositoryRoot, "scripts/check-pull-request-text.ts");
const fixCheck = join(repositoryRoot, "scripts/check-fixes-carry-tests.ts");
const session = "https://claude.ai/code/session_01AbCdEf";
const title = "ci: check the text of every pull request";
const fakeTerm = "zorblax";
const reviewed = "0123abc";
const chart =
  "```mermaid\nstateDiagram-v2\n  [*] --> Closed\n  Closed --> Open: you press open\n```";

function reviewsAt(commit: string): string {
  return `${reviewLines["comment-sicko"]}${commit}.\n${reviewLines.Thermos}${commit}, after 2 rounds.\n`;
}

function bodyWith(
  sections: readonly string[],
  ending = `${footer}\n\n${session}\n`,
  commit = reviewed,
): string {
  const text = (section: string) =>
    section === "Verification" ? `Text.\n\n${reviewsAt(commit)}` : "Text.\n";
  return `${sections.map((section) => `## ${section}\n\n${text(section)}`).join("\n")}\n${ending}`;
}

const minimal = ["Scope", "Verification"] as const;

function inVerification(body: string, text: string): string {
  return body.replace("## Verification\n\n", `## Verification\n\n${text}\n`);
}

function shaOf(prefix: string): string {
  return prefix.padEnd(40, "0");
}

type Edit = { file: string } & ChangedLines;
type After = readonly string[] | { merge: readonly string[] } | Edit;

const noLines = () => ({ removed: [], added: [] });
const sessionLine = `${sessionTrailer}${session}`;

function messageWithSession(subject: string): string {
  return `--message=${subject}\n\n${sessionLine}`;
}

const asTheAgent = ["-c", "user.name=Claude", "-c", `user.email=${agentCommitterEmail}`];

function withoutSession(sha: string, subject: string): string {
  return `The commit ${sha.slice(0, 8)} "${subject}", committed as ${agentCommitterEmail}, has no "${sessionTrailer}https://claude.ai/code/session_<id>" trailer in the last paragraph of its message, the only one git reads trailers from. End the message of each commit with it after a blank line, as in \`git commit -m "<subject>" -m "${sessionTrailer}<url>"\`, and of each merge, as in \`git merge -m "<subject>" -m "${sessionTrailer}<url>" <branch>\`.`;
}

function pullRequestCommit(
  sha: string,
  parents: readonly string[],
  files: readonly string[],
  linesOf: PullRequestCommit["linesOf"] = noLines,
): PullRequestCommit {
  return {
    sha,
    subject: "change",
    parents,
    committerEmail: agentCommitterEmail,
    sessions: [session],
    files,
    linesOf,
  };
}

function changesOf(
  files: readonly string[],
  after: readonly After[] = [],
  extra: readonly PullRequestCommit[] = [],
): PullRequestChanges {
  const commits: PullRequestCommit[] = [pullRequestCommit(shaOf(reviewed), [shaOf("b")], files)];
  for (const [index, changed] of after.entries()) {
    const sha = shaOf(`a${index}`);
    const parent = commits.at(-1)?.sha ?? "";
    if ("merge" in changed) {
      commits.push(pullRequestCommit(sha, [parent, shaOf("c")], changed.merge));
    } else if ("file" in changed) {
      commits.push(pullRequestCommit(sha, [parent], [changed.file], () => changed));
    } else {
      commits.push(pullRequestCommit(sha, [parent], changed));
    }
  }
  const touched = after.flatMap((each) =>
    "merge" in each ? each.merge : "file" in each ? [each.file] : each,
  );
  return {
    files: [...new Set([...files, ...touched])],
    commits: [...commits, ...extra],
    confirmations: [],
  };
}

const unchanged = changesOf([]);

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
});

describe("the text of a pull request", () => {
  test("reads no heading inside fenced code", () => {
    const body = bodyWith(sectionOrder).replace(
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

  test("passes with every heading of pstack's opening-a-pr playbook in its order, Blast Radius between Tradeoffs and Verification, and with Blast Radius dropped", () => {
    const playbook = ["Why", "What changed", "Scope", "Tradeoffs", "Blast Radius", "Verification"];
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
    ["no footer", bodyWith(minimal, ""), "does not end with the line"],
    [
      "the footer without the session URL",
      bodyWith(minimal, `${footer}\n`),
      "does not end with the line",
    ],
    [
      "the session URL with no footer",
      bodyWith(minimal, `${session}\n`),
      "does not end with the line",
    ],
    [
      "the footer and then a link that is not a session URL",
      bodyWith(minimal, `${footer}\n\nhttps://claude.ai/code\n`),
      "does not end with the line",
    ],
    [
      "the session URL before the footer",
      bodyWith(minimal, `${session}\n\n${footer}\n`),
      "does not end with the line",
    ],
    [
      "text after the footer",
      bodyWith(minimal, `${footer}\n\n${session}\n\nMore.\n`),
      "does not end with the line",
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

  test("fails each commit the agent made whose session trailers give no session URL, a merge commit among them, and names it", () => {
    const body = bodyWith(minimal);
    const subject = "Merge branch 'main' into topic";
    const mergeWith = (sessions: readonly string[], committerEmail = agentCommitterEmail) =>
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
  });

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

  test("fails a pull request whose own commits after the reviewed one change more than a verification skill's Last confirmed commit, a merge's own resolution included, and leaves out files the pull request does not change", () => {
    const body = bodyWith(minimal);
    const skill = ".agents/skills/verify-tabs/SKILL.md";
    const confirmed = (commit: string) =>
      `Last confirmed against commit \`${commit}\`. Run \`git diff ${commit} -- packages/core/src\` to see what changed since.`;
    const moved = { file: skill, removed: [confirmed("1111111")], added: [confirmed("2222222")] };
    const reworded = {
      file: skill,
      removed: [confirmed("1111111")],
      added: [confirmed("2222222").replace("what changed", "what moved")],
    };
    const prose = { file: skill, removed: ["Run it."], added: ["Run it twice."] };
    const nothing = { file: skill, removed: [], added: [] };
    const otherHash = {
      file: skill,
      removed: [`${confirmed("1111111")} See abcdef1.`],
      added: [`${confirmed("2222222")} See abcdef2.`],
    };
    const notInTheDiff = changesOf(["src/a.ts"], [["src/a.ts"]]);
    const after = (changes: PullRequestChanges) => problemsOf({ title, body }, changes);

    expect(after(changesOf(["src/a.ts"], [moved]))).toEqual([]);
    expect(after(changesOf(["src/a.ts"], [{ merge: [] }]))).toEqual([]);
    expect(after({ ...notInTheDiff, files: [] })).toEqual([]);
    for (const edit of [reworded, prose, nothing, otherHash, [skill]]) {
      expect(after(changesOf(["src/a.ts"], [edit])).join("\n")).toContain(
        `own commits after it change ${skill}`,
      );
    }
    expect(after(changesOf(["src/a.ts"], [{ merge: ["src/a.ts"] }])).join("\n")).toContain(
      "own commits after it change src/a.ts",
    );
    expect(after(changesOf(["src/a.ts"], [["src/a.ts", "AGENTS.md"]]))).toEqual([
      "The comment-sicko line names 0123abc, but the pull request's own commits after it change src/a.ts, AGENTS.md, beyond moving a verification skill's Last confirmed commit. Run comment-sicko again on those commits and name the last one.",
      "The Thermos line names 0123abc, but the pull request's own commits after it change src/a.ts, AGENTS.md, beyond moving a verification skill's Last confirmed commit. Run Thermos again on those commits and name the last one.",
    ]);
  });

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

    for (const body of [commented, unclosed]) {
      expect(problemsOf({ title, body }, unchanged).join("\n")).toContain(
        "does not end with the line",
      );
    }
  });

  test.each([
    [".agents/skills/verify-formal-tabs/SKILL.md", false],
    ["models/tabs.model.ts", true],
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
      const charted = inVerification(bodyWith(minimal), redChart(name));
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

type Run = { status: number | null; stdout: string; stderr: string };

type ScratchPullRequest = {
  root: string;
  git: (...args: string[]) => string;
  base: string;
  head: string;
  commit: (file: string) => string;
  check: (pullRequest: object, head?: string, environment?: NodeJS.ProcessEnv) => Run;
};

const withTerms: NodeJS.ProcessEnv = { ...process.env, SOLIX_PRIVATE_TERMS: fakeTerm };

async function inScratchPullRequest(use: (repository: ScratchPullRequest) => void): Promise<void> {
  await inTemporaryTree({ "src/a.ts": "a\n" }, (root) => {
    const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
    const commit = (file: string) => {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), `${file} ${git("rev-list", "--all", "--count")}\n`);
      git("add", "--all");
      git("commit", "--quiet", messageWithSession(`change ${file}`));
      return git("rev-parse", "HEAD");
    };
    git("init", "--quiet", "--initial-branch=main");
    git("add", ".");
    git("commit", "--quiet", "--message=base");
    const base = git("rev-parse", "HEAD");
    git("update-ref", "refs/remotes/origin/main", "main");
    git("switch", "--quiet", "--create", "topic");
    const head = commit("src/a.ts");
    const check = (pullRequest: object, to = head, environment = withTerms) => {
      const event = join(root, ".git", "event.json");
      writeFileSync(
        event,
        JSON.stringify({
          pull_request: { base: { sha: base, ref: "main" }, head: { sha: to }, ...pullRequest },
        }),
      );
      return spawnSync(process.execPath, [textCheck, event], {
        cwd: root,
        encoding: "utf8",
        env: environment,
      });
    };
    use({ root, git, base, head, commit, check });
  });
}

describe("the text check", () => {
  test("reads the pull_request event, and fails on a private term in the title or the body without printing it", async () => {
    await inScratchPullRequest(({ head, check }) => {
      const body = bodyWith(sectionOrder, undefined, head.slice(0, 7));
      const clean = check({ title, body });
      const named = check({ title, body: body.replace("Text.", `Like ${fakeTerm}.`) });
      const badTitle = check({ title: `ci: like ${fakeTerm}`, body });

      expect([clean.status, clean.stderr]).toEqual([0, ""]);
      for (const failed of [named, badTitle]) {
        expect(failed.status).toBe(1);
        expect(failed.stderr).toContain("names a private term");
        expect(failed.stderr).not.toContain(fakeTerm);
      }
    });
  });

  test("reads the pull request's own commits from git: a commit after the reviewed one fails, and a chart is asked for when a model changes", async () => {
    await inScratchPullRequest(({ base, head, commit, check }) => {
      const body = bodyWith(minimal, undefined, head);

      expect(check({ title, body }).status).toBe(0);
      const afterReview = check({ title, body }, commit("docs/notes.md"));
      expect(afterReview.status).toBe(1);
      expect(afterReview.stderr).toContain("own commits after it change docs/notes.md");
      const notInThePullRequest = check({ title, body: bodyWith(minimal, undefined, base) }, head);
      expect(notInThePullRequest.stderr).toContain("which is not a commit of this pull request");
      const model = commit("Tabs.tla");
      const uncharted = check({ title, body: bodyWith(minimal, undefined, model) }, model);
      expect(uncharted.stderr).toContain(
        "changes Tabs.tla, but ## Verification has no mermaid chart",
      );
    });
  });

  test("counts nothing that a merge from the base branch brings in after the review, read from the base branch's tip, not the event's base commit", async () => {
    await inScratchPullRequest(({ git, head, commit, check }) => {
      git("switch", "--quiet", "main");
      commit("src/main.ts");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      git("merge", "--quiet", "--no-ff", messageWithSession("merge main"), "main");
      const merged = git("rev-parse", "HEAD");

      expect(check({ title, body: bodyWith(minimal, undefined, head) }, merged).stderr).toBe("");
    });
  });

  test("counts what a merge after the review resolves on its own, and a verification skill's edit beyond its Last confirmed commit", async () => {
    await inScratchPullRequest(({ root, git, head, commit, check }) => {
      git("switch", "--quiet", "main");
      commit("src/main.ts");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      git("merge", "--quiet", "--no-ff", "--no-commit", "main");
      writeFileSync(join(root, "src/a.ts"), "unreviewed\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("merge main"));
      const evil = git("rev-parse", "HEAD");
      const skill = join(root, ".agents/skills/verify-tabs/SKILL.md");
      const body = bodyWith(minimal, undefined, head);

      expect(check({ title, body }, evil).stderr).toContain("own commits after it change src/a.ts");
      git("reset", "--quiet", "--hard", head);
      mkdirSync(dirname(skill), { recursive: true });
      writeFileSync(skill, "Last confirmed against commit `1111111`.\nRun it.\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("add skill"));
      const reviewedWithSkill = git("rev-parse", "HEAD");
      writeFileSync(skill, "Last confirmed against commit `2222222`.\nRun it.\n");
      git("commit", "--quiet", "--all", messageWithSession("confirm"));
      const confirmed = git("rev-parse", "HEAD");
      const withSkill = bodyWith(minimal, undefined, reviewedWithSkill);
      expect(check({ title, body: withSkill }, confirmed).stderr).toBe("");
      writeFileSync(skill, "Last confirmed against commit `2222222`.\nRun it twice.\n");
      git("commit", "--quiet", "--all", messageWithSession("edit"));
      expect(check({ title, body: withSkill }, git("rev-parse", "HEAD")).stderr).toContain(
        "own commits after it change .agents/skills/verify-tabs/SKILL.md",
      );
    });
  });

  test("counts a conflict that a merge after the review resolves with one side whole, and a skill's line edited after the review whatever it starts with", async () => {
    await inScratchPullRequest(({ root, git, head, check }) => {
      git("switch", "--quiet", "main");
      writeFileSync(join(root, "src/a.ts"), "from main\n");
      git("commit", "--quiet", "--all", "--message=main changes a");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      const conflicted = 1;
      gitInScratchRepository(root, ["merge", "--no-ff", "--no-edit", "main"], conflicted);
      git("checkout", "--ours", "src/a.ts");
      git("add", "--all");
      git("commit", "--quiet", "--no-edit");
      const body = bodyWith(minimal, undefined, head);

      expect(check({ title, body }, git("rev-parse", "HEAD")).stderr).toContain(
        "own commits after it change src/a.ts",
      );

      git("reset", "--quiet", "--hard", head);
      git("update-ref", "refs/remotes/origin/main", "main~1");
      const skill = join(root, ".agents/skills/verify-tabs/SKILL.md");
      mkdirSync(dirname(skill), { recursive: true });
      writeFileSync(skill, "---\nname: verify-tabs\n---\n--flag one\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("add skill"));
      const reviewedWithSkill = git("rev-parse", "HEAD");
      writeFileSync(skill, "---\nname: verify-tabs\n---\n--flag two\n");
      git("commit", "--quiet", "--all", messageWithSession("edit a line that starts with --"));
      expect(
        check(
          { title, body: bodyWith(minimal, undefined, reviewedWithSkill) },
          git("rev-parse", "HEAD"),
        ).stderr,
      ).toContain("own commits after it change .agents/skills/verify-tabs/SKILL.md");
    });
  });

  test("counts what an octopus merge after the review resolves on its own", async () => {
    await inScratchPullRequest(({ root, git, head, commit, check }) => {
      const body = bodyWith(minimal, undefined, head);
      for (const branch of ["one", "two"]) {
        git("switch", "--quiet", "--create", branch, head);
        commit(`src/${branch}.ts`);
      }
      git("switch", "--quiet", "topic");
      git("merge", "--quiet", "--no-ff", "--no-commit", "one", "two");
      writeFileSync(join(root, "src/a.ts"), "unreviewed in the octopus\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("octopus"));
      expect(check({ title, body }, git("rev-parse", "HEAD")).stderr).toContain(
        "own commits after it change src/a.ts",
      );
    });
  });

  test("reads a signed commit the same when the user's git shows signatures: its change after the review counts, and the fix check reads its subject", async () => {
    await inScratchPullRequest(({ root, git, base, head, check }) => {
      writeFileSync(join(root, "src/a.ts"), "changed in a signed commit\n");
      git("add", "--all");
      const commitObject = [
        `tree ${git("write-tree")}`,
        `parent ${head}`,
        "author Test <test@example.com> 1700000000 +0000",
        "committer Test <test@example.com> 1700000000 +0000",
        "gpgsig -----BEGIN SSH SIGNATURE-----",
        " U1NIU0lH",
        " -----END SSH SIGNATURE-----",
        "",
        "fix: a signed change",
        "",
      ].join("\n");
      const objectFile = join(root, ".git", "signed-commit.txt");
      writeFileSync(objectFile, commitObject);
      const signed = git("hash-object", "-t", "commit", "-w", objectFile);
      git("update-ref", "refs/heads/topic", signed);
      git("reset", "--quiet", "--hard");
      git("config", "log.showSignature", "true");
      expect(check({ title, body: bodyWith(minimal, undefined, head) }, signed).stderr).toContain(
        "own commits after it change src/a.ts",
      );
      const fixes = spawnSync(process.execPath, [fixCheck, base, signed], {
        cwd: root,
        encoding: "utf8",
      });
      expect([fixes.status, fixes.stderr]).toEqual([
        1,
        expect.stringContaining('"fix: a signed change" is a fix that changes no file'),
      ]);
    });
  });

  test("refuses the agent's merge made with --no-edit, and its session line above the last paragraph of a message or directly under prose, from the event and with --file", async () => {
    await inScratchPullRequest(({ root, git, head, commit, check }) => {
      git("switch", "--quiet", "main");
      commit("src/main.ts");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      git(...asTheAgent, "merge", "--quiet", "--no-ff", "--no-edit", "main");
      const merged = git("rev-parse", "HEAD");
      const body = bodyWith(minimal, undefined, head);
      const file = join(root, ".git", "pull-request.md");
      writeFileSync(file, `${title}\n\n${body}`);
      const local = spawnSync(process.execPath, [textCheck, "--file", file, "--base", "main"], {
        cwd: root,
        encoding: "utf8",
        env: withTerms,
      });

      for (const run of [check({ title, body }, merged), local]) {
        expect([run.status, run.stderr]).toEqual([
          1,
          `${withoutSession(merged, "Merge branch 'main' into topic")}\n`,
        ]);
      }
      git(
        ...asTheAgent,
        "commit",
        "--quiet",
        "--allow-empty",
        `--message=docs: a note\n\n${sessionLine}\n\nA paragraph after it.`,
      );
      const note = git("rev-parse", "HEAD");
      expect(check({ title, body }, note).stderr).toContain(withoutSession(note, "docs: a note"));
      git(
        ...asTheAgent,
        "commit",
        "--quiet",
        "--allow-empty",
        `--message=docs: under prose\n\nA paragraph.\n${sessionLine}`,
      );
      const underProse = git("rev-parse", "HEAD");
      expect(check({ title, body }, underProse).stderr).toContain(
        withoutSession(underProse, "docs: under prose"),
      );
    });
  });

  test("reads the session trailer's key in any case, as git does, and refuses a commit whose last paragraph has only other trailers", async () => {
    await inScratchPullRequest(({ git, head, check }) => {
      const body = bodyWith(minimal, undefined, head);
      const commitAsTheAgent = (message: string) => {
        git(...asTheAgent, "commit", "--quiet", "--allow-empty", `--message=${message}`);
        return git("rev-parse", "HEAD");
      };

      const lowerCase = commitAsTheAgent(`docs: lower case\n\nclaude-session: ${session}`);
      const passed = check({ title, body }, lowerCase);
      expect([passed.status, passed.stderr]).toEqual([0, ""]);
      const coAuthorOnly = commitAsTheAgent(
        "docs: co-author only\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>",
      );
      expect(check({ title, body }, coAuthorOnly).stderr).toBe(
        `${withoutSession(coAuthorOnly, "docs: co-author only")}\n`,
      );
    });
  });

  test("passes a commit without the trailer that another identity made, a person's or GitHub's, from the event and with --file", async () => {
    await inScratchPullRequest(({ root, git, head, check }) => {
      git(
        "-c",
        "user.name=Owner",
        "-c",
        "user.email=owner@example.com",
        "commit",
        "--quiet",
        "--allow-empty",
        "--message=docs: a note by hand",
      );
      const byHand = git("rev-parse", "HEAD");
      const body = bodyWith(minimal, undefined, head);
      const file = join(root, ".git", "pull-request.md");
      writeFileSync(file, `${title}\n\n${body}`);
      const local = spawnSync(process.execPath, [textCheck, "--file", file, "--base", "main"], {
        cwd: root,
        encoding: "utf8",
        env: withTerms,
      });

      for (const run of [check({ title, body }, byHand), local]) {
        expect([run.status, run.stderr]).toEqual([0, ""]);
      }
    });
  });

  test.each([
    ["#49", "8042d91b", [0, ""]],
    [
      "#51",
      "b96fe903",
      [
        1,
        ".agents/skills/verify-storybook/SKILL.md was last confirmed against 0069a71, but the pull request's commits after it change scripts/check-newest-releases.ts, scripts/newest-releases.ts, which it covers. Confirm it against the last commit that changes them, as step 3 of open-pull-request says, and name that commit.\n",
      ],
    ],
  ])(
    "finds no commit without the trailer in %s, whose branch GitHub's Update branch button merged main into",
    async (_, merge, expected) => {
      const inRepository = (...args: string[]) =>
        gitInScratchRepository(repositoryRoot, args).trim();
      const objects = join(
        inRepository("rev-parse", "--path-format=absolute", "--git-common-dir"),
        "objects",
      );
      const [base = "", head = ""] = inRepository("rev-parse", `${merge}^1`, `${merge}^2`).split(
        "\n",
      );
      await inTemporaryTree({}, (root) => {
        gitInScratchRepository(root, ["init", "--quiet", "--initial-branch=topic"]);
        writeFileSync(join(root, ".git", "objects", "info", "alternates"), `${objects}\n`);
        gitInScratchRepository(root, ["update-ref", "refs/remotes/origin/main", base]);
        const event = join(root, ".git", "event.json");
        writeFileSync(
          event,
          JSON.stringify({
            pull_request: {
              title,
              body: bodyWith(minimal, undefined, head),
              base: { ref: "main" },
              head: { sha: head },
            },
          }),
        );
        const run = spawnSync(process.execPath, [textCheck, event], {
          cwd: root,
          encoding: "utf8",
          env: withTerms,
        });

        expect([run.status, run.stderr]).toEqual(expected);
      });
    },
  );

  test("reads the base only from its remote-tracking branch, says so when it is missing, and still checks the text", async () => {
    await inScratchPullRequest(({ git, head, check }) => {
      git("tag", "release", "main");
      const run = check({
        title: "no type",
        body: bodyWith(minimal, undefined, head),
        base: { ref: "release" },
      });

      expect(run.stderr).toContain(
        'The base branch "release" has no refs/remotes/origin/release in this clone',
      );
      expect(run.stderr).toContain("is not a Conventional Commit");
      expect(check({ title, body: bodyWith(minimal, undefined, head), base: {} }).stderr).toContain(
        "The event names no base branch, so the changes cannot be read.",
      );
    });
  });

  test("counts a reviewed file renamed after the review into a verification skill", async () => {
    await inScratchPullRequest(({ root, git, head, check }) => {
      const skill = ".agents/skills/verify-tabs/SKILL.md";
      mkdirSync(dirname(join(root, skill)), { recursive: true });
      renameSync(join(root, "src/a.ts"), join(root, skill));
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("move"));
      const moved = git("rev-parse", "HEAD");

      expect(check({ title, body: bodyWith(minimal, undefined, head) }, moved).stderr).toMatch(
        /own commits after it change \.agents\/skills\/verify-tabs\/SKILL\.md, src\/a\.ts,/,
      );
    });
  });

  test("checks a file with the title on line 1, a blank line 2 and the body from line 3 against HEAD, as it would the opened pull request", async () => {
    await inScratchPullRequest(({ root, head }) => {
      const file = join(root, ".git", "pull-request.md");
      const run = (text: string, args = ["--file", file, "--base", "main"], env = withTerms) => {
        writeFileSync(file, text);
        return spawnSync(process.execPath, [textCheck, ...args], {
          cwd: root,
          encoding: "utf8",
          env,
        });
      };
      const text = `${title}\n\n${bodyWith(minimal, undefined, head)}`;
      const withoutTerms: NodeJS.ProcessEnv = { ...process.env };
      delete withoutTerms.SOLIX_PRIVATE_TERMS;

      expect([run(text).status, run(text).stderr]).toEqual([0, ""]);
      expect(run(text.replace(head, "main")).stderr).toContain('gives "main."');
      const noBlank = run(text.replace("\n\n", "\nX\n"));
      expect([noBlank.status, noBlank.stderr]).toEqual([1, expect.stringContaining("line 2")]);
      const local = run(text, undefined, withoutTerms);
      expect([local.status, local.stdout]).toEqual([
        0,
        expect.stringContaining("were not checked"),
      ]);
      expect(run(text, ["--file", file]).status).toBe(2);
      expect(run(text, ["--base", "main"]).status).toBe(2);
    });
  });
});

describe("the text check where the private terms are not given", () => {
  const sameRepository = {
    head: { repo: { full_name: "owner/solix-ui" } },
    base: { repo: { full_name: "owner/solix-ui" } },
  };
  const fork = {
    head: { repo: { full_name: "someone/solix-ui" } },
    base: { repo: { full_name: "owner/solix-ui" } },
  };

  test.each([
    [
      "from this repository fails, since CI gives it the terms",
      sameRepository,
      1,
      "stderr",
      "is not set",
    ],
    [
      "from a fork passes and says the terms were not checked",
      fork,
      0,
      "stdout",
      "were not checked",
    ],
  ] as const)("a pull request %s", async (_, repositories, status, stream, said) => {
    await inScratchPullRequest(({ base, head, check }) => {
      const environment = { ...process.env };
      delete environment.SOLIX_PRIVATE_TERMS;
      const run = check(
        {
          title,
          body: bodyWith(sectionOrder, undefined, head),
          base: { ...repositories.base, sha: base, ref: "main" },
          head: { ...repositories.head, sha: head },
        },
        head,
        environment,
      );

      expect(run.status).toBe(status);
      expect(run[stream]).toContain(said);
    });
  });
});

describe("a fix carries its test", () => {
  test.each([
    ["fix: a", ["src/a.ts"], true],
    ["fix(core): a", ["packages/core/src/a.ts", "AGENTS.md"], true],
    ["fix(core)!: a", ["packages/core/src/a.ts"], true],
    ["fix: a", ["src/a.ts", "packages/core/tests/a.test.ts"], false],
    ["fix: a", ["apps/storybook/src/A.stories.tsx"], false],
    ["fix: a", ["tests/support/served-app.ts"], false],
    ["feat: a", ["src/a.ts"], false],
    ["docs: fix a typo", ["README.md"], false],
    ['Revert "fix: a"', ["src/a.ts"], false],
    ["fix(tests): a", ["scripts/expected-values.ts"], false],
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
      const run = spawnSync(process.execPath, [fixCheck, "no-such-base", "HEAD"], {
        cwd: root,
        encoding: "utf8",
      });

      expect(run.status).not.toBe(0);
      expect(run.stderr).toContain("no-such-base..HEAD failed with status 128:");
      expect(run.stderr).toMatch(/fatal: .*(no-such-base|revision)/);
    });
  });

  test("the check reads the commits a pull request adds, and passes over merge commits whatever their message", async () => {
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
  });
});

test("the pull request workflow runs both checks on every open, edit, push and reopening, in steps that only call the scripts", () => {
  const workflow = readFileSync(join(repositoryRoot, workflowFile), "utf8");

  expect(workflow).toContain(
    "  pull_request:\n    types: [opened, edited, synchronize, reopened]\n",
  );
  expect(workflow).toContain(
    '      - run: node scripts/check-pull-request-text.ts "$GITHUB_EVENT_PATH"\n        env:\n          SOLIX_PRIVATE_TERMS: ${{ secrets.SOLIX_PRIVATE_TERMS }}\n',
  );
  expect(workflow).toContain(
    '      - run: node scripts/check-fixes-carry-tests.ts "$PULL_REQUEST_BASE" "$PULL_REQUEST_HEAD"\n        env:\n          PULL_REQUEST_BASE: ${{ github.event.pull_request.base.sha }}\n          PULL_REQUEST_HEAD: ${{ github.event.pull_request.head.sha }}\n',
  );
});

import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, matchesGlob } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { changesCode, documentationFiles, skillLinks } from "#/scripts/docs-commits.ts";
import { fixesWithoutATest, verificationFiles } from "#/scripts/fixes-carry-tests.ts";
import type { Commit } from "#/scripts/git.ts";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { caseLine, imagesEnd, imagesStart } from "#/scripts/pull-request-cases.ts";
import type { AddedPart } from "#/scripts/pull-request-parts.ts";
import {
  breakLine,
  type PullRequestChanges,
  evidenceProblems,
  reviewLines,
  noImagesLine,
  videoLine,
} from "#/scripts/pull-request-text.ts";
import { claudeCode } from "#/scripts/session-trailer.ts";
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
    appSkills: [],
    owesCaseImages: false,
    addedParts: [],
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

const cursorEmail = "cursoragent@cursor.com";
const closingLines = {
  claudeCode: `🤖 Generated with [Claude Code](https://claude.com/claude-code)\n\n${session}\n`,
  cursor:
    '<!-- CURSOR_AGENT_PR_BODY_END -->\n\n<div><a href="https://cursor.com/agents/bc-0a1b2c3d?cursor_ref=pr_footer&cursor_cta=open_in_web">Open in Web</a></div>\n',
  cloud: "---\n_Generated by [Claude Code](https://claude.ai/code)_\n",
};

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

    expect(evidenceProblems(body, unchanged)).toEqual([]);
  });

  test("reads the review lines after a comment marker written inside a code span", () => {
    const body = inVerification(bodyWith(minimal), "A comment opens with `<!--`.");

    expect(evidenceProblems(body, unchanged)).toEqual([]);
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
        expect(evidenceProblems(body, unchanged).join("\n")).toContain(
          `## Verification has no line that starts "${line}"`,
        );
      }
      expect(evidenceProblems(pending, unchanged).join("\n")).toContain(`gives "PENDING`);
    },
  );

  test("reads a reviewed commit written in backticks or upper case", () => {
    for (const written of [`\`${reviewed}\``, reviewed.toUpperCase()]) {
      expect(evidenceProblems(bodyWith(minimal, undefined, written), unchanged)).toEqual([]);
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
      evidenceProblems(bodyWith(minimal, undefined, "fedcba9"), unchanged).join("\n"),
    ).toContain("names fedcba9, which is not a commit of this pull request");
    expect(evidenceProblems(bodyWith(minimal), twins).join("\n")).toContain(
      "names 0123abc, which is the start of 3 commits of this pull request",
    );
  });

  test(
    "fails a pull request whose own commits after the reviewed one change anything, a merge's own resolution included, and leaves out files the pull request does not change. It checks them only against the net diff, so a line passes when they change a file and leave it as at the base",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const body = bodyWith(minimal);
      const skill = ".agents/skills/verify-tabs/SKILL.md";
      const notInTheDiff = changesOf(["src/a.ts"], [["src/a.ts"]]);
      const after = (changes: PullRequestChanges) => evidenceProblems(body, changes);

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
        "The comment-sicko line names 0123abc, but the pull request's own commits after it change src/a.ts, AGENTS.md. Those commits were not reviewed, so a newer hash here would be false. Run comment-sicko again on them, run scripts/record-review.ts in the checkout it read, and write the body again.",
        "The Thermos line names 0123abc, but the pull request's own commits after it change src/a.ts, AGENTS.md. Those commits were not reviewed, so a newer hash here would be false. Run Thermos again on them, run scripts/record-review.ts in the checkout it read, and write the body again.",
      ]);
    },
  );

  test.for([`${reviewed}zz`, `${reviewed}_1`])(
    "fails a review line whose hash runs on into a word: %s",
    (written) => {
      expect(evidenceProblems(bodyWith(minimal, undefined, written), unchanged)).toEqual([
        `The comment-sicko line gives "${written}." where it needs the hash of the commit it reviewed, 7 to 40 hexadecimal digits.`,
        `The Thermos line gives "${written}," where it needs the hash of the commit it reviewed, 7 to 40 hexadecimal digits.`,
      ]);
    },
  );

  test.each([
    ["inside an HTML comment", (line: string) => `<!--\n${line}\n-->`],
    ["under a level-1 heading after Verification", (line: string) => `# Notes\n\n${line}`],
  ])("reads no review line %s", (_, hide) => {
    const line = `${reviewLines["comment-sicko"]}${reviewed}.`;
    const body = bodyWith(minimal)
      .replace(line, "")
      .concat(`\n${hide(line)}\n`);

    expect(evidenceProblems(body, unchanged).join("\n")).toContain(
      `## Verification has no line that starts "${reviewLines["comment-sicko"]}"`,
    );
  });

  test(
    "asks for no footer, whoever committed",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const claudeOnly = changesBy(claudeCode.committerEmail);
      const cursorOnly = changesBy(cursorEmail);
      const both = changesBy(claudeCode.committerEmail, cursorEmail);
      const person = changesBy("owner@example.com");

      for (const ending of ["", ...Object.values(closingLines)]) {
        for (const changes of [claudeOnly, cursorOnly, both, person]) {
          expect(evidenceProblems(bodyWith(minimal, ending), changes)).toEqual([]);
        }
      }
    },
  );

  test.each([
    [".agents/skills/verify-formal-tabs/SKILL.md", false],
    ["models/Tabs.tla", true],
    ["models/Tabs.cfg", true],
  ])(
    "fails a pull request that changes %s with no mermaid chart in Verification, or without naming the model there. It asks no chart for an edit to a module a model imports",
    { tags: ["rule:pull-request-text-one-minute"] },
    (file, isModel) => {
      const changes = changesOf([file]);
      const charted = inVerification(bodyWith(minimal), chart);
      const named = inVerification(charted, `\`${file}\`:`);
      const namedElsewhere = charted.replace("## Scope\n\nText.", `## Scope\n\n\`${file}\``);
      const chartElsewhere = bodyWith(minimal).replace("## Scope\n\nText.", `## Scope\n\n${chart}`);

      expect(evidenceProblems(bodyWith(minimal), changes).join("\n")).toContain(
        "## Verification has no mermaid chart",
      );
      expect(evidenceProblems(chartElsewhere, changes).join("\n")).toContain(
        "## Verification has no mermaid chart",
      );
      const unnamed = `The pull request changes the model ${file}, but ## Verification does not name it in backticks beside its chart.`;
      expect(evidenceProblems(charted, changes)).toEqual(isModel ? [unnamed] : []);
      expect(evidenceProblems(namedElsewhere, changes)).toEqual(isModel ? [unnamed] : []);
      expect(evidenceProblems(named, changes)).toEqual([]);
      expect(evidenceProblems(bodyWith(minimal), changesOf(["models/tabs.ts"]))).toEqual([]);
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

      expect(evidenceProblems(charted, changes)).toEqual(rules.map(unstated));
      expect(evidenceProblems(inVerification(charted, stating), changes)).toEqual([]);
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
      const charted = inVerification(
        bodyWith(minimal),
        `${noImagesLine}nothing looks different\n\n${redChart("invariant")}`,
      );
      const stating = `${breakLine}${invariants.map((rule) => `\`${rule}\``).join(" and ")}, left for the owner.`;

      expect(evidenceProblems(charted, changes)).toEqual(invariants.map(unstated));
      expect(evidenceProblems(inVerification(charted, stating), changes)).toEqual([]);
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

    expect(evidenceProblems(charted, changes)).toEqual([unstated("focusRestsOnAnEnabledTab")]);
    expect(evidenceProblems(inVerification(charted, stating), changes)).toEqual([]);
  });

  test("the Statechart step of open-pull-request counts only the refusal that names the rule its red chart breaks", () => {
    const step =
      /^## 6\. Statechart\n[\s\S]*?(?=^## )/m.exec(
        readFileSync(join(repositoryRoot, ".agents/skills/open-pull-request/SKILL.md"), "utf8"),
      )?.[0] ?? "";

    expect(step).toContain(`\`${unstated("<rule>").split(",")[0]}\``);
  });

  test("passes a chart that marks no break", () => {
    expect(evidenceProblems(inVerification(bodyWith(minimal), chart), changesOf([skill]))).toEqual(
      [],
    );
  });

  test("reports each rule a Breaks line joins with or, and stops reporting a rule once it is stated", () => {
    const changes = changesOf([skill]);
    const charted = inVerification(bodyWith(minimal), redChart("invariant"));
    const stating = (rule: string) =>
      inVerification(charted, `${breakLine}\`${rule}\`, the list has no tab stop.`);

    expect(evidenceProblems(stating("selectionRestsOnAnEnabledTab"), changes)).toEqual(
      ["focusRestsOnAnEnabledTab", "theTabStopIsAnEnabledTab"].map(unstated),
    );
    expect(evidenceProblems(stating("theTabStopIsAnEnabledTab"), changes)).toEqual(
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

    expect(evidenceProblems(elsewhere, changes)).toEqual([unstated("theAppHearsEveryRequest")]);
    expect(
      evidenceProblems(elsewhere.replace("## Scope\n\n", `## Scope\n\n${stating}\n`), changes),
    ).toEqual([unstated("theAppHearsEveryRequest")]);
    expect(evidenceProblems(inVerification(elsewhere, stating), changes)).toEqual([]);
  });

  test("fails a chart that marks a break whose rule its legend does not name", () => {
    const changes = changesOf([skill]);
    const unnamed = "```mermaid\nstateDiagram-v2\n  s0: open\n  [*] --> s0\n  class s0 breaks\n```";

    expect(evidenceProblems(inVerification(bodyWith(minimal), unnamed), changes)).toEqual([
      `A chart in the body marks where a rule breaks, but ## Verification has no line that starts "${breakLine}". Fix the rule, or write that line with the rule, the reader's sentence for it, the path as the report numbers it, and why it remains.`,
    ]);
    expect(
      evidenceProblems(
        inVerification(bodyWith(minimal), `${unnamed}\n${breakLine}it stays.`),
        changes,
      ),
    ).toEqual([]);
  });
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
  const attached =
    "<!-- evidence-video:sha=0123abc name=tabs -->\n\nhttps://github.com/user-attachments/assets/1\n\n<!-- /evidence-video -->";
  const marked = (lines: readonly string[]) =>
    inVerification(bodyWith(minimal), [...lines, marker, attached].join("\n"));
  const videoProblems = (lines: readonly string[], changes: PullRequestChanges) =>
    evidenceProblems(marked(lines), changes).filter(
      (problem) => /video/i.test(problem) && !problem.includes(caseLine),
    );
  const core = ["packages/core/src/Tabs.tsx"];

  test(
    "asks for the video on a line of its own when the body has more recorded Video lines than distinct lines that are exactly <video src='https://…' controls></video> with double quotes, and for the evidence-video marker line when it holds an attached video block. It does not see whether a shown video is the linked one. It does not see whether the marker sits next to the Video line, whether a URL serves a video, or that a marker or block sits inside fenced code, which it counts. A not recorded line asks for no marker, even when its reason holds a URL. It cannot read the docs repository, so it does not see a video in notes/evidence/pr-<N>/ that the body neither links nor holds",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const recorded = `${videoLine}verify-playground ${reviewed} ${url}`;
      const notRecorded = `${videoLine}verify-playground not recorded: no drive reaches it`;
      const notRecordedWithALink = `${videoLine}verify-playground not recorded: the runner broke, see https://github.com/o/r/issues/1`;
      const unshown = (linked: number, videos: number) =>
        `Recorded "${videoLine.trim()}" lines, which name a skill, a commit and an https URL: ${linked}. Distinct videos the body shows: ${videos}. Show each video on a line of its own, as <video src="<https URL>" controls></video>.`;
      const unmarked = `The body has an "<!-- evidence-video:sha=… -->" block, but no line "${marker}". Put that line right after the Video line.`;
      const another = `${videoLine}verify-storybook ${reviewed} ${url}`;
      const shown = `<video src="${url}" controls></video>`;
      const shownToo = `<video src="${url}/2" controls></video>`;
      const markerProblems = (lines: readonly string[]) =>
        evidenceProblems(
          inVerification(bodyWith(minimal), lines.join("\n")),
          changing(core),
        ).filter((problem) => problem.includes(marker) || problem.startsWith("Recorded "));

      expect(markerProblems([aCase, recorded])).toEqual([unshown(1, 0)]);
      expect(markerProblems([aCase, notRecorded, attached])).toEqual([unmarked]);
      expect(markerProblems([aCase, recorded, marker])).toEqual([unshown(1, 0)]);
      expect(markerProblems([aCase, recorded, marker, attached])).toEqual([]);
      expect(markerProblems([aCase, recorded, "", shown])).toEqual([]);
      expect(markerProblems([aCase, recorded, another, "", shown])).toEqual([unshown(2, 1)]);
      expect(markerProblems([aCase, recorded, another, "", shown, shown])).toEqual([unshown(2, 1)]);
      expect(markerProblems([aCase, recorded, another, "", shown, shownToo])).toEqual([]);
      expect(markerProblems([aCase, recorded, "", shown, attached])).toEqual([unmarked]);
      for (const hidden of [
        ["```html", shown, "```"],
        [`    ${shown}`],
        [`<video src="${url}"></video>`],
        ['<video src="./tabs.mp4" controls></video>'],
      ]) {
        expect(markerProblems([aCase, recorded, "", ...hidden])).toEqual([unshown(1, 0)]);
      }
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
        evidenceProblems(marked([...lines, `${noImagesLine}nothing looks different`]), changes);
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

  test("refuses each case line under a recorded video that has no image, no explanation of its frames, or the image of an earlier case", () => {
    const video = `${videoLine}verify-playground ${reviewed} ${url}`;
    const another = `${caseLine}press Undo → the page shows Draft`;
    const image = (name: string) => `![what it shows](https://example.com/${name}.png)`;
    const explained = "1. The status. It changes from Draft to Saved.";
    const caseProblems = (lines: readonly string[], owesCaseImages = true) =>
      evidenceProblems(inVerification(bodyWith(minimal), lines.join("\n")), {
        ...changing(["apps/storybook/a.ts"]),
        owesCaseImages,
      }).filter((problem) => problem.startsWith("The case line"));
    const missing = (line: string, what: string) =>
      expect.stringContaining(`"${line}" has no ${what} under it`);
    const shown = [aCase, "", image("save"), "", explained];

    expect(caseProblems([video, "", ...shown])).toEqual([]);
    expect(
      caseProblems([video, "", ...shown, "", another, "", image("undo"), "", explained]),
    ).toEqual([]);
    expect(caseProblems([video, aCase, another])).toEqual([
      missing(aCase, "image"),
      missing(another, "image"),
    ]);
    expect(caseProblems([video, aCase, "", image("save")])).toEqual([
      missing(aCase, "explanation"),
    ]);
    expect(caseProblems([video, "", image("save"), "", explained, "", aCase])).toEqual([
      missing(aCase, "image"),
    ]);
    expect(caseProblems([video, aCase, "", "![x](./save.png)", "", explained])).toEqual([
      missing(aCase, "image"),
    ]);
    expect(caseProblems([video, ...shown, "", another, "", image("save"), "", explained])).toEqual([
      expect.stringContaining("which an earlier case shows too"),
    ]);
    const block = [imagesStart, "", image("save"), "", imagesEnd];
    const lastCase = (lines: readonly string[]) => {
      const body = `## Verification\n\n${[video, "", ...shown, "", another, "", ...lines, "", ...block].join("\n")}`;
      return evidenceProblems(body, { ...changing([]), owesCaseImages: true }).filter((problem) =>
        problem.startsWith("The case line"),
      );
    };
    expect(lastCase([image("undo"), "", explained])).toEqual([]);
    expect(lastCase([explained])).toEqual([missing(another, "image")]);
    expect(caseProblems([video, "", ...block, "", aCase])).toEqual([missing(aCase, "image")]);
    expect(caseProblems(["```html", ...block, "```", "", video, "", aCase])).toEqual([
      missing(aCase, "image"),
    ]);
    expect(caseProblems([video, aCase], false)).toEqual([]);
    expect(caseProblems([`${videoLine}verify-playground not recorded: no browser`, aCase])).toEqual(
      [],
    );
  });

  test("refuses an added part or prop that no image names, and takes one image for several names or a line that says why no image can show it", () => {
    const partProblems = (lines: readonly string[], addedParts: readonly AddedPart[]) =>
      evidenceProblems(inVerification(bodyWith(minimal), lines.join("\n")), {
        ...changing([]),
        addedParts,
      }).filter((problem) => problem.startsWith("The pull request adds"));
    const size = { component: "Badge", prop: "size" };
    const sizes = { component: "Badge", prop: "sizes" };
    const part = { component: "BadgeLabel" };
    const image = (text: string) => `![${text}](https://example.com/a.png)`;
    const missing = (names: string) => [
      expect.stringContaining(`adds ${names}, but no image in the body names`),
    ];

    expect(partProblems([], [])).toEqual([]);
    expect(partProblems([], [size, part])).toEqual(missing("Badge.size, BadgeLabel"));
    expect(partProblems([image("Badge.size: sm beside lg")], [size, part])).toEqual(
      missing("BadgeLabel"),
    );
    expect(partProblems([image("Badge.size, BadgeLabel: each")], [size, part])).toEqual([]);
    expect(partProblems([image("Badge.sizes")], [size])).toEqual(missing("Badge.size"));
    expect(partProblems([image("Badge.size")], [sizes])).toEqual(missing("Badge.sizes"));
    expect(partProblems(["![Badge.size](./a.png)"], [size])).toEqual(missing("Badge.size"));
    expect(partProblems(["```md", image("Badge.size"), "```"], [size])).toEqual(
      missing("Badge.size"),
    );
    expect(partProblems([`${noImagesLine}\`Badge.size\``], [size])).toEqual(missing("Badge.size"));
    expect(
      partProblems([`${noImagesLine}\`Badge.size\` only names the element for tests`], [size]),
    ).toEqual([]);
    expect(
      partProblems(["## Notes", "", `${noImagesLine}\`Badge.size\` only for tests`], [size]),
    ).toEqual(missing("Badge.size"));
  });

  test(
    "asks a video line of each app skill whose listed paths the pull request changes, and of no other",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      expect(videoProblems([], changing(core))).toEqual([
        expect.stringMatching(
          /^verify-playground owes a video line\. The pull request changes packages\/core\/src\/Tabs.tsx/,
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
        "verify-storybook has a video line, but the pull request changes no path that its features/README.md lists. Drop the line.",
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
      "which is not an https URL. Give one https URL of the folder or index that holds the packed .mp4, .txt and .png files",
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

describe("the images of a pull request that changes a part", () => {
  const part = "packages/core/src/Tabs.tsx";
  const image = "![Tabs, before and after](https://example.com/Tabs.png?raw=true)";
  const imagesOf = (...lines: string[]) => [imagesStart, "", ...lines, "", imagesEnd].join("\n");
  const problems = (body: string, files: readonly string[] = [part]) =>
    evidenceProblems(body, changesOf(files));
  const asked = [expect.stringContaining("has no image line between the markers")];

  test.for([
    [part, true],
    ["packages/primitives/src/create-hotkeys.ts", true],
    ["packages/form/src/create-form.ts", true],
    ["packages/core/tests/Tabs.browser.test.tsx", false],
    ["packages/core/package.json", false],
    ["apps/storybook/src/Tabs.stories.tsx", false],
    ["scripts/git.ts", false],
  ] as const)(
    "a change of %s owes images: %s",
    { tags: ["rule:pull-request-body-shows-images"] },
    ([file, owed]) => {
      expect(problems(bodyWith(minimal), [file])).toEqual(owed ? asked : []);
    },
  );

  test(
    "takes one image between the markers, or a reason in Verification, and says how to write both. It does not see whether an image loads, what it shows, which commit it shows, or that one of the two kinds is missing",
    { tags: ["rule:pull-request-body-shows-images"] },
    () => {
      const bare = bodyWith(minimal);

      expect(problems(bodyWith(minimal, imagesOf(image)))).toEqual([]);
      expect(
        problems(bodyWith(minimal, `\`\`\`md\n${imagesOf("Text.")}\n\`\`\`\n\n${imagesOf(image)}`)),
      ).toEqual([]);
      expect(problems(inVerification(bare, `${noImagesLine}only names inside change`))).toEqual([]);
      for (const wayToPass of [imagesStart, imagesEnd, noImagesLine]) {
        expect(problems(bare).join("\n")).toContain(wayToPass);
      }
    },
  );

  test.for([
    ["markers with no image", bodyWith(minimal, imagesOf("Text."))],
    ["an image outside the markers", bodyWith(minimal, image)],
    ["a start marker with no end", bodyWith(minimal, `${imagesStart}\n\n${image}`)],
    ["a link where the image was", bodyWith(minimal, imagesOf(image.slice(1)))],
    ["an image in a table", bodyWith(minimal, imagesOf("| Before |", "| --- |", `| ${image} |`))],
    ["an image in fenced code", bodyWith(minimal, `\`\`\`md\n${imagesOf(image)}\n\`\`\``)],
    ["an image in a comment", bodyWith(minimal, imagesOf("<!--", image, "-->"))],
    ["an empty reason", inVerification(bodyWith(minimal), noImagesLine)],
    ["a reason with no word", inVerification(bodyWith(minimal), `${noImagesLine}-`)],
    [
      "a reason outside Verification",
      bodyWith(minimal).replace("Text.\n", `${noImagesLine}only names inside change\n`),
    ],
  ] as const)("refuses %s", { tags: ["rule:pull-request-body-shows-images"] }, ([, body]) => {
    expect(problems(body)).toEqual(asked);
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

describe("a docs commit changes no code", () => {
  const plain = "100644";
  const executable = "100755";
  const link = "120000";
  const changed = (
    path: string,
    before: string | undefined,
    after: string | undefined,
    [modeBefore, modeAfter]: [string, string] = [plain, plain],
  ) =>
    changesCode({
      path,
      before: before === undefined ? undefined : { mode: modeBefore, text: () => before },
      after: after === undefined ? undefined : { mode: modeAfter, text: () => after },
    });

  test.each([
    ["AGENTS.md", "a", "b"],
    ["packages/core/README.md", "a", undefined],
    [".agents/skills/verify-x/SKILL.md", "a", "b"],
    [".claude/skills/README.md", "a", "b"],
    ["scripts/migration/apps/playground/tests/a.json", "[]", "[{}]"],
    ["src/a.ts", "/** One. */\nconst a = 1;", "/** The\n * first. */\nconst a = 1;"],
    ["src/a.ts", "/** One. */\nconst a = 1;", "const a = 1;"],
    ["src/a.ts", 'const a = "二"; // 三\nf(a);', 'const a = "二"; // 四\n\nf(a);'],
    [
      "src/a.ts",
      "type A = B<\n  C,\n  {\n    /** One. */\n    label: string;\n  }\n>;",
      "type A = B<C, { label: string }>;",
    ],
    ["src/a.ts", "f(\n  // One.\n  a,\n  [b,],\n);", "f(a, [b]);"],
    ["src/a.ts", "f({\n  // One.\n  a,\n});", "f({ a });"],
    ["src/a.ts", "f<\n  // One.\n  B,\n>();", "f<B>();"],
    ["src/a.ts", "interface A { a: B, }", "interface A {\n  // One.\n  a: B;\n}"],
    ["src/a.ts", "type A = { a: B, };", "type A = { a: B };"],
    ["src/a.mjs", "/** @type {string} */\nlet a;", "/** @type {number} */\nlet a;"],
    ["src/A.tsx", "<p>{/* one */}a</p>;", "<p>{/* the first */}a</p>;"],
    ["src/A.tsx", "<p>\n  <b />\n</p>;", "<p>\n  {/* one */}\n  <b />\n</p>;"],
    ["src/A.tsx", "<p>\n  {/* one */}\n  <b />\n</p>;", "<p><b /></p>;"],
    ["src/a.ts", "() => {\n  // none\n};", "() => {};"],
    ["src/a.ts", "type A = { [K in B]: C };", "type A = {\n  // one\n  [K in B]: C;\n};"],
  ])(
    "%s from %j to %j is no code",
    { tags: ["rule:commit-docs-changes-no-code"] },
    (path, before, after) => {
      expect(changed(path, before, after)).toBe(false);
    },
  );

  test.each([
    ["a type", "src/a.ts", "let a: number;", "let a: number | string;"],
    ["a keyword", "src/a.ts", "let a = 1;", "const a = 1;"],
    ["a string that reads as a comment", "src/a.ts", 'f("// a");', 'f("// b");'],
    ["space in a string", "src/a.ts", 'f("a b");', 'f("a  b");'],
    ["space at a template's end", "src/a.ts", "f(`a ${b} c`);", "f(`a ${b}  c`);"],
    ["space at a template's start", "src/a.ts", "f(`a  ${b}`);", "f(`a ${b}`);"],
    ["space between substitutions", "src/a.ts", "f(`${a}  ${b}`);", "f(`${a} ${b}`);"],
    ["space in a regular expression", "src/a.ts", "f(/a b/);", "f(/a  b/);"],
    ["a template that reads as a comment", "src/a.ts", "f(`/* ${a} */`);", "f(`/** ${a} */`);"],
    ["a regular expression", "src/a.ts", "f(/\\/\\/a/);", "f(/\\/\\/b/);"],
    ["code beside a comment", "src/a.ts", "/** A. */ f(1);", "/** B. */ f(2);"],
    ["code moved into a comment", "src/a.ts", "f(1);", "// f(1);"],
    ["a break that ends a statement", "src/a.ts", "() => { return a; }", "() => { return\na; }"],
    [
      "a comment whose break ends a statement",
      "src/a.ts",
      "() => { return /* */ a; }",
      "() => { return /*\n*/ a; }",
    ],
    ["text that reads as a comment", "src/A.tsx", "<p>// a</p>;", "<p>// b</p>;"],
    ["space in text", "src/A.tsx", "<p>{a} b</p>;", "<p>{a}b</p>;"],
    ["space between expressions", "src/A.tsx", "<p>{a}  {b}</p>;", "<p>{a} {b}</p>;"],
    ["a break beside text", "src/A.tsx", "<p>{a} b</p>;", "<p>\n  {a}\n  b\n</p>;"],
    ["a no-break space", "src/A.tsx", "<p>\n\u00a0<b /></p>;", "<p>\n<b /></p>;"],
    ["an expression in markup", "src/A.tsx", "<p>\n  {a}\n</p>;", "<p>\n  {/* a */}\n</p>;"],
    ["a hole in an array", "src/a.ts", "f([a, ,]);", "f([a,]);"],
    ["the part of a loop an expression sits in", "src/a.ts", "for (;a;);", "for (;;a);"],
    ["a shebang", "src/a.mjs", "#!/usr/bin/node\nf();", "#!/usr/bin/env node\nf();"],
    ["a file that is added", "src/a.ts", undefined, "// a"],
    ["a file that is deleted", "src/a.ts", "// a", undefined],
    ["a comment of a kind that is not read", ".github/workflows/a.yml", "# a", "# b"],
    ["a file with no extension", ".vite-hooks/commit-msg", "# a", "# b"],
    ["a manifest", "package.json", "{}", "[]"],
    ["Markdown that a test reads", "tests/fixtures/rules/notes.md", "a", "b"],
    ["Markdown a skill's check reads", ".agents/skills/x/fixtures/a.md", "a", "b"],
  ])("%s is code", { tags: ["rule:commit-docs-changes-no-code"] }, (_, path, before, after) => {
    expect(changed(path, before, after)).toBe(true);
  });

  test.each<[string, string, string | undefined, string, [string, string]]>([
    ["a file's mode", "src/a.ts", "f();", "f();", [plain, executable]],
    ["a file's mode beside a comment", "src/a.ts", "// a", "// b", [plain, executable]],
    ["a file among the skill links", ".claude/skills/a.ts", undefined, "f();", [plain, plain]],
    ["a skill link made a file", ".claude/skills/a", "../a", "f();", [link, plain]],
  ])(
    "%s is code",
    { tags: ["rule:commit-docs-changes-no-code"] },
    (_, path, before, after, modes) => {
      expect(changed(path, before, after, modes)).toBe(true);
    },
  );

  test(
    "a skill link that is added, pointed elsewhere or removed is no code",
    { tags: ["rule:commit-docs-changes-no-code"] },
    () => {
      const path = ".claude/skills/verify-x";

      expect(changed(path, undefined, "../a", [link, link])).toBe(false);
      expect(changed(path, "../a", "../b", [link, link])).toBe(false);
      expect(changed(path, "../a", undefined, [link, link])).toBe(false);
    },
  );

  test("every pattern of documentationFiles matches a tracked file, so the list cannot hold a pattern that no longer means anything", () => {
    const tracked = trackedFiles();

    expect(
      [...documentationFiles, skillLinks].filter(
        (pattern) => !tracked.some((file) => matchesGlob(file, pattern)),
      ),
    ).toEqual([]);
  });

  test(
    "the pull request check refuses a docs commit that changes code, and passes over merge commits and a commit whose parent has no such rule, so a branch opened before it is not refused",
    { tags: ["rule:commit-docs-changes-no-code"] },
    async () => {
      await inTemporaryTree({ "src/a.ts": "export const a = 1;\n" }, (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        const commit = (file: string, text: string, subject: string) => {
          mkdirSync(dirname(join(root, file)), { recursive: true });
          writeFileSync(join(root, file), text);
          git("add", ".");
          git("commit", "--quiet", `--message=${subject}`);
        };
        git("init", "--quiet", "--initial-branch=main");
        git("add", ".");
        git("commit", "--quiet", "--message=base");
        const base = git("rev-parse", "HEAD");
        git("switch", "--quiet", "--create", "opened-before");
        commit("src/a.ts", "export const a = 2;\n", "docs: a, before the rule");
        git("switch", "--quiet", "main");
        commit("scripts/docs-commits.ts", "export {};\n", "feat: the rule");
        git("switch", "--quiet", "opened-before");
        git("merge", "--quiet", "--message=docs: merge the rule", "main");
        commit("src/a.ts", "/** Two. */\nexport const a = 2;\n", "docs: say what a is");
        git("switch", "--quiet", "--create", "side");
        commit("src/b.ts", "export const b = 1;\n", "feat: b");
        git("switch", "--quiet", "opened-before");
        git("merge", "--quiet", "--no-ff", "--no-commit", "side");
        commit("src/b.ts", "export const b = 2;\n", "docs: merge the side branch");
        const allowed = git("rev-parse", "HEAD");
        writeFileSync(join(root, "src/a.ts"), "/** Two. */\nexport const a = 3;\n");
        writeFileSync(join(root, "src/b.ts"), "export const b = 3;\n");
        commit("src/c.md", "c\n", "docs(core)!: a and b, under the rule");
        const run = (head: string) =>
          spawnSync(process.execPath, [fixCheck, base, head], { cwd: root, encoding: "utf8" });

        expect([run(allowed).status, run(allowed).stderr]).toEqual([0, ""]);
        const refused = run("HEAD");
        expect(refused.status).toBe(1);
        expect(refused.stderr).toContain(
          '"docs(core)!: a and b, under the rule" is a docs commit that changes code in src/a.ts, src/b.ts.',
        );
        expect(refused.stderr).not.toContain("before the rule");
        expect(refused.stderr).not.toContain("merge the side branch");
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

test("the pull request workflow runs the fixes check on every open, push and reopening and on no edit of the title or body, in a step that only calls the script, and no workflow runs the text check, which open-pull-request step 7 runs locally before every push to an open pull request and every edit of its body", () => {
  const workflow = readFileSync(join(repositoryRoot, workflowFile), "utf8");

  expect(workflow).toContain("  pull_request:\n    types: [opened, synchronize, reopened]\n");
  expect(workflow).toContain(
    '      - run: node scripts/check-fixes-carry-tests.ts "$PULL_REQUEST_BASE" "$PULL_REQUEST_HEAD" "$DEFAULT_BRANCH"\n        env:\n          PULL_REQUEST_BASE: ${{ github.event.pull_request.base.sha }}\n          PULL_REQUEST_HEAD: ${{ github.event.pull_request.head.sha }}\n          DEFAULT_BRANCH: refs/remotes/origin/${{ github.event.repository.default_branch }}\n',
  );
  expect(
    workflowFiles.filter((file) =>
      readFileSync(join(repositoryRoot, file), "utf8").includes(textCheck),
    ),
  ).toEqual([]);
  const skill = readFileSync(join(repositoryRoot, openPullRequestSkill), "utf8");
  expect(skill).toContain(`node ${textCheck} --file <file> --base <base branch>`);
  expect(skill).toContain("No CI job runs the text check");
  expect(skill).not.toContain("--ignore-footer");
  expect(skill).toContain(
    "run the text check here before every push to an open pull request and every edit of its body",
  );
  expect(skill).not.toContain("as CI will check the opened pull request");
});

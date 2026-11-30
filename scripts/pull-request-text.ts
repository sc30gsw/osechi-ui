import { matchesGlob } from "node:path";
import { isFormalVerificationFile, isModelFile } from "#/scripts/formal-verification.ts";
import {
  type Confirmation,
  coversPath,
  verificationSkillPrefix,
} from "#/scripts/verification-skills.ts";
import { type ChangedLines, sessionTrailerKey } from "#/scripts/git.ts";
import {
  type FencedBlock,
  type Markdown,
  parseMarkdown,
  type Section,
} from "#/scripts/markdown.ts";

export type PullRequestText = { title: string; body: string };
export type PullRequestCommit = {
  sha: string;
  subject: string;
  parents: readonly string[];
  committerEmail: string;
  sessions: readonly string[];
  files: readonly string[];
  linesOf: (file: string) => ChangedLines;
};
export type PullRequestChanges = {
  files: readonly string[];
  commits: readonly PullRequestCommit[];
  confirmations: readonly Confirmation[];
};

export const sectionOrder = [
  "Why",
  "What changed",
  "Scope",
  "Tradeoffs",
  "Blast Radius",
  "Verification",
] as const;
const requiredSections = ["Scope", "Verification"] as const;
export const lineLimit = 40;
export const chartLineCap = 60;
export const chartLinesCap = 120;
export const reviewLines = {
  "comment-sicko": "- comment-sicko: clean at ",
  Thermos: "- Thermos: no Medium or higher at ",
} as const;
const filesAfterReview = `.agents/skills/${verificationSkillPrefix}*/SKILL.md`;
export const breakLine = "- Still breaks: ";
export const footer = "🤖 Generated with [Claude Code](https://claude.com/claude-code)";
export const sessionTrailer = `${sessionTrailerKey}: `;

type SectionName = (typeof sectionOrder)[number];

const conventionalTitle =
  /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^()\s][^()]*\))?!?: \S/;
const sessionUrl = /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/;

export type AgentTool = {
  name: string;
  committerEmail: string;
  footer: readonly [line: string, then: RegExp];
  footerText: string;
};

export const claudeCode: AgentTool = {
  name: "Claude Code",
  committerEmail: "noreply@anthropic.com",
  footer: [footer, sessionUrl],
  footerText: `the line "${footer}" and then the session URL, https://claude.ai/code/session_<id>`,
};
export const agentTools: readonly AgentTool[] = [
  claudeCode,
  {
    name: "Cursor",
    committerEmail: "cursoragent@cursor.com",
    footer: [
      "<!-- CURSOR_AGENT_PR_BODY_END -->",
      /^<div><a href="https:\/\/cursor\.com\/agents\/bc-[0-9a-f-]+\?cursor_ref=pr_footer&cursor_cta=open_in_web">.*<\/div>$/,
    ],
    footerText:
      'the line "<!-- CURSOR_AGENT_PR_BODY_END -->" and then the agent\'s links, <div><a href="https://cursor.com/agents/bc-<id>?cursor_ref=pr_footer&cursor_cta=open_in_web">…</div>',
  },
];

const writtenCommit = /^(`?)([0-9a-fA-F]{7,40})\1(?![0-9a-fA-F])/;
const confirmedLine = /Last confirmed against commit `[0-9a-f]{7,40}`/;
const confirmedCommits = /(Last confirmed against commit `|git diff )[0-9a-f]{7,40}\b/g;
const frontmatterFence = /^\s*---\s*$/;
const directive = /^\s*%%/;
const directiveStart = /^\s*%%\{/;
const directiveEnd = /\}%%\s*$/;
const diagramType =
  /^\s*(stateDiagram(-v2)?|flowchart|graph|sequenceDiagram|classDiagram|erDiagram|journey|gantt|pie|mindmap|timeline)\b/;
const breakMark = /^\s*class \S+ (?:breaks|mayBreak|bugPath|repeats)\s*$/;
const breakLegend =
  /^\s*lg\d+: (?:Breaks (.+?)(?: in some cases)?|Path to the (.+?) bug|Repeats forever, so (.+?) breaks)\s*$/;

function knownSection(heading: string): heading is SectionName {
  return sectionOrder.some((section) => section === heading);
}

function titleProblems(title: string): string[] {
  return conventionalTitle.test(title)
    ? []
    : [
        `The title "${title}" is not a Conventional Commit. Write it as type(scope): subject, with a type such as feat, fix, docs, test, build, ci or refactor.`,
      ];
}

function sectionProblems({ sections }: Markdown): string[] {
  const headings = sections.filter(({ level }) => level === 2).map(({ heading }) => heading);
  const unknown = headings
    .filter((heading) => !knownSection(heading))
    .map(
      (heading) =>
        `The body has the section "## ${heading}", which is none of ${sectionOrder.map((section) => `## ${section}`).join(", ")}.`,
    );
  const known = headings.filter(knownSection);
  const repeated = known
    .filter((heading, index) => known.indexOf(heading) !== index)
    .map((heading) => `The body has "## ${heading}" more than once.`);
  const ranks = known.map((heading) => sectionOrder.indexOf(heading));
  const outOfOrder = ranks.some((rank, index) => index > 0 && rank < ranks[index - 1])
    ? [
        `The body has its sections in the order ${known.join(", ")}. Put them in the order ${sectionOrder.join(", ")}, dropping any but ${requiredSections.join(" and ")} that has nothing to say.`,
      ]
    : [];
  const missing = requiredSections
    .filter((section) => !known.includes(section))
    .map((section) => `The body has no "## ${section}" section. Every pull request has one.`);
  return [...missing, ...unknown, ...repeated, ...outOfOrder];
}

function diagramLine(lines: readonly string[]): string {
  let at = lines.findIndex((line) => line.trim() !== "");
  if (frontmatterFence.test(lines[at] ?? "")) {
    const end = lines.findIndex((line, index) => index > at && frontmatterFence.test(line));
    at = end === -1 ? lines.length : end + 1;
  }
  let inDirective = false;
  for (const line of lines.slice(at)) {
    if (inDirective || directiveStart.test(line)) {
      inDirective = !directiveEnd.test(line);
      continue;
    }
    if (line.trim() !== "" && !directive.test(line)) return line;
  }
  return "";
}

function isChart({ info, lines, closed }: FencedBlock): boolean {
  return closed && info === "mermaid" && diagramType.test(diagramLine(lines));
}

function lengthProblems({ blocks, lines }: Markdown): string[] {
  const uncounted = Math.min(
    blocks
      .filter(isChart)
      .reduce((sum, block) => sum + Math.min(block.lines.length + 2, chartLineCap), 0),
    chartLinesCap,
  );
  const counted = lines.length - uncounted;
  return counted < lineLimit
    ? []
    : [
        `The body has ${counted} lines, not counting up to ${chartLineCap} lines of each mermaid chart and ${chartLinesCap} of all of them. Keep it a one-minute briefing under ${lineLimit} lines, and keep the history of each review round in the coordinator's private notes.`,
      ];
}

function verificationOf({ sections }: Markdown) {
  return sections.find(({ level, heading }) => level === 2 && heading === "Verification");
}

function reachableFrom(sha: string, commits: readonly PullRequestCommit[]): Set<string> {
  const parentsOf = new Map(commits.map((commit) => [commit.sha, commit.parents]));
  const reached = new Set<string>();
  const pending = [sha];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    if (reached.has(next)) continue;
    reached.add(next);
    pending.push(...(parentsOf.get(next) ?? []));
  }
  return reached;
}

function isSkillConfirmationFile(file: string): boolean {
  return matchesGlob(file, filesAfterReview);
}

function onlyMovesItsConfirmation({ removed, added }: ChangedLines): boolean {
  const same = (line: string) => line.replace(confirmedCommits, "$1<commit>");
  return (
    removed.length > 0 &&
    removed.length === added.length &&
    removed.every(
      (line, index) =>
        confirmedLine.test(line) &&
        confirmedLine.test(added[index] ?? "") &&
        same(line) === same(added[index] ?? ""),
    )
  );
}

function unreviewedFilesOf({ parents, files, linesOf }: PullRequestCommit): string[] {
  return files.filter((file) => {
    if (parents.length > 1 || !isSkillConfirmationFile(file)) return true;
    return !onlyMovesItsConfirmation(linesOf(file));
  });
}

type NamedCommit =
  | { kind: "commit"; sha: string }
  | { kind: "outside" }
  | { kind: "ambiguous"; problem: string };

function commitNamed(
  subject: string,
  written: string,
  commits: readonly PullRequestCommit[],
): NamedCommit {
  const matches = commits.filter(({ sha }) => sha.startsWith(written.toLowerCase()));
  if (matches.length > 1) {
    return {
      kind: "ambiguous",
      problem: `${subject} ${written}, which is the start of ${matches.length} commits of this pull request. Write more of its hash.`,
    };
  }
  return matches.length === 0 ? { kind: "outside" } : { kind: "commit", sha: matches[0].sha };
}

function changedAfter(sha: string, { files, commits }: PullRequestChanges): string[] {
  const before = reachableFrom(sha, commits);
  return changedBy(
    commits.filter((commit) => !before.has(commit.sha)),
    files,
  );
}

function changedBy(commits: readonly PullRequestCommit[], files: readonly string[]): string[] {
  const changed = commits.flatMap(unreviewedFilesOf).filter((file) => files.includes(file));
  return [...new Set(changed)];
}

function reviewProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  const prose = verificationOf(markdown)?.prose ?? [];
  return Object.entries(reviewLines).flatMap(([review, prefix]) => {
    const line = prose.find((each) => each.startsWith(prefix));
    if (line === undefined) {
      return [
        `## Verification has no line that starts "${prefix}". Run ${review} until it passes, then write that line with the commit it reviewed.`,
      ];
    }
    const rest = line.slice(prefix.length);
    const written = writtenCommit.exec(rest)?.[2];
    if (written === undefined) {
      return [
        `The ${review} line gives "${rest.split(/\s/)[0]}" where it needs the hash of the commit it reviewed, 7 to 40 hexadecimal digits.`,
      ];
    }
    if (changes === undefined) return [];
    const named = commitNamed(`The ${review} line names`, written, changes.commits);
    if (named.kind === "ambiguous") return [named.problem];
    if (named.kind === "outside") {
      return [
        `The ${review} line names ${written}, which is not a commit of this pull request. Name the commit it reviewed.`,
      ];
    }
    const after = changedAfter(named.sha, changes);
    return after.length === 0
      ? []
      : [
          `The ${review} line names ${written}, but the pull request's own commits after it change ${after.join(", ")}, beyond moving a verification skill's Last confirmed commit. Run ${review} again on those commits and name the last one.`,
        ];
  });
}

function confirmationProblems(changes: PullRequestChanges | undefined): string[] {
  if (changes === undefined) return [];
  return changes.confirmations.flatMap(({ skill, commit, paths }) => {
    const named = commitNamed(`${skill} was last confirmed against`, commit, changes.commits);
    if (named.kind === "ambiguous") return [named.problem];
    const after =
      named.kind === "commit"
        ? changedAfter(named.sha, changes)
        : changedBy(changes.commits, changes.files);
    const covered = after.filter((file) => paths.some((path) => coversPath(path, file)));
    return covered.length === 0
      ? []
      : [
          `${skill} was last confirmed against ${commit}, but the pull request's commits after it change ${covered.join(", ")}, which it covers. Confirm it against the last commit that changes them, as step 3 of open-pull-request says, and name that commit.`,
        ];
  });
}

function carriesTheSession({ sessions }: PullRequestCommit): boolean {
  return sessions.some((session) => sessionUrl.test(session));
}

function trailerProblems(changes: PullRequestChanges | undefined): string[] {
  return (changes?.commits ?? [])
    .filter(
      (commit) => commit.committerEmail === claudeCode.committerEmail && !carriesTheSession(commit),
    )
    .map(
      ({ sha, subject }) =>
        `The commit ${sha.slice(0, 8)} "${subject}", committed as ${claudeCode.committerEmail}, has no "${sessionTrailer}https://claude.ai/code/session_<id>" trailer in the last paragraph of its message, the only one git reads trailers from. End the message of each commit with it after a blank line, as in \`git commit -m "<subject>" -m "${sessionTrailer}<url>"\`, and of each merge, as in \`git merge -m "<subject>" -m "${sessionTrailer}<url>" <branch>\`.`,
    );
}

function marksABreak({ lines }: FencedBlock): boolean {
  return lines.some((line) => breakMark.test(line));
}

function rulesNamedIn({ lines }: FencedBlock): string[] {
  return lines.flatMap((line) => {
    const named = breakLegend.exec(line);
    return named === null ? [] : (named[1] ?? named[2] ?? named[3]).split(" or ");
  });
}

function breakProblems(markdown: Markdown, verification: Section | undefined): string[] {
  const broken = markdown.blocks.filter((block) => isChart(block) && marksABreak(block));
  const breakLines = (verification?.prose ?? []).filter((line) => line.startsWith(breakLine));
  const unstated = [...new Set(broken.flatMap(rulesNamedIn))].filter(
    (rule) => !breakLines.some((line) => line.includes(`\`${rule}\``)),
  );
  const unnamed = broken.some((block) => rulesNamedIn(block).length === 0);
  return [
    ...unstated.map(
      (rule) =>
        `A chart in the body marks where ${rule} breaks, but ## Verification has no line that starts "${breakLine}" and names \`${rule}\`. Fix the rule, or write that line with the reader's sentence for it, the path as the report numbers it, and why it remains.`,
    ),
    ...(unnamed && breakLines.length === 0
      ? [
          `A chart in the body marks where a rule breaks, but ## Verification has no line that starts "${breakLine}". Fix the rule, or write that line with the rule, the reader's sentence for it, the path as the report numbers it, and why it remains.`,
        ]
      : []),
  ];
}

function chartProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  const formal = (changes?.files ?? []).filter(isFormalVerificationFile);
  if (formal.length === 0) return [];
  const verification = verificationOf(markdown);
  const prose = verification?.prose.join("\n") ?? "";
  return [
    ...(verification?.blocks.some(isChart) === true
      ? []
      : [
          `The pull request changes ${formal.join(", ")}, but ## Verification has no mermaid chart. Check each model and put its chart there, as the Statechart step of open-pull-request says.`,
        ]),
    ...formal
      .filter((file) => isModelFile(file) && !prose.includes(`\`${file}\``))
      .map(
        (file) =>
          `The pull request changes the model ${file}, but ## Verification does not name it in backticks beside its chart.`,
      ),
  ];
}

function endsWithFooter({ sections, lines }: Markdown, [line, then]: AgentTool["footer"]): boolean {
  const [beforeLast, last] = lines
    .map((each) => each.trim())
    .filter((each) => each !== "")
    .slice(-2);
  const lastShown = sections
    .at(-1)
    ?.prose.findLast((each) => each.trim() !== "")
    ?.trim();
  return beforeLast === line && then.test(last ?? "") && lastShown === last;
}

function footerProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  const tools = agentTools.filter(({ committerEmail }) =>
    (changes?.commits ?? []).some((commit) => commit.committerEmail === committerEmail),
  );
  return tools.length === 0 || tools.some(({ footer }) => endsWithFooter(markdown, footer))
    ? []
    : [
        `The body does not end with the footer of ${tools.map(({ name }) => name).join(" or ")}, whose commits the pull request holds: ${tools.map(({ footerText }) => footerText).join(", or ")}. \`agentTools\` in scripts/pull-request-text.ts gives each tool's footer by the email it commits as, and lists only the tools with a real pull request in this repository. Add a tool's entry from its first real pull request.`,
      ];
}

export function problemsOf(
  { title, body }: PullRequestText,
  changes: PullRequestChanges | undefined,
): string[] {
  const markdown = parseMarkdown(body.trimEnd());
  return [
    ...titleProblems(title.trim()),
    ...sectionProblems(markdown),
    ...lengthProblems(markdown),
    ...reviewProblems(markdown, changes),
    ...confirmationProblems(changes),
    ...trailerProblems(changes),
    ...breakProblems(markdown, verificationOf(markdown)),
    ...chartProblems(markdown, changes),
    ...footerProblems(markdown, changes),
  ];
}

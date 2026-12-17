import { isFormalVerificationFile, isModelFile } from "#/scripts/formal-verification.ts";
import { type CoveredDigest, coversPath } from "#/scripts/verification-skills.ts";
import { type Commit } from "#/scripts/git.ts";
import { jargon } from "#/scripts/pull-request-jargon.ts";
import {
  type AgentTool,
  carriesTheSession,
  claudeCode,
  footer,
  missingSessionTrailer,
  sessionTrailer,
} from "#/scripts/session-trailer.ts";
import {
  type FencedBlock,
  type Markdown,
  markerOutsideCodeSpans,
  outsideCodeSpans,
  parseMarkdown,
  type Section,
} from "#/scripts/markdown.ts";

export type PullRequestText = { title: string; body: string };
export type SkillCoverage = {
  skill: string;
  base: CoveredDigest;
  head: CoveredDigest;
};
export type AppSkill = { skill: string; paths: readonly string[] };
export type PullRequestChanges = {
  files: readonly string[];
  commits: readonly Commit[];
  coverage: readonly SkillCoverage[];
  appSkills: readonly AppSkill[];
};

export const sectionOrder = [
  "Why",
  "What changed",
  "Specification",
  "Scope",
  "Tradeoffs",
  "Blast Radius",
  "Verification",
] as const;
const specificationAsks =
  "Say in it, in Japanese and in the words of someone who uses the library, what they can now do: one bullet per feature, each with an example call or a sentence about what the screen shows.";
const requiredSections = [
  ["Specification", `Every pull request has one, after ## What changed. ${specificationAsks}`],
  ["Scope", "Every pull request has one."],
  ["Verification", "Every pull request has one."],
] as const satisfies readonly (readonly [SectionName, string])[];
export const lineLimit = 80;
export const chartLineCap = 60;
export const chartLinesCap = 120;
export const reviewLines = {
  "comment-sicko": "- comment-sicko: clean at ",
  Thermos: "- Thermos: no Medium or higher at ",
} as const;
export const reviewedHeadNote = " (reviewed at ";
export const receiptLine = "- Skill checks: ";
export const shardReceiptLine = ({ index, count }: { index: number; count: number }) =>
  `- Skill checks shard ${index}/${count}: `;
export const videoLine = "- Video: ";
export const breakLine = "- Still breaks: ";
export const caseLine = "- Case: ";
const caseForm = `"${caseLine}<what a user does, step by step> → <what then happens>"`;
const caseArrow = " → ";

function statesAResult(rest: string): boolean {
  const at = markerOutsideCodeSpans(rest, caseArrow);
  return (
    at > 0 && rest.slice(0, at).trim() !== "" && rest.slice(at + caseArrow.length).trim() !== ""
  );
}
export { claudeCode, footer, sessionTrailer };

type SectionName = (typeof sectionOrder)[number];

const conventionalTitle =
  /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^()\s][^()]*\))?!?: \S/;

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

const agentsFile = "AGENTS.md";
const writtenCommit = /^(`?)([0-9a-fA-F]{7,40})\1(?!\w)/;
const notedHead = /^(`?)([0-9a-fA-F]{7,40})\1\)/;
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
  const required = requiredSections.map(([section]) => section);
  const ranks = known.map((heading) => sectionOrder.indexOf(heading));
  const outOfOrder = ranks.some((rank, index) => index > 0 && rank < ranks[index - 1])
    ? [
        `The body has its sections in the order ${known.join(", ")}. Put them in the order ${sectionOrder.join(", ")}, dropping any but ${required.slice(0, -1).join(", ")} and ${required.at(-1)} that has nothing to say.`,
      ]
    : [];
  const missing = requiredSections
    .filter(([section]) => !known.includes(section))
    .map(([section, asks]) => `The body has no "## ${section}" section. ${asks}`);
  return [...missing, ...unknown, ...repeated, ...outOfOrder];
}

function hasProse(line: string): boolean {
  return /\p{L}/u.test(outsideCodeSpans(line));
}

function specificationProblems(markdown: Markdown): string[] {
  const specification = sectionNamed(markdown, "Specification");
  return specification === undefined || specification.prose.some(hasProse)
    ? []
    : [
        `The "## Specification" section has no line of prose outside code spans. ${specificationAsks}`,
      ];
}

const deeperHeading = /^ {0,3}#{3,6}(?:\s|$)/;
const linkTarget = /\]\([^)]*\)/g;
const url = /https?:\/\/\S+/g;
const sentenceEnd = /(?<=[。！？])|(?<=[.!?])\s+/;
const glossAfter = /^\s*(?:[(（—–―-]|[、,]?\s*(?:つまり|すなわち))/;
const openedBefore = /[(（]\s*$/;
const closedAfter = /^\s*[)）]/;

function wordPattern(word: string): RegExp {
  const forms = [
    `${RegExp.escape(word)}(?:s|es|d|ed|ing)?`,
    ...(word.endsWith("e") ? [`${RegExp.escape(word.slice(0, -1))}ing`] : []),
  ];
  return new RegExp(`(?<![\\w./-])(?:${forms.join("|")})(?![\\w/-]|\\.[\\w/])`, "i");
}

function isGlossed(sentence: string, { index, 0: word }: RegExpExecArray): boolean {
  const before = sentence.slice(0, index);
  const after = sentence.slice(index + word.length);
  return glossAfter.test(after) || (openedBefore.test(before) && closedAfter.test(after));
}

function jargonProblems({ sections }: Markdown): string[] {
  const sentences = sections.flatMap(({ prose }) =>
    prose
      .filter((line) => !deeperHeading.test(line))
      .flatMap((line) =>
        outsideCodeSpans(line).replace(linkTarget, "](…)").replace(url, "…").split(sentenceEnd),
      ),
  );
  return jargon.flatMap((word) => {
    const pattern = wordPattern(word);
    for (const sentence of sentences) {
      const found = pattern.exec(sentence);
      if (found !== null) {
        return isGlossed(sentence, found)
          ? []
          : [
              `The body uses "${found[0]}" in the sentence "${sentence.trim()}" without saying what it means. Write the plain word, or explain it in the same sentence: in parentheses right after it, after a dash, or with つまり or すなわち, or put it in parentheses right after the plain words. Only the first use of each word that scripts/pull-request-jargon.ts lists needs this.`,
            ];
      }
    }
    return [];
  });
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

const evidenceMarker = "<!-- evidence-video -->";
const evidenceBlockStart = /^<!-- evidence-video:sha=[0-9a-f]{7,40} name=[\w.-]+ -->$/;
const evidenceAsset = /^https:\/\/github\.com\/user-attachments\/assets\/[\w-]+$/;
const evidenceBlockEnd = "<!-- /evidence-video -->";

function isEvidenceBlock(lines: readonly string[], at: number): boolean {
  return (
    evidenceBlockStart.test(lines[at].trim()) &&
    lines[at + 1]?.trim() === "" &&
    evidenceAsset.test(lines[at + 2]?.trim() ?? "") &&
    lines[at + 3]?.trim() === "" &&
    lines[at + 4]?.trim() === evidenceBlockEnd
  );
}

const evidenceBlockLines = 5;
const evidenceBlocksCap = 4;

function evidenceLines(lines: readonly string[]): number {
  const markers = lines.filter((line) => line.trim() === evidenceMarker).length;
  const blocks = lines.filter((_, at) => isEvidenceBlock(lines, at)).length;
  return markers + Math.min(blocks, evidenceBlocksCap) * evidenceBlockLines;
}

function lengthProblems({ blocks, lines }: Markdown): string[] {
  const uncounted = Math.min(
    blocks
      .filter(isChart)
      .reduce((sum, block) => sum + Math.min(block.lines.length + 2, chartLineCap), 0),
    chartLinesCap,
  );
  const counted = lines.length - uncounted - evidenceLines(lines);
  return counted < lineLimit
    ? []
    : [
        `The body has ${counted} lines, not counting up to ${chartLineCap} lines of each mermaid chart and ${chartLinesCap} of all of them, the evidence-video marker, or up to ${evidenceBlocksCap} blocks of ${evidenceBlockLines} lines in the shape the owner's bot writes. Keep it a one-minute briefing under ${lineLimit} lines, and keep the history of each review round in the coordinator's private notes.`,
      ];
}

const boldSection = new RegExp(
  `^\\s*(?:>\\s*)*(?:(?:[-*+]|\\d{1,9}[.)])\\s+)?(?:\\[[ xX]\\]\\s+)?(\\*{2,3}|__)\\s*(${sectionOrder.map((section) => RegExp.escape(section)).join("|")})\\s*[:：]?\\s*\\1`,
  "i",
);
const numberedItems = /[(（]1[)）].*[(（]2[)）]/;
const sectionByLowerCase = new Map(sectionOrder.map((section) => [section.toLowerCase(), section]));

function structureProblems({ sections }: Markdown): string[] {
  return sections.flatMap(({ prose, proseKinds }) =>
    prose.flatMap((line, at) => {
      if (proseKinds[at] === "code") return [];
      const bold = boldSection.exec(line);
      if (bold !== null) {
        const section = sectionByLowerCase.get(bold[2].toLowerCase());
        return [
          `The body starts a line with the bold word "${bold[2]}". Write it as the heading "## ${section}" so its section can be found, and put what follows in that section.`,
        ];
      }
      const trimmed = line.trim();
      const shown = trimmed.length > 60 ? `${trimmed.slice(0, 60)}…` : trimmed;
      return proseKinds[at] === "text" && numberedItems.test(outsideCodeSpans(line))
        ? [
            `The line "${shown}" numbers its items in parentheses inside one paragraph. Write each as its own list item, "- **<short name>**: …", so a reader can check one at a time.`,
          ]
        : [];
    }),
  );
}

function sectionNamed({ sections }: Markdown, name: SectionName): Section | undefined {
  return sections.find(({ level, heading }) => level === 2 && heading === name);
}

function verificationOf(markdown: Markdown) {
  return sectionNamed(markdown, "Verification");
}

function reachableFrom(sha: string, commits: readonly Commit[]): Set<string> {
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

type NamedCommit =
  | { kind: "commit"; commit: Commit }
  | { kind: "outside" }
  | { kind: "ambiguous"; problem: string };

function commitNamed(subject: string, written: string, commits: readonly Commit[]): NamedCommit {
  const matches = commits.filter(({ sha }) => sha.startsWith(written.toLowerCase()));
  if (matches.length > 1) {
    return {
      kind: "ambiguous",
      problem: `${subject} ${written}, which is the start of ${matches.length} commits of this pull request. Write more of its hash.`,
    };
  }
  return matches.length === 0 ? { kind: "outside" } : { kind: "commit", commit: matches[0] };
}

function changedAfter(sha: string, { files, commits }: PullRequestChanges): string[] {
  const before = reachableFrom(sha, commits);
  return changedBy(
    commits.filter((commit) => !before.has(commit.sha)),
    files,
  );
}

function changedBy(commits: readonly Commit[], files: readonly string[]): string[] {
  const changed = commits.flatMap(({ files }) => files).filter((file) => files.includes(file));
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
    const match = writtenCommit.exec(rest);
    if (match === null) {
      return [
        `The ${review} line gives "${rest.split(/\s/)[0]}" where it needs the hash of the commit it reviewed, 7 to 40 hexadecimal digits.`,
      ];
    }
    const written = match[2];
    const beside = rest.slice(match[0].length);
    const reviewedHead = beside.startsWith(reviewedHeadNote)
      ? notedHead.exec(beside.slice(reviewedHeadNote.length))?.[2]
      : undefined;
    if (reviewedHead === undefined && /\breviewed at(?:\b|[0-9a-f]{7,40}(?!\w))/i.test(beside)) {
      return [
        `The ${review} line names ${written} and says "reviewed at" beside it, but not as "${reviewedHeadNote.trimStart()}<head>)" right after the commit, with the head's hash in 7 to 40 hexadecimal digits. Write it so, or name the last commit alone.`,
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
    const after = changedAfter(named.commit.sha, changes);
    if (after.length > 0) {
      return [
        `The ${review} line names ${written}, but the pull request's own commits after it change ${after.join(", ")}. Run ${review} again on those commits and name the last one.`,
      ];
    }
    return reviewedHead === undefined
      ? []
      : statementFixProblems(review, written, named.commit, reviewedHead, changes);
  });
}

function statementFixProblems(
  review: string,
  written: string,
  fix: Commit,
  reviewedHead: string,
  changes: PullRequestChanges,
): string[] {
  const reviewed = commitNamed(
    `The ${review} line says it reviewed`,
    reviewedHead,
    changes.commits,
  );
  if (reviewed.kind === "ambiguous") return [reviewed.problem];
  if (reviewed.kind === "outside") {
    return [
      `The ${review} line says it reviewed ${reviewedHead}, which is not a commit of this pull request. Name the head its round reviewed.`,
    ];
  }
  const fixNamed = `The ${review} line names ${written} beside the head its round reviewed, ${reviewedHead}, but ${written}`;
  if (fix.parents.length !== 1 || fix.parents[0] !== reviewed.commit.sha) {
    return [
      `${fixNamed} is not the one commit after ${reviewedHead}. Run ${review} again on the commits after ${reviewedHead} and name the last one alone.`,
    ];
  }
  const others = fix.files.filter((file) => file !== agentsFile);
  return others.length === 0
    ? []
    : [
        `${fixNamed} changes ${others.join(", ")}, not only ${agentsFile}. Run ${review} again on it and name it alone.`,
      ];
}

function repeatedSkills(entries: readonly { skill: string }[]): string[] {
  const skills = entries.map(({ skill }) => skill);
  return [...new Set(skills.filter((skill, index) => skills.indexOf(skill) !== index))];
}

function receiptProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  if (changes === undefined) return [];
  const owed = changes.coverage.filter(({ base, head }) => base !== head);
  const prose = verificationOf(markdown)?.prose ?? [];
  const lines = prose.filter((each) => each.startsWith(receiptLine));
  if (lines.length === 0) {
    return owed.map(
      ({ skill, head }) =>
        `${skill} owes a skill-check receipt because its covered tree changed. Take its receipt for ${head} from the CI run of the pushed head, as step 3 of open-pull-request says.`,
    );
  }
  const entries = lines
    .flatMap((line) => line.slice(receiptLine.length).split(","))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => {
      const match = /^(\S+) ([0-9a-f]{12})$/.exec(entry);
      return match === null ? { malformed: entry } : { skill: match[1], digest: match[2] };
    });
  const malformed = entries.flatMap((entry) =>
    "malformed" in entry
      ? [
          `The skill-check receipt entry "${entry.malformed}" is not "<skill> <12 hex digits>". Replace it with the line \`run-skill-checks\` prints.`,
        ]
      : [],
  );
  const valid = entries.flatMap((entry) =>
    "skill" in entry && entry.skill !== undefined && entry.digest !== undefined
      ? [{ skill: entry.skill, digest: entry.digest }]
      : [],
  );
  const repeated = repeatedSkills(valid).map(
    (skill) =>
      `${skill} has more than one skill-check receipt. Keep only the receipt that run-skill-checks prints for the head.`,
  );
  const receipts = new Map(valid.map(({ skill, digest }) => [skill, digest] as const));
  const missing = owed
    .filter(({ skill }) => !receipts.has(skill))
    .map(
      ({ skill, head }) =>
        `${skill} owes a skill-check receipt because its covered tree changed. Take its receipt for ${head} from the CI run of the pushed head, as step 3 of open-pull-request says.`,
    );
  const wrong = owed.flatMap(({ skill, head }) => {
    const digest = receipts.get(skill);
    return digest !== undefined && digest !== head
      ? [
          `${skill} was checked at ${digest}, but its covered tree at the head digests to ${head}. Take its receipt from the CI run of the pushed head and replace the line with it.`,
        ]
      : [];
  });
  const unneeded = [...receipts.keys()]
    .filter((skill) => !owed.some((owedSkill) => owedSkill.skill === skill))
    .map(
      (skill) =>
        `${skill} has a skill-check receipt, but its covered tree did not change. Drop it, so the body states nothing stale.`,
    );
  return [...malformed, ...repeated, ...missing, ...wrong, ...unneeded];
}

type VideoEntry =
  | { kind: "recorded"; skill: string; commit: string }
  | { kind: "not recorded"; skill: string }
  | { kind: "malformed"; skill?: string; problem: string };

const videoForms = `"${videoLine}<skill> <commit> <https URL>" or "${videoLine}<skill> not recorded: <reason>"`;
const notRecorded = /^(\S+) not recorded:(.*)$/;
const recorded = /^(\S+) (`?)([0-9a-fA-F]{7,40})\2 (\S+)$/;
const quotedSkill = /^`([^`\s]+)`(?:\s|$)/;

function isHttps(url: string): boolean {
  return URL.parse(url)?.protocol === "https:";
}

function videoEntryOf(line: string): VideoEntry {
  const rest = line.slice(videoLine.length).trim();
  const quoted = quotedSkill.exec(rest)?.[1];
  if (quoted !== undefined) {
    return {
      kind: "malformed",
      skill: quoted,
      problem: `The video line "${line.trim()}" writes ${quoted} in backticks. Write the skill name without backticks, as ${videoForms}.`,
    };
  }
  const unrecorded = notRecorded.exec(rest);
  if (unrecorded !== null) {
    const [, skill, reason] = unrecorded;
    return reason.trim() === ""
      ? {
          kind: "malformed",
          skill,
          problem: `The video line of ${skill} says it was not recorded but gives no reason. Say why, as the skill's Evidence section asks.`,
        }
      : { kind: "not recorded", skill };
  }
  const written = recorded.exec(rest);
  if (written === null) {
    return {
      kind: "malformed",
      problem: `The line "${line.trim()}" is not written as ${videoForms}.`,
    };
  }
  const [, skill, , commit, url] = written;
  return isHttps(url)
    ? { kind: "recorded", skill, commit }
    : {
        kind: "malformed",
        skill,
        problem: `The video line of ${skill} links ${url}, which is not an https URL. Give one https URL of the folder or index that holds the packed .mp4 and .txt files, in the place the project's instructions name. If they name no place, write "${videoLine}${skill} not recorded: <reason>".`,
      };
}

function staleVideoProblems(
  { skill, commit }: Extract<VideoEntry, { kind: "recorded" }>,
  reaching: readonly string[],
  changes: PullRequestChanges,
): string[] {
  const subject = `The video line of ${skill} names`;
  const named = commitNamed(subject, commit, changes.commits);
  if (named.kind === "ambiguous") return [named.problem];
  if (named.kind === "outside") {
    return [
      `${subject} ${commit}, which is not a commit of this pull request. Name the commit the drive recorded.`,
    ];
  }
  const after = changedAfter(named.commit.sha, { ...changes, files: reaching });
  return after.length === 0
    ? []
    : [
        `${subject} ${commit}, but the pull request's own commits after it change ${after.join(", ")}, which its features/README.md lists. Record the drive again on the last of those commits and name it.`,
      ];
}

function owedVideosOf(changes: PullRequestChanges) {
  return changes.appSkills.flatMap((app) => {
    const reaching = changes.files.filter((file) =>
      app.paths.some((path) => coversPath(path, file)),
    );
    return reaching.length === 0 ? [] : [{ app, reaching }];
  });
}

function caseProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  const cases = (verificationOf(markdown)?.prose ?? []).filter((line) => line.startsWith(caseLine));
  const malformed = cases
    .filter((line) => !statesAResult(line.slice(caseLine.length)))
    .map((line) => `The case line "${line}" is not ${caseForm}.`);
  const owed = changes === undefined ? [] : owedVideosOf(changes);
  return owed.length > 0 && cases.length === 0
    ? [
        `${owed.map(({ app }) => app.skill).join(" and ")} owes a video, but ## Verification has no line that starts "${caseLine}". Write one line for each case the drive checks, as ${caseForm}.`,
      ]
    : malformed;
}

function videoProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  const entries = (verificationOf(markdown)?.prose ?? [])
    .filter((line) => line.startsWith(videoLine))
    .map(videoEntryOf);
  const malformed = entries.flatMap((entry) => (entry.kind === "malformed" ? [entry.problem] : []));
  if (changes === undefined) return malformed;
  const named = entries.flatMap((entry) => (entry.kind === "malformed" ? [] : [entry]));
  const owed = owedVideosOf(changes);
  const repeated = repeatedSkills(named).map(
    (skill) => `${skill} has more than one video line. Keep the one for the last recording.`,
  );
  const missing = owed
    .filter(({ app }) => !entries.some(({ skill }) => skill === app.skill))
    .map(
      ({ app, reaching }) =>
        `${app.skill} owes a video line, because the pull request changes ${reaching.join(", ")}, which its features/README.md lists. Record its drive as its Evidence section says and write ${videoForms.replaceAll("<skill>", app.skill)}.`,
    );
  const unneeded = [...new Set(named.map(({ skill }) => skill))]
    .filter((skill) => !owed.some(({ app }) => app.skill === skill))
    .map(
      (skill) =>
        `${skill} has a video line, but the pull request changes no path that its features/README.md lists. Drop the line, so the body states nothing stale.`,
    );
  const stale = named.flatMap((entry) => {
    const owing = owed.find(({ app }) => app.skill === entry.skill);
    return entry.kind === "recorded" && owing !== undefined
      ? staleVideoProblems(entry, owing.reaching, changes)
      : [];
  });
  return [...malformed, ...repeated, ...missing, ...unneeded, ...stale];
}

const videoMarker = "<!-- evidence-video -->";
const attachedVideo = "<!-- evidence-video:sha=";

function videoMarkerProblems(markdown: Markdown): string[] {
  const lines = markdown.lines.map((line) => line.trim());
  const linked = (verificationOf(markdown)?.prose ?? []).some(
    (line) => line.startsWith(videoLine) && videoEntryOf(line).kind === "recorded",
  );
  const attached = lines.some((line) => line.startsWith(attachedVideo));
  return (linked || attached) && !lines.includes(videoMarker)
    ? [
        `The body has a recorded "${videoLine.trim()}" line, one that names a skill, a commit and an https URL, or an "${attachedVideo}… -->" block, but no line "${videoMarker}". Put that line right after the Video line, so the owner's bot attaches the video. This check cannot read the docs repository, so it asks for the line whenever the body links or holds a video.`,
      ]
    : [];
}

function trailerProblems(changes: PullRequestChanges | undefined): string[] {
  return (changes?.commits ?? [])
    .filter(
      (commit) =>
        commit.committerEmail === claudeCode.committerEmail && !carriesTheSession(commit.sessions),
    )
    .map(({ sha, subject }) => missingSessionTrailer(sha.slice(0, 8), subject));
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
    .map((each, index) => ({ text: each.trim(), index }))
    .filter(({ text }) => text !== "")
    .slice(-2);
  return (
    beforeLast?.text === line &&
    last !== undefined &&
    then.test(last.text) &&
    sections.at(-1)?.lastProseLine === last.index
  );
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

export type Checked = { footer: boolean };

const rewrittenTail = ["---", "_Generated by [Claude Code](https://claude.ai/code)_"];

function withoutRewrittenTail(body: string): string {
  const lines = body.trimEnd().split("\n");
  const [rule, generated] = rewrittenTail;
  const tail = lines.slice(-rewrittenTail.length).map((line) => line.trim());
  return tail[0] === rule && tail[1] === generated
    ? lines.slice(0, -rewrittenTail.length).join("\n")
    : body;
}

export function problemsOf(
  { title, body }: PullRequestText,
  changes: PullRequestChanges | undefined,
  { footer: checksFooter }: Checked = { footer: true },
): string[] {
  const markdown = parseMarkdown((checksFooter ? body : withoutRewrittenTail(body)).trimEnd());
  return [
    ...titleProblems(title.trim()),
    ...sectionProblems(markdown),
    ...specificationProblems(markdown),
    ...jargonProblems(markdown),
    ...lengthProblems(markdown),
    ...structureProblems(markdown),
    ...reviewProblems(markdown, changes),
    ...receiptProblems(markdown, changes),
    ...videoProblems(markdown, changes),
    ...videoMarkerProblems(markdown),
    ...caseProblems(markdown, changes),
    ...trailerProblems(changes),
    ...breakProblems(markdown, verificationOf(markdown)),
    ...chartProblems(markdown, changes),
    ...(checksFooter ? footerProblems(markdown, changes) : []),
  ];
}

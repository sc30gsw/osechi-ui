import { isFormalVerificationFile, isModelFile } from "#/scripts/formal-verification.ts";
import { coversPath } from "#/scripts/verification-skills.ts";
import { type Commit } from "#/scripts/git.ts";
import type { OwnChanges } from "#/scripts/pull-request-check/own-changes.ts";
import {
  type FencedBlock,
  type Markdown,
  markerOutsideCodeSpans,
  outsideCodeSpans,
  parseMarkdown,
  type Section,
  sectionNamed,
} from "#/scripts/markdown.ts";
import {
  caseImageProblems,
  caseLine,
  imagesEnd,
  imagesStart,
  shownImage,
} from "#/scripts/pull-request-cases.ts";
import { type AddedPart, partImageProblems } from "#/scripts/pull-request-parts.ts";

export type AppSkill = { skill: string; paths: readonly string[] };
export type PullRequestChanges = OwnChanges & {
  appSkills: readonly AppSkill[];
  owesCaseImages: boolean;
  addedParts: readonly AddedPart[];
};

export const reviewLines = {
  "comment-sicko": "- comment-sicko: clean at ",
  Thermos: "- Thermos: no Medium or higher at ",
} as const;
export type ReviewName = keyof typeof reviewLines;
export const videoLine = "- Video: ";
export const breakLine = "- Still breaks: ";
export const noImagesLine = "- No images: ";
const caseForm = `"${caseLine}<what a user does, step by step> → <what then happens>"`;
const caseArrow = " → ";

function statesAResult(rest: string): boolean {
  const at = markerOutsideCodeSpans(rest, caseArrow);
  return (
    at > 0 && rest.slice(0, at).trim() !== "" && rest.slice(at + caseArrow.length).trim() !== ""
  );
}

const writtenCommit = /^(`?)([0-9a-fA-F]{7,40})\1(?!\w)/;
const frontmatterFence = /^\s*---\s*$/;
const directive = /^\s*%%/;
const directiveStart = /^\s*%%\{/;
const directiveEnd = /\}%%\s*$/;
const diagramType =
  /^\s*(stateDiagram(-v2)?|flowchart|graph|sequenceDiagram|classDiagram|erDiagram|journey|gantt|pie|mindmap|timeline)\b/;
const breakMark = /^\s*class \S+ (?:breaks|mayBreak|bugPath|repeats)\s*$/;
const breakLegend =
  /^\s*lg\d+: (?:Breaks (.+?)(?: in some cases)?|Path to the (.+?) bug|Repeats forever, so (.+?) breaks)\s*$/;

export function hasProse(line: string): boolean {
  return /\p{L}/u.test(outsideCodeSpans(line));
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

export function isChart({ info, lines, closed }: FencedBlock): boolean {
  return closed && info === "mermaid" && diagramType.test(diagramLine(lines));
}

export const evidenceMarker = "<!-- evidence-video -->";

export function imagesBlockOf({ lines, sections }: Markdown): { lines: number; images: number } {
  const trimmed = lines.map((line) => line.trim());
  const start = trimmed.lastIndexOf(imagesStart);
  const end = trimmed.indexOf(imagesEnd, start + 1);
  if (start === -1 || end === -1) return { lines: 0, images: 0 };
  const block = lines.slice(trimmed[start - 1] === "" ? start - 1 : start, end + 1);
  const prose = new Set(sections.flatMap((section) => section.prose));
  const images = block.filter((line) => shownImage.test(line) && prose.has(line)).length;
  return { lines: block.length, images };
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

function changedAfter(sha: string, { files, commits }: OwnChanges): string[] {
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

export type RecordedReview = {
  readonly review: ReviewName;
  readonly commit: string;
  readonly line: string;
};

function unreviewedProblems(
  review: string,
  written: string,
  commit: string,
  changes: OwnChanges,
): string[] {
  const after = changedAfter(commit, changes);
  return after.length === 0
    ? []
    : [
        `The ${review} line names ${written}, but the pull request's own commits after it change ${after.join(", ")}. Those commits were not reviewed, so a newer hash here would be false. Run ${review} again on them, run scripts/record-review.ts in the checkout it read, and write the body again.`,
      ];
}

export function staleReviewProblems(
  records: readonly RecordedReview[],
  changes: OwnChanges,
): string[] {
  const own = new Set(changes.commits.map(({ sha }) => sha));
  return records
    .filter(({ commit }) => own.has(commit))
    .flatMap(({ review, commit }) =>
      unreviewedProblems(review, commit.slice(0, 9), commit, changes),
    );
}

function reviewProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  const prose = verificationOf(markdown)?.prose ?? [];
  return Object.entries(reviewLines).flatMap(([review, prefix]) => {
    const line = prose.find((each) => each.startsWith(prefix));
    if (line === undefined) {
      return [
        `## Verification has no line that starts "${prefix}". Run ${review} until it passes, run scripts/record-review.ts in the checkout it read, and write the body again.`,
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
    if (changes === undefined) return [];
    const named = commitNamed(`The ${review} line names`, written, changes.commits);
    if (named.kind === "ambiguous") return [named.problem];
    if (named.kind === "outside") {
      return [
        `The ${review} line names ${written}, which is not a commit of this pull request. Once ${review} passes, run scripts/record-review.ts in the checkout it read, and write the body again.`,
      ];
    }
    return unreviewedProblems(review, written, named.commit.sha, changes);
  });
}

function repeatedSkills(entries: readonly { skill: string }[]): string[] {
  const skills = entries.map(({ skill }) => skill);
  return [...new Set(skills.filter((skill, index) => skills.indexOf(skill) !== index))];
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
        problem: `The video line of ${skill} links ${url}, which is not an https URL. Give one https URL of the folder or index that holds the packed .mp4, .txt and .png files, in the place the project's instructions name. If they name no place, write "${videoLine}${skill} not recorded: <reason>".`,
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
  const recorded = (verificationOf(markdown)?.prose ?? []).some(
    (line) => line.startsWith(videoLine) && videoEntryOf(line).kind === "recorded",
  );
  const malformed = cases
    .filter((line) => !statesAResult(line.slice(caseLine.length)))
    .map((line) => `The case line "${line}" is not ${caseForm}.`);
  const owed = changes === undefined ? [] : owedVideosOf(changes);
  return owed.length > 0 && cases.length === 0
    ? [
        `${owed.map(({ app }) => app.skill).join(" and ")} owes a video, but ## Verification has no line that starts "${caseLine}". Write one line for each case the drive checks, as ${caseForm}.`,
      ]
    : [
        ...malformed,
        ...(recorded && changes?.owesCaseImages === true ? caseImageProblems(markdown) : []),
      ];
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
        `${app.skill} owes a video line. The pull request changes ${reaching.join(", ")}, which its features/README.md lists. Record its drive as its Evidence section says and write ${videoForms.replaceAll("<skill>", app.skill)}.`,
    );
  const unneeded = [...new Set(named.map(({ skill }) => skill))]
    .filter((skill) => !owed.some(({ app }) => app.skill === skill))
    .map(
      (skill) =>
        `${skill} has a video line, but the pull request changes no path that its features/README.md lists. Drop the line.`,
    );
  const stale = named.flatMap((entry) => {
    const owing = owed.find(({ app }) => app.skill === entry.skill);
    return entry.kind === "recorded" && owing !== undefined
      ? staleVideoProblems(entry, owing.reaching, changes)
      : [];
  });
  return [...malformed, ...repeated, ...missing, ...unneeded, ...stale];
}

const attachedVideo = "<!-- evidence-video:sha=";
const shownVideoForm = '<video src="<https URL>" controls></video>';
const shownVideo = /^ {0,3}<video src="https:\/\/[^\s"]+" controls><\/video>\s*$/;

function videoMarkerProblems(markdown: Markdown): string[] {
  const lines = markdown.lines.map((line) => line.trim());
  const attached = lines.some((line) => line.startsWith(attachedVideo));
  if (attached && lines.includes(evidenceMarker)) return [];
  const linked = (verificationOf(markdown)?.prose ?? []).filter(
    (line) => line.startsWith(videoLine) && videoEntryOf(line).kind === "recorded",
  ).length;
  const prose = markdown.sections.flatMap((section) => section.prose);
  const shown = new Set(prose.filter((line) => shownVideo.test(line)).map((line) => line.trim()));
  return [
    ...(linked > shown.size
      ? [
          `Recorded "${videoLine.trim()}" lines, which name a skill, a commit and an https URL: ${linked}. Distinct videos the body shows: ${shown.size}. Show each video on a line of its own, as ${shownVideoForm}.`,
        ]
      : []),
    ...(attached
      ? [
          `The body has an "${attachedVideo}… -->" block, but no line "${evidenceMarker}". Put that line right after the Video line.`,
        ]
      : []),
  ];
}

const partSource = /^packages\/[^/]+\/src\//;

function imageProblems(markdown: Markdown, changes: PullRequestChanges | undefined): string[] {
  const parts = (changes?.files ?? []).filter((file) => partSource.test(file));
  if (parts.length === 0 || imagesBlockOf(markdown).images > 0) return [];
  const reasons = (verificationOf(markdown)?.prose ?? []).filter((line) =>
    line.startsWith(noImagesLine),
  );
  if (reasons.some((line) => hasProse(line.slice(noImagesLine.length)))) return [];
  const others = parts.length > 1 ? ` and ${parts.length - 1} more under packages/*/src` : "";
  return [
    `The pull request changes ${parts[0]}${others}, but the body has no image line between the markers and no line that gives a reason. Put the images, before and after the change and between settings, each on a line of its own and not in a table, as "![<what it shows>](<https URL>)", between the lines "${imagesStart}" and "${imagesEnd}" at the end of the body. When no image can show a difference, write "${noImagesLine}<reason>" in ## Verification.`,
  ];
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

export function evidenceProblems(body: string, changes: PullRequestChanges | undefined): string[] {
  const markdown = parseMarkdown(body.trimEnd());
  return [
    ...reviewProblems(markdown, changes),
    ...videoProblems(markdown, changes),
    ...videoMarkerProblems(markdown),
    ...caseProblems(markdown, changes),
    ...imageProblems(markdown, changes),
    ...partImageProblems(markdown, changes?.addedParts ?? [], noImagesLine),
    ...breakProblems(markdown, verificationOf(markdown)),
    ...chartProblems(markdown, changes),
  ];
}

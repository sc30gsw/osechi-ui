import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { caseImageOf, shownPartPath } from "#/scripts/case-stills.ts";

type Artifact = { kind: string; path?: string; startedAt?: string };
type Attempt = { index: number; startedAt: string; artifacts?: readonly Artifact[] };
type Recorded = { titlePath: readonly string[]; targetId: string; attempts?: readonly Attempt[] };
type E2eReport = {
  run: {
    vcs?: { commit: string; dirty?: boolean };
    results: readonly Recorded[];
    serialGroups: readonly Recorded[];
  };
};

type Clip = { file: string; title: string };
type CaseImage = { name: string; title: string; stills: string[] };
type ShownPart = { x: number; y: number; width: number; height: number };
type TargetPlan = { target: string; clips: Clip[]; cases: CaseImage[] };

const usage = "usage: pack-video-evidence.ts <the directory given to e2e run --output>";
const encoding = [
  "-vf",
  "scale=960:-2,fps=10",
  "-c:v",
  "libx264",
  "-crf",
  "34",
  "-preset",
  "veryfast",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  "-an",
];

const imageGap = 16;
const imagesPerRow = 2;

function casesOf(report: E2eReport, output: string, target: string): CaseImage[] {
  return [...report.run.results, ...report.run.serialGroups]
    .filter(({ targetId }) => targetId === target)
    .flatMap(({ titlePath, attempts = [] }) => {
      const stills = (attempts.at(-1)?.artifacts ?? []).flatMap(({ kind, path }) => {
        const name = kind === "screenshot" && path !== undefined ? caseImageOf(path) : undefined;
        return name === undefined || path === undefined ? [] : [{ name, path }];
      });
      return [...Map.groupBy(stills, ({ name }) => name)].map(([name, taken]) => ({
        name,
        title: titlePath.join(" > "),
        stills: taken
          .map(({ path }) => join(output, "results", path))
          .toSorted((one, other) => one.localeCompare(other)),
      }));
    });
}

function caseProblems({ cases }: TargetPlan): string[] {
  return [
    ...cases
      .filter(({ stills }) => stills.length < 2)
      .map(
        ({ name, title }) =>
          `The case "${name}" of "${title}" has one still. Give its still to a caption before the action and to one after it.`,
      ),
    ...cases
      .filter(({ name }, at) => cases.findIndex((other) => other.name === name) !== at)
      .map(
        ({ name, title }) =>
          `"${title}" names the case "${name}", which another test names too. Give each case an image name of its own.`,
      ),
  ];
}

function planOf(report: E2eReport, output: string): TargetPlan[] {
  const clips = [...report.run.results, ...report.run.serialGroups].flatMap(
    ({ titlePath, targetId, attempts = [] }) =>
      attempts.flatMap((attempt) =>
        (attempt.artifacts ?? []).flatMap(({ kind, path, startedAt }) =>
          kind === "video" && path !== undefined
            ? [
                {
                  target: targetId,
                  startedAt: startedAt ?? attempt.startedAt,
                  file: join(output, "results", path),
                  title: `${titlePath.join(" > ")}${attempt.index > 0 ? ` (attempt ${attempt.index + 1})` : ""}`,
                },
              ]
            : [],
        ),
      ),
  );
  const plans = new Map<string, Clip[]>();
  for (const { target, file, title } of clips.toSorted((one, other) =>
    one.startedAt.localeCompare(other.startedAt),
  )) {
    plans.set(target, [...(plans.get(target) ?? []), { file, title }]);
  }
  return [...plans].map(([target, targetClips]) => ({
    target,
    clips: targetClips,
    cases: casesOf(report, output, target),
  }));
}

function offset(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  const minutes = Math.floor(tenths / 600);
  return `${minutes}:${((tenths - minutes * 600) / 10).toFixed(1).padStart(4, "0")}`;
}

function indexOf(clips: readonly Clip[], durations: readonly number[]): string {
  let at = 0;
  return clips
    .map(({ title }, index) => {
      const line = `${offset(at)} ${title}`;
      at += durations[index] ?? 0;
      return line;
    })
    .join("\n")
    .concat("\n");
}

function run(command: string, args: readonly string[]): string {
  const ran = spawnSync(command, args, { encoding: "utf8" });
  if (ran.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed: ${ran.error?.message ?? ran.stderr.trim()}`,
    );
  }
  return ran.stdout;
}

function durationOf(file: string): number {
  const written = run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]).trim();
  const seconds = Number.parseFloat(written);
  if (Number.isNaN(seconds)) {
    throw new Error(`ffprobe gives no duration for ${file}: "${written}".`);
  }
  return seconds;
}

function listOf(clips: readonly Clip[], durations: readonly number[]): string {
  return clips
    .map(
      ({ file }, index) =>
        `file '${file.replaceAll("'", String.raw`'\''`)}'\nduration ${durations[index]}\n`,
    )
    .join("");
}

function shownCommit({ run: { vcs } }: E2eReport): string | undefined {
  return vcs === undefined || vcs.dirty === true ? undefined : vcs.commit;
}

function problemsBefore(
  plan: readonly TargetPlan[],
  commit: string | undefined,
  report: string,
): string[] {
  const tools = ["ffmpeg", "ffprobe"]
    .filter((tool) => spawnSync(tool, ["-version"]).status !== 0)
    .map(
      (tool) =>
        `${tool} is not on PATH. Install a full ffmpeg: the one Playwright bundles has no concat demuxer and no fps filter.`,
    );
  const missing = plan
    .flatMap(({ clips, cases }) => [
      ...clips.map(({ file }) => file),
      ...cases.flatMap(({ stills }) => stills.flatMap((still) => [still, shownPartPath(still)])),
    ])
    .filter((file) => !existsSync(file))
    .map((file) => `${report} lists ${file}, which is not there.`);
  return [
    ...(plan.length === 0
      ? [
          `${report} lists no video artifact. Run the drive with --video on and --output, then pack that directory.`,
        ]
      : []),
    ...missing,
    ...plan.flatMap(caseProblems),
    ...(commit === undefined
      ? [
          `${report} names no commit or records uncommitted changes, so the recording does not show a commit. Commit the changes and record the drive again.`,
        ]
      : []),
    ...tools,
  ];
}

function shownPartOf(still: string): ShownPart {
  const part = JSON.parse(readFileSync(shownPartPath(still), "utf8")) as ShownPart;
  return {
    x: Math.floor(part.x),
    y: Math.floor(part.y),
    width: Math.floor(part.width),
    height: Math.floor(part.height),
  };
}

function sideBySide(stills: readonly string[], image: string): void {
  const shown = stills.map(shownPartOf);
  const width = Math.max(...shown.map((part) => part.width)) + imageGap;
  const height = Math.max(...shown.map((part) => part.height)) + imageGap;
  const cells = shown.map(
    (part, at) =>
      `[${at}]crop=${part.width}:${part.height}:${part.x}:${part.y},pad=${width}:${height}:${imageGap / 2}:${imageGap / 2}:gray[s${at}]`,
  );
  const places = stills.map(
    (_, at) => `${(at % imagesPerRow) * width}_${Math.floor(at / imagesPerRow) * height}`,
  );
  const stacked = `${stills.map((_, at) => `[s${at}]`).join("")}xstack=inputs=${stills.length}:layout=${places.join("|")}:fill=gray`;
  run("ffmpeg", [
    "-y",
    "-v",
    "error",
    ...stills.flatMap((still) => ["-i", still]),
    "-filter_complex",
    [...cells, stacked].join(";"),
    "-frames:v",
    "1",
    image,
  ]);
}

function packed(plan: readonly TargetPlan[], evidence: string): string[] {
  const scratch = mkdtempSync(join(tmpdir(), "video-evidence-"));
  try {
    return plan.flatMap(({ target, clips, cases }) => {
      const durations = clips.map(({ file }) => durationOf(file));
      const list = join(scratch, `${target}.txt`);
      writeFileSync(list, listOf(clips, durations));
      const video = join(evidence, `${target}.mp4`);
      const index = join(evidence, `${target}.txt`);
      run(
        "ffmpeg",
        ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list].concat(encoding, [video]),
      );
      writeFileSync(index, indexOf(clips, durations));
      const images = cases.map(({ name, stills }) => {
        const image = join(evidence, `${target}-${name}.png`);
        sideBySide(stills, image);
        return image;
      });
      return [video, index, ...images];
    });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function pack(output: string): string[] {
  const report = join(output, "report.json");
  if (!existsSync(report)) return [`${report} is not there. Give the directory of --output.`];
  let plan: TargetPlan[];
  let commit: string | undefined;
  try {
    const read = JSON.parse(readFileSync(report, "utf8")) as E2eReport;
    plan = planOf(read, output);
    commit = shownCommit(read);
  } catch (error) {
    return [`${report} cannot be read as an e2e report: ${messageOf(error)}`];
  }
  const problems = problemsBefore(plan, commit, report);
  const evidence = join(output, "evidence");
  rmSync(evidence, { recursive: true, force: true });
  if (problems.length > 0 || commit === undefined) return problems;
  mkdirSync(evidence);
  try {
    const files = packed(plan, evidence).map((file) => {
      const bytes = readFileSync(file);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      return `${relative(process.cwd(), file)} ${bytes.length} bytes sha256 ${sha256}`;
    });
    console.log([...files, `commit ${commit.slice(0, 7)}`].join("\n"));
    return [];
  } catch (error) {
    rmSync(evidence, { recursive: true, force: true });
    return [messageOf(error)];
  }
}

const [output, ...extra] = process.argv.slice(2);
if (output === undefined || extra.length > 0) {
  console.error(usage);
  process.exit(2);
}
const problems = pack(resolve(output));
for (const problem of problems) console.error(problem);
process.exit(problems.length === 0 ? 0 : 1);

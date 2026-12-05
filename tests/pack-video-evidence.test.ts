import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const packer = join(repositoryRoot, "scripts/pack-video-evidence.ts");

const standIns = {
  "bin/ffmpeg": [
    "#!/bin/sh",
    '[ "$1" = -version ] && exit 0',
    'while [ "$1" != -i ]; do shift; done',
    "list=$2",
    "for last; do :; done",
    'while IFS= read -r line; do printf "%s\\n" "$line"; done < "$list" > "$last"',
    "",
  ].join("\n"),
  "bin/ffprobe": [
    "#!/bin/sh",
    '[ "$1" = -version ] && exit 0',
    "for last; do :; done",
    'read -r seconds < "$last"',
    'printf "%s\\n" "$seconds"',
    "",
  ].join("\n"),
};
const onlyFfmpeg = { "only-ffmpeg/ffmpeg": standIns["bin/ffmpeg"] };
const onlyFfprobe = { "only-ffprobe/ffprobe": standIns["bin/ffprobe"] };
const commit = "0123abcdef0123abcdef0123abcdef0123abcdef";

function video(path: string, startedAt: string) {
  return { kind: "video", path, startedAt: `2026-12-04T10:00:${startedAt}Z` };
}

function result(targetId: string, title: string, ...attempts: object[][]) {
  return {
    titlePath: ["suite", title],
    targetId,
    attempts: attempts.map((artifacts, index) => ({
      index,
      startedAt: "2026-12-04T10:00:00.000Z",
      artifacts,
    })),
  };
}

const report = {
  run: {
    vcs: { commit, branch: "work", dirty: false },
    serialGroups: [
      {
        titlePath: ["serial suite"],
        targetId: "chromium",
        attempts: [
          {
            index: 0,
            startedAt: "2026-12-04T10:00:00.000Z",
            artifacts: [video("s/video.webm", "04.000")],
          },
        ],
      },
    ],
    results: [
      result("chromium", "third", [video("d/video.webm", "09.000")]),
      result("chromium", "second", [video("b/video.webm", "05.100")]),
      result("firefox", "first", [video("f/video.webm", "01.500")]),
      result("chromium", "first", [
        { kind: "screenshot", path: "a/failed.png" },
        video("a/video.webm", "01.000"),
      ]),
      result(
        "chromium",
        "flaky",
        [video("c1/video.webm", "02.000")],
        [video("c2/video.webm", "03.000")],
      ),
      { titlePath: ["serial suite", "member"], targetId: "chromium", attempts: [] },
      { titlePath: ["suite", "unrun"], targetId: "chromium" },
    ],
  },
};

const durations = {
  "a/video.webm": "1.5",
  "c1/video.webm": "2",
  "c2/video.webm": "0.5",
  "b/video.webm": "61",
  "d/video.webm": "3",
  "s/video.webm": "59.96",
  "f/video.webm": "4",
};

const tree = {
  ...standIns,
  ...onlyFfmpeg,
  ...onlyFfprobe,
  "proof/evidence/webkit.mp4": "an earlier run's video",
  "proof/report.json": JSON.stringify(report),
  ...Object.fromEntries(
    Object.entries(durations).map(([path, seconds]) => [`proof/results/${path}`, seconds]),
  ),
};

function pack(root: string, path = join(root, "bin")) {
  for (const file of Object.keys({ ...standIns, ...onlyFfmpeg, ...onlyFfprobe })) {
    if (existsSync(join(root, file))) chmodSync(join(root, file), 0o755);
  }
  return spawnSync(process.execPath, [packer, "proof"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, PATH: path },
  });
}

test(
  "the packer joins each target's videos in the order they started and indexes each test at its offset from the durations ffprobe gives",
  { tags: ["rule:pack-video-evidence-joins-videos"] },
  async () => {
    await inTemporaryTree(tree, (root) => {
      const packed = pack(root);
      const listed = (target: string) =>
        readFileSync(join(root, "proof/evidence", `${target}.mp4`), "utf8")
          .split("\n")
          .filter((line) => line.startsWith("file "));
      const inResults = (path: string) => `file '${join(root, "proof/results", path)}'`;

      expect([packed.status, packed.stderr]).toEqual([0, ""]);
      expect(listed("chromium")).toEqual(
        ["a", "c1", "c2", "s", "b", "d"].map((clip) => inResults(`${clip}/video.webm`)),
      );
      expect(listed("firefox")).toEqual([inResults("f/video.webm")]);
      expect(readFileSync(join(root, "proof/evidence/chromium.txt"), "utf8")).toBe(
        [
          "0:00.0 suite > first",
          "0:01.5 suite > flaky",
          "0:03.5 suite > flaky (attempt 2)",
          "0:04.0 serial suite",
          "1:04.0 suite > second",
          "2:05.0 suite > third",
          "",
        ].join("\n"),
      );
      expect(readdirSync(join(root, "proof/evidence")).sort()).toEqual([
        "chromium.mp4",
        "chromium.txt",
        "firefox.mp4",
        "firefox.txt",
      ]);
      expect(packed.stdout.trim().split("\n")).toEqual([
        ...["chromium.mp4", "chromium.txt", "firefox.mp4", "firefox.txt"].map((file) => {
          const bytes = readFileSync(join(root, "proof/evidence", file));
          const sha256 = createHash("sha256").update(bytes).digest("hex");
          return `proof/evidence/${file} ${bytes.length} bytes sha256 ${sha256}`;
        }),
        "commit 0123abc",
      ]);
    });
  },
);

test(
  "the packer rounds each offset to tenths of a second before it splits off the minutes",
  { tags: ["rule:pack-video-evidence-joins-videos"] },
  async () => {
    const run = {
      ...report.run,
      serialGroups: [],
      results: [
        result("chromium", "first", [video("a/video.webm", "01.000")]),
        result("chromium", "second", [video("b/video.webm", "02.000")]),
        result("chromium", "third", [video("d/video.webm", "03.000")]),
      ],
    };
    const changed = {
      "proof/report.json": JSON.stringify({ run }),
      "proof/results/a/video.webm": "59.96",
      "proof/results/b/video.webm": "60.01",
    };
    await inTemporaryTree({ ...tree, ...changed }, (root) => {
      const packed = pack(root);

      expect([packed.status, packed.stderr]).toEqual([0, ""]);
      expect(readFileSync(join(root, "proof/evidence/chromium.txt"), "utf8")).toBe(
        ["0:00.0 suite > first", "1:00.0 suite > second", "2:00.0 suite > third", ""].join("\n"),
      );
    });
  },
);

function reportWith(run: object) {
  return { "proof/report.json": JSON.stringify({ run: { ...report.run, ...run } }) };
}

test.each([
  [
    "a report with no video artifact",
    reportWith({ results: [result("chromium", "first")], serialGroups: [] }),
    [],
    "bin",
    "lists no video artifact",
  ],
  [
    "a listed video that is not there",
    {},
    ["proof/results/s/video.webm"],
    "bin",
    "proof/results/s/video.webm, which is not there",
  ],
  [
    "a run of a checkout with uncommitted changes",
    reportWith({ vcs: { commit, dirty: true } }),
    [],
    "bin",
    "the recording does not show a commit",
  ],
  [
    "a run that names no commit",
    reportWith({ vcs: undefined }),
    [],
    "bin",
    "the recording does not show a commit",
  ],
  ["a PATH with ffmpeg and no ffprobe", {}, [], "only-ffmpeg", "ffprobe is not on PATH"],
  ["a PATH with ffprobe and no ffmpeg", {}, [], "only-ffprobe", "ffmpeg is not on PATH"],
  [
    "a video ffprobe gives no duration for",
    { "proof/results/f/video.webm": "not a number" },
    [],
    "bin",
    "ffprobe gives no duration for",
  ],
])(
  "the packer refuses %s, saying why and leaving no evidence",
  { tags: ["rule:pack-video-evidence-joins-videos"] },
  async (_, changed, removed, path, said) => {
    await inTemporaryTree({ ...tree, ...changed }, (root) => {
      for (const file of removed) rmSync(join(root, file));
      const packed = pack(root, join(root, path));

      expect([packed.status, packed.stdout]).toEqual([1, ""]);
      expect(packed.stderr).toContain(said);
      expect(packed.stderr).not.toContain("    at ");
      expect(existsSync(join(root, "proof/evidence"))).toBe(false);
    });
  },
);

const withoutReport = Object.fromEntries(
  Object.entries(tree).filter(([path]) => path !== "proof/report.json"),
);

test.each([
  ["that is not JSON", { ...withoutReport, "proof/report.json": "{" }],
  ["with no run", { ...withoutReport, "proof/report.json": "{}" }],
  ["that is a directory", { ...withoutReport, "proof/report.json/run": "" }],
])(
  "the packer refuses a report %s, saying why and keeping the earlier evidence",
  { tags: ["rule:pack-video-evidence-joins-videos"] },
  async (_, written) => {
    await inTemporaryTree(written, (root) => {
      const packed = pack(root);

      expect([packed.status, packed.stdout]).toEqual([1, ""]);
      expect(packed.stderr).toContain(
        `${join(root, "proof/report.json")} cannot be read as an e2e report`,
      );
      expect(packed.stderr).not.toContain("    at ");
      expect(readdirSync(join(root, "proof/evidence"))).toEqual(["webkit.mp4"]);
    });
  },
);

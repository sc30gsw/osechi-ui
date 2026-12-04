import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, readFileSync, rmSync } from "node:fs";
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
  "f/video.webm": "4",
};

const tree = {
  ...standIns,
  "proof/report.json": JSON.stringify(report),
  ...Object.fromEntries(
    Object.entries(durations).map(([path, seconds]) => [`proof/results/${path}`, seconds]),
  ),
};

function pack(root: string, path = join(root, "bin")) {
  for (const file of Object.keys(standIns)) chmodSync(join(root, file), 0o755);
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
        ["a", "c1", "c2", "b", "d"].map((clip) => inResults(`${clip}/video.webm`)),
      );
      expect(listed("firefox")).toEqual([inResults("f/video.webm")]);
      expect(readFileSync(join(root, "proof/evidence/chromium.txt"), "utf8")).toBe(
        [
          "0:00.0 suite > first",
          "0:01.5 suite > flaky",
          "0:03.5 suite > flaky (attempt 2)",
          "0:04.0 suite > second",
          "1:05.0 suite > third",
          "",
        ].join("\n"),
      );
      expect(packed.stdout.trim().split("\n")).toEqual(
        ["chromium.mp4", "chromium.txt", "firefox.mp4", "firefox.txt"].map((file) => {
          const bytes = readFileSync(join(root, "proof/evidence", file));
          const sha256 = createHash("sha256").update(bytes).digest("hex");
          return `proof/evidence/${file} ${bytes.length} bytes sha256 ${sha256}`;
        }),
      );
    });
  },
);

test.each([
  [
    "a report with no video artifact",
    { "proof/report.json": JSON.stringify({ run: { results: [result("chromium", "first")] } }) },
    [],
    "bin",
    "lists no video artifact",
  ],
  [
    "a listed video that is not there",
    {},
    ["proof/results/b/video.webm"],
    "bin",
    "proof/results/b/video.webm, which is not there",
  ],
  ["no ffmpeg on PATH", {}, [], "proof", "ffmpeg is not on PATH"],
])(
  "the packer refuses %s, saying why",
  { tags: ["rule:pack-video-evidence-joins-videos"] },
  async (_, changed, removed, path, said) => {
    await inTemporaryTree({ ...tree, ...changed }, (root) => {
      for (const file of removed) rmSync(join(root, file));
      const packed = pack(root, join(root, path));

      expect(packed.status).toBe(1);
      expect(packed.stderr).toContain(said);
    });
  },
);

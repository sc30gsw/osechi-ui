import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  type FeatureFile,
  featureFilesOf,
  featureListEnd,
  featureListStart,
  withFeatureList,
} from "#/scripts/feature-index.ts";
import { parseMarkdown } from "#/scripts/markdown.ts";
import {
  coveredCodeHeader,
  featureMapIndex,
  formalSkillPrefix,
  skillDocuments,
  verificationSkillKind,
  verificationSkillPrefix,
} from "#/scripts/verification-skills.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const skillsDirectory = join(repositoryRoot, ".agents/skills");
const appSkillNames = readdirSync(skillsDirectory).filter(
  (name) => verificationSkillKind(join(skillsDirectory, name)) === "app",
);

const appSkillSections = ["Launch", "Doctor", "Drive", "Evidence", "Cleanup", "Helpers"];
const videoEvidence = ["--video", "scripts/pack-video-evidence.ts", "rm -r .e2e/proof"];
const featureSections = [
  "Sub-features",
  "How to get to it (user POV)",
  "Driving it with ",
  "Gotchas",
];
const preconditions = "Preconditions:";
const featureLink = /\]\(\.\/([^)/]+\.md)\)/g;
const recordedCommit = /Last confirmed against commit `[0-9a-f]{7,40}`/;

function headingsOf(text: string): string[] {
  return parseMarkdown(text)
    .sections.filter(({ level }) => level === 2)
    .map(({ heading }) => heading);
}

type SkillFiles = { where: (path: string) => string; text: (path: string) => string };

function indexProblems({ where, text }: SkillFiles, features: readonly string[]): string[] {
  const linked = [...text(featureMapIndex).matchAll(featureLink)].map(([, file]) => file);
  const unique = [...new Set(linked)];
  return [
    ...features
      .filter((file) => !linked.includes(file))
      .map((file) => `${where(featureMapIndex)}: link features/${file} from the index.`),
    ...unique
      .filter((file) => !features.includes(file))
      .map(
        (file) =>
          `${where(featureMapIndex)}: it links ${file}, which is no feature file beside it.`,
      ),
    ...unique
      .filter((file) => linked.indexOf(file) !== linked.lastIndexOf(file))
      .map((file) => `${where(featureMapIndex)}: it links ${file} more than once.`),
  ];
}

function writtenListProblems(
  { where, text }: SkillFiles,
  features: readonly FeatureFile[],
): string[] {
  const index = text(featureMapIndex);
  const written = withFeatureList(index, features);
  if (written === undefined) return [];
  if ("problem" in written) return [`${where(featureMapIndex)}: ${written.problem}`];
  return written.index === index
    ? []
    : [
        `${where(featureMapIndex)}: the list between its markers is not the one \`node scripts/feature-index.ts\` writes from the feature files beside it. Run it.`,
      ];
}

function featureProblems({ where, text }: SkillFiles, file: string): string[] {
  const path = `features/${file}`;
  const parsed = parseMarkdown(text(path)).sections.filter(({ level }) => level === 2);
  const headings = parsed.map(({ heading }) => heading);
  const inOrder =
    headings.length === featureSections.length &&
    featureSections.every((section, index) => headings[index]?.startsWith(section));
  const driving = parsed.find(({ heading }) => heading.startsWith(featureSections[2]));
  const first = driving?.prose.find((line) => line.trim() !== "")?.trim();
  return [
    ...(inOrder
      ? []
      : [
          `${where(path)}: a feature has the sections ${featureSections.map((each) => each.trim()).join(", ")}, in that order. It has ${headings.join(", ") || "none"}.`,
        ]),
    ...(driving === undefined || first === preconditions
      ? []
      : [`${where(path)}: start "${driving.heading}" with "${preconditions}".`]),
  ];
}

function documentProblems({ where, text }: SkillFiles, path: string): string[] {
  const hasTable = text(path)
    .split("\n")
    .some((line) => line.startsWith("|") && line.includes(coveredCodeHeader));
  return [
    ...(recordedCommit.test(text(path))
      ? [
          `${where(path)}: This repository records a check run as the receipt that \`run-skill-checks\` prints into the pull request. Drop the line.`,
        ]
      : []),
    ...(hasTable
      ? [
          `${where(path)}: an app skill has no covered-code table. List the paths that reach the map in ${featureMapIndex}.`,
        ]
      : []),
  ];
}

function evidenceProblems({ where, text }: SkillFiles): string[] {
  const evidence = parseMarkdown(text("SKILL.md")).sections.find(
    ({ level, heading }) => level === 2 && heading === "Evidence",
  );
  const said = [
    ...(evidence?.prose ?? []),
    ...(evidence?.blocks ?? []).flatMap(({ lines }) => lines),
  ].join("\n");
  return videoEvidence
    .filter((name) => !said.includes(name))
    .map(
      (name) =>
        `${where("SKILL.md")}: an app skill's Evidence section records the drive as video, packs it for the pull request and then deletes the recording, so it names \`${name}\`.`,
    );
}

function appSkillProblems(directory: string): string[] {
  const texts = new Map(skillDocuments(directory).map(({ file, text }) => [file, text]));
  const files: SkillFiles = {
    where: (path) => `${relative(repositoryRoot, directory)}/${path}`,
    text: (path) => texts.get(path) ?? "",
  };
  const documents = [...texts.keys()];
  const sections = headingsOf(files.text("SKILL.md"));
  const featureFiles = featureFilesOf(directory);
  const features = featureFiles.map(({ file }) => file);
  return [
    ...(sections.join("\n") === appSkillSections.join("\n")
      ? []
      : [
          `${files.where("SKILL.md")}: an app skill has the sections ${appSkillSections.join(", ")}, in that order, and no other. It has ${sections.join(", ") || "none"}.`,
        ]),
    ...evidenceProblems(files),
    ...indexProblems(files, features),
    ...writtenListProblems(files, featureFiles),
    ...features.flatMap((file) => featureProblems(files, file)),
    ...documents.flatMap((path) => documentProblems(files, path)),
    ...documents
      .filter((path) => path.startsWith("features/") && path.includes("/", "features/".length))
      .map(
        (path) =>
          `${files.where(path)}: put each feature file directly in features/, where the index and \`node scripts/feature-index.ts\` read it.`,
      ),
  ];
}

test("a verify-formal-* skill is formal, a verify-* skill with a feature map is an app skill, any other verify-* skill is a check skill, and a skill of another name is no verification skill", async () => {
  await inTemporaryTree(
    {
      [`${formalSkillPrefix}tabs/${featureMapIndex}`]: "",
      [`${verificationSkillPrefix}page/${featureMapIndex}`]: "",
      [`${verificationSkillPrefix}seam/SKILL.md`]: "",
      [`grilling/${featureMapIndex}`]: "",
    },
    (root) => {
      expect(
        [
          `${formalSkillPrefix}tabs`,
          `${verificationSkillPrefix}page`,
          `${verificationSkillPrefix}seam`,
          "grilling",
        ].map((name) => verificationSkillKind(join(root, name))),
      ).toEqual(["formal", "app", "check", undefined]);
    },
  );
});

const appSkill = {
  "SKILL.md": appSkillSections
    .map(
      (section) =>
        `## ${section}\n\n${section === "Evidence" ? "Record with `--video on`, run `node scripts/pack-video-evidence.ts`, then `rm -r .e2e/proof/<name>`." : "Text."}\n`,
    )
    .join("\n"),
  [featureMapIndex]: "# Map\n\n## Features\n\n- [Load](./load.md) covers the load.\n",
  "features/load.md": [
    "# Load",
    "",
    "## Sub-features",
    "",
    "## How to get to it (user POV)",
    "",
    "## Driving it with the tests",
    "",
    "Preconditions:",
    "",
    "## Gotchas",
    "",
  ].join("\n"),
};

const writtenIndex = `# Map\n\n## Features\n\n${featureListStart}\n- [Load](./load.md)\n${featureListEnd}\n`;

test.each([
  [
    "drops a section",
    { "SKILL.md": appSkill["SKILL.md"].replace("## Doctor", "Doctor") },
    "an app skill has the sections",
  ],
  [
    "adds a section",
    { "SKILL.md": `${appSkill["SKILL.md"]}\n## The promise\n` },
    "an app skill has the sections",
  ],
  [
    "leaves a feature out of the index",
    { "features/scroll.md": appSkill["features/load.md"] },
    "link features/scroll.md",
  ],
  [
    "links a file that is not beside the index",
    { [featureMapIndex]: `${appSkill[featureMapIndex]}- [Gone](./gone.md).\n` },
    "it links gone.md",
  ],
  [
    "links a feature twice",
    { [featureMapIndex]: `${appSkill[featureMapIndex]}- [Again](./load.md).\n` },
    "it links load.md more than once",
  ],
  [
    "writes a line by hand between the markers of its written list",
    {
      [featureMapIndex]: writtenIndex.replace(
        featureListEnd,
        `- [Gone](./gone.md)\n${featureListEnd}`,
      ),
    },
    "is not the one `node scripts/feature-index.ts` writes",
  ],
  [
    "adds a feature file and does not write its list again",
    {
      [featureMapIndex]: writtenIndex,
      "features/scroll.md": `# Scroll\n${appSkill["features/load.md"].slice("# Load\n".length)}`,
    },
    "is not the one `node scripts/feature-index.ts` writes",
  ],
  [
    "starts a written list and does not end it",
    { [featureMapIndex]: writtenIndex.replace(`${featureListEnd}\n`, "") },
    "end the written list with the line",
  ],
  [
    "puts a space after the start marker of its written list",
    { [featureMapIndex]: writtenIndex.replace(featureListStart, `${featureListStart} `) },
    "start the written list with the line",
  ],
  [
    "puts a feature file in a folder under features/",
    { "features/extra/notes.md": appSkill["features/load.md"] },
    "features/extra/notes.md: put each feature file directly in features/",
  ],
  [
    "puts a feature's sections out of order",
    { "features/load.md": appSkill["features/load.md"].replace("## Gotchas", "## Gotcha") },
    "a feature has the sections",
  ],
  [
    "drives before its preconditions",
    { "features/load.md": appSkill["features/load.md"].replace("Preconditions:", "- Run it.") },
    'with "Preconditions:"',
  ],
  [
    "names no video in its Evidence section",
    {
      "SKILL.md": appSkill["SKILL.md"].replace("Record with `--video on`", "Record it"),
    },
    "so it names `--video`",
  ],
  [
    "names the packer only outside its Evidence section",
    {
      "SKILL.md": appSkill["SKILL.md"]
        .replace("`node scripts/pack-video-evidence.ts`", "the packer")
        .replace("## Cleanup\n\nText.", "## Cleanup\n\nKeep `scripts/pack-video-evidence.ts`."),
    },
    "so it names `scripts/pack-video-evidence.ts`",
  ],
  [
    "keeps the recording after it packs the video",
    {
      "SKILL.md": appSkill["SKILL.md"].replace("`rm -r .e2e/proof/<name>`", "keep the recording"),
    },
    "so it names `rm -r .e2e/proof`",
  ],
  [
    "records a commit",
    { "SKILL.md": `${appSkill["SKILL.md"]}\nLast confirmed against commit \`0123abc\`.\n` },
    "the receipt that `run-skill-checks` prints",
  ],
  [
    "has a covered-code table",
    {
      "features/load.md": `${appSkill["features/load.md"]}\n| ${coveredCodeHeader} | Why |\n| --- | --- |\n`,
    },
    "has no covered-code table",
  ],
])(
  "the app-skill rule fails an app skill that %s",
  { tags: ["rule:verify-skill-one-kinds", "rule:verify-app-skill-feature-list"] },
  async (_, changed, said) => {
    await inTemporaryTree({ ...appSkill, ...changed }, (root) => {
      expect(appSkillProblems(root).join("\n")).toContain(said);
    });
  },
);

test("no verify-* skill records a confirmation commit", () => {
  expect(
    readdirSync(skillsDirectory)
      .filter((name) => name.startsWith(verificationSkillPrefix))
      .flatMap((name) =>
        skillDocuments(join(skillsDirectory, name)).flatMap(({ path, text }) =>
          recordedCommit.test(text) ? [path] : [],
        ),
      ),
  ).toEqual([]);
});

test("the app-skill rule passes an app skill with its six sections and a feature map that indexes each feature, by hand or in the list `node scripts/feature-index.ts` writes, and every app skill of the repository has that shape, the playground's with a written list", async () => {
  await inTemporaryTree(appSkill, (root) => {
    expect(appSkillProblems(root)).toEqual([]);
  });
  await inTemporaryTree({ ...appSkill, [featureMapIndex]: writtenIndex }, (root) => {
    expect(appSkillProblems(root)).toEqual([]);
  });
  const playground = join(skillsDirectory, "verify-playground");
  expect(
    withFeatureList(
      readFileSync(join(playground, featureMapIndex), "utf8"),
      featureFilesOf(playground),
    ),
  ).not.toBeUndefined();
  expect(appSkillNames.flatMap((name) => appSkillProblems(join(skillsDirectory, name)))).toEqual(
    [],
  );
});

test(
  "a feature map whose marker lines each carry a trailing space holds no written list, so the playground's map with such markers fails the check that it holds one",
  { tags: ["rule:verify-app-skill-feature-list"] },
  () => {
    const spaced = writtenIndex
      .replace(featureListStart, `${featureListStart} `)
      .replace(featureListEnd, `${featureListEnd} `);
    expect(withFeatureList(spaced, [])).toBeUndefined();
  },
);

test(
  "the written-list rule reads its markers as whole lines, so a feature map with CRLF line breaks or with its end marker on the last line and no line break after it passes",
  { tags: ["rule:verify-app-skill-feature-list"] },
  async () => {
    for (const index of [writtenIndex.replaceAll("\n", "\r\n"), writtenIndex.trimEnd()]) {
      await inTemporaryTree({ ...appSkill, [featureMapIndex]: index }, (root) => {
        expect(appSkillProblems(root)).toEqual([]);
      });
    }
  },
);

test(
  "the written-list rule and `node scripts/feature-index.ts` leave a feature map with no markers alone, even beside a feature file with no H1 title",
  { tags: ["rule:verify-app-skill-feature-list"] },
  async () => {
    const untitled = appSkill["features/load.md"].replace("# Load\n", "");
    await inTemporaryTree({ ...appSkill, "features/load.md": untitled }, (root) => {
      expect(appSkillProblems(root)).toEqual([]);
    });
    await inTemporaryTree(
      {
        [`verify-app/${featureMapIndex}`]: appSkill[featureMapIndex],
        "verify-app/features/load.md": untitled,
      },
      (skills) => {
        const run = spawnSync(
          process.execPath,
          [join(repositoryRoot, "scripts/feature-index.ts"), skills],
          { encoding: "utf8" },
        );
        expect({ status: run.status, stderr: run.stderr }).toEqual({ status: 0, stderr: "" });
      },
    );
  },
);

test(
  "the written list keeps every line break of a feature map with mixed line endings, and ends each line it writes with the start marker's",
  { tags: ["rule:verify-skill-one-kinds"] },
  async () => {
    const mixed = `# Map\r\n\n${featureListStart}\n- [Load](./load.md)\n${featureListEnd}\r\n`;
    await inTemporaryTree({ ...appSkill, [featureMapIndex]: mixed }, (root) => {
      expect(appSkillProblems(root)).toEqual([]);
    });
    const scroll = { file: "scroll.md", text: "# Scroll\n" };
    expect(
      withFeatureList(mixed.replace(`${featureListStart}\n`, `${featureListStart}\r\n`), [
        { file: "load.md", text: appSkill["features/load.md"] },
        scroll,
      ]),
    ).toEqual({
      index: `# Map\r\n\n${featureListStart}\r\n- [Load](./load.md)\r\n- [Scroll](./scroll.md)\r\n${featureListEnd}\r\n`,
    });
  },
);

test(
  "`node scripts/feature-index.ts` exits 1, naming the marker that is missing, when a feature map starts a written list and does not end it",
  { tags: ["rule:verify-skill-one-kinds"] },
  async () => {
    await inTemporaryTree(
      {
        [`verify-app/${featureMapIndex}`]: writtenIndex.replace(`${featureListEnd}\n`, ""),
        "verify-app/features/load.md": appSkill["features/load.md"],
      },
      (skills) => {
        const run = spawnSync(
          process.execPath,
          [join(repositoryRoot, "scripts/feature-index.ts"), skills],
          { encoding: "utf8" },
        );
        expect({ status: run.status, stderr: run.stderr }).toEqual({
          status: 1,
          stderr: `verify-app/${featureMapIndex}: end the written list with the line ${featureListEnd}\n`,
        });
      },
    );
  },
);

import { readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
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
const recordedCommit = /Last confirmed against commit `[0-9a-f]{7,40}`/;

function headingsOf(text: string): string[] {
  return parseMarkdown(text)
    .sections.filter(({ level }) => level === 2)
    .map(({ heading }) => heading);
}

type SkillFiles = { where: (path: string) => string; text: (path: string) => string };

function featureProblems({ where, text }: SkillFiles, path: string): string[] {
  const { sections } = parseMarkdown(text(path));
  const parts = sections.filter(({ level }) => level === 2);
  const headings = parts.map(({ heading }) => heading);
  const inOrder =
    headings.length === featureSections.length &&
    featureSections.every((section, index) => headings[index]?.startsWith(section));
  const driving = parts.find(({ heading }) => heading.startsWith(featureSections[2]));
  const first = driving?.prose.find((line) => line.trim() !== "")?.trim();
  return [
    ...(sections[0]?.level === 1
      ? []
      : [`${where(path)}: start the feature file with an H1 title.`]),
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
  const inFeatures = documents.filter(
    (path) => path.startsWith("features/") && path !== featureMapIndex,
  );
  const features = inFeatures.filter((path) => dirname(path) === "features");
  return [
    ...(sections.join("\n") === appSkillSections.join("\n")
      ? []
      : [
          `${files.where("SKILL.md")}: an app skill has the sections ${appSkillSections.join(", ")}, in that order, and no other. It has ${sections.join(", ") || "none"}.`,
        ]),
    ...evidenceProblems(files),
    ...features.flatMap((path) => featureProblems(files, path)),
    ...documents.flatMap((path) => documentProblems(files, path)),
    ...inFeatures
      .filter((path) => dirname(path) !== "features")
      .map(
        (path) =>
          `${files.where(path)}: put each feature file directly in features/, where the feature map's command and this rule read it.`,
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
  [featureMapIndex]: "# Map\n",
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
    "starts a feature file with no H1 title",
    { "features/load.md": appSkill["features/load.md"].replace("# Load\n", "") },
    "features/load.md: start the feature file with an H1 title",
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
  { tags: ["rule:verify-skill-one-kinds"] },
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

test("the app-skill rule passes an app skill with its six sections and its features, and every app skill of the repository has that shape", async () => {
  await inTemporaryTree(appSkill, (root) => {
    expect(appSkillProblems(root)).toEqual([]);
  });
  expect(appSkillNames.length).toBeGreaterThan(0);
  expect(appSkillNames.flatMap((name) => appSkillProblems(join(skillsDirectory, name)))).toEqual(
    [],
  );
});

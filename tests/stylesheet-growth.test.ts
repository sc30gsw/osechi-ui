import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository.ts";
import {
  allowedGrowth,
  driftAsMainMoves,
  growthProblem,
  growthReport,
} from "#/scripts/stylesheet-growth.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const before = { core: 43_244, dates: 2_563 };
const grownBy = (bytes: number) => ({ ...before, core: 43_244 + bytes });
const cssWideKeywords = 6_852;

test(
  "a pull request may add the size of one large component to the stylesheets, whatever they weigh already, and no more",
  { tags: ["rule:stylesheet-growth"] },
  () => {
    const adding = (bytes: number) =>
      growthProblem({ before, after: grownBy(bytes), messages: "feat(core): add a part" });

    expect(adding(-300)).toBeUndefined();
    expect(adding(allowedGrowth)).toBeUndefined();
    expect(adding(allowedGrowth + 1)).toContain(`adds ${allowedGrowth + 1} bytes`);
    expect(adding(cssWideKeywords)).toContain(`"Stylesheet-Growth: ${cssWideKeywords} bytes, `);
  },
);

test(
  "the growth counts the stylesheet of every package, a new one included, and what one loses pays for what another gains",
  { tags: ["rule:stylesheet-growth"] },
  () => {
    const after = { core: 42_244, dates: 2_563, charts: 3_100 };

    expect(growthProblem({ before, after, messages: "" })).toContain("adds 2100 bytes");
    expect(
      growthProblem({ before, after: { ...after, core: 42_000 }, messages: "" }),
    ).toBeUndefined();
    expect(growthReport({ before, after })).toBe(
      "stylesheets, gzip: 45807 to 47907 bytes (+2100)\n  charts 0 to 3100 (+3100)\n  core 43244 to 42244 (-1000)",
    );
  },
);

test(
  "lines of commit messages that give a size and a reason allow their sum, with room for main to move, and nothing else in a message does",
  { tags: ["rule:stylesheet-growth"] },
  () => {
    const saying = (line: string) =>
      growthProblem({
        before,
        after: grownBy(cssWideKeywords),
        messages: `feat(core): take CSS keywords\n\n${line}\n`,
      });

    expect(saying("Stylesheet-Growth: 6852 bytes, a class for each keyword")).toBeUndefined();
    expect(
      saying(`Stylesheet-Growth: ${cssWideKeywords - driftAsMainMoves} bytes, a class each`),
    ).toBeUndefined();
    expect(
      saying(`Stylesheet-Growth: ${cssWideKeywords - driftAsMainMoves - 1} bytes, a class each`),
    ).toContain("declare 6651");
    expect(
      saying("Stylesheet-Growth: 3000 bytes, a\n\nStylesheet-Growth: 3852 bytes, b"),
    ).toBeUndefined();
    expect(saying("Stylesheet-Growth: 6852 bytes")).toBeDefined();
    expect(saying("The stylesheet grows by 6852 bytes, a class for each keyword")).toBeDefined();
  },
);

const buildCopyingTheSources = `#!/bin/sh
for package in packages/*; do
  if [ ! -e "$package/package.json" ]; then continue; fi
  if [ -e "$package/killed" ]; then kill -9 $$; fi
  if [ -e "$package/broken" ]; then exit 1; fi
  mkdir -p "$package/dist" && cp "$package/styles.css" "$package/dist/styles.css"
done
`;
const rules = (bytes: number) =>
  randomBytes(bytes / 2)
    .toString("base64url")
    .slice(0, bytes);

test(
  "the command compares the last commit with the one it branched from, in any folder, follows a package that moves and leaves its old build behind, passes a change that repairs a build, and never passes for a build that was cut off",
  { tags: ["rule:stylesheet-growth"] },
  async () => {
    const core = rules(4_000);
    await inTemporaryTree(
      {
        ".gitignore": "dist\n",
        "node_modules/.bin/vp": buildCopyingTheSources,
        "packages/core/package.json": '{ "scripts": { "build": "build" } }',
        "packages/core/styles.css": core,
      },
      (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
        const commit = (message = "feat(core): change the styles") => {
          git("add", "--all");
          git("commit", "--quiet", `--message=${message}`);
          return git("rev-parse", "HEAD");
        };
        const write = (path: string, text: string) => writeFileSync(join(root, path), text);
        const checked = (base: string, folder = "") => {
          const { status, stdout, stderr } = spawnSync(
            process.execPath,
            [join(repositoryRoot, "scripts/check-stylesheet-growth.ts"), base],
            { cwd: join(root, folder), encoding: "utf8" },
          );
          return { status, said: `${stdout}${stderr}` };
        };
        chmodSync(join(root, "node_modules/.bin/vp"), 0o755);
        git("init", "--quiet", "--initial-branch=main");
        const start = commit();

        write("packages/core/styles.css", core + rules(6_000));
        expect(checked(start)).toMatchObject({
          status: 1,
          said: expect.stringContaining("Commit"),
        });
        const grown = commit();
        expect(checked(start).said).toContain("One pull request may add 2000");
        expect(checked(start, "packages/core").status).toBe(1);

        mkdirSync(join(root, "packages/base"));
        git("mv", "packages/core/package.json", "packages/core/styles.css", "packages/base");
        commit();
        expect(checked(grown)).toMatchObject({ status: 0, said: expect.stringContaining("(0)") });

        write("packages/base/broken", "");
        const broken = commit();
        expect(checked(grown)).toMatchObject({
          status: 1,
          said: expect.stringContaining("did not build"),
        });
        git("rm", "--quiet", "packages/base/broken");
        commit("fix(core): build again");
        expect(checked(broken)).toMatchObject({
          status: 0,
          said: expect.stringContaining("does not build"),
        });

        write("packages/base/killed", "");
        const killed = commit();
        git("rm", "--quiet", "packages/base/killed");
        write("packages/base/styles.css", rules(9_000));
        commit();
        expect(checked(killed)).toMatchObject({
          status: 1,
          said: expect.stringContaining("ended early: killed"),
        });

        const repaired = git("rev-parse", "HEAD");
        write("notes.md", "words");
        commit("docs: add a note");
        expect(checked(repaired).said).toContain("the change reaches none");
      },
    );
  },
);

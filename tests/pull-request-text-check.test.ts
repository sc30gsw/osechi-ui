import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  claudeCode,
  sectionOrder,
  sessionTrailer,
  caseLine,
  footer,
  lineLimit,
  videoLine,
} from "#/scripts/pull-request-text.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import {
  bodyWith,
  fixCheck,
  inVerification,
  minimal,
  session,
  title,
  withoutSession,
} from "#/tests/pull-request-text-cases.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const textCheck = join(repositoryRoot, "scripts/check-pull-request-text.ts");
const fakeTerm = "zorblax";
const sessionLine = `${sessionTrailer}${session}`;

function messageWithSession(subject: string): string {
  return `--message=${subject}\n\n${sessionLine}`;
}

const asTheAgent = ["-c", "user.name=Claude", "-c", `user.email=${claudeCode.committerEmail}`];

type Run = { status: number | null; stdout: string; stderr: string };

type PullRequestFile = { title: string; body: string; base?: string; ignoreFooter?: boolean };

function checkFile(
  root: string,
  { title: titleLine, body, base = "main", ignoreFooter = false }: PullRequestFile,
  environment: NodeJS.ProcessEnv,
  file = join(root, ".git", "pull-request.md"),
): Run {
  writeFileSync(file, `${titleLine}\n\n${body}`);
  const options = ignoreFooter ? ["--ignore-footer"] : [];
  return spawnSync(process.execPath, [textCheck, "--file", file, "--base", base, ...options], {
    cwd: root,
    encoding: "utf8",
    env: environment,
  });
}

type ScratchPullRequest = {
  root: string;
  git: (...args: string[]) => string;
  base: string;
  head: string;
  commit: (file: string) => string;
  check: (pullRequest: PullRequestFile, head?: string, environment?: NodeJS.ProcessEnv) => Run;
};

const withTerms: NodeJS.ProcessEnv = { ...process.env, OSECHI_PRIVATE_TERMS: fakeTerm };

async function inScratchPullRequest(use: (repository: ScratchPullRequest) => void): Promise<void> {
  await inTemporaryTree({ "src/a.ts": "a\n" }, (root) => {
    const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
    const commit = (file: string) => {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), `${file} ${git("rev-list", "--all", "--count")}\n`);
      git("add", "--all");
      git("commit", "--quiet", messageWithSession(`change ${file}`));
      return git("rev-parse", "HEAD");
    };
    git("init", "--quiet", "--initial-branch=main");
    git("add", ".");
    git("commit", "--quiet", "--message=base");
    const base = git("rev-parse", "HEAD");
    git("update-ref", "refs/remotes/origin/main", "main");
    git("switch", "--quiet", "--create", "topic");
    const head = commit("src/a.ts");
    const check = (pullRequest: PullRequestFile, to = head, environment = withTerms) => {
      const outside = mkdtempSync(join(tmpdir(), "pull-request-head-"));
      const atTheHead = join(outside, "head");
      git("worktree", "add", "--quiet", "--detach", atTheHead, to);
      try {
        return checkFile(atTheHead, pullRequest, environment, join(outside, "pull-request.md"));
      } finally {
        git("worktree", "remove", "--force", atTheHead);
        rmSync(outside, { recursive: true, force: true });
      }
    };
    use({ root, git, base, head, commit, check });
  });
}

describe("the text check", () => {
  test("fails on a private term in the title or the body without printing it", async () => {
    await inScratchPullRequest(({ head, check }) => {
      const body = bodyWith(sectionOrder, undefined, head.slice(0, 7));
      const clean = check({ title, body });
      const named = check({ title, body: body.replace("Text.", `Like ${fakeTerm}.`) });
      const badTitle = check({ title: `ci: like ${fakeTerm}`, body });

      expect([clean.status, clean.stderr]).toEqual([0, ""]);
      for (const failed of [named, badTitle]) {
        expect(failed.status).toBe(1);
        expect(failed.stderr).toContain("names a private term");
        expect(failed.stderr).not.toContain(fakeTerm);
      }
    });
  });

  test("reads the pull request's own commits from git: a commit after the reviewed one fails, and a chart is asked for when a model changes", async () => {
    await inScratchPullRequest(({ base, head, commit, check }) => {
      const body = bodyWith(minimal, undefined, head);

      expect(check({ title, body }).status).toBe(0);
      const afterReview = check({ title, body }, commit("docs/notes.md"));
      expect(afterReview.status).toBe(1);
      expect(afterReview.stderr).toContain("own commits after it change docs/notes.md");
      const notInThePullRequest = check({ title, body: bodyWith(minimal, undefined, base) }, head);
      expect(notInThePullRequest.stderr).toContain("which is not a commit of this pull request");
      const model = commit("Tabs.tla");
      const uncharted = check({ title, body: bodyWith(minimal, undefined, model) }, model);
      expect(uncharted.stderr).toContain(
        "changes Tabs.tla, but ## Verification has no mermaid chart",
      );
    });
  });

  test(
    "reads at the head the paths each app skill's feature map lists: a change under them asks a video line of that skill, which passes at the head and goes stale with a later change under them",
    { tags: ["rule:pull-request-text-one-minute"] },
    async () => {
      await inScratchPullRequest(({ root, git, commit, check }) => {
        const skill = join(root, ".agents/skills/verify-page");
        mkdirSync(join(skill, "features"), { recursive: true });
        writeFileSync(join(skill, "SKILL.md"), "# Verify the page\n");
        writeFileSync(
          join(skill, "features/README.md"),
          "# Map\n\n## A change to any of these reaches this map\n\n- `src`\n\n## Features\n",
        );
        git("add", "--all");
        git("commit", "--quiet", messageWithSession("add an app skill"));
        const recorded = git("rev-parse", "HEAD");
        const body = bodyWith(minimal, undefined, recorded);
        const video = `${videoLine}verify-page ${recorded.slice(0, 7)} https://example.com/page.mp4`;

        expect(check({ title, body }, recorded).stderr).toContain(
          "verify-page owes a video line, because the pull request changes src/a.ts,",
        );
        const covered = inVerification(
          body,
          `${video}\n<!-- evidence-video -->\n${caseLine}open the page, press Save → the page shows Saved`,
        );
        expect(check({ title, body: inVerification(body, video) }, recorded).stderr).toContain(
          `verify-page owes a video, but ## Verification has no line that starts "${caseLine}"`,
        );
        expect(
          check(
            {
              title,
              body: inVerification(body, `${video}\n${caseLine}press Save, nothing is said`),
            },
            recorded,
          ).stderr,
        ).toContain('is not "- Case: <what a user does, step by step> → <what then happens>"');
        expect(check({ title, body: covered }, recorded).stderr).toBe("");
        expect(check({ title, body: covered }, commit("src/b.ts")).stderr).toContain(
          `The video line of verify-page names ${recorded.slice(0, 7)}, but the pull request's own commits after it change src/b.ts,`,
        );
      });
    },
  );

  test("counts nothing that a merge from the base branch brings in after the review, read from the base branch's tip", async () => {
    await inScratchPullRequest(({ git, head, commit, check }) => {
      git("switch", "--quiet", "main");
      commit("src/main.ts");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      git("merge", "--quiet", "--no-ff", messageWithSession("merge main"), "main");
      const merged = git("rev-parse", "HEAD");

      expect(check({ title, body: bodyWith(minimal, undefined, head) }, merged).stderr).toBe("");
    });
  });

  test("counts what a merge after the review resolves on its own, and refuses any later edit", async () => {
    await inScratchPullRequest(({ root, git, head, commit, check }) => {
      git("switch", "--quiet", "main");
      commit("src/main.ts");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      git("merge", "--quiet", "--no-ff", "--no-commit", "main");
      writeFileSync(join(root, "src/a.ts"), "unreviewed\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("merge main"));
      const evil = git("rev-parse", "HEAD");
      const skill = join(root, ".agents/skills/verify-tabs/SKILL.md");
      const body = bodyWith(minimal, undefined, head);

      expect(check({ title, body }, evil).stderr).toContain("own commits after it change src/a.ts");
      git("reset", "--quiet", "--hard", head);
      mkdirSync(dirname(skill), { recursive: true });
      writeFileSync(skill, "Last confirmed against commit `1111111`.\nRun it.\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("add skill"));
      const reviewedWithSkill = git("rev-parse", "HEAD");
      writeFileSync(skill, "Last confirmed against commit `2222222`.\nRun it.\n");
      git("commit", "--quiet", "--all", messageWithSession("confirm"));
      const confirmed = git("rev-parse", "HEAD");
      const withSkill = bodyWith(minimal, undefined, reviewedWithSkill);
      expect(check({ title, body: withSkill }, confirmed).stderr).toContain(
        "change .agents/skills/verify-tabs/SKILL.md",
      );
      writeFileSync(skill, "Last confirmed against commit `2222222`.\nRun it twice.\n");
      git("commit", "--quiet", "--all", messageWithSession("edit"));
      expect(check({ title, body: withSkill }, git("rev-parse", "HEAD")).stderr).toContain(
        "own commits after it change .agents/skills/verify-tabs/SKILL.md",
      );
    });
  });

  test("counts a conflict that a merge after the review resolves with one side whole, and a skill's line edited after the review whatever it starts with", async () => {
    await inScratchPullRequest(({ root, git, head, check }) => {
      git("switch", "--quiet", "main");
      writeFileSync(join(root, "src/a.ts"), "from main\n");
      git("commit", "--quiet", "--all", "--message=main changes a");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      const conflicted = 1;
      gitInScratchRepository(root, ["merge", "--no-ff", "--no-edit", "main"], conflicted);
      expect(git("diff", "--name-only", "--diff-filter=U")).toBe("src/a.ts");
      git("checkout", "--ours", "src/a.ts");
      git("add", "--all");
      git("commit", "--quiet", "--no-edit");
      const body = bodyWith(minimal, undefined, head);

      expect(check({ title, body }, git("rev-parse", "HEAD")).stderr).toContain(
        "own commits after it change src/a.ts",
      );

      git("reset", "--quiet", "--hard", head);
      git("update-ref", "refs/remotes/origin/main", "main~1");
      const skill = join(root, ".agents/skills/verify-tabs/SKILL.md");
      mkdirSync(dirname(skill), { recursive: true });
      writeFileSync(skill, "---\nname: verify-tabs\n---\n--flag one\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("add skill"));
      const reviewedWithSkill = git("rev-parse", "HEAD");
      writeFileSync(skill, "---\nname: verify-tabs\n---\n--flag two\n");
      git("commit", "--quiet", "--all", messageWithSession("edit a line that starts with --"));
      expect(
        check(
          { title, body: bodyWith(minimal, undefined, reviewedWithSkill) },
          git("rev-parse", "HEAD"),
        ).stderr,
      ).toContain("own commits after it change .agents/skills/verify-tabs/SKILL.md");
    });
  });

  test("counts what an octopus merge after the review resolves on its own", async () => {
    await inScratchPullRequest(({ root, git, head, commit, check }) => {
      const body = bodyWith(minimal, undefined, head);
      for (const branch of ["one", "two"]) {
        git("switch", "--quiet", "--create", branch, head);
        commit(`src/${branch}.ts`);
      }
      git("switch", "--quiet", "topic");
      git("merge", "--quiet", "--no-ff", "--no-commit", "one", "two");
      writeFileSync(join(root, "src/a.ts"), "unreviewed in the octopus\n");
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("octopus"));
      expect(check({ title, body }, git("rev-parse", "HEAD")).stderr).toContain(
        "own commits after it change src/a.ts",
      );
    });
  });

  test("reads a signed commit the same when the user's git shows signatures: its change after the review counts, and the fix check reads its subject", async () => {
    await inScratchPullRequest(({ root, git, base, head, check }) => {
      writeFileSync(join(root, "src/a.ts"), "changed in a signed commit\n");
      git("add", "--all");
      const commitObject = [
        `tree ${git("write-tree")}`,
        `parent ${head}`,
        "author Test <test@example.com> 1700000000 +0000",
        "committer Test <test@example.com> 1700000000 +0000",
        "gpgsig -----BEGIN SSH SIGNATURE-----",
        " U1NIU0lH",
        " -----END SSH SIGNATURE-----",
        "",
        "fix: a signed change",
        "",
      ].join("\n");
      const objectFile = join(root, ".git", "signed-commit.txt");
      writeFileSync(objectFile, commitObject);
      const signed = git("hash-object", "-t", "commit", "-w", objectFile);
      git("update-ref", "refs/heads/topic", signed);
      git("reset", "--quiet", "--hard");
      git("config", "log.showSignature", "true");
      expect(check({ title, body: bodyWith(minimal, undefined, head) }, signed).stderr).toContain(
        "own commits after it change src/a.ts",
      );
      const fixes = spawnSync(process.execPath, [fixCheck, base, signed], {
        cwd: root,
        encoding: "utf8",
      });
      expect([fixes.status, fixes.stderr]).toEqual([
        1,
        expect.stringContaining('"fix: a signed change" is a fix that changes no file'),
      ]);
    });
  });

  test("refuses the agent's merge made with --no-edit, and its session line above the last paragraph of a message or directly under prose", async () => {
    await inScratchPullRequest(({ git, head, commit, check }) => {
      git("switch", "--quiet", "main");
      commit("src/main.ts");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "topic");
      git(...asTheAgent, "merge", "--quiet", "--no-ff", "--no-edit", "main");
      const merged = git("rev-parse", "HEAD");
      const body = bodyWith(minimal, undefined, head);
      const run = check({ title, body }, merged);

      expect([run.status, run.stderr]).toEqual([
        1,
        `${withoutSession(merged, "Merge branch 'main' into topic")}\n`,
      ]);
      git(
        ...asTheAgent,
        "commit",
        "--quiet",
        "--allow-empty",
        `--message=docs: a note\n\n${sessionLine}\n\nA paragraph after it.`,
      );
      const note = git("rev-parse", "HEAD");
      expect(check({ title, body }, note).stderr).toContain(withoutSession(note, "docs: a note"));
      git(
        ...asTheAgent,
        "commit",
        "--quiet",
        "--allow-empty",
        `--message=docs: under prose\n\nA paragraph.\n${sessionLine}`,
      );
      const underProse = git("rev-parse", "HEAD");
      expect(check({ title, body }, underProse).stderr).toContain(
        withoutSession(underProse, "docs: under prose"),
      );
    });
  });

  test(
    "reads the session trailer's key in any case, as git does, and refuses a commit whose last paragraph has only other trailers",
    { tags: ["rule:commit-pull-request-adds"] },
    async () => {
      await inScratchPullRequest(({ git, head, check }) => {
        const body = bodyWith(minimal, undefined, head);
        const commitAsTheAgent = (message: string) => {
          git(...asTheAgent, "commit", "--quiet", "--allow-empty", `--message=${message}`);
          return git("rev-parse", "HEAD");
        };

        const lowerCase = commitAsTheAgent(`docs: lower case\n\nclaude-session: ${session}`);
        const passed = check({ title, body }, lowerCase);
        expect([passed.status, passed.stderr]).toEqual([0, ""]);
        const coAuthorOnly = commitAsTheAgent(
          "docs: co-author only\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>",
        );
        expect(check({ title, body }, coAuthorOnly).stderr).toBe(
          `${withoutSession(coAuthorOnly, "docs: co-author only")}\n`,
        );
      });
    },
  );

  test(
    "reads from git which tool committed, and asks for that tool's footer, Cursor's from the ending of #27",
    { tags: ["rule:pull-request-body-ends"] },
    async () => {
      await inScratchPullRequest(({ git, check }) => {
        git(
          "-c",
          "user.name=Cursor Agent",
          "-c",
          "user.email=cursoragent@cursor.com",
          "commit",
          "--quiet",
          "--allow-empty",
          "--message=docs: a note by Cursor",
        );
        const byCursor = git("rev-parse", "HEAD");
        const cursorEnding = readFileSync(
          join(repositoryRoot, "tests/fixtures/pull-request-footers/cursor-27.txt"),
          "utf8",
        );
        const withCursorFooter = check(
          { title, body: bodyWith(minimal, cursorEnding, byCursor) },
          byCursor,
        );
        const withClaudeCodeFooterOnly = check(
          { title, body: bodyWith(minimal, undefined, byCursor) },
          byCursor,
        );

        expect([withCursorFooter.status, withCursorFooter.stderr]).toEqual([0, ""]);
        expect(withClaudeCodeFooterOnly.stderr).toContain(
          "The body does not end with the footer of Cursor, whose commits",
        );
      });
    },
  );

  test(
    "with --ignore-footer leaves out the footer problem alone, and reads a body whose lines end in carriage returns as GitHub sends it",
    { tags: ["rule:pull-request-text-one-minute"] },
    async () => {
      await inScratchPullRequest(({ git, check }) => {
        git(
          "-c",
          "user.name=Cursor Agent",
          "-c",
          "user.email=cursoragent@cursor.com",
          "commit",
          "--quiet",
          "--allow-empty",
          "--message=docs: a note by Cursor",
        );
        const byCursor = git("rev-parse", "HEAD");
        const noFooter = bodyWith(minimal, "", byCursor);
        const refused = check({ title, body: noFooter }, byCursor);
        const left = check({ title, body: noFooter, ignoreFooter: true }, byCursor);
        const missingScope = check(
          { title, body: noFooter.replace("## Scope", "## Tradeoffs"), ignoreFooter: true },
          byCursor,
        );
        const carriageReturns = check(
          { title, body: noFooter.replaceAll("\n", "\r\n"), ignoreFooter: true },
          byCursor,
        );

        expect(refused.stderr).toContain("The body does not end with the footer of Cursor");
        expect([left.status, left.stderr]).toEqual([0, ""]);
        expect(missingScope.stderr).toContain('The body has no "## Scope" section.');
        expect([carriageReturns.status, carriageReturns.stderr]).toEqual([0, ""]);
      });
    },
  );

  test(
    "with --ignore-footer reads the body as the cloud environment leaves it, with its rewritten tail left out of the line count",
    { tags: ["rule:pull-request-text-one-minute"] },
    async () => {
      await inScratchPullRequest(({ head, check }) => {
        const local = bodyWith(minimal, undefined, head);
        const padded = (lines: number) => {
          const missing = lines - local.trimEnd().split("\n").length;
          return local.replace(
            "## Scope\n\nText.\n",
            `## Scope\n\nText.\n${"More.\n".repeat(missing)}`,
          );
        };
        const rewritten = (body: string) =>
          `${body.slice(0, body.indexOf(footer))}${session}\n\n---\n_Generated by [Claude Code](https://claude.ai/code)_\n`;
        const atTheLimit = padded(lineLimit - 1);
        const overTheLimit = padded(lineLimit + 2);

        expect(check({ title, body: atTheLimit }).status).toBe(0);
        const cloud = check({ title, body: rewritten(atTheLimit), ignoreFooter: true });
        expect([cloud.status, cloud.stderr]).toEqual([0, ""]);
        expect(
          check({ title, body: rewritten(overTheLimit), ignoreFooter: true }).stderr,
        ).toContain("lines, not counting");
      });
    },
  );

  test("passes a commit without the trailer that another identity made, a person's or GitHub's", async () => {
    await inScratchPullRequest(({ git, head, check }) => {
      git(
        "-c",
        "user.name=Owner",
        "-c",
        "user.email=owner@example.com",
        "commit",
        "--quiet",
        "--allow-empty",
        "--message=docs: a note by hand",
      );
      const byHand = git("rev-parse", "HEAD");
      const run = check({ title, body: bodyWith(minimal, undefined, head) }, byHand);

      expect([run.status, run.stderr]).toEqual([0, ""]);
    });
  });

  test.each([
    ["#49", "8042d91b", [0, ""]],
    ["#51", "b96fe903", [0, ""]],
  ])(
    "finds no commit without the trailer in %s, whose branch GitHub's Update branch button merged main into",
    { tags: ["rule:pull-request-text-one-minute"] },
    async (_, merge, expected) => {
      const inRepository = (...args: string[]) =>
        gitInScratchRepository(repositoryRoot, args).trim();
      const objects = join(
        inRepository("rev-parse", "--path-format=absolute", "--git-common-dir"),
        "objects",
      );
      const [base = "", head = ""] = inRepository("rev-parse", `${merge}^1`, `${merge}^2`).split(
        "\n",
      );
      await inTemporaryTree({}, (root) => {
        gitInScratchRepository(root, ["init", "--quiet", "--initial-branch=topic"]);
        writeFileSync(join(root, ".git", "objects", "info", "alternates"), `${objects}\n`);
        gitInScratchRepository(root, ["update-ref", "refs/remotes/origin/main", base]);
        gitInScratchRepository(root, ["update-ref", "refs/heads/topic", head]);
        const run = checkFile(root, { title, body: bodyWith(minimal, undefined, head) }, withTerms);

        expect([run.status, run.stderr]).toEqual(expected);
      });
    },
  );

  test("reads the base only from its remote-tracking branch, says so when it is missing, and still checks the text", async () => {
    await inScratchPullRequest(({ git, head, check }) => {
      git("tag", "release", "main");
      const run = check({
        title: "no type",
        body: bodyWith(minimal, undefined, head),
        base: "release",
      });

      expect(run.stderr).toContain(
        'The base branch "release" has no refs/remotes/origin/release in this clone',
      );
      expect(run.stderr).toContain("is not a Conventional Commit");
    });
  });

  test("counts a reviewed file renamed after the review into a verification skill", async () => {
    await inScratchPullRequest(({ root, git, head, check }) => {
      const skill = ".agents/skills/verify-tabs/SKILL.md";
      mkdirSync(dirname(join(root, skill)), { recursive: true });
      renameSync(join(root, "src/a.ts"), join(root, skill));
      git("add", "--all");
      git("commit", "--quiet", messageWithSession("move"));
      const moved = git("rev-parse", "HEAD");

      expect(check({ title, body: bodyWith(minimal, undefined, head) }, moved).stderr).toMatch(
        /own commits after it change \.agents\/skills\/verify-tabs\/SKILL\.md, src\/a\.ts\. Run comment-sicko again/,
      );
    });
  });

  test("checks a file with the title on line 1, a blank line 2 and the body from line 3 against HEAD, as it would the opened pull request, and passes without OSECHI_PRIVATE_TERMS but says the private terms were not checked", async () => {
    await inScratchPullRequest(({ root, head }) => {
      const file = join(root, ".git", "pull-request.md");
      const run = (text: string, args = ["--file", file, "--base", "main"], env = withTerms) => {
        writeFileSync(file, text);
        return spawnSync(process.execPath, [textCheck, ...args], {
          cwd: root,
          encoding: "utf8",
          env,
        });
      };
      const text = `${title}\n\n${bodyWith(minimal, undefined, head)}`;
      const withoutTerms: NodeJS.ProcessEnv = { ...process.env };
      delete withoutTerms.OSECHI_PRIVATE_TERMS;

      expect([run(text).status, run(text).stderr]).toEqual([0, ""]);
      expect(run(text.replace(head, "main")).stderr).toContain('gives "main."');
      const noBlank = run(text.replace("\n\n", "\nX\n"));
      expect([noBlank.status, noBlank.stderr]).toEqual([1, expect.stringContaining("line 2")]);
      const local = run(text, undefined, withoutTerms);
      expect([local.status, local.stdout]).toEqual([
        0,
        expect.stringContaining("were not checked"),
      ]);
      expect(run(text, ["--file", file]).status).toBe(2);
      expect(run(text, ["--base", "main"]).status).toBe(2);
    });
  });

  test(
    "refuses a mermaid chart that GitHub cannot render, naming the line the parser stops on, and passes the same regions inside their state",
    { tags: ["rule:pull-request-text-one-minute"] },
    async () => {
      const chartNamed = (name: string) =>
        `\`\`\`mermaid\n${readFileSync(join(repositoryRoot, "tests/fixtures/region-charts", `${name}.mmd`), "utf8").trimEnd()}\n\`\`\``;
      await inScratchPullRequest(({ head, check }) => {
        const body = (chart: string) => inVerification(bodyWith(minimal, undefined, head), chart);

        const outside = check({ title, body: body(chartNamed("regions-outside-a-state")) });
        const inside = check({ title, body: body(chartNamed("regions-inside-a-state")) });
        const notADiagram = check({ title, body: body("```mermaid\nnot a diagram\n```") });
        const brokenFlowchart = check({
          title,
          body: body("```mermaid\nflowchart LR\n  A --> B -->\n```"),
        });

        expect(outside.status).toBe(1);
        expect(outside.stderr).toContain("mermaid chart number 1 of the body does not parse");
        expect(outside.stderr).toContain("Error at line 11, column 3");
        expect([inside.status, inside.stderr]).toEqual([0, ""]);
        expect(notADiagram.status).toBe(1);
        expect(notADiagram.stderr).toContain("does not parse");
        expect(outside.stderr).toContain("pstack statechart");
        expect(brokenFlowchart.status).toBe(1);
        expect(brokenFlowchart.stderr).toContain("does not parse");
        expect(brokenFlowchart.stderr).not.toContain("pstack statechart");
      });
    },
  );

  test("refuses a pull_request event file, which only the removed CI job gave it, with the usage line", async () => {
    await inScratchPullRequest(({ root, head }) => {
      const eventFile = join(root, ".git", "event.json");
      writeFileSync(
        eventFile,
        JSON.stringify({
          pull_request: {
            title,
            body: bodyWith(minimal, undefined, head),
            base: { ref: "main" },
            head: { sha: head },
          },
        }),
      );
      const fromAnEvent = spawnSync(process.execPath, [textCheck, eventFile], {
        cwd: root,
        encoding: "utf8",
        env: withTerms,
      });

      expect([fromAnEvent.status, fromAnEvent.stderr]).toEqual([
        2,
        expect.stringContaining("usage: check-pull-request-text.ts --file"),
      ]);
    });
  });
});

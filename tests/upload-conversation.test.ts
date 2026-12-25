import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  jsonLineWithoutPrivateText,
  privateTextIn,
  withoutPrivateText,
} from "#/scripts/private-text.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const uploader = join(repositoryRoot, "scripts/upload-conversation.ts");
const hookFile = join(repositoryRoot, ".vite-hooks/pre-push");
const session = "0f0e0d0c-session";
const sha = "7c4066bf3d0e5a1c4a0f4d2a7e3b0c5d6e7f8a9b";
const unset = "0".repeat(40);
const onSource = "https://source.tanstack.com/@sc30gsw/osechi-ui.git";
const onGitHub = "https://github.com/sc30gsw/osechi-ui";
const address = "someone.private@example.co.jp";
const inAnAddress = address.replace("@", "%40");
const secret = 'one "quoted"\nand two';
const once = JSON.stringify(secret).slice(1, -1);
const twice = JSON.stringify(once).slice(1, -1);
const privateText = `${address} ${secret} ${once} ${twice} corp.example`;
const uploaded = `uploaded: ${onSource}: 218 messages, 11 secrets removed.`;

function standInAnswers(root: string): string[] {
  return [
    `[ "$1 $2" = "pr list" ] && exec cat ${join(root, "open")}`,
    `[ "$1 $2" = "transcripts list" ] && exec cat ${join(root, "attached")}`,
  ];
}

function withStandInSrc(
  logged: string,
  use: (upload: typeof run, received: () => unknown[], root: string) => void,
) {
  return inTemporaryTree(
    {
      "bin/.keep": "",
      [`claude/projects/-home/${session}.jsonl`]: `${JSON.stringify({ text: `line\n${privateText}`, [address]: 1 })}\n`,
      [`claude/projects/-home/${session}/subagents/agent-a.jsonl`]: `${JSON.stringify({ text: privateText })}\n`,
      [`claude/projects/-home/${session}/tool-results/b.txt`]: `by ${privateText} ${inAnAddress}, vite@7.1.0\n`,
      "work/.keep": "",
      gitconfig: "",
      open: "[]",
      attached: "",
      "gitconfig-off": "[osechi]\n\tuploadConversation = false\n",
    },
    (root) => {
      const calls = join(root, "calls");
      writeFileSync(
        join(root, "bin/src"),
        [
          "#!/bin/sh",
          ...standInAnswers(root),
          `cat > ${calls}.one`,
          `cat ${calls}.one >> ${calls}`,
          `sent=$(sed 's/.*"transcript_path":"//;s/".*//' ${calls}.one)`,
          `cat "$sent" "$(dirname "$sent")/${session}/subagents/agent-a.jsonl" "$(dirname "$sent")/${session}/tool-results/b.txt" > ${join(root, "sent")}`,
          `echo >> ${calls}`,
          `echo '2026-12-25T00:00:00.000Z claude-code: ${logged}' >> "$XDG_CONFIG_HOME/src/upload.log"`,
          "",
        ].join("\n"),
        { mode: 0o755 },
      );
      gitInScratchRepository(join(root, "work"), ["init", "--quiet"]);
      const env = {
        ...process.env,
        PATH: `${join(root, "bin")}:${process.env.PATH}`,
        CLAUDE_CONFIG_DIR: join(root, "claude"),
        CLAUDE_CODE_REMOTE: "true",
        CLAUDE_CODE_SESSION_ID: session,
        GIT_DIR: join(root, "work/.git"),
        GIT_CONFIG_GLOBAL: join(root, "gitconfig"),
      };
      use(
        (options) => run({ ...options, cwd: join(root, "work"), env: { ...env, ...options.env } }),
        () =>
          existsSync(calls)
            ? readFileSync(calls, "utf8")
                .split("\n")
                .filter(Boolean)
                .map((line) => JSON.parse(line))
            : [],
        root,
      );
    },
  );
}

function run({
  url = onSource,
  refs = ["refs/heads/claude/work"],
  from = "HEAD",
  localSha = sha,
  args = [url],
  env,
  cwd,
}: {
  url?: string;
  refs?: string[];
  from?: string;
  localSha?: string;
  args?: string[];
  env?: NodeJS.ProcessEnv;
  cwd?: string;
}) {
  const input = refs.map((ref) => `${from} ${localSha} ${ref} ${unset}\n`).join("");
  const { status, stderr } = spawnSync(process.execPath, [uploader, ...args], {
    cwd,
    env,
    input,
    encoding: "utf8",
  });
  return { status, stderr };
}

test(
  "a push of a branch to Source or GitHub in a cloud session uploads the session's conversation for that branch and prints the upload. It does not see whether Source later writes an Intent, and what is said after the last push is not in it",
  { tags: ["rule:push-uploads-conversation"] },
  async () => {
    await withStandInSrc(uploaded, (upload, received) => {
      for (const url of [onSource, onGitHub]) {
        expect(upload({ url })).toEqual({
          status: 0,
          stderr: expect.stringMatching(/^Conversation of claude\/work: .*218 messages/),
        });
      }
      expect(received()).toEqual(
        [1, 2].map(() =>
          expect.objectContaining({
            session_id: session,
            transcript_path: expect.stringContaining(`${session}.jsonl`),
            tool_input: { command: `git push ${onSource} claude/work` },
          }),
        ),
      );
      expect(upload({ args: ["--branch", "claude/older"] }).stderr).toContain("claude/older");
      expect(received()).toHaveLength(3);
    });
  },
);

test(
  "a push whose conversation does not reach Source says so in capitals with the reason and goes ahead, and so does one with no src or no transcript",
  { tags: ["rule:push-uploads-conversation"] },
  async () => {
    await withStandInSrc("failed: fetch failed", (upload) => {
      expect(upload({})).toEqual({
        status: 0,
        stderr: expect.stringMatching(
          /^CONVERSATION NOT UPLOADED for claude\/work: .*fetch failed/,
        ),
      });
      expect(upload({ env: { PATH: "/usr/bin:/bin" } })).toEqual({
        status: 0,
        stderr: expect.stringMatching(/^CONVERSATION NOT UPLOADED .*src did not finish/),
      });
      expect(upload({ env: { CLAUDE_CODE_SESSION_ID: undefined } }).stderr).toMatch(
        /^CONVERSATION NOT UPLOADED .*CLAUDE_CODE_SESSION_ID/,
      );
      expect(upload({ env: { CLAUDE_CODE_SESSION_ID: "unknown" } })).toEqual({
        status: 0,
        stderr: expect.stringMatching(/^CONVERSATION NOT UPLOADED .*there is no transcript/),
      });
    });
  },
);

test(
  "a push sends a copy of the conversation, its subagents and its long tool outputs without email addresses and without the values of the environment's secrets, plain or escaped, and leaves the original as it is. It does not see a name, a secret the environment lacks, a value of under eight characters, one in base64 or percent-encoded, or one split over two texts",
  { tags: ["rule:push-uploads-conversation"] },
  async () => {
    await withStandInSrc(uploaded, (upload, _received, root) => {
      expect(
        upload({
          env: { SOME_API_KEY: secret, CLAUDE_CODE_USER_EMAIL: "first.last@corp.example" },
        }).stderr,
      ).toContain("218 messages");
      expect(readFileSync(join(root, "sent"), "utf8").split("\n")).toEqual([
        JSON.stringify({
          text: "line\n█████ █████ █████ █████ █████",
          "█████": 1,
        }),
        JSON.stringify({ text: "█████ █████ █████ █████ █████" }),
        "by █████ █████ █████ █████ █████ █████, vite@7.1.0",
        "",
      ]);
      expect(readFileSync(join(root, `claude/projects/-home/${session}.jsonl`), "utf8")).toContain(
        address,
      );
    });
  },
);

test(
  "a push uploads nothing outside a cloud session, to another repository, to main, or when it deletes a branch or uploads are turned off",
  { tags: ["rule:push-uploads-conversation"] },
  async () => {
    await withStandInSrc(uploaded, (upload, received, root) => {
      const quiet = { status: 0, stderr: "" };
      expect(upload({ env: { CLAUDE_CODE_REMOTE: "" } })).toEqual(quiet);
      expect(upload({ url: "https://github.com/sc30gsw/osechi-ui-docs" })).toEqual(quiet);
      expect(upload({ refs: ["refs/heads/main", "refs/tags/v1"] })).toEqual(quiet);
      expect(upload({ localSha: unset })).toEqual(quiet);
      expect(upload({ env: { SRC_TRANSCRIPTS: "0" } }).stderr).toContain("turned off");
      expect(upload({ env: { GIT_CONFIG_GLOBAL: join(root, "gitconfig-off") } }).stderr).toContain(
        "turned off",
      );
      gitInScratchRepository(join(root, "work"), [
        "config",
        "branch.claude/work.srcTranscripts",
        "false",
      ]);
      expect(upload({}).stderr).toContain("turned off");
      gitInScratchRepository(join(root, "work"), ["checkout", "--quiet", "-b", "claude/work"]);
      const refs = ["refs/heads/claude/other"];
      expect(upload({ refs }).stderr).toContain("turned off");
      gitInScratchRepository(join(root, "work"), ["checkout", "--quiet", "--orphan", "elsewhere"]);
      expect(upload({ refs, from: "refs/heads/claude/work" }).stderr).toContain("turned off");
      expect(received()).toEqual([]);
    });
  },
);

test(
  "a long run of letters without an address is read in linear time",
  {
    tags: ["rule:push-uploads-conversation"],
    timeout: 2000,
  },
  () => {
    const run = "a".repeat(2_000_000);
    expect(withoutPrivateText(run, privateTextIn({}))).toBe(run);
  },
);

test(
  "a push of a branch whose pull request is open uploads nothing more and names the command that does, and both say so when the pull request has no conversation. A push uploads when Source does not answer whether one is open",
  { tags: ["rule:push-uploads-conversation"] },
  async () => {
    await withStandInSrc(uploaded, (upload, received, root) => {
      writeFileSync(join(root, "open"), '[{"number":7}]');
      expect(upload({}).stderr).toMatch(
        /its pull request is open .*upload-conversation\.ts --branch claude\/work .*\nPULL REQUEST 7 HAS NO CONVERSATION/,
      );
      expect(received()).toEqual([]);
      const byHand = { args: ["--branch", "claude/work"] };
      expect(upload(byHand).stderr).toMatch(/218 messages.*\nPULL REQUEST 7 HAS NO CONVERSATION/);
      writeFileSync(join(root, "attached"), "an-id\tclaude-code\n");
      expect(upload(byHand).stderr).not.toContain("NO CONVERSATION");
      expect(received()).toHaveLength(2);
      rmSync(join(root, "open"));
      expect(upload(byHand).stderr).toMatch(/218 messages.*\nIt is not known whether/);
      expect(upload({}).stderr).toMatch(/^Conversation of claude\/work: .*218 messages/);
    });
  },
);

test(
  "a push sends the main conversation alone when Source finds the whole too large",
  { tags: ["rule:push-uploads-conversation"] },
  async () => {
    await withStandInSrc(uploaded, (upload, received, root) => {
      writeFileSync(
        join(root, "bin/src"),
        [
          "#!/bin/sh",
          ...standInAnswers(root),
          `cat > ${join(root, "one")}`,
          `cat ${join(root, "one")} >> ${join(root, "calls")}`,
          `echo >> ${join(root, "calls")}`,
          `sent=$(sed 's/.*"transcript_path":"//;s/".*//' ${join(root, "one")})`,
          `[ -d "$(dirname "$sent")/${session}" ] && said='failed: the transcript is too large (9 bytes compressed)' || said='${uploaded}'`,
          `echo "claude-code: $said" >> "$XDG_CONFIG_HOME/src/upload.log"`,
          "",
        ].join("\n"),
        { mode: 0o755 },
      );
      expect(upload({}).stderr).toMatch(/^Conversation of claude\/work: uploaded.*without them/);
      expect(received()).toHaveLength(2);
    });
  },
);

test(
  "the copy leaves out each private term of OSECHI_PRIVATE_TERMS in any case and of any length, each address and secret whole where they overlap, and a user:password login in an address",
  { tags: ["rule:push-uploads-conversation"] },
  () => {
    const privateText = privateTextIn({
      OSECHI_PRIVATE_TERMS: "Northwind Labs, abc\nContoso, foo b",
      db_password: "Zk9$tr0ng#pass@host.example!tail99",
      CLAUDE_CODE_USER_EMAIL: "jane@example.com",
      API_KEY: "bar-secret-1",
    });
    for (const [text, kept] of [
      ["at northwind labs, ABC and Contoso", "at █████, █████ and █████"],
      ["with Zk9$tr0ng#pass@host.example!tail99.", "with █████."],
      ["other.person@example.com and jane@example.com", "█████ and █████"],
      ["ask jo@contoso.com", "ask █████"],
      ["foo bar-secret-1", "█████"],
      ["postgres://user:hunter2hunter2@db/x", "postgres://█████@db/x"],
      ["https://jo@corp.example:hunter2x@db/x", "https://█████@db/x"],
    ]) {
      expect(withoutPrivateText(text, privateText)).toBe(kept);
      expect(jsonLineWithoutPrivateText(JSON.stringify({ text }), privateText)).toBe(
        JSON.stringify({ text: kept }),
      );
    }
  },
);

test(
  "a push names the way to take out Source's own hook, which sends the conversation as it is, while the settings hold it",
  { tags: ["rule:push-uploads-conversation"] },
  async () => {
    await withStandInSrc(uploaded, (upload, _received, root) => {
      expect(upload({}).stderr).not.toContain("src transcripts remove");
      const args = ["/root/.source/bin/src.mjs", "transcripts", "upload", "--agent", "claude-code"];
      writeFileSync(
        join(root, "claude/settings.json"),
        JSON.stringify({ hooks: { PostToolUse: [{ hooks: [{ args }] }] } }, null, 2),
      );
      expect(upload({}).stderr).toContain("Run src transcripts remove");
    });
  },
);

test(
  "pre-push uploads the conversation after its checks, and a failure of the upload does not stop the push",
  { tags: ["rule:push-uploads-conversation"] },
  () => {
    expect(readFileSync(hookFile, "utf8").trimEnd().split("\n").at(-1)).toBe(
      `printf '%s\\n' "$pushed" | node scripts/upload-conversation.ts "$2" || true`,
    );
  },
);

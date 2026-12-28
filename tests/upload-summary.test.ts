import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { summaryParts, summaryProblems, summaryStart } from "#/scripts/upload-summary.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const uploader = join(repositoryRoot, "scripts/upload-summary.ts");
const complete = summaryParts.map((name) => `## ${name}\nNone.\n`).join("\n");

function withStandInSrc(
  logged: string,
  use: (
    upload: (branch: string, summary?: string) => { status: number | null; said: string },
    sent: () => { event: Record<string, unknown>; transcript: string },
  ) => void,
) {
  return inTemporaryTree({ "bin/.keep": "", "summary.md": complete }, (root) => {
    const event = join(root, "event");
    const transcript = join(root, "transcript");
    writeFileSync(
      join(root, "bin/src"),
      [
        "#!/bin/sh",
        `cat > ${event}`,
        `cat "$(sed 's/.*"transcript_path":"//;s/".*//' ${event})" > ${transcript}`,
        `echo '2026-12-25T00:00:00.000Z claude-code: ${logged}' >> "$XDG_CONFIG_HOME/src/upload.log"`,
        "",
      ].join("\n"),
      { mode: 0o755 },
    );
    use(
      (branch, summary = complete) => {
        const file = join(root, "summary.md");
        writeFileSync(file, summary);
        const args = [uploader, "--branch", branch, "--file", file];
        const PATH = `${join(root, "bin")}:${process.env.PATH}`;
        const env = { ...process.env, PATH };
        const run = spawnSync(process.execPath, args, { encoding: "utf8", env });
        return { status: run.status, said: run.stdout + run.stderr };
      },
      () => ({
        event: existsSync(event) ? JSON.parse(readFileSync(event, "utf8")) : {},
        transcript: existsSync(transcript) ? readFileSync(transcript, "utf8") : "",
      }),
    );
  });
}

test(
  "a summary goes to Source as one message that says the agent wrote it, for its branch and in a session of that branch alone, so a second upload replaces it. It does not see whether Source attaches it or writes an Intent",
  { tags: ["rule:pull-request-summary"] },
  async () => {
    await withStandInSrc("uploaded: here: 1 messages, 0 secrets removed.", (upload, sent) => {
      expect(upload("claude/work")).toEqual({
        status: 0,
        said: "Summary of claude/work: uploaded: here: 1 messages, 0 secrets removed.\n",
      });
      const first = sent();
      expect(first.event).toMatchObject({
        tool_input: { command: expect.stringMatching(/ claude\/work$/) },
      });
      expect(JSON.parse(first.transcript)).toMatchObject({
        type: "assistant",
        message: { content: [{ type: "text", text: `${summaryStart}\n\n${complete}` }] },
      });
      upload("claude/work");
      expect(sent().event.session_id).toBe(first.event.session_id);
      upload("claude/other");
      expect(sent().event.session_id).not.toBe(first.event.session_id);
    });
  },
);

test(
  "an upload that Source refuses and a summary with a problem fail with the reason, and the second sends nothing",
  { tags: ["rule:pull-request-summary"] },
  async () => {
    await withStandInSrc("failed: fetch failed", (upload, sent) => {
      expect(upload("claude/work", "## Intent\n")).toEqual({
        status: 1,
        said: expect.stringMatching(/^SUMMARY NOT UPLOADED. It has no text under "## Intent"/),
      });
      expect(sent().transcript).toBe("");
      expect(upload("claude/work")).toEqual({
        status: 1,
        said: expect.stringMatching(/^SUMMARY NOT UPLOADED. .*fetch failed/),
      });
    });
  },
);

test(
  "a summary names each part with text, is at most 4000 characters, and holds no email address, login in an address, private term or value of a secret variable. It does not see a secret of under eight characters, one the environment lacks or one that is encoded, or whether what it says is true",
  { tags: ["rule:pull-request-summary"] },
  () => {
    const environment = {
      OSECHI_PRIVATE_TERMS: "Northwind Labs, abc",
      SOME_API_KEY: "first-line-1\nsecond-line",
      HOME: "/home/someone",
    };
    const problemsWith = (text: string) => summaryProblems(`${complete}${text}`, environment);
    expect(problemsWith("in /home/someone")).toEqual([]);
    expect(problemsWith("x".repeat(4000))).toEqual([expect.stringContaining("Keep it to 4000")]);
    expect(problemsWith("at northwind labs")).toEqual(["It holds a private term. Take it out."]);
    expect(problemsWith("someone%40example.com")).toEqual([
      "It holds an email address. Take it out.",
    ]);
    expect(problemsWith("redis://:hunter2x@db")).toEqual([
      "It holds a login in an address. Take it out.",
    ]);
    expect(problemsWith("the second-line")).toEqual([
      "It holds the value of SOME_API_KEY. Take it out.",
    ]);
    for (const name of summaryParts) {
      expect(summaryProblems(complete.replace(`## ${name}\nNone.`, `## ${name}\n`), {})).toEqual([
        `It has no text under "## ${name}". Write "None." when there is none.`,
      ]);
    }
  },
);

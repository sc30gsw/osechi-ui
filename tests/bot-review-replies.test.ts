import { spawn, spawnSync } from "node:child_process";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  parseReviewComments,
  readThreads,
  devinResolvedMark,
} from "#/scripts/bot-review-replies.ts";
import { callsOf } from "#/tests/support/shims.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const check = join(repositoryRoot, "scripts/check-bot-review-replies.ts");
const pull154 = readFileSync(
  join(repositoryRoot, "tests/fixtures/bot-review-replies/pull-154.json"),
  "utf8",
);
const comments154 = parseReviewComments(JSON.parse(pull154));
const replyPostedOnDecember8 = 4833966657;
const unansweredOnDecember7 = {
  id: 4832408945,
  path: "scripts/bash-hook.mjs",
  url: "https://github.com/sc30gsw/osechi-ui/pull/154#discussion_r4832408945",
  firstLine: "🟡 **のにあるプロセスを Bash フックがとす**",
};

type User = { login: string; type: "Bot" | "User" } | null;

const bot: User = { login: "devin-ai-integration[bot]", type: "Bot" };
const otherBot: User = { login: "other-reviewer[bot]", type: "Bot" };
const copilot: User = { login: "Copilot", type: "Bot" };
const person: User = { login: "sc30gsw", type: "User" };
const deletedAccount: User = null;

function comment(id: number, user: User, body: string, inReplyTo?: number) {
  return {
    id,
    ...(inReplyTo === undefined ? {} : { in_reply_to_id: inReplyTo }),
    user,
    path: "scripts/a.ts",
    body,
    html_url: `https://github.com/o/r/pull/1#discussion_r${id}`,
  };
}

function threadsOf(...comments: ReturnType<typeof comment>[]) {
  return readThreads(parseReviewComments(comments));
}

const finding = comment(1, bot, '<!-- devin-review-comment {"id": "BUG_1"} -->\n\n🔴 **A bug**');

describe("readThreads", () => {
  test(
    "on #154 as it stood on 2026-12-07, finds thread 4832408945 with no reply and counts 4823862431, which has a reply by a person and the bot's Resolved reply, as handled",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      const before = comments154.filter(({ id }) => id !== replyPostedOnDecember8);

      expect(readThreads(before)).toEqual({ handled: 1, unhandled: [unansweredOnDecember7] });
    },
  );

  test(
    "on #154 once the reply of 2026-12-08 is posted, counts both threads as handled",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(readThreads(comments154)).toEqual({ handled: 2, unhandled: [] });
    },
  );

  test(
    "a bot thread with only replies by bots, its own without the Resolved mark and another bot's with it, is not handled",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      const replies = [
        comment(2, bot, "Still open: the hook misses the case.", 1),
        comment(3, otherBot, `${devinResolvedMark}: looks fixed.`, 1),
        comment(4, bot, `Note: ${devinResolvedMark}`, 1),
      ];

      expect(threadsOf(finding, ...replies).unhandled.map(({ id }) => id)).toEqual([1]);
    },
  );

  test(
    "a bot thread with a reply by a person is handled",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(threadsOf(finding, comment(2, person, "Fixed in abc1234.", 1))).toEqual({
        handled: 1,
        unhandled: [],
      });
    },
  );

  test(
    "a person's reply stops handling a thread once the same bot replies after it with a new 🔴 or 🟡 finding, which the thread is then listed by under its first comment's id, until someone answers that",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      const answered = [finding, comment(2, person, "Fixed in abc1234.", 1)];
      const newFinding = comment(
        3,
        bot,
        "<!-- devin-review-comment -->\n\n🟡 **The fix misses a case**",
        1,
      );

      expect(threadsOf(...answered, newFinding).unhandled).toEqual([
        {
          id: 1,
          path: "scripts/a.ts",
          url: newFinding.html_url,
          firstLine: "🟡 **The fix misses a case**",
        },
      ]);
      expect(threadsOf(...answered, comment(3, otherBot, "🔴 **Another view**", 1)).handled).toBe(
        1,
      );
      expect(
        threadsOf(...answered, newFinding, comment(4, person, "Fixed in def5678.", 1)).handled,
      ).toBe(1);
    },
  );

  test(
    "a bot thread with the same bot's reply that starts with the Resolved mark is handled",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(
        threadsOf(finding, comment(2, bot, `${devinResolvedMark}: the fix holds.`, 1)),
      ).toEqual({
        handled: 1,
        unhandled: [],
      });
    },
  );

  test(
    "the Resolved mark counts after leading whitespace and before the end, a colon or a space, but not before a word character",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      const handledBy = (body: string) => threadsOf(finding, comment(2, bot, body, 1)).handled;

      expect(handledBy(`\n  ${devinResolvedMark}: the fix holds.`)).toBe(1);
      expect(handledBy(devinResolvedMark)).toBe(1);
      expect(handledBy(`${devinResolvedMark} by d93b26b6.`)).toBe(1);
      expect(handledBy(`${devinResolvedMark}ness is not reached.`)).toBe(0);
    },
  );

  test(
    "a comment by a person, even with a bot's reply, is not a bot thread",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(
        threadsOf(comment(1, person, "Why this name?"), comment(2, bot, "Because.", 1)),
      ).toEqual({ handled: 0, unhandled: [] });
    },
  );

  test(
    "a thread by a bot whose login has no [bot] suffix counts, and its own reply is not a person's",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      const thread = comment(1, copilot, "Consider a guard here.");

      expect(threadsOf(thread).unhandled.map(({ id }) => id)).toEqual([1]);
      expect(threadsOf(thread, comment(2, copilot, "Still applies.", 1)).unhandled).toHaveLength(1);
      expect(threadsOf(thread, comment(2, person, "Done.", 1)).handled).toBe(1);
    },
  );

  test(
    "a reply by a deleted account does not handle a bot thread, and a top-level comment by one is no thread",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(threadsOf(finding, comment(2, deletedAccount, "Fixed.", 1)).unhandled).toHaveLength(1);
      expect(threadsOf(comment(1, deletedAccount, "A note."))).toEqual({
        handled: 0,
        unhandled: [],
      });
    },
  );

  test(
    "names each unanswered thread by its first line outside an HTML comment",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      const lines = threadsOf(finding, comment(2, bot, "\n📝 **A note**\n\nMore.")).unhandled.map(
        ({ firstLine }) => firstLine,
      );

      expect(lines).toEqual(["🔴 **A bug**", "📝 **A note**"]);
    },
  );
});

const ghStandIn = (answer: string, log: string) => `#!${process.execPath}
const { appendFileSync, readFileSync } = require("node:fs");
appendFileSync(${JSON.stringify(log)}, process.argv.slice(2).join(" ") + "\\n");
const answer = readFileSync(${JSON.stringify(answer)}, "utf8");
if (answer === "fail") {
  process.stderr.write("HTTP 404: Not Found");
  process.exit(1);
}
process.stdout.write(answer);
`;

async function withGhStandIn<T>(
  answer: string,
  use: (env: NodeJS.ProcessEnv, gh: string) => T | Promise<T>,
): Promise<T> {
  return inTemporaryTree({ answer, "bin/.keep": "" }, (root) => {
    const gh = join(root, "bin/gh");
    writeFileSync(gh, ghStandIn(join(root, "answer"), `${gh}.calls`));
    chmodSync(gh, 0o755);
    return use({ ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` }, gh);
  });
}

async function checked(answer: string, args = ["154"]) {
  return withGhStandIn(answer, (env, gh) => ({
    ...spawnSync(process.execPath, [check, ...args], { encoding: "utf8", env }),
    calls: callsOf(gh),
  }));
}

describe("the bot review replies check", () => {
  test(
    "fails on #154 as it stood on 2026-12-07, printing the unanswered thread's id, path, first line and URL, after reading every page through gh api's REST endpoint",
    { tags: ["rule:bot-review-thread-reply"] },
    async () => {
      const before = (JSON.parse(pull154) as { id: number }[]).filter(
        ({ id }) => id !== replyPostedOnDecember8,
      );
      const run = await checked(JSON.stringify([before.slice(0, 2), before.slice(2)]));

      expect(run.status).toBe(1);
      expect(run.stderr).toContain(
        `${unansweredOnDecember7.id} ${unansweredOnDecember7.path} ${unansweredOnDecember7.firstLine} ${unansweredOnDecember7.url}`,
      );
      expect(run.calls).toEqual(["api --paginate --slurp repos/{owner}/{repo}/pulls/154/comments"]);
    },
  );

  test(
    "passes on #154 once every thread is answered, printing how many are handled",
    { tags: ["rule:bot-review-thread-reply"] },
    async () => {
      const run = await checked(`[${pull154}]`);

      expect(run.status).toBe(0);
      expect(run.stdout).toBe("2 bot review threads are handled.\n");
    },
  );

  test.each([
    {
      case: "no pull request",
      args: [],
      answer: "[]",
      message: "usage: check-bot-review-replies.ts",
    },
    {
      case: "a pull request that is not a number",
      args: ["#154"],
      answer: "[]",
      message: "usage:",
    },
    { case: "a failed gh api", args: ["154"], answer: "fail", message: "HTTP 404: Not Found" },
    {
      case: "an answer that is not a list",
      args: ["154"],
      answer: '{"message":"Not Found"}',
      message: "the review comments are not a list.",
    },
    {
      case: "a comment with no id",
      args: ["154"],
      answer: '[[{"id":"1"}]]',
      message: "review comment 0 is not a review comment",
    },
  ])("exits 2 on $case", async ({ args, answer, message }) => {
    const run = await checked(answer, args);

    expect(run.status).toBe(2);
    expect(run.stderr).toContain(message);
  });

  test(
    "writes every unanswered thread through a pipe nobody reads yet before it exits 1",
    { tags: ["rule:bot-review-thread-reply"] },
    async () => {
      const threads = Array.from({ length: 4000 }, (_, index) =>
        comment(index + 1, bot, `🔴 **Finding ${index + 1}**`),
      );
      const { status, report } = await withGhStandIn(JSON.stringify([threads]), async (env) => {
        const run = spawn(process.execPath, [check, "154"], {
          env,
          stdio: ["ignore", "ignore", "pipe"],
        });
        const chunks: Buffer[] = [];
        run.stderr.on("data", (chunk: Buffer) => chunks.push(chunk));
        run.stderr.pause();
        await Promise.race([
          new Promise((resolvePromise) => run.on("exit", resolvePromise)),
          new Promise((resolvePromise) => setTimeout(resolvePromise, 5000)),
        ]);
        run.stderr.resume();
        const code = await new Promise((resolvePromise) => run.on("close", resolvePromise));
        return { status: code, report: Buffer.concat(chunks).toString("utf8") };
      });

      expect(report.match(/ scripts\/a\.ts 🔴 /g)?.length).toBe(threads.length);
      expect(status).toBe(1);
    },
  );
});

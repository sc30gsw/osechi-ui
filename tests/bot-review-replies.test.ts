import { spawnSync } from "node:child_process";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import {
  pageSize,
  parseReviewComments,
  readAllComments,
  readThreads,
  resolvedMark,
  type ReviewComment,
} from "#/scripts/bot-review-replies.ts";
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
  severity: "🟡",
  firstLine: "🟡 **のにあるプロセスを Bash フックがとす**",
};

const bot = "devin-ai-integration[bot]";
const person = "sc30gsw";

function comment(id: number, author: string, body: string, inReplyTo?: number): ReviewComment {
  return {
    id,
    inReplyTo,
    author,
    path: "scripts/a.ts",
    body,
    url: `https://github.com/o/r/pull/1#discussion_r${id}`,
  };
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
        comment(3, "other-reviewer[bot]", `${resolvedMark}: looks fixed.`, 1),
        comment(4, bot, `Note: ${resolvedMark}`, 1),
      ];

      expect(readThreads([finding, ...replies]).unhandled.map(({ id }) => id)).toEqual([1]);
    },
  );

  test(
    "a bot thread with a reply by a person is handled",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(readThreads([finding, comment(2, person, "Fixed in abc1234.", 1)])).toEqual({
        handled: 1,
        unhandled: [],
      });
    },
  );

  test(
    "a bot thread with the same bot's reply that starts with the Resolved mark is handled",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(readThreads([finding, comment(2, bot, `${resolvedMark}: the fix holds.`, 1)])).toEqual(
        { handled: 1, unhandled: [] },
      );
    },
  );

  test(
    "a comment by a person, even with a bot's reply, is not a bot thread",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      expect(
        readThreads([comment(1, person, "Why this name?"), comment(2, bot, "Because.", 1)]),
      ).toEqual({ handled: 0, unhandled: [] });
    },
  );

  test(
    "names each unanswered thread's severity mark from its first line outside an HTML comment",
    { tags: ["rule:bot-review-thread-reply"] },
    () => {
      const marks = readThreads([
        finding,
        comment(2, bot, "\n🟡 **A warning**"),
        comment(3, bot, "📝 **A note**\n\nMore."),
      ]).unhandled.map(({ severity, firstLine }) => [severity, firstLine]);

      expect(marks).toEqual([
        ["🔴", "🔴 **A bug**"],
        ["🟡", "🟡 **A warning**"],
        ["other", "📝 **A note**"],
      ]);
    },
  );
});

describe("readAllComments", () => {
  test("reads the next page while a page is full and stops at the first that is not", () => {
    const full = Array.from({ length: pageSize }, (_, index) => ({
      id: index + 1,
      user: { login: person },
      path: "a.ts",
      body: "",
      html_url: "u",
    }));
    const asked: number[] = [];
    const comments = readAllComments((page) => {
      asked.push(page);
      return page === 1 ? full : [{ ...full[0], id: 101, in_reply_to_id: 1 }];
    });

    expect(asked).toEqual([1, 2]);
    expect(comments.length).toBe(pageSize + 1);
    expect(comments.at(-1)?.inReplyTo).toBe(1);
  });

  test("refuses a page that is not a list of review comments", () => {
    expect(() => readAllComments(() => ({ message: "Not Found" }))).toThrow(
      "the page of review comments is not a list.",
    );
    expect(() => readAllComments(() => [{ id: "1" }])).toThrow(
      "review comment 0 of the page is not a review comment",
    );
  });
});

const ghStandIn = (pages: string) => `#!${process.execPath}
const { appendFileSync, readFileSync } = require("node:fs");
appendFileSync(${JSON.stringify(`${pages}.calls`)}, JSON.stringify(process.argv.slice(2)) + "\\n");
const page = /[?&]page=(\\d+)/.exec(process.argv.at(-1))[1];
process.stdout.write(readFileSync(${JSON.stringify(pages)} + "." + page, "utf8"));
`;

async function checked(page: unknown) {
  return inTemporaryTree({ "bin/.keep": "" }, (root) => {
    const pages = join(root, "pages");
    writeFileSync(`${pages}.1`, JSON.stringify(page));
    writeFileSync(join(root, "bin/gh"), ghStandIn(pages));
    chmodSync(join(root, "bin/gh"), 0o755);
    const run = spawnSync(process.execPath, [check, "154"], {
      encoding: "utf8",
      env: { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}` },
    });
    return { ...run, calls: readFileSync(`${pages}.calls`, "utf8").trim().split("\n") };
  });
}

describe("the bot review replies check", () => {
  test(
    "fails on #154 as it stood on 2026-12-07, printing the unanswered thread's id, path, severity, first line and URL, after reading one page through gh api's REST endpoint",
    { tags: ["rule:bot-review-thread-reply"] },
    async () => {
      const before = (JSON.parse(pull154) as { id: number }[]).filter(
        ({ id }) => id !== replyPostedOnDecember8,
      );
      const run = await checked(before);

      expect(run.status).toBe(1);
      expect(run.stderr).toContain(
        `${unansweredOnDecember7.id} ${unansweredOnDecember7.path} 🟡 ${unansweredOnDecember7.firstLine} ${unansweredOnDecember7.url}`,
      );
      expect(run.calls).toEqual([
        JSON.stringify(["api", "repos/{owner}/{repo}/pulls/154/comments?per_page=100&page=1"]),
      ]);
    },
  );

  test(
    "passes on #154 once every thread is answered, printing how many are handled",
    { tags: ["rule:bot-review-thread-reply"] },
    async () => {
      const run = await checked(JSON.parse(pull154));

      expect(run.status).toBe(0);
      expect(run.stdout).toBe("2 bot review threads are handled.\n");
    },
  );
});

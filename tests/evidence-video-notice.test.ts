import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  deliver,
  noticeOf,
  pullRequestActions,
  type Notice,
  type Send,
  webhookSecretVariable,
  webhookUrlVariable,
} from "#/scripts/evidence-video-notice.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const secret = "s3cret-key";
const url = "https://hooks.example.com/routine/abc";
const awkwardTitle = 'feat(core): say "hi" $(touch /tmp/x) `id` \\ ; | & <b>';

const eventEnv = {
  PULL_REQUEST_NUMBER: "173",
  PULL_REQUEST_ACTION: "synchronize",
  PULL_REQUEST_HEAD_REF: "claude/p3-04-size-radius-motion",
  PULL_REQUEST_TITLE: awkwardTitle,
};
const secrets = { [webhookUrlVariable]: url, [webhookSecretVariable]: secret };

function sent(env: NodeJS.ProcessEnv): Extract<Notice, { kind: "send" }> {
  const notice = noticeOf(env);
  if (notice.kind !== "send") throw new Error(`expected a notice to send, got ${notice.kind}`);
  return notice;
}

test(
  "sends the pull request's number, action, branch and title as JSON, the title byte for byte whatever characters it holds",
  { tags: ["rule:evidence-video-pull-request-event"] },
  async () => {
    const calls: { url: URL; init: RequestInit }[] = [];
    const send: Send = async (target, init) => {
      calls.push({ url: target, init });
      return { ok: true, status: 200 };
    };

    expect(await deliver(sent({ ...eventEnv, ...secrets }), send)).toEqual([]);

    expect(calls).toHaveLength(1);
    expect(calls[0].url.href).toBe(url);
    expect(calls[0].init.method).toBe("POST");
    expect(JSON.parse(await new Response(calls[0].init.body).text())).toEqual({
      pr: 173,
      action: "synchronize",
      head_ref: "claude/p3-04-size-radius-motion",
      title: awkwardTitle,
    });
    expect(calls[0].init.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
      "X-Automation-Key": secret,
    });
    expect(calls[0].init.redirect).toBe("error");
    expect(calls[0].init.signal).toBeInstanceOf(AbortSignal);
  },
);

test.for(pullRequestActions)(
  "sends a pull request's %s",
  { tags: ["rule:evidence-video-pull-request-event"] },
  (action) => {
    expect(sent({ ...eventEnv, ...secrets, PULL_REQUEST_ACTION: action }).event.action).toBe(
      action,
    );
  },
);

test(
  "skips, sending nothing, when neither webhook secret is set or both are blank, as on a pull request from a fork",
  { tags: ["rule:evidence-video-pull-request-event"] },
  () => {
    expect(noticeOf(eventEnv).kind).toBe("skip");
    expect(
      noticeOf({ ...eventEnv, [webhookUrlVariable]: " ", [webhookSecretVariable]: "" }).kind,
    ).toBe("skip");
  },
);

test.for([
  ["only the URL is set", { ...eventEnv, [webhookUrlVariable]: url }, webhookSecretVariable],
  ["only the key is set", { ...eventEnv, [webhookSecretVariable]: secret }, webhookUrlVariable],
  [
    "the URL is not https",
    { ...eventEnv, ...secrets, [webhookUrlVariable]: "http://hooks.example.com/x" },
    "not an https URL",
  ],
  [
    "the URL holds a user name",
    { ...eventEnv, ...secrets, [webhookUrlVariable]: "https://user@hooks.example.com/x" },
    "user name or password",
  ],
  [
    "the URL holds a password",
    { ...eventEnv, ...secrets, [webhookUrlVariable]: "https://user:pass@hooks.example.com/x" },
    "user name or password",
  ],
  [
    "the URL is not a URL",
    { ...eventEnv, ...secrets, [webhookUrlVariable]: "hooks.example.com" },
    "not an https URL",
  ],
  [
    "the number is not a number",
    { ...eventEnv, ...secrets, PULL_REQUEST_NUMBER: "1; id" },
    "PULL_REQUEST_NUMBER",
  ],
  [
    "the number is zero",
    { ...eventEnv, ...secrets, PULL_REQUEST_NUMBER: "0" },
    "PULL_REQUEST_NUMBER",
  ],
  [
    "the action is unknown",
    { ...eventEnv, ...secrets, PULL_REQUEST_ACTION: "closed" },
    "PULL_REQUEST_ACTION",
  ],
  ["the action is missing", { ...secrets, PULL_REQUEST_NUMBER: "1" }, "PULL_REQUEST_ACTION"],
] as const)(
  "refuses to send when %s",
  { tags: ["rule:evidence-video-pull-request-event"] },
  ([, env, mentioned]) => {
    const notice = noticeOf(env);

    expect(notice.kind).toBe("refused");
    expect(notice.kind === "refused" && notice.problems.join(" ")).toContain(mentioned);
    expect(JSON.stringify(notice)).not.toContain(secret);
  },
);

test(
  "tries a second time after a 5xx answer or a network error, and gives up on a 4xx at once",
  { tags: ["rule:evidence-video-pull-request-event"] },
  async () => {
    const answers = (...statuses: (number | Error)[]) => {
      const seen: number[] = [];
      const send: Send = async () => {
        const next = statuses[seen.length];
        seen.push(typeof next === "number" ? next : -1);
        if (next instanceof Error) throw next;
        return { ok: (next as number) < 400, status: next as number };
      };
      return { seen, send };
    };
    const notice = sent({ ...eventEnv, ...secrets });

    const recovered = answers(503, 200);
    expect(await deliver(notice, recovered.send)).toEqual([]);
    expect(recovered.seen).toEqual([503, 200]);

    const down = answers(502, 504);
    expect(await deliver(notice, down.send)).toEqual(["The webhook answered 504."]);
    expect(down.seen).toEqual([502, 504]);

    const dropped = answers(new Error("socket hang up"), 200);
    expect(await deliver(notice, dropped.send)).toEqual([]);

    const refused = answers(401, 200);
    expect(await deliver(notice, refused.send)).toEqual(["The webhook answered 401."]);
    expect(refused.seen).toEqual([401]);
  },
);

test(
  "names the cause of a failed request, not only fetch's generic message",
  { tags: ["rule:evidence-video-pull-request-event"] },
  async () => {
    const failing: Send = async () => {
      throw new TypeError("fetch failed", { cause: new Error("getaddrinfo ENOTFOUND hooks") });
    };

    expect(await deliver(sent({ ...eventEnv, ...secrets }), failing)).toEqual([
      "The webhook request failed: fetch failed (getaddrinfo ENOTFOUND hooks)",
    ]);
  },
);

const script = join(repositoryRoot, "scripts/notify-evidence-video.ts");

function runScript(env: NodeJS.ProcessEnv) {
  return spawnSync(process.execPath, [script], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, ...env },
  });
}

test(
  "the script exits 0 with no secrets, 2 on a URL that is not https, and prints no secret",
  { tags: ["rule:evidence-video-pull-request-event"] },
  () => {
    const skipped = runScript(eventEnv);
    expect([skipped.status, skipped.stderr]).toEqual([0, ""]);
    expect(skipped.stdout).toContain("No webhook secrets are set");

    const plain = runScript({
      ...eventEnv,
      ...secrets,
      [webhookUrlVariable]: "http://127.0.0.1:1/",
    });
    expect(plain.status).toBe(2);
    expect(plain.stderr).toContain("not an https URL");
    expect(plain.stdout + plain.stderr).not.toContain(secret);
  },
);

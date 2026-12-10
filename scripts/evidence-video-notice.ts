export const pullRequestActions = ["opened", "reopened", "edited", "synchronize"] as const;

type PullRequestAction = (typeof pullRequestActions)[number];

type PullRequestEvent = {
  pr: number;
  action: PullRequestAction;
  head_ref: string;
  title: string;
};

type Webhook = { url: URL; secret: string };

export type Notice =
  | { kind: "skip"; reason: string }
  | { kind: "send"; webhook: Webhook; event: PullRequestEvent }
  | { kind: "refused"; problems: string[] };

export const webhookUrlVariable = "GROKBOT_WEBHOOK_URL";
export const webhookSecretVariable = "GROKBOT_WEBHOOK_SECRET";

const requestTimeoutMs = 15_000;
const attempts = 2;

function actionOf(value: string | undefined): PullRequestAction | undefined {
  return pullRequestActions.find((action) => action === value);
}

function webhookOf(env: NodeJS.ProcessEnv): Webhook | string[] {
  const url = env[webhookUrlVariable]?.trim() ?? "";
  const secret = env[webhookSecretVariable]?.trim() ?? "";
  const missing = [
    ...(url === "" ? [webhookUrlVariable] : []),
    ...(secret === "" ? [webhookSecretVariable] : []),
  ];
  if (missing.length === 1) {
    return [`${missing[0]} is empty while the other webhook secret is set. Set both or neither.`];
  }
  if (missing.length === 2) return [];
  const parsed = URL.parse(url);
  if (parsed?.protocol !== "https:") return [`${webhookUrlVariable} is not an https URL.`];
  if (parsed.username !== "" || parsed.password !== "") {
    return [
      `${webhookUrlVariable} holds a user name or password. Put the key in ${webhookSecretVariable}.`,
    ];
  }
  return { url: parsed, secret };
}

function eventOf(env: NodeJS.ProcessEnv): PullRequestEvent | string[] {
  const number = env.PULL_REQUEST_NUMBER ?? "";
  const action = actionOf(env.PULL_REQUEST_ACTION);
  const numberProblems = /^[1-9]\d*$/.test(number)
    ? []
    : [`PULL_REQUEST_NUMBER is "${number}", not a pull request number.`];
  if (action === undefined) {
    return [
      ...numberProblems,
      `PULL_REQUEST_ACTION is "${env.PULL_REQUEST_ACTION ?? ""}", not one of ${pullRequestActions.join(", ")}.`,
    ];
  }
  if (numberProblems.length > 0) return numberProblems;
  return {
    pr: Number(number),
    action,
    head_ref: env.PULL_REQUEST_HEAD_REF ?? "",
    title: env.PULL_REQUEST_TITLE ?? "",
  };
}

export function noticeOf(env: NodeJS.ProcessEnv): Notice {
  const webhook = webhookOf(env);
  if (Array.isArray(webhook)) {
    return webhook.length === 0
      ? { kind: "skip", reason: "No webhook secrets are set, as on a pull request from a fork." }
      : { kind: "refused", problems: webhook };
  }
  const event = eventOf(env);
  return Array.isArray(event)
    ? { kind: "refused", problems: event }
    : { kind: "send", webhook, event };
}

export type Send = (url: URL, init: RequestInit) => Promise<Pick<Response, "ok" | "status">>;

function requestOf({ secret }: Webhook, event: PullRequestEvent): RequestInit {
  return {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(requestTimeoutMs),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
      "X-Automation-Key": secret,
    },
    body: JSON.stringify(event),
  };
}

function reasonOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  return error.cause instanceof Error ? `${error.message} (${error.cause.message})` : error.message;
}

export async function deliver(
  { webhook, event }: Extract<Notice, { kind: "send" }>,
  send: Send,
): Promise<string[]> {
  let problem = "";
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await send(webhook.url, requestOf(webhook, event));
      if (response.ok) return [];
      problem = `The webhook answered ${response.status}.`;
      if (response.status < 500) break;
    } catch (error) {
      problem = `The webhook request failed: ${reasonOf(error)}`;
    }
  }
  return [problem];
}

export type ReviewComment = {
  id: number;
  inReplyTo: number | undefined;
  author: string;
  path: string;
  body: string;
  url: string;
};

const severities = ["🔴", "🟡"] as const;

type Severity = (typeof severities)[number] | "other";

type UnhandledThread = Pick<ReviewComment, "id" | "path" | "url"> & {
  severity: Severity;
  firstLine: string;
};

type ThreadReading = { handled: number; unhandled: UnhandledThread[] };

export const resolvedMark = "✅ **Resolved**";
export const pageSize = 100;
const deletedAccount = "ghost";

function isBot(author: string): boolean {
  return author.endsWith("[bot]");
}

function handles(thread: ReviewComment, reply: ReviewComment): boolean {
  return (
    !isBot(reply.author) || (reply.author === thread.author && reply.body.startsWith(resolvedMark))
  );
}

function firstLineOf(body: string): string {
  return (
    body
      .replaceAll(/<!--[\s\S]*?-->/g, "")
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line !== "") ?? ""
  );
}

function unhandled(thread: ReviewComment): UnhandledThread {
  const firstLine = firstLineOf(thread.body);
  return {
    id: thread.id,
    path: thread.path,
    url: thread.url,
    severity: severities.find((mark) => firstLine.startsWith(mark)) ?? "other",
    firstLine,
  };
}

export function readThreads(comments: readonly ReviewComment[]): ThreadReading {
  const threads = comments.filter(
    ({ inReplyTo, author }) => inReplyTo === undefined && isBot(author),
  );
  const open = threads.filter(
    (thread) => !comments.some((reply) => reply.inReplyTo === thread.id && handles(thread, reply)),
  );
  return { handled: threads.length - open.length, unhandled: open.map(unhandled) };
}

export function describeThread({ id, path, severity, firstLine, url }: UnhandledThread): string {
  return `${id} ${path} ${severity} ${firstLine} ${url}`;
}

function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

function commentOf(entry: unknown, index: number): ReviewComment {
  const id = field(entry, "id");
  const inReplyTo = field(entry, "in_reply_to_id") ?? undefined;
  const user = field(entry, "user");
  const author = user === null ? deletedAccount : field(user, "login");
  const path = field(entry, "path");
  const body = field(entry, "body");
  const url = field(entry, "html_url");
  if (
    typeof id !== "number" ||
    (inReplyTo !== undefined && typeof inReplyTo !== "number") ||
    typeof author !== "string" ||
    typeof path !== "string" ||
    typeof body !== "string" ||
    typeof url !== "string"
  ) {
    throw new Error(
      `review comment ${index} of the page is not a review comment: it needs a number id, a number in_reply_to_id or none, a user login, a path, a body and an html_url.`,
    );
  }
  return { id, inReplyTo, author, path, body, url };
}

export function parseReviewComments(page: unknown): ReviewComment[] {
  if (!Array.isArray(page)) throw new Error("the page of review comments is not a list.");
  return page.map(commentOf);
}

export function readAllComments(readPage: (page: number) => unknown, page = 1): ReviewComment[] {
  const comments = parseReviewComments(readPage(page));
  return comments.length < pageSize
    ? comments
    : [...comments, ...readAllComments(readPage, page + 1)];
}

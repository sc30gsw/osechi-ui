type Account = { login: string; isBot: boolean };

const deletedAccount = "deleted account";

type ReviewComment = {
  id: number;
  inReplyTo: number | undefined;
  author: Account | typeof deletedAccount;
  path: string;
  body: string;
  url: string;
};

type UnhandledThread = Pick<ReviewComment, "id" | "path" | "url"> & { firstLine: string };

type ThreadReading = { handled: number; unhandled: UnhandledThread[] };

type BotThread = ReviewComment & { author: Account };

export const devinResolvedMark = "✅ **Resolved**";
const findingMarks = ["🔴", "🟡"];

function isBotThread(comment: ReviewComment): comment is BotThread {
  return (
    comment.inReplyTo === undefined && comment.author !== deletedAccount && comment.author.isBot
  );
}

function isResolvedReply(body: string): boolean {
  const reply = body.trimStart();
  return (
    reply.startsWith(devinResolvedMark) &&
    !/^[\p{L}\p{N}_]/u.test(reply.slice(devinResolvedMark.length))
  );
}

function handles(thread: BotThread, { author, body }: ReviewComment): boolean {
  if (author === deletedAccount) return false;
  return !author.isBot || (author.login === thread.author.login && isResolvedReply(body));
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

function isNewFinding(thread: BotThread, { author, body }: ReviewComment): boolean {
  const firstLine = firstLineOf(body);
  return (
    author !== deletedAccount &&
    author.login === thread.author.login &&
    findingMarks.some((mark) => firstLine.startsWith(mark))
  );
}

function unhandledThread(thread: BotThread, finding: ReviewComment): UnhandledThread {
  return {
    id: thread.id,
    path: thread.path,
    url: finding.url,
    firstLine: firstLineOf(finding.body),
  };
}

export function readThreads(comments: readonly ReviewComment[]): ThreadReading {
  const threads = comments.filter(isBotThread);
  const unhandled = threads.flatMap((thread) => {
    const replies = comments.filter(({ inReplyTo }) => inReplyTo === thread.id);
    const lastFinding = replies.findLastIndex((reply) => isNewFinding(thread, reply));
    return replies.slice(lastFinding + 1).some((reply) => handles(thread, reply))
      ? []
      : [unhandledThread(thread, replies[lastFinding] ?? thread)];
  });
  return { handled: threads.length - unhandled.length, unhandled };
}

export function describeThread({ id, path, firstLine, url }: UnhandledThread): string {
  return `${id} ${path} ${firstLine} ${url}`;
}

export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

function authorOf(user: unknown): ReviewComment["author"] | undefined {
  if (user === null) return deletedAccount;
  const login = field(user, "login");
  const type = field(user, "type");
  return typeof login === "string" && typeof type === "string"
    ? { login, isBot: type === "Bot" }
    : undefined;
}

function commentOf(entry: unknown, index: number): ReviewComment {
  const id = field(entry, "id");
  const inReplyTo = field(entry, "in_reply_to_id") ?? undefined;
  const author = authorOf(field(entry, "user"));
  const path = field(entry, "path");
  const body = field(entry, "body");
  const url = field(entry, "html_url");
  if (
    typeof id !== "number" ||
    (inReplyTo !== undefined && typeof inReplyTo !== "number") ||
    author === undefined ||
    typeof path !== "string" ||
    typeof body !== "string" ||
    typeof url !== "string"
  ) {
    throw new Error(
      `review comment ${index} is not a review comment: it needs a number id, a number in_reply_to_id or none, a user with a login and a type or a null user, a path, a body and an html_url.`,
    );
  }
  return { id, inReplyTo, author, path, body, url };
}

export function parseReviewComments(comments: unknown): ReviewComment[] {
  if (!Array.isArray(comments)) throw new Error("the review comments are not a list.");
  return comments.map(commentOf);
}

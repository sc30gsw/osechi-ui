import { TLA } from "tla";
import {
  copyAfter,
  type CopyEvent,
  type CopyOutcome,
} from "#/packages/primitives/src/internal-clipboard-decisions.ts";

type Copy = 1 | 2 | 3;
type Write = "unasked" | "pending" | "done";
type Shown = CopyOutcome["kind"];

let writes: Write[] = ["unasked", "unasked", "unasked"];
let latest: 0 | Copy = 0;
let outcome: Shown = "none";
let by: 0 | Copy = 0;

const refusalOf = (copy: number) => ({ name: "refused", message: String(copy) });

const outcomeNow = (): CopyOutcome =>
  outcome === "failed" ? { kind: "failed", error: refusalOf(by) } : { kind: outcome };

const take = (asked: number, event: CopyEvent): number => {
  const shown = outcomeNow();
  const next = copyAfter({ latest: asked, outcome: shown }, event);
  if (next.outcome.kind === "failed") {
    const kept = shown.kind === "failed" ? shown.error : undefined;
    const error = event.kind === "refused" && event.copy === latest ? event.error : kept;
    if (next.outcome.error !== error) throw new Error("theErrorShownIsOfTheCopyThatFailed");
  }
  outcome = next.outcome.kind;
  return next.latest;
};

const settle = (copy: Copy, event: CopyEvent, result: Shown) => {
  if (writes[copy - 1] !== "pending") return;
  const counts = copy === latest;
  if (take(latest, event) !== latest) throw new Error("aResultLeavesTheLatestCopy");
  writes = writes.with(copy - 1, "done");
  if (!counts) return;
  if (outcome !== result) throw new Error("theLatestCopyShowsHowItEnded");
  by = copy;
};

export const ask = (copy: Copy) => {
  if (writes.indexOf("unasked") !== copy - 1) return;
  if (take(copy - 1, { kind: "ask" }) !== copy) throw new Error("eachCopyHasTheNextNumber");
  writes = writes.with(copy - 1, "pending");
  latest = copy;
};

export const land = (copy: Copy) => settle(copy, { kind: "written", copy }, "copied");

export const refuse = (copy: Copy) =>
  settle(copy, { kind: "refused", copy, error: refusalOf(copy) }, "failed");

export const expire = () => {
  if (outcome !== "copied") return;
  if (take(latest, { kind: "expire" }) !== latest) throw new Error("theTimeoutLeavesTheLatestCopy");
  by = 0;
};

export const reset = () => {
  if (take(latest, { kind: "reset" }) <= latest) {
    throw new Error("aResetCountsNoCopyThatWasAskedFor");
  }
  latest = 0;
  by = 0;
};

export const whatShowsIsACopyThatSettled = () =>
  (outcome === "none") === (by === 0) && (by === 0 || (writes[by - 1] === "done" && by <= latest));

export const nothingShowsAfterAResetUntilANewCopy = () => latest !== 0 || outcome === "none";

type Before = { writes: Write[]; latest: number; outcome: Shown; by: number };

const settledSince = (before: Before, copy: number) =>
  before.writes[copy - 1] === "pending" && writes[copy - 1] === "done";

export const onlyTheLatestCopyChangesWhatShows = TLA.always((before: Before) =>
  [1, 2, 3].every(
    (copy) =>
      !settledSince(before, copy) ||
      copy === before.latest ||
      (before.outcome === outcome && before.by === by),
  ),
);

export const theLatestCopyAlwaysShows = TLA.always(
  (before: Before) =>
    before.latest === 0 ||
    !settledSince(before, before.latest) ||
    (by === before.latest && outcome !== "none"),
);

export const anErrorStaysUntilACopySettlesOrAReset = TLA.always(
  (before: Before) => !(before.outcome === "failed" && outcome === "none") || latest === 0,
);

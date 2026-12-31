import { TLA } from "tla";
import {
  type StorageSignal,
  storageStep,
} from "#/packages/primitives/src/internal-storage-decisions.ts";

type Hook = "first" | "second" | "elsewhere";
type Page = "here" | "there";
type Value = "a" | "b" | "x" | "y" | "none";
type Phase = "off" | "owes" | "kept";

const hooks: readonly Hook[] = ["first", "second", "elsewhere"];
const pages: readonly Page[] = ["here", "there"];

let refused!: boolean;
let secondFollows!: boolean;
let secondDefault!: "none" | "b";
let stored!: Value;
let waiting = new Set<Page>();
let phase: Record<Hook, Phase> = { first: "off", second: "off", elsewhere: "off" };
let held: Record<Hook, Value> = { first: "none", second: "none", elsewhere: "none" };

if (stored !== "none" && stored !== "x") process.exit();

const pageOf = (hook: Hook): Page => (hook === "elsewhere" ? "there" : "here");

const defaultOf = (hook: Hook): Value => (hook === "second" ? secondDefault : "a");

const orDefault = (value: Value, hook: Hook) => (value === "none" ? defaultOf(hook) : value);

const present = (value: Value) => (value === "none" ? undefined : value);

const readNow = (): Value => (refused ? "none" : stored);

const isIn = (hook: Hook, wanted: Phase) => phase[hook] === wanted;

const hears = (hook: Hook, page: Page) =>
  pageOf(hook) === page && phase[hook] !== "off" && (hook !== "second" || secondFollows);

const step = (hook: Hook, signal: StorageSignal<Value>) => {
  const next = storageStep(signal, () => present(defaultOf(hook)));
  return {
    value: next.held.value ?? ("none" as const),
    phase: next.held.owes ? ("owes" as const) : ("kept" as const),
    stores: next.stores,
  };
};

const store = (value: Value, page: Page) => {
  if (refused || stored === value) return;
  stored = value;
  waiting = new Set(pages.filter((each) => each !== page || waiting.has(each)));
};

const afterHearing = (hook: Hook, page: Page, value: Value) => {
  if (!hears(hook, page)) return { value: held[hook], phase: phase[hook] };
  const next = step(hook, { kind: "hear", value: present(value) });
  if (next.stores !== "nothing") throw new Error("hearingStoresNothing");
  if (next.value !== orDefault(value, hook) || next.phase !== "kept") {
    throw new Error("aHookThatHearsKeepsTheValueOrItsDefault");
  }
  return next;
};

const tell = (page: Page, value: Value) => {
  const first = afterHearing("first", page, value);
  const second = afterHearing("second", page, value);
  const elsewhere = afterHearing("elsewhere", page, value);
  held = { first: first.value, second: second.value, elsewhere: elsewhere.value };
  phase = { first: first.phase, second: second.phase, elsewhere: elsewhere.phase };
};

const hold = (hook: Hook, value: Value, now: Phase) => {
  held = {
    first: hook === "first" ? value : held.first,
    second: hook === "second" ? value : held.second,
    elsewhere: hook === "elsewhere" ? value : held.elsewhere,
  };
  phase = {
    first: hook === "first" ? now : phase.first,
    second: hook === "second" ? now : phase.second,
    elsewhere: hook === "elsewhere" ? now : phase.elsewhere,
  };
};

const take = (hook: Hook, signal: StorageSignal<Value>) => {
  const next = step(hook, signal);
  hold(hook, next.value, next.phase);
  if (next.stores === "nothing") return;
  if (next.stores === "value" && next.value === "none") {
    throw new Error("onlyAValueIsStoredAsOne");
  }
  store(next.stores === "value" ? next.value : "none", pageOf(hook));
  tell(pageOf(hook), next.value);
};

export const start = (hook: Hook) => {
  if (phase[hook] !== "off" || (refused && hook === "elsewhere")) return;
  const before = stored;
  take(hook, { kind: "start", value: present(readNow()) });
  if (!isIn(hook, "owes") || held[hook] !== readNow() || stored !== before) {
    throw new Error("aHookStartsWithWhatIsStoredAndOwesItsDefault");
  }
};

export const settle = (hook: Hook) => {
  if (phase[hook] !== "owes") return;
  const now = orDefault(readNow(), hook);
  const before = stored;
  const firstBefore = { value: held.first, phase: phase.first };
  take(hook, {
    kind: "settle",
    held: { value: present(held[hook]), owes: true },
    read: () => present(readNow()),
  });
  if (!isIn(hook, "kept") || held[hook] !== now) {
    throw new Error("aHookThatSettlesTakesWhatIsStoredOrItsDefault");
  }
  if (stored !== (refused ? before : now)) throw new Error("aHookThatSettlesStoresWhatItShows");
  if (now === "none" && (held.first !== firstBefore.value || !isIn("first", firstBefore.phase))) {
    throw new Error("aHookThatSettlesOnNothingTellsNoOther");
  }
};

const setTo = (hook: Hook, value: Value) => {
  if (phase[hook] === "off") return;
  const now = orDefault(value, hook);
  const before = stored;
  take(hook, { kind: "set", value: present(value) });
  if (!isIn(hook, "kept") || held[hook] !== now || stored !== (refused ? before : now)) {
    throw new Error("aHookThatIsSetShowsAndStoresTheValueOrItsDefault");
  }
};

export const set = (hook: Hook) => setTo(hook, hook === "elsewhere" ? "y" : "x");

export const unset = (hook: "first" | "second") => setTo(hook, "none");

export const remove = (hook: Hook) => {
  if (phase[hook] === "off") return;
  const before = stored;
  take(hook, { kind: "remove" });
  if (!isIn(hook, "kept") || held[hook] !== defaultOf(hook)) {
    throw new Error("aHookThatRemovesShowsItsDefault");
  }
  if (stored !== (refused ? before : "none")) throw new Error("aRemovalLeavesNothingStored");
};

const tellFromNoHook = (value: Value) => {
  store(value, "here");
  tell("here", value);
};

export const writeHere = () => tellFromNoHook("x");

export const dropHere = () => tellFromNoHook("none");

export const arrive = (page: Page) => {
  if (!waiting.has(page)) return;
  waiting = new Set(pages.filter((each) => each !== page && waiting.has(each)));
  tell(page, stored);
};

export const aSettledHookWithADefaultIsNeverEmpty = () =>
  hooks.every(
    (hook) => phase[hook] !== "kept" || held[hook] !== "none" || defaultOf(hook) === "none",
  );

export const everyHookShowsWhatIsStoredOnceNothingWaits = () =>
  refused ||
  stored === "none" ||
  hooks.every(
    (hook) => !hears(hook, pageOf(hook)) || waiting.has(pageOf(hook)) || held[hook] === stored,
  );

type Before = { stored: Value };

export const aRefusedStorageNeverChanges = TLA.always(
  (before: Before) => !refused || before.stored === stored,
);

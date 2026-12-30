import {
  loadsOnExpand,
  notLoaded,
  type TreeExpansionEvent,
  treeExpansionAfter,
  type TreeLoad,
  treeLoadAfter,
} from "#/packages/core/src/tree-load-states.ts";

const fresh = notLoaded();

let expanded = false;
let known = false;
let status: TreeLoad["status"] = fresh.status;
let stale = fresh.stale;
let asked = false;
let told: "nothing" | "expand" | "collapse" = "nothing";

const words = { onNodeExpand: "expand", onNodeCollapse: "collapse" } as const;

const loadNow = (): TreeLoad => ({ status, stale });

const needsChildren = () => {
  const needs = loadsOnExpand(loadNow(), !known);
  if (needs !== (stale || !known)) throw new Error("aNodeOpensWithItsChildren");
  return needs;
};

const isLoad = (wantedStatus: TreeLoad["status"], isStale: boolean, rule: string) => {
  if (status !== wantedStatus || stale !== isStale) throw new Error(rule);
};

const hold = (load: TreeLoad) => {
  status = load.status;
  stale = load.stale;
};

const loadIf = (wanted: boolean) => {
  const load = loadNow();
  const next = wanted ? treeLoadAfter(load, "request") : load;
  asked = next !== load;
  if (asked && load.status === "loading") throw new Error("oneLoadAtATime");
  if (asked && load.status === "loaded") throw new Error("aLoadedNodeLoadsNoMore");
  hold(next);
  if (wanted && load.status !== "loading" && load.status !== "loaded") {
    isLoad("loading", false, "aNodeThatIsAskedForLoads");
  } else isLoad(load.status, load.stale, "onlyAnAskedNodeStartsToLoad");
};

const move = (event: TreeExpansionEvent) => {
  const had = { expanded, stale, status };
  const next = treeExpansionAfter(expanded, event);
  const wanted = next.expanded && needsChildren();
  expanded = next.expanded;
  told = next.calls === null ? "nothing" : words[next.calls];
  loadIf(wanted);
  if (expanded !== (event === "toggle" ? !had.expanded : event === "expand")) {
    throw new Error("aNodeOpensAndClosesAsAsked");
  }
  if (told !== (expanded === had.expanded ? "nothing" : expanded ? "expand" : "collapse")) {
    throw new Error("everyChangeIsToldAndNothingElse");
  }
  if (event === "expand" && had.stale && had.status !== "loading" && !asked) {
    throw new Error("anExpandAfterAnInvalidateLoads");
  }
  if (asked && (event === "collapse" || (event === "toggle" && had.expanded))) {
    throw new Error("aCollapseLoadsNothing");
  }
};

const ends = (event: "resolve" | "reject" | "invalidate") => {
  const had = loadNow();
  hold(treeLoadAfter(had, event));
  if (event === "resolve") {
    isLoad(had.stale ? "idle" : "loaded", had.stale, "aLoadEndsLoadedUnlessItIsStale");
  } else if (event === "reject") {
    isLoad("failed", had.stale, "aLoadThatFailsSaysSo");
  } else {
    isLoad(had.status === "loading" ? "loading" : "idle", true, "anInvalidateKeepsARunningLoad");
  }
  asked = false;
  told = "nothing";
};

export const expand = () => {
  move("expand");
};

export const collapse = () => {
  move("collapse");
};

export const toggle = () => {
  move("toggle");
};

export const expandAll = () => {
  const wanted = needsChildren();
  expanded = true;
  told = "nothing";
  loadIf(wanted);
};

export const load = () => {
  told = "nothing";
  loadIf(true);
};

export const resolveWithChildren = () => {
  if (status !== "loading") return;
  ends("resolve");
  known = true;
};

export const resolveWithout = () => {
  if (status === "loading") ends("resolve");
};

export const reject = () => {
  if (status === "loading") ends("reject");
};

export const invalidate = () => {
  ends("invalidate");
};

export const aStaleNodeIsNeverCalledLoaded = () => !stale || status !== "loaded";

export const aNewNodeIsNotLoaded = () => {
  const node = notLoaded();
  return node.status === "idle" && node.stale === false;
};

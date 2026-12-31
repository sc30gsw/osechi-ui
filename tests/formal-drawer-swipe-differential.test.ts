import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { swipeEnd } from "#/packages/core/src/drawer-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { drawerSwipeSuccessors } from "#/tests/support/formal-drawer-swipe-successors.ts";

const model = formalModels.drawerSwipe;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test("TLC passes one Drawer that a finger swipes and reaches 87 states: with one place to rest or two, and an app that closes it or keeps it open", async () => {
  expect((await graph()).states.size).toBe(87);
});

test("the drawer swipe model takes, from each state it reaches, the steps that the kernel in packages/core/src/drawer-states.ts gives for a press, a move, a release, a pointer the browser takes and a snap point the app asks for", async () => {
  expect(disagreementsOf(await graph(), model, drawerSwipeSuccessors)).toEqual([]);
});

test("the drawer swipe model disagrees with a kernel that closes only past the threshold and forgets a flick", async () => {
  const forgetsAFlick: typeof swipeEnd = (last, at, extent) =>
    swipeEnd({ ...last, speed: 0 }, at, extent);

  expect(
    disagreementsOf(await graph(), model, (vars) => drawerSwipeSuccessors(vars, forgetsAFlick)),
  ).not.toEqual([]);
});

test.for([
  {
    breaks: "a Drawer that the app keeps open stays where the finger left it",
    from: "IF refuses THEN Rest ELSE offset",
    to: "offset",
    rule: "aDrawerAtRestIsAtItsSnapPoint",
  },
  {
    breaks: "a finger at rest closes the Drawer before a quarter of its size",
    from: "4 * offset >= Size",
    to: "offset >= 1",
    rule: "aStillFingerClosesOnlyPastAQuarter",
  },
  {
    breaks: "a press given up leaves the Drawer moved",
    from: "/\\ offset' = Rest\n",
    to: "/\\ UNCHANGED offset\n",
    rule: "aDrawerAtRestIsAtItsSnapPoint",
  },
])("TLC refuses the drawer swipe model when $breaks", async ({ from, to, rule }) => {
  const source = readFileSync(join(repositoryRoot, model), "utf8");
  expect(source).toContain(from);

  expect((await runTlc(model, { source: source.replace(from, to) })).rule).toBe(rule);
});

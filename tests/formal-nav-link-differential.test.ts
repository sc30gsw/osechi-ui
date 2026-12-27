import { expect, test } from "vite-plus/test";
import { navLinkOutcome } from "#/packages/core/src/nav-link-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { navLinkSuccessors } from "#/tests/support/formal-nav-link-successors.ts";

const model = formalModels.navLink;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes NavLink and reaches 100 states: a link that its app owns or not, a button or not, disabled or not, open or closed, the state its app is asked for, the handler that the last press called, and whether the last press stopped the browser's own action",
  { tags: ["rule:restated-model-nav-link-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(100);
  },
);

test(
  "the nav link model takes, from each state it reaches, the steps that the kernel in packages/core/src/nav-link-states.ts gives for a click, a Space, a held Space and a press that a handler prevents",
  { tags: ["rule:restated-model-nav-link-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, navLinkSuccessors)).toEqual([]);
  },
);

test(
  "the nav link model disagrees with a kernel that toggles on the Space of a button, whose click would then toggle it back",
  { tags: ["rule:restated-model-nav-link-tied"] },
  async () => {
    const togglesTwice: typeof navLinkOutcome = (press, pressed) =>
      navLinkOutcome(press, { ...pressed, button: false });

    expect(
      disagreementsOf(await graph(), model, (vars) => navLinkSuccessors(vars, togglesTwice)),
    ).not.toEqual([]);
  },
);

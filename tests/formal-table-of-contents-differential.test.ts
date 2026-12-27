import { expect, test } from "vite-plus/test";
import { shownHeadings } from "#/packages/core/src/table-of-contents-states.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { tableOfContentsSuccessors } from "#/tests/support/formal-table-of-contents-successors.ts";

const model = formalModels.tableOfContents;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes TableOfContents and reaches 284 states: the headings its app gave at first and those on the page, whether the headings were read, the controls it shows, the heading at the top of the page, the active control and the one that has the focus",
  { tags: ["rule:restated-model-table-of-contents-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(284);
  },
);

test(
  "the table of contents model takes, from each state it reaches, the steps that the kernel in packages/core/src/table-of-contents-states.ts gives for a reading, a scroll, a heading that comes or goes and a press",
  { tags: ["rule:restated-model-table-of-contents-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, tableOfContentsSuccessors)).toEqual([]);
  },
);

test(
  "the table of contents model disagrees with a kernel that makes every control again when the headings are read",
  { tags: ["rule:restated-model-table-of-contents-tied"] },
  async () => {
    const madeAgain: typeof shownHeadings = (headings) =>
      shownHeadings(headings).map((heading, index) => ({
        ...heading,
        key: headings.read === undefined ? heading.key : `${heading.data.id}-${index}`,
      }));

    expect(
      disagreementsOf(await graph(), model, (vars) => tableOfContentsSuccessors(vars, madeAgain)),
    ).not.toEqual([]);
  },
);

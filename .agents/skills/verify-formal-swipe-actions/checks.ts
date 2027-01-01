import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/swipe-actions/SwipeActions.tla.ts";
const kernel = "packages/core/src/swipe-row-states.ts";
const primitive = "packages/core/src/swipe-rows.ts";
const list = "packages/animated/src/SwipeActions.tsx";
const page = "packages/core/tests/swipe-actions-model.browser.test.tsx";
const takes = "takes each request";
const refuses = "refuses each request";

const modelRun = (rule: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying: rule }] },
  }) as const;
const pageRun = (...apps: readonly string[]) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: {
      fail: apps.map((app) => ({
        file: page,
        test: `every step the SwipeActions model takes in an app that ${app} opens, leaves, asks and focuses as the model says`,
      })),
    },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a row that leaves can be open",
      why: "A row on its way out must not show its actions when the app asks for them.",
      edits: [
        {
          file: kernel,
          replace: "  return asked !== null && isLeaving(rows, asked.key) ? null : asked;",
          with: "  return rows && asked;",
        },
      ],
      steps: [modelRun("aRowThatLeavesShowsNoActions")],
    },
    {
      name: "every press reaches the content",
      why: "A press on the open row must only close it, so that a link in it is not followed by mistake.",
      edits: [
        {
          file: kernel,
          replace: "rows.open?.key === key;",
          with: "rows.open?.key === key && false;",
        },
      ],
      steps: [modelRun("onlyAPressOnTheOpenRowIsKeptFromItsContent")],
    },
    {
      name: "a refused request leaves the actions reachable",
      why: "An arrow key that the app refuses must leave the hidden actions out of reach.",
      edits: [
        {
          file: primitive,
          replace: "      for (const [shelf] of hidden) shelf.inert = true;\n",
          with: "",
        },
      ],
      steps: [pageRun(refuses)],
    },
    {
      name: "a row that the app makes again while it leaves never ends its pull",
      why: "An app that fetches its data again replaces the row that leaves, and the new row must run the action and come back.",
      edits: [
        {
          file: list,
          replace:
            "    if (unfinished.has(joinedAs)) queueMicrotask(() => finishes(row, joinedAs));\n",
          with: "",
        },
      ],
      steps: [pageRun(takes, refuses)],
    },
    {
      name: "a row that the app puts back after a full pull still leaves",
      why: "An app that undoes a full pull puts the row back under the same value, and it must be there again.",
      edits: [
        {
          file: list,
          replace: "          comesBack(key);\n",
          with: "",
        },
      ],
      steps: [pageRun(takes, refuses)],
    },
  ],
});

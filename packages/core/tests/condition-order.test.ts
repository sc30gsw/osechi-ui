import { expect, test } from "vite-plus/test";
import { libraryOutputs } from "#/tests/built-library.ts";
import { atomicRules, conditionsOutOfOrder, overtakenConditions } from "#/tests/condition-order.ts";

test.each(libraryOutputs)(
  "in $folder, of the conditions of one property that hold together, the one written last wins",
  (output) => {
    expect(conditionsOutOfOrder(output)).toEqual([]);
  },
);

const layered = (first: string, second = "") => `@layer one{${first}}@layer two{${second}}`;

test.each([
  {
    given: "a rule StyleX put later by its text",
    css: layered(".b[data-disabled]{cursor:no-drop}.a[data-pointer]{cursor:pointer}"),
    problems: [
      "[data-pointer] {cursor:pointer} wins over [data-disabled] {cursor:no-drop}, which is written after it.",
    ],
  },
  {
    given: "a condition of a higher rank",
    css: layered(".b:disabled{cursor:no-drop}", ".a[data-pointer]{cursor:pointer}"),
    problems: [
      "[data-pointer] {cursor:pointer} wins over :disabled {cursor:no-drop}, which is written after it.",
    ],
  },
  {
    given: "a more specific selector",
    css: layered(".a[data-a][data-c]{cursor:pointer}.b[data-b]{cursor:no-drop}"),
    problems: [
      "[data-a][data-c] {cursor:pointer} wins over [data-b] {cursor:no-drop}, which is written after it.",
    ],
  },
  {
    given: "a condition that excludes the other",
    css: layered(
      ".b[data-disabled]{cursor:no-drop}.a[data-pointer]:not(:disabled, [data-disabled]){cursor:pointer}",
    ),
    problems: [],
  },
  {
    given: "two values of one attribute",
    css: layered('.b[data-size="a"]{cursor:no-drop}.a[data-size="b"]{cursor:pointer}'),
    problems: [],
  },
  {
    given: "two places among siblings",
    css: layered(".b:nth-child(2){cursor:no-drop}.a:nth-child(1){cursor:pointer}"),
    problems: [],
  },
  {
    given: "a place among siblings that is even",
    css: layered(".b:nth-child(2){cursor:no-drop}.a:nth-child(even){cursor:pointer}"),
    problems: [
      ":nth-child(even) {cursor:pointer} wins over :nth-child(2) {cursor:no-drop}, which is written after it.",
    ],
  },
  {
    given: "the same value under both conditions",
    css: layered(".b[data-disabled]{cursor:pointer}.a[data-pointer]{cursor:pointer}"),
    problems: [],
  },
  {
    given: "a rule that wins and is written last",
    css: layered(".a[data-pointer]{cursor:pointer}.b[data-disabled]{cursor:no-drop}"),
    problems: [],
  },
])("$given gives $problems.length problem(s)", ({ css, problems }) => {
  expect(overtakenConditions(atomicRules(css), ["a", "b"])).toEqual(problems);
});

test("a third condition for both together settles two that would compete", () => {
  const css = layered(
    ".b[data-b]{cursor:no-drop}.a[data-a]{cursor:pointer}",
    ".c[data-a][data-b]{cursor:help}",
  );

  expect(overtakenConditions(atomicRules(css), ["a", "b", "c"])).toEqual([]);
});

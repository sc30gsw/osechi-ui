import { join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { descendants, parseAll, parseText, ts } from "#/scripts/syntax.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const isWaitFor = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  ts.isIdentifier(node.expression) &&
  node.expression.text === "waitFor";

const expectsVisible = (node: ts.Node): boolean =>
  ts.isPropertyAccessExpression(node) &&
  node.name.text === "toBeVisible" &&
  !(ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "not");

const endOfTransition = /^on\w*(?:TransitionEnd|Entered|Exited)$/;

const expectsTransitionEnd = (node: ts.Node): boolean =>
  ts.isPropertyAccessExpression(node) && endOfTransition.test(node.name.text);

const waitsInSeconds = (source: ts.SourceFile): boolean =>
  descendants(source).some(
    (node) =>
      isWaitFor(node) &&
      descendants(node).some((each) => expectsVisible(each) || expectsTransitionEnd(each)),
  );

const storyFiles = trackedFiles().filter((file) =>
  matchesGlob(file, "apps/storybook/**/*.{ts,tsx}"),
);

test(
  "no story waits a number of seconds for a part to be visible or a transition to end, so a machine that draws slowly fails none: drawnIn and calledIn of popover-plays.ts count drawn frames",
  { tags: ["rule:story-waits-in-frames"] },
  () => {
    expect(storyFiles).toContain("apps/storybook/src/Tooltip.stories.tsx");
    const sources = parseAll(storyFiles.map((file) => join(repositoryRoot, file)));

    expect(
      sources.flatMap((source, index) => (waitsInSeconds(source) ? [storyFiles[index] ?? ""] : [])),
    ).toEqual([]);
  },
);

test.for([
  ["a bare wait", "await waitFor(() => expect(found).toBeVisible());", true],
  ["a longer wait", "await waitFor(() => expect(found).toBeVisible(), { timeout: 3000 });", true],
  [
    "a wait for the end of a transition",
    "await waitFor(() => expect(args.onExited).toHaveBeenCalledOnce());",
    true,
  ],
  [
    "a wait for another handler",
    "await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());",
    false,
  ],
  ["a wait for a part to hide", "await waitFor(() => expect(found).not.toBeVisible());", false],
  ["a wait in drawn frames", "await drawnIn(found);", false],
] as const)("the rule judges %s", ([, code, refused]) => {
  expect(waitsInSeconds(parseText(`${code}\n`, ".ts"))).toBe(refused);
});

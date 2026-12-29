import { expect, test } from "vite-plus/test";
import { withConstantCallbacks } from "#/scripts/wrapped-callbacks.ts";

test("a callback that StrykerJS put in a condition is marked as a constant, so that Solid does not compile it as a value that can change, and nothing else is marked", () => {
  const instrumented = `<For each={stryMutAct_9fa48("1") ? [] : (stryCov_9fa48("1"), rows())}>
  {stryMutAct_9fa48("2") ? () => undefined : (stryCov_9fa48("2"), (row) => <tr title={row()} />)}
</For>`;
  expect(withConstantCallbacks(instrumented)).toBe(
    instrumented.replace('{stryMutAct_9fa48("2")', '{/*@static*/ stryMutAct_9fa48("2")'),
  );
});

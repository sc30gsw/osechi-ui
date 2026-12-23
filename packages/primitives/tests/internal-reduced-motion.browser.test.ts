import { expect, test } from "vite-plus/test";
import { prefersReducedMotion, reducedMotionQuery } from "#/src/internal-reduced-motion.ts";
import "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test.each([
  ["matches", { matches: true }, true],
  ["does not match", { matches: false }, false],
])("a media query list that %s is the answer", (_name, list, answer) => {
  const asked: string[] = [];
  const restore = replaced(window, "matchMedia", ((query: string) => {
    asked.push(query);
    return list;
  }) as typeof window.matchMedia);

  expect([prefersReducedMotion(), asked]).toEqual([answer, [reducedMotionQuery]]);
  restore();
});

test("a browser with no matchMedia prefers nothing", () => {
  const restore = replaced(window, "matchMedia", undefined);

  expect(prefersReducedMotion()).toBe(false);
  restore();
});

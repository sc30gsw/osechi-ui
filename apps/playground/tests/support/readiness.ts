import { hydratedMark } from "#/src/hydrated-mark.ts";

export const pageDidNotBecomeReady = "the page did not become ready";

export const hydrationTimeout = 10_000;

export const raisedBeforeItsMark = `it raised an error before its client script marked <html> with ${hydratedMark}`;

export function whatThePageSaid(said: readonly string[]): string {
  return `The page said: ${said.join(" | ") || "nothing"}`;
}

export function notReady(timeout: number, said: readonly string[], cause: unknown): Error {
  return new Error(
    `${pageDidNotBecomeReady}: its client script has not marked <html> with ${hydratedMark} within ${timeout} ms, so it has not hydrated the page. ${whatThePageSaid(said)}`,
    { cause },
  );
}

export function raisedBeforeHydrating(said: readonly string[], cause: Error): Error {
  return new Error(
    `${pageDidNotBecomeReady}: ${raisedBeforeItsMark}, so it has not hydrated the page. ${whatThePageSaid(said)}`,
    { cause },
  );
}

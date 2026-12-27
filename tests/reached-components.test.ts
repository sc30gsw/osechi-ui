import { afterEach, expect, test, vi } from "vite-plus/test";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function whenPlayed(stories: string | undefined) {
  vi.resetModules();
  vi.stubEnv("OSECHI_PLAYED_STORIES", stories);
  const { everyStoryIsPlayed, isPlayed } = await import("#/tests/support/reached-components.ts");
  return [everyStoryIsPlayed, isPlayed("Card.stories.tsx"), isPlayed("Other.stories.tsx")];
}

test("a run that is given no list plays every story, and one that is given a list plays only what it holds, even when it is empty", async () => {
  expect(await whenPlayed(undefined)).toEqual([true, true, true]);
  expect(await whenPlayed("Card.stories.tsx")).toEqual([false, true, false]);
  expect(await whenPlayed("")).toEqual([false, false, false]);
});

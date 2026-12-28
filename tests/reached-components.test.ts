import { afterEach, expect, test, vi } from "vite-plus/test";
import { onlyTheStories, playedStoriesVariable } from "#/scripts/repository.ts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function whenGiven(stories: string) {
  vi.resetModules();
  vi.stubEnv(playedStoriesVariable, stories);
  const { everyStoryIsPlayed, isPlayed } = await import("#/tests/support/reached-components.ts");
  return [everyStoryIsPlayed, isPlayed("Card.stories.tsx"), isPlayed("Other.stories.tsx")];
}

test("a run that is given no list plays every story, and one that is given a list plays only what it holds, even when it holds none", async () => {
  expect(await whenGiven("")).toEqual([true, true, true]);
  expect(await whenGiven(onlyTheStories(["Card.stories.tsx"]))).toEqual([false, true, false]);
  expect(await whenGiven(onlyTheStories([]))).toEqual([false, false, false]);
});

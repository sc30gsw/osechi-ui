import { join } from "node:path";
import { beforeAll, expect, test } from "vite-plus/test";
import { repositoryRoot } from "../../../scripts/repository.ts";
import { componentExports, library } from "../../../packages/core/tests/built-library.ts";
import { type IndexedStoryFile, indexedStoryFiles } from "#/tests/support/stories.ts";

type StoryModule = { default?: { component?: unknown } };

const builtByName: Record<string, unknown> = library;
const indexTimeout = 60_000;
let indexed: IndexedStoryFile[] = [];

beforeAll(async () => {
  indexed = await indexedStoryFiles();
}, indexTimeout);

test("every component the built library exports is the component of a story Storybook indexes, and every file of such a story names a component", async () => {
  const components = componentExports();
  const files = indexed.map(({ file }) => file);
  const storied = await Promise.all(
    files.map(async (file) => ({
      file,
      component: ((await import(join(repositoryRoot, file))) as StoryModule).default?.component,
    })),
  );
  const unstoried = components
    .filter((name) => !storied.some(({ component }) => component === builtByName[name]))
    .map(
      (name) =>
        `${name}: add a story file to apps/storybook/src whose default export names ${name}, or the static member that holds it, such as Grid.Col, as its component.`,
    );
  const strays = storied
    .filter(({ component }) => !components.some((name) => builtByName[name] === component))
    .map(
      ({ file }) =>
        `${file}: its default export names no component of the built library as its component.`,
    );

  expect(components.length).toBeGreaterThan(0);
  expect([...unstoried, ...strays]).toEqual([]);
});

const configuratorStory = "Configurator";

test("every story file of a component opens with the story that shows its configurator", async () => {
  const opening = await Promise.all(
    indexed.map(async ({ file, stories }) => ({
      file,
      first: [...stories][0],
      title: (
        (await import(join(repositoryRoot, file))) as StoryModule & {
          default?: { title?: string };
        }
      ).default?.title,
    })),
  );
  const problems = opening
    .filter(({ title }) => title === undefined)
    .filter(({ first }) => first !== configuratorStory)
    .map(
      ({ file, first }) =>
        `${file}: its first story is ${first}; export const ${configuratorStory}: Story = configuratorOf(meta) first, from "#/configurator-story.tsx".`,
    );

  expect(opening.length).toBeGreaterThan(0);
  expect(problems).toEqual([]);
});

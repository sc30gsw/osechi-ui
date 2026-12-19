import { join } from "node:path";
import { beforeAll, expect, test } from "vite-plus/test";
import { repositoryRoot } from "../../../scripts/repository.ts";
import { componentExports, library } from "../../../packages/core/tests/built-library.ts";
import { isValue, sameValue } from "../../configurator/src/element.ts";
import { initials } from "../../configurator/tests/support/inputs.ts";
import { type IndexedStoryFile, indexedStoryFiles } from "#/tests/support/stories.ts";

type StoryModule = {
  default?: { component?: unknown; title?: string; args?: Record<string, unknown> };
  Configurator?: { args?: Record<string, unknown> };
};

const builtByName: Record<string, unknown> = library;
const indexTimeout = 60_000;
let indexed: IndexedStoryFile[] = [];

beforeAll(async () => {
  indexed = await indexedStoryFiles();
}, indexTimeout);

test(
  "every component the built library exports is the component of a story Storybook indexes, and every file of such a story names a component",
  { tags: ["rule:components-library-exports"] },
  async () => {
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
  },
);

const configuratorStory = "Configurator";

test(
  "every story file of a component opens with the story that shows its configurator, and its value args match the configurator's test initials",
  { tags: ["rule:code-configurator-prints-renders", "rule:story-file-component-opens"] },
  async () => {
    const components = componentExports();
    const opening = await Promise.all(
      indexed.map(async ({ file, stories }) => {
        const module = (await import(join(repositoryRoot, file))) as StoryModule;
        const meta = module.default;
        const name = components.find((exported) => builtByName[exported] === meta?.component);
        return {
          file,
          name,
          first: [...stories][0],
          title: meta?.title,
          args: Object.fromEntries(
            Object.entries({ ...meta?.args, ...module.Configurator?.args }).filter(([, value]) =>
              isValue(value),
            ),
          ),
        };
      }),
    );
    const componentFiles = opening.filter(({ title }) => title === undefined);
    const problems = [
      ...componentFiles
        .filter(({ first }) => first !== configuratorStory)
        .map(
          ({ file, first }) =>
            `${file}: its first story is ${first}; export const ${configuratorStory}: Story = configuratorOf(meta) first, from "#/configurator-story.tsx".`,
        ),
      ...componentFiles.flatMap(({ file, name, args }) => {
        if (name === undefined) return [];
        const expected = Reflect.get(initials, name) ?? {};
        return sameValue(expected, args)
          ? []
          : [
              `${file} (${name}): initials in apps/configurator/tests/support/initials/${name}.ts (${JSON.stringify(expected)}) differ from the Configurator story's effective args (${JSON.stringify(args)}).`,
            ];
      }),
    ];

    expect(opening.length).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  },
);

import { dirname, join } from "node:path";
import type { Plugin, ViteDevServer } from "vite-plus";
import {
  type ComponentProp,
  type Control,
  type LibraryProp,
  type Option,
  forgetComponentProps,
  libraryComponentProps,
  libraryEntry,
  librarySourcesOf,
} from "#/scripts/component-props.ts";
import { insideOf } from "#/scripts/subpath.ts";
import { sceneDirectory, sceneFilesIn, scenesIn } from "#/scripts/configurator-scenes.ts";
import { storybookAppManifest } from "#/scripts/release-sources.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import type { PropSpec } from "#/apps/configurator/src/spec.ts";

type StoryControl = {
  readonly control: false | { readonly type: Exclude<Control["type"], false> };
  readonly options?: readonly Option[];
};

type Summary = { readonly summary: string };

export type GeneratedArgType = StoryControl & {
  readonly description: string;
  readonly type: { readonly name: "other"; readonly value: string; readonly required: boolean };
  readonly table: {
    readonly category: string;
    readonly type: Summary;
    readonly defaultValue?: Summary;
  };
};

export const storyControlsModule = "virtual:story-controls";
export const libraryModule = "@osechi/core";

const resolvedStoryControlsModule = `\0${storyControlsModule}`;
const storybookManifest = join(repositoryRoot, storybookAppManifest);

function storyControlOf({ control }: ComponentProp): StoryControl {
  if (control.type === false) return { control: false };
  if (control.type === "select") return { control: { type: "select" }, options: control.options };
  return { control: { type: control.type } };
}

function argTypeOf(prop: ComponentProp): GeneratedArgType {
  return {
    ...storyControlOf(prop),
    description: prop.description,
    type: { name: "other", value: prop.type, required: prop.required },
    table: {
      category: prop.declaredBy,
      type: { summary: prop.type },
      ...(prop.defaultValue === undefined ? {} : { defaultValue: { summary: prop.defaultValue } }),
    },
  };
}

function specOf(prop: LibraryProp): PropSpec {
  const defaultValue: unknown =
    prop.defaultValue === undefined ? undefined : JSON.parse(prop.defaultValue);
  return {
    name: prop.name,
    group: prop.declaredBy,
    shared: prop.shared,
    type: prop.type,
    description: prop.description,
    required: prop.required,
    ...storyControlOf(prop),
    ...(isOption(defaultValue) ? { defaultValue } : {}),
    literals: prop.literals,
    open: prop.open,
    ...(prop.scale === undefined ? {} : { scale: prop.scale }),
    ...(prop.color === undefined ? {} : { color: prop.color }),
    ...(prop.entries === undefined ? {} : { entries: prop.entries }),
  };
}

function isOption(value: unknown): value is Option {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

export function specsOfEachComponent(
  entry: string = libraryEntry,
): Record<string, readonly PropSpec[]> {
  return Object.fromEntries(
    Object.entries(libraryComponentProps(entry)).map(([component, props]) => [
      component,
      props.map(specOf),
    ]),
  );
}

export function unprintedPropsOf(component: string, entry: string = libraryEntry): Set<string> {
  return new Set(
    (libraryComponentProps(entry)[component] ?? [])
      .filter(({ control }) => control.type === false)
      .map(({ name }) => name),
  );
}

export function argTypesOfEachComponent(
  entry: string = libraryEntry,
): Record<string, Record<string, GeneratedArgType>> {
  return Object.fromEntries(
    Object.entries(libraryComponentProps(entry)).map(([component, props]) => [
      component,
      Object.fromEntries(props.map((prop) => [prop.name, argTypeOf(prop)])),
    ]),
  );
}

function storyControlsSource(library: string, entry: string, scenes: string): string {
  const specs = specsOfEachComponent(entry);
  return `import * as library from ${JSON.stringify(library)};

const argTypesOfEachComponent = ${JSON.stringify(argTypesOfEachComponent(entry))};

const specsOfEachComponent = ${JSON.stringify(specs)};

const scenesOfEachComponent = ${JSON.stringify(scenesIn(scenes, (component) => unprintedPropsOf(component, entry), new Set(Object.keys(specs))))};

function exportedNameOf(component) {
  return Object.keys(argTypesOfEachComponent).find((exported) => library[exported] === component);
}

function nameOf(component, takenBy) {
  const name = exportedNameOf(component);
  if (name === undefined) {
    throw new Error(\`\${takenBy} takes a component that ${libraryModule} exports.\`);
  }
  return name;
}

export function argTypesOf(component) {
  return structuredClone(argTypesOfEachComponent[nameOf(component, "argTypesOf")]);
}

export const configuredComponents = Object.keys(specsOfEachComponent);

export function exportNameOf(component) {
  return nameOf(component, "exportNameOf");
}

export function specOf(component) {
  return structuredClone(specsOfEachComponent[nameOf(component, "specOf")]);
}

export function requiredPropsOf(component) {
  return (specsOfEachComponent[exportedNameOf(component)] ?? [])
    .filter(({ required }) => required)
    .map(({ name }) => name);
}

export function sceneOf(component) {
  const scene = scenesOfEachComponent[nameOf(component, "sceneOf")];
  return scene === undefined ? undefined : structuredClone(scene);
}
`;
}

export function storyControls(
  entry: string = libraryEntry,
  scenes: string = sceneDirectory,
): Plugin {
  const isLibrarySource = (file: string) => insideOf(dirname(entry), file);
  const isScene = (file: string) => insideOf(scenes, file);
  let server: ViteDevServer | undefined;
  return {
    name: "osechi:story-controls",
    configureServer(started) {
      server = started;
    },
    resolveId: (id) => (id === storyControlsModule ? resolvedStoryControlsModule : undefined),
    async load(id) {
      if (id !== resolvedStoryControlsModule) return undefined;
      const library = await this.resolve(libraryModule, storybookManifest);
      if (!library)
        throw new Error(`${storybookManifest}: ${libraryModule} does not resolve here.`);
      for (const source of [...librarySourcesOf(entry), ...sceneFilesIn(scenes)]) {
        this.addWatchFile(source);
      }
      return storyControlsSource(library.id, entry, scenes);
    },
    watchChange(id) {
      if (!isLibrarySource(id) && !isScene(id)) return;
      if (isLibrarySource(id)) forgetComponentProps([id]);
      for (const environment of Object.values(server?.environments ?? {})) {
        const served = environment.moduleGraph.getModuleById(resolvedStoryControlsModule);
        if (served) environment.moduleGraph.invalidateModule(served);
      }
    },
  };
}

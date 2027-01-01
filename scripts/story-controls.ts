import { dirname, join } from "node:path";
import type { Plugin, ViteDevServer } from "vite-plus";
import {
  type ComponentProp,
  type Control,
  type LibraryEntries,
  type LibraryProp,
  type Option,
  forgetComponentProps,
  libraryComponentProps,
  libraryEntries,
  librarySourcesOf,
  packageOfEachComponent,
} from "#/scripts/component-props.ts";
import { componentPackages } from "#/scripts/libraries.ts";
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
export const libraryModules = componentPackages.map(({ name }) => name);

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
    ...(prop.shape === undefined || prop.shared || prop.entries !== undefined
      ? {}
      : { shape: prop.shape }),
  };
}

function isOption(value: unknown): value is Option {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

export function specsOfEachComponent(
  entries: LibraryEntries = libraryEntries,
): Record<string, readonly PropSpec[]> {
  return Object.fromEntries(
    Object.entries(libraryComponentProps(entries)).map(([component, props]) => [
      component,
      props.map(specOf),
    ]),
  );
}

export function unprintedPropsOf(
  component: string,
  entries: LibraryEntries = libraryEntries,
): Set<string> {
  return new Set(
    (libraryComponentProps(entries)[component] ?? [])
      .filter(({ control }) => control.type === false)
      .map(({ name }) => name),
  );
}

export function argTypesOfEachComponent(
  entries: LibraryEntries = libraryEntries,
): Record<string, Record<string, GeneratedArgType>> {
  return Object.fromEntries(
    Object.entries(libraryComponentProps(entries)).map(([component, props]) => [
      component,
      Object.fromEntries(props.map((prop) => [prop.name, argTypeOf(prop)])),
    ]),
  );
}

function storyControlsSource(
  libraries: readonly string[],
  entries: LibraryEntries,
  scenes: string,
): string {
  const specs = specsOfEachComponent(entries);
  return `${libraries.map((library, at) => `import * as library${at} from ${JSON.stringify(library)};`).join("\n")}

export const exportedComponents = { ${libraries.map((_, at) => `...library${at}`).join(", ")} };

const argTypesOfEachComponent = ${JSON.stringify(argTypesOfEachComponent(entries))};

const specsOfEachComponent = ${JSON.stringify(specs)};

const packages = ${JSON.stringify(packageOfEachComponent(entries))};

const scenesOfEachComponent = ${JSON.stringify(scenesIn(scenes, (component) => unprintedPropsOf(component, entries), new Set(Object.keys(specs))))};

function exportedNameOf(component) {
  return Object.keys(argTypesOfEachComponent).find((exported) => exportedComponents[exported] === component);
}

function nameOf(component, takenBy) {
  const name = exportedNameOf(component);
  if (name === undefined) {
    throw new Error(\`\${takenBy} takes a component that ${libraryModules.join(" or ")} exports.\`);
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

export function packageNameOf(component) {
  return packages[nameOf(component, "packageNameOf")];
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
  entries: LibraryEntries = libraryEntries,
  scenes: string = sceneDirectory,
): Plugin {
  const isLibrarySource = (file: string) => entries.some((entry) => insideOf(dirname(entry), file));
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
      const libraries = await Promise.all(
        libraryModules.map(async (name) => {
          const library = await this.resolve(name, storybookManifest);
          if (!library) throw new Error(`${storybookManifest}: ${name} does not resolve here.`);
          return library.id;
        }),
      );
      for (const source of [...librarySourcesOf(entries), ...sceneFilesIn(scenes)]) {
        this.addWatchFile(source);
      }
      return storyControlsSource(libraries, entries, scenes);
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

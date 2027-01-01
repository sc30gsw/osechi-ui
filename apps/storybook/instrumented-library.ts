import { join } from "node:path";
import type { Plugin } from "vite-plus";
import {
  type ComponentProp,
  libraryComponentProps,
  libraryStaticParts,
  packageOfEachComponent,
} from "../../scripts/component-props.ts";
import { behaviourProps } from "../../scripts/component-spec.ts";
import { libraryModules } from "../../scripts/story-controls.ts";

const instrumentedPrefix = "\0instrumented:";
const recorder = join(import.meta.dirname, "story-records.ts");
const testMode = "test";

function takesALiteralAndNoElement({ kinds, values }: ComponentProp): boolean {
  return values !== undefined || (kinds.has("literal") && !kinds.has("function"));
}

function takesAnElement({ kinds, values }: ComponentProp): boolean {
  return (
    values === undefined &&
    kinds.has("function") &&
    [...kinds].some((kind) => kind !== "function" && kind !== "absent")
  );
}

function instrumentedSource(libraryModule: string): string {
  const packages = packageOfEachComponent();
  const isOfTheLibrary = ([name]: readonly [string, unknown]) => packages[name] === libraryModule;
  const behaviour = behaviourProps();
  const read = Object.fromEntries(
    Object.entries(libraryComponentProps())
      .filter(isOfTheLibrary)
      .map(([name, props]) => [
        name,
        {
          values: props.filter(takesALiteralAndNoElement).map((prop) => prop.name),
          elements: [
            ...new Set(["children", ...props.filter(takesAnElement).map((prop) => prop.name)]),
          ],
          substitutes: Object.fromEntries(
            props.flatMap(({ name: prop, substitute }) =>
              substitute !== undefined && behaviour[name]?.includes(prop)
                ? [[prop, substitute]]
                : [],
            ),
          ),
        },
      ]),
  );
  const staticParts = Object.fromEntries(
    Object.entries(libraryStaticParts()).filter(isOfTheLibrary),
  );
  const components = Object.keys(read);
  return [
    `import * as library from ${JSON.stringify(libraryModule)};`,
    `import { instrumented } from ${JSON.stringify(recorder)};`,
    `export * from ${JSON.stringify(libraryModule)};`,
    `const recorded = instrumented(library, ${JSON.stringify(read)}, ${JSON.stringify(staticParts)});`,
    ...components.map((name) => `export const ${name} = recorded[${JSON.stringify(name)}];`),
    "",
  ].join("\n");
}

export function instrumentedLibrary(): Plugin {
  return {
    name: "osechi:instrumented-library",
    enforce: "pre",
    apply: (_, { mode }) => mode === testMode,
    buildStart() {
      behaviourProps();
    },
    resolveId(source, importer) {
      if (source.startsWith(instrumentedPrefix)) return source;
      const instrumented = `${instrumentedPrefix}${source}`;
      return libraryModules.includes(source) && importer !== instrumented
        ? instrumented
        : undefined;
    },
    load: (id) =>
      id.startsWith(instrumentedPrefix)
        ? instrumentedSource(id.slice(instrumentedPrefix.length))
        : undefined,
  };
}

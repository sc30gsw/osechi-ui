import type { Renders } from "#/src/spec.ts";

const demos = import.meta.glob<Renders | undefined>("../scenes/*.tsx", {
  eager: true,
  import: "Demo",
});

export function fileNameOf(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1, path.lastIndexOf("."));
}

function demoEntryOf([path, demo]: [string, Renders | undefined]): [string, Renders] {
  if (demo === undefined) {
    throw new Error(`apps/configurator/${path.slice("../".length)}: export the scene as Demo.`);
  }
  return [fileNameOf(path), demo];
}

export const sceneRenders: Readonly<Record<string, Renders>> = Object.fromEntries(
  Object.entries(demos).map(demoEntryOf),
);

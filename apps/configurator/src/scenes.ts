import type { Renders } from "#/src/spec.ts";

const demos = import.meta.glob<Renders>("../scenes/*.tsx", { eager: true, import: "Demo" });

function exportNameOf(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1, -".tsx".length);
}

/** The scene each part, compound or stateful component is shown in, by its export name: the `Demo` of each module in `apps/configurator/scenes`, named for the export. */
export const sceneRenders: Readonly<Record<string, Renders>> = Object.fromEntries(
  Object.entries(demos).map(([path, demo]) => [exportNameOf(path), demo]),
);

import { appShellVariables } from "#/src/AppShell.variables.ts";
import { flexVariables } from "#/src/Flex.variables.ts";
import { gridVariables } from "#/src/Grid.variables.ts";
import { gridColVariables } from "#/src/GridCol.variables.ts";
import { simpleGridVariables } from "#/src/SimpleGrid.variables.ts";
import { spaceVariables } from "#/src/Space.variables.ts";
import type { Variables } from "#/src/variables.ts";

export const responsiveCoreVariables: readonly Variables[] = [
  appShellVariables,
  flexVariables,
  gridVariables,
  gridColVariables,
  simpleGridVariables,
  spaceVariables,
];

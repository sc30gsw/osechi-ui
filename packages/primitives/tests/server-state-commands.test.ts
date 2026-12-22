import { expect, test } from "vite-plus/test";
import {
  type Primitive,
  serverCases,
  serverPrimitives,
  startCase,
} from "#/fixtures/server-cases.ts";
import { primitivesLibrary } from "#/tests/built-library.ts";
import { browserResourcesReadDuring, renderedOnTheServer } from "#/tests/support/server-harness.ts";

const withStateCommands = serverPrimitives.filter((name) => serverCases[name].has.stateCommands);

function browserResourcesReadByItsStateCommand(name: Primitive): string[] {
  return browserResourcesReadDuring(() => {
    renderedOnTheServer(() => {
      startCase(name, primitivesLibrary).stateCommands?.run();
      return name;
    });
  });
}

test(
  "every state command, called inside a server render, reads none of the browser resources and writes no signal, which Solid would report as SERVER_WRITE",
  { tags: ["rule:state-command-runs-whenever"] },
  () => {
    expect(withStateCommands.length).toBeGreaterThan(0);

    const read = withStateCommands.map((name) => [
      name,
      browserResourcesReadByItsStateCommand(name),
    ]);

    expect(read.filter(([, touched]) => touched.length > 0)).toEqual([]);
  },
);

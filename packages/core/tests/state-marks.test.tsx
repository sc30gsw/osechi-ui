import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";
import { components } from "#/tests/fixtures.ts";
import { elementsOf } from "#/tests/markup.ts";

const marked = components.flatMap(([name, { stateMarks = [] }]) =>
  stateMarks.map(({ props, marks }) => ({ name, props, marks })),
);

test.each(marked)(
  "$name with $props writes each mark of its state as an empty attribute",
  ({ name, props, marks }) => {
    const written = elementsOf(render(name, props)).flatMap(({ attributes }) => attributes);
    for (const mark of marks) {
      const values = written.filter(([attribute]) => attribute === mark).map(([, value]) => value);
      expect(new Set(values), mark).toEqual(new Set([true]));
    }
  },
);

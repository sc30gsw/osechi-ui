import { expect, test } from "vite-plus/test";
import { attributesNamed, render } from "#/tests/fixture-markup.ts";
import { components } from "#/tests/fixtures.ts";

const withPropsToKeepOff = components.flatMap(([name, { keptOff }]) =>
  keptOff === undefined ? [] : [{ name, keptOff }],
);

test.each(withPropsToKeepOff)(
  "$name writes none of the props that only the library reads as attributes",
  ({ name, keptOff }) => {
    expect(attributesNamed(render(name, keptOff), Object.keys(keptOff))).toEqual([]);
  },
);

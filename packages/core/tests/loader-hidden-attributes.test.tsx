import { expect, test } from "vite-plus/test";
import { renderBuilt } from "#/tests/built-library.ts";
import { rootElementOf } from "#/tests/markup.ts";

const rootAttributes = (props: Record<string, unknown>) =>
  Object.fromEntries(
    rootElementOf(renderBuilt("Loader", props)).attributes.filter(
      ([name]) => name !== "class" && name !== "_hk",
    ),
  );

test.each([
  ["aria-hidden", true],
  ["aria-labelledby", "label"],
])(
  "a Loader given %s through attributes.root drops what it drops given the same as a prop",
  (key, value) => {
    expect(rootAttributes({ attributes: { root: { [key]: value } } })).toEqual(
      rootAttributes({ [key]: value }),
    );
  },
);

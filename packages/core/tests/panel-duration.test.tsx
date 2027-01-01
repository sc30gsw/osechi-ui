import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Accordion, Collapse, OsechiProvider, type OsechiProviderProps } from "#/dist/index.js";

function durationsOf(transitionDuration: number | undefined, env?: OsechiProviderProps["env"]) {
  const html = renderToString(() => (
    <OsechiProvider env={env}>
      <Collapse expanded transitionDuration={transitionDuration} />
      <Accordion transitionDuration={transitionDuration} />
    </OsechiProvider>
  ));
  return ["collapse", "accordion"].map(
    (name) => new RegExp(`--sx-${name}-transition-duration:([^;"]+)`).exec(html)?.[1],
  );
}

test.each([
  [5, "5ms"],
  [0, "0ms"],
  [-1, undefined],
  [Number.NaN, undefined],
  [Number.POSITIVE_INFINITY, undefined],
  [undefined, undefined],
])("a transitionDuration of %s gives Collapse and Accordion %j", (given, written) => {
  expect(durationsOf(given)).toEqual([written, written]);
});

test("a panel takes no time in a test environment, whatever transitionDuration is", () => {
  for (const given of [5, undefined]) {
    expect(durationsOf(given, "test")).toEqual(["0ms", "0ms"]);
  }
});

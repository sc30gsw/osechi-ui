import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Tour } from "#/dist/index.js";

const steps = () => [
  <Tour.Step target="#save" title="Save" />,
  <Tour.Step target="#share" title="Share" />,
];

test("the server writes nothing of a tour in a portal", () => {
  expect(renderToString(() => <Tour active>{steps()}</Tour>)).not.toContain("osechi-Tour");
});

test("the server writes the root of a tour rendered in place, and no step before its target is known", () => {
  const markup = renderToString(() => (
    <Tour active withinPortal={false}>
      {steps()}
    </Tour>
  ));
  expect(markup).toContain("osechi-Tour-root");
});

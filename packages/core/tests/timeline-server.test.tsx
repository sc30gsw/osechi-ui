import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { OsechiProvider, Timeline } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

test("the server marks the reached items and the current one by the order they stand in", () => {
  const html = renderToString(() => (
    <OsechiProvider>
      <Timeline active={1}>
        <Timeline.Item title="Ordered" />
        <Timeline.Item title="Packed" />
        <Timeline.Item title="Delivered" />
      </Timeline>
    </OsechiProvider>
  ));
  const items = elementsOf(html)
    .map(({ attributes }) => new Map(attributes))
    .filter((attributes) => attributes.get("role") === "listitem");
  expect(items.map((item) => item.has("data-active"))).toEqual([true, true, false]);
  expect(items.map((item) => item.get("aria-current"))).toEqual([undefined, "step", undefined]);
});

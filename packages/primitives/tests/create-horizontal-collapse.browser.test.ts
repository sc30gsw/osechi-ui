import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { attachPanel, nextFrames } from "#/spec/collapse-checks.ts";
import { createHorizontalCollapse } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";

test("starts entered or exited on the width axis and respects keepMounted", () => {
  const closed = mount(() => createHorizontalCollapse({ expanded: false, keepMounted: true }));
  const props = closed.getCollapseProps();
  expect(closed.state()).toBe("exited");
  expect(props.style.width).toBe(0);
  expect(props.style.display).toBeUndefined();
});

test("animates measured width and settles on matching transitionend", async () => {
  const ends: number[] = [];
  const [expanded, setExpanded] = createSignal(false);
  const { collapse, element } = attachPanel(
    createHorizontalCollapse,
    { expanded, transitionDuration: 150, onTransitionEnd: () => ends.push(1) },
    mount,
    { axis: "width", value: 240 },
  );
  setExpanded(true);
  flush();
  await nextFrames(3);
  const props = collapse.getCollapseProps();
  expect(collapse.state()).toBe("entering");
  expect(props.style.width).toBe("240px");
  const event = new Event("transitionend") as TransitionEvent;
  Object.defineProperties(event, { target: { value: element }, propertyName: { value: "width" } });
  props.onTransitionEnd(event);
  expect(collapse.state()).toBe("entered");
  expect(ends).toHaveLength(1);
  unmount();
});

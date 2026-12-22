import { expect, test } from "vite-plus/test";
import { createHorizontalCollapse } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { testsTheCollapseOf } from "#/tests/support/collapse-panel.tsx";

test("starts entered or exited on the width axis and respects keepMounted", () => {
  const closed = mount(() => createHorizontalCollapse({ expanded: false, keepMounted: true }));
  const props = closed.getCollapseProps();
  expect(closed.state()).toBe("exited");
  expect(props.style.width).toBe(0);
  expect(props.style.display).toBeUndefined();
});

testsTheCollapseOf(createHorizontalCollapse, "width");

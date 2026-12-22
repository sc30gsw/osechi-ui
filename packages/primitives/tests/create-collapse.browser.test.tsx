import { expect, test } from "vite-plus/test";
import { createCollapse } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { testsTheCollapseOf } from "#/tests/support/collapse-panel.tsx";

test("starts entered or exited and toggles aria-hidden, inert, and collapsed display", () => {
  const open = mount(() => createCollapse({ expanded: true }));
  expect(open.state()).toBe("entered");
  expect(open.getCollapseProps()["aria-hidden"]).toBe("false");
  unmount();
  const closed = mount(() => createCollapse({ expanded: false }));
  expect(closed.state()).toBe("exited");
  expect(closed.getCollapseProps().style.display).toBe("none");
});

testsTheCollapseOf(createCollapse, "height");

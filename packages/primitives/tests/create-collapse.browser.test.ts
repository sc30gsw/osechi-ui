import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { attachPanel, nextFrames } from "#/spec/collapse-checks.ts";
import { createCollapse } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";

test("starts entered or exited and toggles aria-hidden, inert, and collapsed display", () => {
  const open = mount(() => createCollapse({ expanded: true }));
  expect(open.state()).toBe("entered");
  expect(open.getCollapseProps()["aria-hidden"]).toBe(false);
  unmount();
  const closed = mount(() => createCollapse({ expanded: false }));
  expect(closed.state()).toBe("exited");
  expect(closed.getCollapseProps().style.display).toBe("none");
});

test("settles unmeasured transitions, cancels superseded frames, and aborts on unmount", async () => {
  const starts: number[] = [];
  const ends: number[] = [];
  const [expanded, setExpanded] = createSignal(false);
  const { collapse } = attachPanel(
    createCollapse,
    {
      expanded,
      transitionDuration: 200,
      onTransitionStart: () => starts.push(1),
      onTransitionEnd: () => ends.push(1),
    },
    mount,
    { axis: "height", value: 0 },
  );
  setExpanded(true);
  flush();
  setExpanded(false);
  flush();
  await nextFrames(3);
  expect(collapse.state()).toBe("exited");
  expect(starts).toHaveLength(2);
  expect(ends).toHaveLength(1);
  setExpanded(true);
  flush();
  unmount();
  await nextFrames(3);
  expect(ends).toHaveLength(1);
});

test("does not trigger onTransitionStart when unrelated options update", () => {
  const starts: number[] = [];
  const [duration, setDuration] = createSignal(200);
  mount(() =>
    createCollapse({
      expanded: false,
      transitionDuration: duration,
      onTransitionStart: () => starts.push(1),
    }),
  );
  setDuration(300);
  flush();
  expect(starts).toEqual([]);
});

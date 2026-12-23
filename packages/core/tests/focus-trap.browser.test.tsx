import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { FocusTrap } = (await import("#/dist/index.js")) as typeof Library;

const focusedId = () => document.activeElement?.id;

test("a focus trap moves to the element that replaces its child, and gives that to innerRef", async () => {
  const [replaced, setReplaced] = createSignal(false);
  const innerRef = vi.fn();
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <>
        <FocusTrap innerRef={innerRef}>
          {replaced() ? (
            <div id="second">
              <button id="in-second">In the second</button>
            </div>
          ) : (
            <div id="first">
              <button id="in-first">In the first</button>
            </div>
          )}
        </FocusTrap>
        <button id="outside">Outside</button>
      </>
    ),
    host,
  );
  try {
    flush();
    await expect.poll(focusedId).toBe("in-first");
    setReplaced(true);
    flush();
    await expect.poll(focusedId).toBe("in-second");
    await userEvent.keyboard("{Tab}");
    expect(focusedId()).toBe("in-second");
    expect(innerRef.mock.calls.map(([element]) => element.id)).toEqual(["first", "second"]);
  } finally {
    dispose();
    host.remove();
  }
});

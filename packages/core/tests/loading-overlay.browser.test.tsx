import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { LoadingOverlay } = (await import("#/dist/index.js")) as typeof Library;

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.replaceChildren();
});

test("nothing is on the page unless visible is true", () => {
  const container = document.body.appendChild(document.createElement("div"));
  disposers.push(render(() => [<LoadingOverlay />, <LoadingOverlay visible={false} />], container));
  expect(container.childElementCount).toBe(0);
});

test("each transition callback runs once, in order, as the overlay enters and leaves", async () => {
  const calls: string[] = [];
  const [visible, setVisible] = createSignal(false);
  const container = document.body.appendChild(document.createElement("div"));
  disposers.push(
    render(
      () => (
        <LoadingOverlay
          visible={visible()}
          transitionProps={{ duration: 20 }}
          onEnter={() => calls.push("enter")}
          onEntered={() => calls.push("entered")}
          onExit={() => calls.push("exit")}
          onExited={() => calls.push("exited")}
        />
      ),
      container,
    ),
  );
  setVisible(true);
  flush();
  await vi.waitFor(() => expect(calls).toEqual(["enter", "entered"]));
  setVisible(false);
  flush();
  await vi.waitFor(() => expect(calls).toEqual(["enter", "entered", "exit", "exited"]));
  expect(container.querySelector(`.${LoadingOverlay.classes.root}`)).toBeNull();
});

test("a fade shows over an opacity that style gives the root", async () => {
  const [visible, setVisible] = createSignal(false);
  const container = document.body.appendChild(document.createElement("div"));
  disposers.push(
    render(
      () => (
        <LoadingOverlay
          visible={visible()}
          transitionProps={{ duration: 60_000 }}
          style={{ opacity: 0.5 }}
        />
      ),
      container,
    ),
  );
  setVisible(true);
  flush();
  const root = container.querySelector<HTMLElement>(`.${LoadingOverlay.classes.root}`);
  expect(root?.style.opacity).toBe("0");
  await vi.waitFor(() => expect(root?.style.opacity).toBe("1"));
});

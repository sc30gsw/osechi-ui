import { render } from "@solidjs/web";
import { type Accessor, createMemo, createSignal, flush, Loading, onCleanup } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { framesDrawn } from "#/tests/moments.ts";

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
  const shown: string[] = [];
  const record = () => {
    const root = container.querySelector<HTMLElement>(`.${LoadingOverlay.classes.root}`);
    if (root && shown.at(-1) !== root.style.opacity) shown.push(root.style.opacity);
  };
  const observer = new MutationObserver(record);
  observer.observe(container, { attributes: true, childList: true, subtree: true });
  disposers.push(() => observer.disconnect());
  setVisible(true);
  flush();
  await vi.waitFor(() => expect(shown).toEqual(["0", "1"]));
});

test.each(["loaderProps", "overlayProps"] as const)(
  "an element in %s is created once at each show, its ref receives the one on the page, and a hide that takes no time cleans it up",
  (prop) => {
    const received: HTMLElement[] = [];
    let cleaned = 0;
    function Content() {
      onCleanup(() => {
        cleaned += 1;
      });
      return <b ref={(element: HTMLElement) => received.push(element)}>Saving</b>;
    }
    const [visible, setVisible] = createSignal(false);
    const [name, setName] = createSignal("first");
    const container = document.body.appendChild(document.createElement("div"));
    disposers.push(
      render(
        () => (
          <LoadingOverlay
            visible={visible()}
            transitionProps={{ duration: 0 }}
            loaderProps={
              prop === "loaderProps" ? { class: name(), children: <Content /> } : undefined
            }
            overlayProps={
              prop === "overlayProps" ? { class: name(), children: <Content /> } : undefined
            }
          />
        ),
        container,
      ),
    );
    const show = (shown: boolean) => {
      setVisible(shown);
      flush();
    };
    expect(received, "before the first show").toEqual([]);
    for (const shows of [1, 2]) {
      show(true);
      const content = container.querySelector("b");
      expect(content, `show ${shows}`).not.toBeNull();
      expect(received.length, `created after show ${shows}`).toBe(shows);
      expect(received.at(-1), `the ref at show ${shows}`).toBe(content);
      show(false);
      expect(container.querySelector("b"), `hide ${shows}`).toBeNull();
      expect(cleaned, `cleaned up at hide ${shows}`).toBe(shows);
    }
    show(true);
    setName("second");
    flush();
    expect(container.querySelector(".second"), "the changed class").not.toBeNull();
    expect(received.at(-1), "the ref after a change of the class").toBe(
      container.querySelector("b"),
    );
  },
);

function hideableContent(prop: "loaderProps" | "overlayProps", classOf: () => Accessor<string>) {
  const count = { created: 0, cleaned: 0 };
  function Content() {
    count.created += 1;
    onCleanup(() => {
      count.cleaned += 1;
    });
    return <b>Saving</b>;
  }
  const [visible, setVisible] = createSignal(true);
  const container = document.body.appendChild(document.createElement("div"));
  disposers.push(
    render(() => {
      const name = classOf();
      const given = () => ({ class: name(), children: <Content /> });
      return (
        <Loading>
          <LoadingOverlay
            visible={visible()}
            transitionProps={{ duration: 0 }}
            loaderProps={prop === "loaderProps" ? given() : undefined}
            overlayProps={prop === "overlayProps" ? given() : undefined}
          />
        </Loading>
      );
    }, container),
  );
  flush();
  return { count, container, hide: () => setVisible(false) };
}

test.each(["loaderProps", "overlayProps"] as const)(
  "a hide that takes no time, in the same tick as a change of %s, creates its element no more and cleans it up",
  (prop) => {
    const [name, setName] = createSignal("first");
    const { count, container, hide } = hideableContent(prop, () => name);
    expect(count, "shown").toEqual({ created: 1, cleaned: 0 });
    setName("second");
    hide();
    flush();
    expect(container.querySelector("b"), "the hidden element").toBeNull();
    expect(count, "hidden").toEqual({ created: 1, cleaned: 1 });
  },
);

test.each(["loaderProps", "overlayProps"] as const)(
  "a hide that takes no time while %s wait for new data cleans its element up at once, and the data creates no other",
  async (prop) => {
    const { promise, resolve } = Promise.withResolvers<string>();
    const [refetched, setRefetched] = createSignal(false);
    const { count, container, hide } = hideableContent(prop, () =>
      createMemo(() => (refetched() ? promise : "first")),
    );
    expect(count, "shown").toEqual({ created: 1, cleaned: 0 });
    setRefetched(true);
    flush();
    hide();
    flush();
    await vi.waitFor(() => expect(container.querySelector("b")).toBeNull());
    expect(count, "hidden with the data on its way").toEqual({ created: 1, cleaned: 1 });
    resolve("second");
    await promise;
    await framesDrawn();
    flush();
    expect(count, "the data is here").toEqual({ created: 1, cleaned: 1 });
  },
);

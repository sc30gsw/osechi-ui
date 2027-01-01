import { createComponent, render } from "@solidjs/web";
import { createMemo, createSignal, Errored, flush, Loading } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { createAgent } = await import("#/dist/headless.js");
const { OsechiProvider, Toggle } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function mounted(view: Parameters<typeof render>[0]) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  const leave = () => {
    dispose();
    host.remove();
  };
  cleanups.push(leave);
  const root = () => {
    const button = host.querySelector("button");
    if (button === null) throw new Error("There is no Toggle.");
    return button;
  };
  return { host, root, leave };
}

const pressed = (root: HTMLElement) => root.getAttribute("aria-pressed");

test("Enter and Space on a focused Toggle each turn it over once", async () => {
  const asked: boolean[] = [];
  const { root } = mounted(() => (
    <Toggle onActiveChange={(active) => asked.push(active)}>Bold</Toggle>
  ));
  root().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => pressed(root())).toBe("true");
  await userEvent.keyboard(" ");
  await expect.poll(() => pressed(root())).toBe("false");
  expect(asked).toEqual([true, false]);
});

test("two clicks in one task ask for one state, once, whoever holds it", () => {
  const [active, setActive] = createSignal(false);
  const asked: boolean[] = [];
  const own = mounted(() => <Toggle onActiveChange={(next) => asked.push(next)}>Bold</Toggle>);
  const controlled = mounted(() => (
    <Toggle
      active={active()}
      onActiveChange={(next) => {
        asked.push(next);
        setActive(next);
      }}
    >
      Bold
    </Toggle>
  ));
  for (const { root } of [own, controlled]) {
    root().click();
    root().click();
    flush();
    expect(pressed(root())).toBe("true");
    root().click();
    flush();
    expect(pressed(root())).toBe("false");
    expect(asked.splice(0)).toEqual([true, false]);
  }
});

test("a press keeps the root and the children the elements they were", () => {
  let created = 0;
  const Icon = () => {
    created += 1;
    return <i />;
  };
  const { root } = mounted(() => (
    <Toggle>
      <Icon />
    </Toggle>
  ));
  const [before, icon] = [root(), root().firstElementChild];
  root().click();
  flush();
  expect(pressed(root())).toBe("true");
  expect([root() === before, root().firstElementChild === icon, created]).toEqual([true, true, 1]);
});

test.for(["component", "renderRoot"] as const)(
  "a root that %s returns keeps the tabindex it sets for itself, and has it back once the Toggle is enabled again",
  (prop) => {
    const [disabled, setDisabled] = createSignal(false);
    const own = { [prop]: (props: object) => <div role="button" tabindex={0} {...props} /> };
    const { host } = mounted(() => (
      <Toggle {...own} disabled={disabled()}>
        Bold
      </Toggle>
    ));
    const tabIndex = () => host.querySelector("[aria-pressed]")?.getAttribute("tabindex");
    expect(tabIndex(), "enabled").toBe("0");
    flush(() => setDisabled(true));
    expect(tabIndex(), "disabled").toBe("-1");
    flush(() => setDisabled(false));
    expect(tabIndex(), "enabled again").toBe("0");
  },
);

test("a press does not throw while a handler is still loading, and calls it once it has loaded", async () => {
  const asked: boolean[] = [];
  const loading = Promise.withResolvers<(active: boolean) => void>();
  const { root } = mounted(() => {
    const onActiveChange = createMemo(() => loading.promise);
    return createComponent(Toggle, {
      get onActiveChange() {
        return onActiveChange();
      },
      get onClick() {
        onActiveChange();
        return undefined;
      },
      children: "Bold",
    });
  });
  root().click();
  flush();
  expect(pressed(root())).toBe("true");
  loading.resolve((active) => asked.push(active));
  await expect
    .poll(() => {
      root().click();
      return asked.length;
    })
    .toBeGreaterThan(0);
});

test.each([
  [true, "true"],
  [false, "false"],
  [undefined, "true"],
])(
  "an active that is loading at first shows the fallback, then a Toggle with active %s and aria-pressed %s",
  async (loaded, state) => {
    const loading = Promise.withResolvers<boolean | undefined>();
    const { host, root } = mounted(() => {
      const active = createMemo(() => loading.promise);
      return (
        <Errored fallback="Failed">
          <Loading fallback="Loading">
            <Toggle active={active()} defaultActive>
              Bold
            </Toggle>
          </Loading>
        </Errored>
      );
    });
    expect(host.textContent).toBe("Loading");
    loading.resolve(loaded);
    await expect.poll(() => host.textContent).toBe("Bold");
    expect(pressed(root())).toBe(state);
    root().click();
    flush();
    expect(pressed(root()), "after a click").toBe(loaded === undefined ? "false" : state);
  },
);

test("a press while active loads again asks for the opposite of the state it shows", () => {
  const asked: boolean[] = [];
  const [turn, setTurn] = createSignal(0);
  const { root } = mounted(() => {
    const active = createMemo(() => (turn() === 0 ? true : new Promise<boolean>(() => {})));
    return (
      <Loading fallback="Loading">
        <Toggle active={active()} onActiveChange={(next) => asked.push(next)}>
          Bold
        </Toggle>
      </Loading>
    );
  });
  const button = root();
  expect(pressed(button)).toBe("true");
  setTurn(1);
  flush();
  button.click();
  flush();
  expect(asked).toEqual([false]);
});

test("a click handler kept after the Toggle left does not throw", () => {
  let kept: ((event: MouseEvent) => void) | undefined;
  const { root, leave } = mounted(() => (
    <Toggle
      renderRoot={(given) => {
        kept = given.onClick as typeof kept;
        return <button {...given} />;
      }}
    >
      Bold
    </Toggle>
  ));
  expect(pressed(root())).toBe("false");
  leave();
  expect(kept).toBeTypeOf("function");
  expect(() => kept?.(new MouseEvent("click"))).not.toThrow();
});

async function agentSets(value: boolean) {
  const agent = await createAgent();
  const entry = agent.snapshot().find((each) => each.component === "toggle");
  if (entry === undefined) throw new Error("The agent's snapshot has no toggle.");
  return agent.act({ steps: [{ ref: entry.ref, action: "setPressed", args: [value] }] });
}

test("an agent that sets a Toggle pressed turns it on and calls onActiveChange, and no onClick", async () => {
  const calls: unknown[] = [];
  const { root } = mounted(() => (
    <Toggle onActiveChange={(active) => calls.push(active)} onClick={() => calls.push("click")}>
      Bold
    </Toggle>
  ));
  const { ok } = await agentSets(true);
  flush();
  expect({ ok, pressed: pressed(root()), calls }).toEqual({
    ok: true,
    pressed: "true",
    calls: [true],
  });
});

test("an agent only asks a controlled Toggle, which stays as active says", async () => {
  const calls: unknown[] = [];
  const { root } = mounted(() => (
    <Toggle active={false} onActiveChange={(active) => calls.push(active)}>
      Bold
    </Toggle>
  ));
  const { ok } = await agentSets(true);
  flush();
  expect({ ok, pressed: pressed(root()), calls }).toEqual({
    ok: false,
    pressed: "false",
    calls: [true],
  });
});

test("a theme's activeClassName is on a Toggle, and not while it is disabled", () => {
  const [disabled, setDisabled] = createSignal(false);
  const { root } = mounted(() => (
    <OsechiProvider theme={{ activeClassName: "own-active" }}>
      <Toggle disabled={disabled()}>Bold</Toggle>
    </OsechiProvider>
  ));
  expect(root().classList).toContain("own-active");
  flush(() => setDisabled(true));
  expect(root().classList).not.toContain("own-active");
});

test("a Toggle writes its state once, and no tabindex it is not given", () => {
  const { root } = mounted(() => <Toggle defaultActive>Bold</Toggle>);
  expect(root().getAttributeNames().toSorted()).toEqual([
    "aria-pressed",
    "class",
    "data-active",
    "data-variant",
    "type",
  ]);
});

test("a link Toggle takes its place in the tab order from the link", () => {
  const { host } = mounted(() => (
    <Toggle component="a" href="#bold">
      Bold
    </Toggle>
  ));
  const link = host.querySelector("a");
  expect([link?.hasAttribute("tabindex"), link?.tabIndex]).toEqual([false, 0]);
});

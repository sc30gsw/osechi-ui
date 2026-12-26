import {
  createEffect,
  createMemo,
  createSignal,
  Errored,
  Loading,
  onSettled,
  refresh,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { PopoverProps } from "#/src/index.ts";
import { atRest, framesDrawn } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";

const { createAgent } = await import("#/dist/headless.js");
const { Popover } = library;

const starters = ["onOpen", "an effect of the app", "onSettled of the content"] as const;

test.for(starters)(
  "a load that starts again from %s leaves the dropdown on the page, and lets it close",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async (starter) => {
    const [opened, setOpened] = createSignal(false);
    const Page = () => {
      let loads = 0;
      const user = createMemo(() => {
        loads += 1;
        return loads === 1 ? Promise.resolve("Aya") : new Promise<string>(() => undefined);
      });
      const loadAgain = () => void refresh(user);
      createEffect(opened, (isOpen) => {
        if (isOpen && starter === "an effect of the app") loadAgain();
      });
      const Content = () => {
        if (starter === "onSettled of the content") onSettled(loadAgain);
        return <Loading fallback="...">{user()}</Loading>;
      };
      return (
        <Popover opened={opened()} onOpen={starter === "onOpen" ? loadAgain : undefined}>
          <Popover.Target>
            <button type="button">Target</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">
            <Content />
          </Popover.Dropdown>
        </Popover>
      );
    };
    using page = shown(() => <Page />);
    await atRest();
    const isOpen = () => page.find("dropdown")?.matches(":popover-open") === true;
    setOpened(true);
    await expect.poll(isOpen).toBe(true);
    await atRest();
    setOpened(false);
    await expect.poll(isOpen).toBe(false);
  },
);

const givenLate = {
  onChange: (said) => (opened: boolean) => void said.push(`change:${opened}`),
  onOpen: (said) => () => void said.push("open"),
  onDismiss: (said) => () => void said.push("dismiss"),
  variant: () => "quiet",
  attributes: () => ({ dropdown: { "data-late": "yes" } }),
  overlayProps: () => ({ color: "red" }),
} as const satisfies {
  readonly [Name in keyof PopoverProps]?: (said: string[]) => PopoverProps[Name];
};

for (const name of Object.keys(givenLate) as (keyof typeof givenLate)[]) {
  test(`a Popover whose ${name} is loading waits for it, then opens and closes`, async () => {
    const log = logged();
    let answer: () => void = () => undefined;
    const Page = () => {
      const late = createMemo(
        () =>
          new Promise<unknown>((resolve) => {
            answer = () => resolve(givenLate[name](log.said));
          }),
      );
      const given = {
        get [name]() {
          return late();
        },
      } as Partial<PopoverProps>;
      return (
        <Popover {...given}>
          <Popover.Target>
            <button data-testid="target" type="button">
              Target
            </button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">Content</Popover.Dropdown>
        </Popover>
      );
    };
    using page = shown(() => (
      <Errored fallback={(error) => <output data-testid="error">{String(error())}</output>}>
        <Loading fallback={<i data-testid="waiting" />}>
          <Page />
        </Loading>
      </Errored>
    ));
    expect(page.find("waiting")).not.toBeNull();
    answer();
    await expect.poll(() => page.find("target")).not.toBeNull();
    expect(page.find("error")).toBeNull();
    await atRest();
    await userEvent.click(page.get("target"));
    const isOpen = () => page.find("dropdown")?.matches(":popover-open") === true;
    await expect.poll(isOpen).toBe(true);
    if (name === "variant") expect(page.get("dropdown").dataset.variant).toBe("quiet");
    if (name === "attributes") expect(page.get("dropdown").dataset.late).toBe("yes");
    document.documentElement.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await expect.poll(isOpen).toBe(false);
    if (name === "onChange") expect(log.said).toEqual(["change:true", "change:false"]);
    if (name === "onOpen") expect(log.said).toEqual(["open"]);
    if (name === "onDismiss") expect(log.said).toEqual(["dismiss"]);
  });
}

const loadsOutside = [true, false].flatMap((withinPortal) =>
  [0, 150].flatMap((duration) =>
    (["never", "from before", "from the opening"] as const).map((besideALoad) => ({
      label: [
        withinPortal ? "in a portal" : "in place",
        `with a duration of ${duration}`,
        ...(besideALoad === "never" ? [] : [`beside a load that never ends, ${besideALoad}`]),
      ].join(", "),
      withinPortal,
      duration,
      besideALoad,
    })),
  ),
);

test.for(loadsOutside)(
  "content that loads under a boundary around the Popover opens at its target, $label",
  { tags: ["rule:part-bound-behaviour-slot"] },
  async ({ withinPortal, duration, besideALoad }) => {
    const Beside = () => {
      const never = createMemo(() => new Promise<string>(() => undefined));
      return <Loading fallback="...">{never()}</Loading>;
    };
    const load = Promise.withResolvers<string>();
    const Content = () => {
      const late = createMemo(() => load.promise);
      return <p>{late()}</p>;
    };
    const Page = () => (
      <Popover transitionProps={{ duration }} withinPortal={withinPortal}>
        <Popover.Target>
          <button data-testid="target" type="button">
            Target
          </button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <Content />
        </Popover.Dropdown>
      </Popover>
    );
    const [besideShown, showBeside] = createSignal(besideALoad === "from before");
    using page = shown(() => (
      <>
        <Loading fallback="...">
          <Page />
        </Loading>
        {besideShown() ? <Beside /> : null}
      </>
    ));
    await atRest();
    await userEvent.click(page.get("target"));
    if (besideALoad === "from the opening") showBeside(true);
    await framesDrawn();
    load.resolve("Late");
    await expect
      .poll(() => page.find("dropdown")?.matches(":popover-open"), { timeout: 3000 })
      .toBe(true);
    await expect
      .poll(() => page.get("dropdown").getBoundingClientRect().top)
      .toBeGreaterThanOrEqual(page.get("target").getBoundingClientRect().bottom);
    await userEvent.click(page.get("target"));
    await expect.poll(() => page.find("dropdown")?.matches(":popover-open") === true).toBe(false);
  },
);

const closings = {
  "the app": async (page) => {
    page.get("field").focus();
    page.get("shut").click();
  },
  "a press on its target": (page) => userEvent.click(page.get("target")),
  Escape: async (page) => {
    page.get("field").focus();
    await userEvent.keyboard("{Escape}");
  },
  "a press outside": async () => {
    document.documentElement.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  },
} as const satisfies Readonly<Record<string, (page: ReturnType<typeof shown>) => Promise<void>>>;

function reloading(controlled: boolean, loadReadBeside: "content" | "content and page") {
  const log = logged();
  const load = Promise.withResolvers<string>();
  const [user, setUser] = createSignal("Aya");
  const [opened, setOpened] = createSignal(false);
  const Page = () => {
    const name = createMemo(() => (user() === "Aya" ? Promise.resolve("Aya") : load.promise));
    const held = controlled
      ? {
          get opened() {
            return opened();
          },
        }
      : {};
    return (
      <>
        <button data-testid="shut" type="button" onClick={() => setOpened(false)}>
          Shut
        </button>
        <p data-testid="page">{loadReadBeside === "content" ? "Page" : name()}</p>
        <Popover
          {...held}
          returnFocus
          transitionProps={{ duration: 0 }}
          onChange={(next) => {
            log.said.push(`change:${next}`);
            setOpened(next);
          }}
          onClose={log.say("close")}
          onDismiss={log.say("dismiss")}
          onOpen={log.say("open")}
        >
          <Popover.Target>
            <button
              data-testid="target"
              type="button"
              onClick={() => {
                if (controlled) setOpened((before) => !before);
              }}
            >
              Target
            </button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">
            <input aria-label="Field" data-testid="field" />
            <Loading fallback="...">
              <output data-testid="name">{name()}</output>
            </Loading>
          </Popover.Dropdown>
        </Popover>
      </>
    );
  };
  const page = shown(() => (
    <Loading fallback="...">
      <Page />
    </Loading>
  ));
  const open = () => {
    page.get("target").focus();
    page.get("target").click();
  };
  return {
    open,
    page,
    log,
    startLoad: () => setUser("Bea"),
    endLoad: () => load.resolve("Bea"),
    isOpen: () => page.find("dropdown")?.matches(":popover-open") === true,
    [Symbol.dispose]: () => page[Symbol.dispose](),
  };
}

for (const controlled of [true, false]) {
  const kind = controlled ? "controlled" : "uncontrolled";
  for (const [by, close] of Object.entries(closings)) {
    if (by === "the app" && !controlled) continue;
    for (const microtasks of [1, 2]) {
      test(`${by} closes a ${kind} Popover at once whose content loads again ${microtasks} microtasks after it opened`, async () => {
        using on = reloading(controlled, "content");
        await expect.poll(() => on.page.find("target")).not.toBeNull();
        on.open();
        for (let turn = 0; turn < microtasks; turn += 1) await Promise.resolve();
        on.startLoad();
        await expect.poll(on.isOpen).toBe(true);
        await atRest();
        await close(on.page);
        await expect.poll(on.isOpen).toBe(false);
        expect(on.page.get("target").getAttribute("aria-expanded")).toBe("false");
        await expect.poll(() => on.log.said.filter((said) => said === "close")).toHaveLength(1);
        if (by === "Escape" || by === "the app")
          await expect.poll(() => document.activeElement).toBe(on.page.get("target"));
        const before = on.log.said.length;
        document.documentElement.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        await atRest();
        expect(on.log.said).toHaveLength(before);
      });
    }

    test(`${by} closes a ${kind} Popover in the tick of a load that the page waits for`, async () => {
      using on = reloading(controlled, "content and page");
      await expect.poll(() => on.page.find("page")?.textContent).toBe("Aya");
      on.open();
      await expect.poll(on.isOpen).toBe(true);
      await expect.poll(() => on.page.find("name")?.textContent).toBe("Aya");
      const closing = close(on.page);
      on.startLoad();
      await closing;
      await expect.poll(on.isOpen).toBe(false);
      expect(on.page.get("target").getAttribute("aria-expanded")).toBe("false");
      on.endLoad();
      await expect.poll(() => on.page.get("page").textContent).toBe("Bea");
      expect(on.isOpen()).toBe(false);
      expect(on.log.said.filter((said) => said === "close")).toHaveLength(1);
    });
  }

  test(`a ${kind} Popover opened in the tick of a load that the page waits for opens only once the load ends, and shows what it loaded`, async () => {
    using on = reloading(controlled, "content and page");
    await expect.poll(() => on.page.find("page")?.textContent).toBe("Aya");
    on.startLoad();
    on.open();
    const openWhileLoading: boolean[] = [];
    for (let frame = 0; frame < 10; frame += 1) {
      await new Promise(requestAnimationFrame);
      openWhileLoading.push(on.isOpen());
    }
    expect(openWhileLoading).not.toContain(true);
    expect(on.page.get("target").getAttribute("aria-expanded")).toBe("false");
    document.documentElement.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(on.log.said).toEqual(["change:true"].slice(controlled ? 1 : 0));
    on.endLoad();
    await expect.poll(on.isOpen).toBe(true);
    expect(on.page.get("name").textContent).toBe("Bea");
    await expect.poll(() => on.log.said).toContain("open");
  });
}

for (const presses of [2, 3]) {
  const opens = presses % 2 === 1;
  test(`${presses} presses on the target while the opening waits for a load leave an uncontrolled Popover ${opens ? "open" : "closed"}`, async () => {
    using on = reloading(false, "content and page");
    await expect.poll(() => on.page.find("page")?.textContent).toBe("Aya");
    on.startLoad();
    for (let press = 0; press < presses; press += 1) {
      on.open();
      await atRest();
      expect(on.isOpen()).toBe(false);
    }
    const asked = ["change:true", "change:false", "change:true"].slice(0, presses);
    expect(on.log.said).toEqual(asked);
    on.endLoad();
    await expect.poll(() => on.page.get("page").textContent).toBe("Bea");
    await atRest();
    expect(on.isOpen()).toBe(opens);
    expect(on.log.said).toEqual(opens ? [...asked, "open"] : asked);
  });
}

for (const action of ["open", "close"] as const) {
  test(`an agent's ${action} while the opening waits for a load asks nothing, and the opening goes on`, async () => {
    using on = reloading(false, "content and page");
    await expect.poll(() => on.page.find("page")?.textContent).toBe("Aya");
    const agent = await createAgent();
    on.startLoad();
    on.open();
    await atRest();
    const entry = agent.snapshot().find(({ component }) => component === "popover");
    if (entry === undefined) throw new Error("the agent's snapshot has no popover.");
    const report = agent.act({ steps: [{ ref: entry.ref, action }] });
    await atRest();
    expect(on.log.said).toEqual(["change:true"]);
    on.endLoad();
    await expect.poll(on.isOpen).toBe(true);
    await report;
    await atRest();
    expect(on.log.said).toEqual(["change:true", "open"]);
  });
}

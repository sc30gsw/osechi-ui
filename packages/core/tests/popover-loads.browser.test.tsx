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
import { library, logged, shown } from "#/tests/popover-pages.tsx";

const { Popover } = library;

const settled = () => new Promise((resolve) => setTimeout(resolve, 50));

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
    await settled();
    const isOpen = () => page.find("dropdown")?.matches(":popover-open") === true;
    setOpened(true);
    await expect.poll(isOpen).toBe(true);
    await settled();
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
    await settled();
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
    [false, true].map((besideALoad) => ({
      label: [
        withinPortal ? "in a portal" : "in place",
        `with a duration of ${duration}`,
        ...(besideALoad ? ["beside a load that never ends"] : []),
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
    const Content = () => {
      const late = createMemo(
        () => new Promise<string>((resolve) => setTimeout(resolve, 100, "Late")),
      );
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
    const [besideShown, showBeside] = createSignal(false);
    using page = shown(() => (
      <>
        <Loading fallback="...">
          <Page />
        </Loading>
        {besideShown() ? <Beside /> : null}
      </>
    ));
    await settled();
    await userEvent.click(page.get("target"));
    if (besideALoad) showBeside(true);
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

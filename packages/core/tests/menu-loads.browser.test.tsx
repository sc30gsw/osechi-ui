import { createMemo, createSignal, Errored, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { MenuProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";

const { Menu } = library;

const isOpen = () => document.querySelector("[role=menu]")?.matches(":popover-open") === true;

const givenLate = {
  closeOnItemClick: () => true,
  menuItemTabIndex: () => 0,
  onChange: (said) => (opened: boolean) => void said.push(`change ${opened}`),
  onClose: (said) => () => void said.push("close"),
  onOpen: (said) => () => void said.push("open"),
  trigger: () => "click",
  variant: () => "filled",
} as const satisfies {
  readonly [Name in keyof MenuProps]?: (said: string[]) => MenuProps[Name];
};

const names = Object.keys(givenLate) as (keyof typeof givenLate)[];

test.for(names)("a Menu whose %s is loading waits for it, then opens and closes", async (name) => {
  const log = logged();
  const load = Promise.withResolvers<unknown>();
  const Page = () => {
    const late = createMemo(() => load.promise);
    const given = {
      get [name]() {
        return late();
      },
    } as Partial<MenuProps>;
    return (
      <Menu transitionProps={{ duration: 0 }} {...given}>
        <Menu.Target>
          <button data-testid="target" type="button">
            Target
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item data-testid="item">Rename</Menu.Item>
        </Menu.Dropdown>
      </Menu>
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
  load.resolve(givenLate[name](log.said));
  await expect.poll(() => page.find("target")).not.toBeNull();
  expect(page.find("error")).toBeNull();
  await atRest();
  await userEvent.click(page.get("target"));
  await expect.poll(isOpen).toBe(true);
  await userEvent.click(page.get("item"));
  await expect.poll(isOpen).toBe(false);
  if (name === "onChange") expect(log.said).toEqual(["change true", "change false"]);
  if (name === "onOpen") expect(log.said).toEqual(["open"]);
  if (name === "onClose") expect(log.said).toEqual(["close"]);
});

test("an item whose closeMenuOnClick is loading waits for it, then closes the menu", async () => {
  const load = Promise.withResolvers<boolean>();
  const Late = () => {
    const closes = createMemo(() => load.promise);
    return (
      <Menu.Item data-testid="item" closeMenuOnClick={closes()}>
        Rename
      </Menu.Item>
    );
  };
  using page = shown(() => (
    <Menu transitionProps={{ duration: 0 }} closeOnItemClick={false} defaultOpened>
      <Menu.Target>
        <button type="button">Target</button>
      </Menu.Target>
      <Menu.Dropdown>
        <Loading fallback={<i data-testid="waiting" />}>
          <Late />
        </Loading>
      </Menu.Dropdown>
    </Menu>
  ));
  await expect.poll(isOpen).toBe(true);
  expect(page.find("waiting")).not.toBeNull();
  expect(page.find("item")).toBeNull();
  load.resolve(true);
  await expect.poll(() => page.find("item")).not.toBeNull();
  await atRest();
  await userEvent.click(page.get("item"));
  await expect.poll(isOpen).toBe(false);
});

test("an item whose closeMenuOnClick starts to load once it is shown keeps the last one it had", async () => {
  const [late, setLate] = createSignal(false);
  const Late = () => {
    const closes = createMemo(() => new Promise<boolean>(() => undefined));
    return (
      <Menu.Item data-testid="item" closeMenuOnClick={late() ? closes() : true}>
        Rename
      </Menu.Item>
    );
  };
  using page = shown(() => (
    <Menu transitionProps={{ duration: 0 }} closeOnItemClick={false} defaultOpened>
      <Menu.Target>
        <button type="button">Target</button>
      </Menu.Target>
      <Menu.Dropdown>
        <Late />
      </Menu.Dropdown>
    </Menu>
  ));
  await expect.poll(isOpen).toBe(true);
  setLate(true);
  await atRest();
  await userEvent.click(page.get("item"));
  await expect.poll(isOpen).toBe(false);
});

const startsTheLoad = ["the onClick of the item", "onClose of the Menu"] as const;

for (const controlled of [true, false]) {
  test.for(startsTheLoad)(
    `a ${controlled ? "controlled" : "bare"} Menu whose item starts a load of the page from %s opens again while it runs`,
    async (starter) => {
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
              onChange: (next: boolean) => void setOpened(next),
            }
          : {};
        return (
          <>
            <p data-testid="page">{name()}</p>
            <Menu
              {...held}
              transitionProps={{ duration: 0 }}
              onClose={() => {
                if (starter === "onClose of the Menu") setUser("Bea");
              }}
            >
              <Menu.Target>
                <button data-testid="target" type="button">
                  Target
                </button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  data-testid="item"
                  onClick={() => {
                    if (starter === "the onClick of the item") setUser("Bea");
                  }}
                >
                  Rename
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </>
        );
      };
      using page = shown(() => (
        <Loading fallback="...">
          <Page />
        </Loading>
      ));
      await expect.poll(() => page.find("target")).not.toBeNull();
      await userEvent.click(page.get("target"));
      await expect.poll(isOpen).toBe(true);
      await userEvent.click(page.get("item"));
      await expect.poll(isOpen).toBe(false);
      expect(page.get("target").dataset.expanded).toBeUndefined();
      await userEvent.click(page.get("target"));
      await expect.poll(isOpen).toBe(true);
      expect(page.get("page").textContent).toBe("Aya");
      load.resolve("Bea");
      await expect.poll(() => page.get("page").textContent).toBe("Bea");
      expect(isOpen()).toBe(true);
    },
  );
}

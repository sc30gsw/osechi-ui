import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Errored, flush, Loading, merge } from "solid-js";
import { beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { HoverCardProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import {
  library,
  pointerRestsAway,
  pointerRestsOn,
  shown,
  stateOf,
} from "#/tests/tooltip-pages.tsx";

const { HoverCard } = library;

beforeEach(pointerRestsAway);

const wait = 600_000;

const given = {
  closeDelay: wait,
  events: { hover: false },
  interactive: true,
  onClose: () => void said.push("close"),
  openDelay: wait,
  role: "tooltip",
} as const satisfies Partial<HoverCardProps>;

const said: string[] = [];

type Late = {
  readonly name: keyof typeof given;
  readonly beside?: HoverCardProps;
  readonly matters: (page: ReturnType<typeof shown>) => Promise<unknown>;
};

const entersAndRests = async (page: ReturnType<typeof shown>, opens: boolean) => {
  await pointerRestsOn(page.get("target"));
  const card = stateOf(page.find, "card");
  if (opens) await card.opens();
  await atRest();
  expect(card.isOpen()).toBe(opens);
  return card;
};

const lateProps: readonly Late[] = [
  {
    name: "closeDelay",
    matters: async (page) => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      onTestFinished(() => void vi.useRealTimers());
      const { isOpen } = await entersAndRests(page, true);
      await pointerRestsAway();
      vi.advanceTimersByTime(1000);
      flush();
      expect(isOpen()).toBe(true);
    },
  },
  { name: "events", matters: (page) => entersAndRests(page, false) },
  {
    name: "interactive",
    beside: { closeDelay: 0, offset: 40 },
    matters: async (page) => {
      const { isOpen } = await entersAndRests(page, true);
      const { left, width, bottom } = page.get("target").getBoundingClientRect();
      const position = { x: left + width / 2, y: bottom + 20 };
      await userEvent.hover(document.documentElement, { position });
      await atRest();
      expect(isOpen()).toBe(true);
    },
  },
  {
    name: "onClose",
    beside: { closeDelay: 0 },
    matters: async (page) => {
      said.length = 0;
      const { closes } = await entersAndRests(page, true);
      await pointerRestsAway();
      await closes();
      expect(said).toEqual(["close"]);
    },
  },
  { name: "openDelay", matters: (page) => entersAndRests(page, false) },
  {
    name: "role",
    matters: async (page) => {
      await entersAndRests(page, true);
      expect(page.get("card").getAttribute("role")).toBe("tooltip");
    },
  },
];

const card = (own: HoverCardProps, name: () => JSX.Element = () => "Hana") => (
  <HoverCard transitionProps={{ duration: 0 }} {...own}>
    <HoverCard.Target>
      <button data-testid="target" type="button">
        Target
      </button>
    </HoverCard.Target>
    <HoverCard.Dropdown data-testid="card">{name()}</HoverCard.Dropdown>
  </HoverCard>
);

test.for(lateProps)(
  "a card whose $name is loading waits for it, then follows it",
  async ({ name, beside, matters }) => {
    const load = Promise.withResolvers<unknown>();
    const Page = () => {
      const late = createMemo(() => load.promise);
      return card(
        merge(beside ?? {}, {
          get [name]() {
            return late();
          },
        }) as HoverCardProps,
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
    load.resolve(given[name]);
    await expect.poll(() => page.find("target")).not.toBeNull();
    expect(page.find("error")).toBeNull();
    await matters(page);
  },
);

test("a card opens and closes while the page around it loads again", async () => {
  const load = Promise.withResolvers<string>();
  const [user, setUser] = createSignal("Hana");
  const Page = () => {
    const name = createMemo(() => (user() === "Hana" ? Promise.resolve("Hana") : load.promise));
    return (
      <>
        <output data-testid="user">{name()}</output>
        {card({})}
      </>
    );
  };
  using page = shown(() => (
    <Loading fallback={<i data-testid="waiting" />}>
      <Page />
    </Loading>
  ));
  await expect.poll(() => page.find("target")).not.toBeNull();
  const { opens, closes } = stateOf(page.find, "card");
  setUser("Ren");
  flush();
  await pointerRestsOn(page.get("target"));
  await opens();
  await pointerRestsAway();
  await closes();
  expect(page.get("user").textContent).toBe("Hana");
  load.resolve("Ren");
  await expect.poll(() => page.get("user").textContent).toBe("Ren");
});

test("a card whose content loads as it opens shows the fallback in it, then the content", async () => {
  const load = Promise.withResolvers<string>();
  const Profile = () => {
    const profile = createMemo(() => load.promise);
    return <p data-testid="profile">{profile()}</p>;
  };
  using page = shown(() =>
    card({}, () => (
      <Loading fallback={<i data-testid="waiting" />}>
        <Profile />
      </Loading>
    )),
  );
  expect(page.find("waiting")).toBeNull();
  await pointerRestsOn(page.get("target"));
  await stateOf(page.find, "card").opens();
  expect(page.find("waiting")).not.toBeNull();
  load.resolve("Designer");
  await expect.poll(() => page.find("profile")?.textContent).toBe("Designer");
});

test("a card whose content itself loads waits in the Loading around it, and shows it once it is there", async () => {
  const load = Promise.withResolvers<string>();
  const Page = () => {
    const profile = createMemo(() => load.promise);
    return card({}, profile);
  };
  using page = shown(() => (
    <Loading fallback={<i data-testid="waiting" />}>
      <Page />
    </Loading>
  ));
  const target = page.find("target");
  if (target !== null) await pointerRestsOn(target);
  load.resolve("Designer");
  await expect.poll(() => page.find("target")).not.toBeNull();
  await pointerRestsAway();
  await pointerRestsOn(page.get("target"));
  await stateOf(page.find, "card").opens();
  await expect.poll(() => page.get("card").textContent).toBe("Designer");
});

test("a card whose target loads waits for it, then opens over it and closes", async () => {
  const load = Promise.withResolvers<string>();
  const Name = () => {
    const name = createMemo(() => load.promise);
    return (
      <button data-testid="target" type="button">
        {name()}
      </button>
    );
  };
  using page = shown(() => (
    <Loading fallback={<i data-testid="waiting" />}>
      <HoverCard closeDelay={0} transitionProps={{ duration: 0 }}>
        <HoverCard.Target>
          <Name />
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="card">Designer</HoverCard.Dropdown>
      </HoverCard>
    </Loading>
  ));
  expect(page.find("waiting")).not.toBeNull();
  load.resolve("Hana");
  await expect.poll(() => page.find("target")?.textContent).toBe("Hana");
  const { opens, closes } = stateOf(page.find, "card");
  await pointerRestsOn(page.get("target"));
  await opens();
  await pointerRestsAway();
  await closes();
});

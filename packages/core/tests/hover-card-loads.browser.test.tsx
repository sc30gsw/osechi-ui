import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Errored, flush, Loading } from "solid-js";
import { beforeEach, expect, test } from "vite-plus/test";
import type { HoverCardProps } from "#/src/index.ts";
import {
  library,
  pointerRestsAway,
  pointerRestsOn,
  shown,
  stateOf,
} from "#/tests/tooltip-pages.tsx";

const { HoverCard } = library;

beforeEach(pointerRestsAway);

const givenLate = {
  closeDelay: 0,
  events: { touch: true },
  interactive: true,
  onClose: () => undefined,
  openDelay: 0,
  role: "tooltip",
} as const satisfies Partial<HoverCardProps>;

const names = Object.keys(givenLate) as (keyof typeof givenLate)[];

const card = (given: HoverCardProps, name: () => JSX.Element = () => "Hana") => (
  <HoverCard transitionProps={{ duration: 0 }} {...given}>
    <HoverCard.Target>
      <button data-testid="target" type="button">
        Target
      </button>
    </HoverCard.Target>
    <HoverCard.Dropdown data-testid="card">{name()}</HoverCard.Dropdown>
  </HoverCard>
);

test.for(names)("a card whose %s is loading waits for it, then opens and closes", async (name) => {
  const load = Promise.withResolvers<unknown>();
  const Page = () => {
    const late = createMemo(() => load.promise);
    return card({
      get [name]() {
        return late();
      },
    } as HoverCardProps);
  };
  using page = shown(() => (
    <Errored fallback={(error) => <output data-testid="error">{String(error())}</output>}>
      <Loading fallback={<i data-testid="waiting" />}>
        <Page />
      </Loading>
    </Errored>
  ));
  expect(page.find("waiting")).not.toBeNull();
  load.resolve(givenLate[name]);
  await expect.poll(() => page.find("target")).not.toBeNull();
  expect(page.find("error")).toBeNull();
  const { opens, closes } = stateOf(page.find, "card");
  await pointerRestsOn(page.get("target"));
  await opens();
  await pointerRestsAway();
  await closes();
});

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

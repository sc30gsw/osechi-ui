import {
  AppShell,
  type AppShellProps,
  type AppShellResizeSizes,
  Burger,
  Button,
  createAppShellResize,
  Group,
  Text,
} from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const settings = {
  "Cover the page": { mode: "fixed" },
  "Alt layout": { layout: "alt" },
  "Wide padding": { padding: "xl" },
  "No border": { withBorder: false },
  "Slow and even": { transitionDuration: 600, transitionTimingFunction: "linear" },
  "Under the notice": { zIndex: 1 },
  "Only the content": { disabled: true },
} satisfies Readonly<Record<string, Partial<AppShellProps>>>;

const barSettings = [
  "Hide the header",
  "Header over the content",
  "Line under the header only",
] as const;

const withItsLine = { withBorder: true, zIndex: 120 } as const;
const withoutItsLine = { withBorder: false, zIndex: 120 } as const;

const frame = { height: "26rem", border: "2px dashed #4a90e2", contain: "paint" } as const;

const pages = ["Orders", "Menus", "Guests"] as const;

export function AppShellSection() {
  const { has, flip } = createToggles<keyof typeof settings>([]);
  const bars = createToggles<(typeof barSettings)[number]>([]);
  const [openOnPhone, setOpenOnPhone] = createSignal(false);
  const [closedOnDesktop, setClosedOnDesktop] = createSignal(false);
  const [kept, setKept] = createSignal<AppShellResizeSizes>({});
  const [page, setPage] = createSignal<(typeof pages)[number]>("Orders");
  const own = (look: typeof withItsLine | typeof withoutItsLine) =>
    bars.has("Line under the header only") ? look : {};
  const resize = createAppShellResize({
    navbar: { min: 140, max: 320, collapseThreshold: 90 },
    aside: { min: 100, max: 240 },
    header: { min: 48, max: 120 },
    footer: { min: 40, max: 120 },
    onResizeEnd: setKept,
    onCollapseChange: (section, isCollapsed) => {
      if (section === "navbar") setClosedOnDesktop(isCollapsed);
    },
  });
  return (
    <section id="app-shell" aria-label="AppShell">
      <h2>AppShell</h2>
      <div style={has("Cover the page") ? {} : frame} data-testid="app-shell-frame">
        <AppShell
          ref={refOf("AppShell")}
          mode="static"
          header={{
            height: 56,
            collapsed: bars.has("Hide the header"),
            offset: !bars.has("Header over the content"),
          }}
          navbar={{
            width: { base: 200, lg: 220 },
            breakpoint: "sm",
            collapsed: { mobile: !openOnPhone(), desktop: closedOnDesktop() },
          }}
          aside={{ width: 140, breakpoint: "md", collapsed: { mobile: true } }}
          footer={{ height: 44 }}
          padding="md"
          resize={resize}
          {...propsOf(settings, has)}
        >
          <AppShell.Header ref={refOf("AppShellHeader")} px="md" {...own(withItsLine)}>
            <Group h="100%">
              <Burger
                hiddenFrom="sm"
                size="sm"
                aria-label="Pages on a phone"
                opened={openOnPhone()}
                onClick={() => setOpenOnPhone((open) => !open)}
              />
              <Burger
                visibleFrom="sm"
                size="sm"
                aria-label="Page list"
                opened={!closedOnDesktop()}
                onClick={() => setClosedOnDesktop((closed) => !closed)}
              />
              Osechi Tours
            </Group>
          </AppShell.Header>
          <AppShell.Navbar
            ref={refOf("AppShellNavbar")}
            aria-label="Page list"
            {...own(withoutItsLine)}
          >
            <AppShell.Section ref={refOf("AppShellSection")} grow p="xs">
              <For each={pages}>
                {(name) => (
                  <Button
                    fullWidth
                    justify="start"
                    variant={page() === name ? "light" : "subtle"}
                    aria-current={page() === name ? "page" : undefined}
                    onClick={() => {
                      setPage(name);
                      setOpenOnPhone(false);
                    }}
                  >
                    {name}
                  </Button>
                )}
              </For>
            </AppShell.Section>
            <AppShell.Section p="md">Signed in</AppShell.Section>
          </AppShell.Navbar>
          <AppShell.Main ref={refOf("AppShellMain")}>
            <h3>{page()}</h3>
            <ToggleButtons names={namesOf(settings)} has={has} flip={flip} />
            <Group mt="md">
              <ToggleButtons names={barSettings} has={bars.has} flip={bars.flip} />
              <Button onClick={() => resize.resetAll()}>First sizes</Button>
            </Group>
            <output>{JSON.stringify(kept())}</output>
            <For each={Array.from({ length: 24 }, (_, index) => index + 1)}>
              {(order) => <Text>Order {order}</Text>}
            </For>
          </AppShell.Main>
          <AppShell.Aside
            ref={refOf("AppShellAside")}
            p="md"
            aria-label="On this page"
            {...own(withoutItsLine)}
          >
            On this page
          </AppShell.Aside>
          <AppShell.Footer ref={refOf("AppShellFooter")} px="md" {...own(withoutItsLine)}>
            <Group h="100%">24 orders</Group>
          </AppShell.Footer>
        </AppShell>
      </div>
    </section>
  );
}

placeOnPage(AppShellSection, 516);

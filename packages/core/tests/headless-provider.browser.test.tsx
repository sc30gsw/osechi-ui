import { createSignal, untrack } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { mounted } from "#/tests/direction-pages.tsx";

const {
  Accordion,
  Avatar,
  Badge,
  Box,
  Button,
  Checkbox,
  Chip,
  CloseButton,
  CopyButton,
  createColorScheme,
  createEnv,
  createTheme,
  Drawer,
  HeadlessOsechiProvider,
  Menu,
  Modal,
  OsechiProvider,
  Loader,
  NativeSelect,
  Persona,
  Popover,
  Radio,
  Select,
  Tabs,
  useTheme,
} = (await import("#/dist/index.js")) as typeof Library;

const partOf = (host: HTMLElement, id: string) => {
  const found = host.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (found === null) throw new Error(`No element has the test id ${id}.`);
  return found;
};

test("classes, styles, vars and the theme still reach a part without the look", () => {
  const themed = "Badge";
  const theme = createTheme({
    components: {
      [themed]: { defaultProps: { mod: { themed: true } }, classes: { root: "from-theme" } },
    },
  });
  using page = mounted(() => (
    <HeadlessOsechiProvider theme={theme}>
      <Badge
        data-testid="badge"
        size="xl"
        color="red"
        class="own"
        classes={{ root: "from-classes", label: "label" }}
        styles={{ root: { "letter-spacing": "2px" } }}
        vars={() => ({ root: { "--badge-height": "40px" } })}
      >
        New
      </Badge>
    </HeadlessOsechiProvider>
  ));
  const { host } = page;
  const badge = partOf(host, "badge");
  expect([...badge.classList].sort()).toEqual(["from-classes", "from-theme", "own"]);
  expect(badge.style.letterSpacing).toBe("2px");
  expect(badge.style.getPropertyValue("--badge-height")).toBe("40px");
  expect(badge.dataset["size"]).toBe("xl");
  expect(badge.hasAttribute("data-themed")).toBe(true);
  expect(host.querySelector(".label")?.className).toBe("label");
});

test("a style prop writes its value for every width inline and follows a change", async () => {
  const [margin, setMargin] = createSignal<number | string>(8);
  using page = mounted(() => (
    <HeadlessOsechiProvider>
      <Button data-testid="button" mt={margin()} p={{ base: "10px", md: "20px" }}>
        Save
      </Button>
    </HeadlessOsechiProvider>
  ));
  const { host } = page;
  const button = partOf(host, "button");
  const before = button.style.marginBlockStart || button.style.marginTop;
  expect(before).not.toBe("");
  expect(button.style.padding).toBe("calc(0.625rem)");
  setMargin("33px");
  await expect
    .poll(() => button.style.marginBlockStart || button.style.marginTop)
    .toBe("calc(2.0625rem)");
});

test("the behaviour of a component stays", async () => {
  const [opened, setOpened] = createSignal(true);
  let left = 0;
  using page = mounted(() => (
    <HeadlessOsechiProvider>
      <Tabs defaultValue="one">
        <Tabs.List>
          <Tabs.Tab value="one">One</Tabs.Tab>
          <Tabs.Tab value="two">Two</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="one">First</Tabs.Panel>
        <Tabs.Panel value="two">Second</Tabs.Panel>
      </Tabs>
      <Modal
        opened={opened()}
        onClose={() => setOpened(false)}
        onExitTransitionEnd={() => (left += 1)}
        title="Title"
      >
        Content
      </Modal>
    </HeadlessOsechiProvider>
  ));
  const { host } = page;
  await expect
    .poll(() => document.querySelector('[role="dialog"]')?.textContent)
    .toContain("Content");
  expect([...(document.querySelector('[role="dialog"]')?.classList ?? [])]).toEqual([]);
  setOpened(false);
  await expect.poll(() => left).toBe(1);
  expect(document.querySelector('[role="dialog"]')?.checkVisibility()).toBe(false);
  const [, second] = host.querySelectorAll<HTMLElement>('[role="tab"]');
  second?.click();
  await expect.poll(() => second?.getAttribute("aria-selected")).toBe("true");
});

test("the theme and the environment come from the provider around it and the scheme stays the system's", () => {
  const seen: Record<string, unknown> = {};
  function Reader() {
    const theme = useTheme();
    const env = createEnv();
    const controls = createColorScheme();
    controls.setColorScheme("dark");
    controls.toggleColorScheme();
    controls.clearColorScheme();
    Object.assign(seen, {
      primary: theme().primaryColor,
      radius: theme().defaultRadius,
      env: env(),
      scheme: controls.colorScheme(),
    });
    return null;
  }
  const root = document.createElement("div");
  using _page = mounted(() => (
    <OsechiProvider env="test" theme={{ primaryColor: "grape" }} getRootElement={() => root}>
      <HeadlessOsechiProvider theme={{ defaultRadius: "9px" }}>
        <Reader />
      </HeadlessOsechiProvider>
    </OsechiProvider>
  ));
  expect(seen).toEqual({ primary: "grape", radius: "9px", env: "test", scheme: "auto" });
});

test("an OsechiProvider inside brings the look back", () => {
  const button = (id: string) => (
    <Button data-testid={id} size="xl">
      Save
    </Button>
  );
  using page = mounted(() => (
    <HeadlessOsechiProvider>
      {button("without")}
      <OsechiProvider>{button("with")}</OsechiProvider>
    </HeadlessOsechiProvider>
  ));
  const { host } = page;
  expect(partOf(host, "without").className).toBe("");
  expect(partOf(host, "with").classList.length).toBeGreaterThan(1);
});

test("an OsechiProvider inside passes on the scheme of the one outside the headless provider", () => {
  const root = document.createElement("div");
  const innerRoot = document.createElement("div");
  const seen: Record<string, string> = {};
  function Reader(props: { of: string }) {
    seen[untrack(() => props.of)] = createColorScheme().colorScheme();
    return null;
  }
  using _page = mounted(() => (
    <OsechiProvider forceColorScheme="dark" getRootElement={() => root}>
      <HeadlessOsechiProvider>
        <HeadlessOsechiProvider>
          <Reader of="headless" />
          <OsechiProvider>
            <Reader of="inside" />
          </OsechiProvider>
          <OsechiProvider getRootElement={() => innerRoot} forceColorScheme="light">
            <Reader of="own" />
          </OsechiProvider>
        </HeadlessOsechiProvider>
      </HeadlessOsechiProvider>
    </OsechiProvider>
  ));
  expect(seen).toEqual({ headless: "auto", inside: "dark", own: "light" });
  expect(root.dataset["osechiColorScheme"]).toBe("dark");
  expect(innerRoot.dataset["osechiColorScheme"]).toBe("light");
});

test("an OsechiProvider inside writes the headless provider's theme", async () => {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  onTestFinished(() => stylesheet.remove());
  await loaded;
  const theme = createTheme({ spacing: { md: "77px" }, breakpoints: { tiny: "1px" } });
  using page = mounted(() => (
    <OsechiProvider getRootElement={() => document.createElement("div")}>
      <HeadlessOsechiProvider theme={theme}>
        <OsechiProvider cssVariablesSelector="#inside">
          <div id="inside">
            <Box
              data-testid="box"
              mt="md"
              p={{ base: 1, ...Object.fromEntries([["tiny", "33px"]]) }}
            >
              New
            </Box>
          </div>
        </OsechiProvider>
      </HeadlessOsechiProvider>
    </OsechiProvider>
  ));
  const { marginTop, paddingTop } = getComputedStyle(partOf(page.host, "box"));
  expect({ marginTop, paddingTop }).toEqual({ marginTop: "77px", paddingTop: "33px" });
});

test("an OsechiProvider inside leaves what the one outside the headless provider wrote", () => {
  const written = "--osechi-spacing-md";
  using page = mounted(() => (
    <OsechiProvider
      getRootElement={() => document.createElement("div")}
      cssVariablesSelector="#outside"
      theme={createTheme({ spacing: { md: "10px" } })}
      cssVariablesResolver={() => ({ variables: { [written]: "20px" }, light: {}, dark: {} })}
    >
      <div id="outside">
        <HeadlessOsechiProvider theme={createTheme({ spacing: { lg: "30px" } })}>
          <OsechiProvider cssVariablesSelector="#inside">
            <div id="inside" data-testid="inside" />
          </OsechiProvider>
        </HeadlessOsechiProvider>
      </div>
    </OsechiProvider>
  ));
  const style = getComputedStyle(partOf(page.host, "inside"));
  expect([style.getPropertyValue(written), style.getPropertyValue("--osechi-spacing-lg")]).toEqual([
    "20px",
    "30px",
  ]);
});

test("a native element under a target takes no unstyled attribute", () => {
  using page = mounted(() => (
    <HeadlessOsechiProvider>
      <Popover>
        <Popover.Target>
          <button type="button">Open</button>
        </Popover.Target>
        <Popover.Dropdown>Content</Popover.Dropdown>
      </Popover>
      <Menu>
        <Menu.Target>
          <button type="button">Open</button>
        </Menu.Target>
      </Menu>
      <CopyButton value="text">{(given) => <button {...given} type="button" />}</CopyButton>
    </HeadlessOsechiProvider>
  ));
  expect(page.host.querySelectorAll("button").length).toBe(3);
  expect(page.host.querySelector("[unstyled]")).toBe(null);
});

test("no icon of the library grows to the width of the page", () => {
  using page = mounted(() => (
    <HeadlessOsechiProvider>
      <Checkbox label="On" defaultChecked />
      <Checkbox label="Some" indeterminate />
      <Radio label="One" defaultChecked />
      <Chip defaultChecked>Chosen</Chip>
      <Select
        label="Open"
        data={["Pear"]}
        defaultValue="Pear"
        defaultDropdownOpened
        comboboxProps={{ withinPortal: false }}
      />
      <Avatar />
      <CloseButton aria-label="Close" />
      <Loader />
      <Persona name="Ada" presence="blocked" />
      <Persona name="Bo" presence="do-not-disturb" />
      <Persona name="Cy" presence="out-of-office" />
      <Select label="Fruit" data={["Apple"]} />
      <NativeSelect label="Colour" data={["Red"]} />
      <Accordion defaultValue="one">
        <Accordion.Item value="one">
          <Accordion.Control>Question</Accordion.Control>
          <Accordion.Panel>Answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </HeadlessOsechiProvider>
  ));
  const icons = [...page.host.querySelectorAll("svg")];
  expect(icons.length).toBeGreaterThanOrEqual(14);
  expect(
    icons
      .map((icon) => ({ width: icon.getBoundingClientRect().width, in: icon.outerHTML }))
      .filter(({ width }) => width > 40),
  ).toEqual([]);
});

test("the text for a screen reader stays out of sight", () => {
  using page = mounted(() => (
    <HeadlessOsechiProvider>
      <Persona name="Ada" presence="available" />
    </HeadlessOsechiProvider>
  ));
  const words = [...page.host.querySelectorAll("span")].findLast(
    ({ textContent }) => textContent === "Available",
  );
  expect(words?.getBoundingClientRect().width).toBe(1);
  expect(words && getComputedStyle(words).position).toBe("absolute");
});

test("a Drawer rests at its snap point where the app places it by --drawer-rest", () => {
  using _page = mounted(() => (
    <HeadlessOsechiProvider>
      <Drawer
        opened
        onClose={() => {}}
        title="Menu"
        position="bottom"
        snapPoints={[0.25, 0.5, 1]}
        defaultActiveSnapPoint={0.5}
        styles={{ content: { position: "fixed", bottom: "0", top: "var(--drawer-rest)" } }}
      >
        Text
      </Drawer>
    </HeadlessOsechiProvider>
  ));
  const content = document.querySelector('[role="dialog"]');
  if (content === null) throw new Error("There is no dialog.");
  expect(Number.parseFloat(getComputedStyle(content).top)).toBeCloseTo(innerHeight / 2, 0);
});

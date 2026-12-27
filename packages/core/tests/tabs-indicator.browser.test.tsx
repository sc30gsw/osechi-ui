import { createComponent, type JSX, render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

beforeAll(linkLibraryStylesheets);

const library = (await import("#/dist/index.js")) as typeof Library;

function tabs(props: Partial<Library.TabsProps>, indicator: Partial<Library.TabsIndicatorProps>) {
  const given = props as Library.TabsProps;
  Object.defineProperty(given, "children", {
    enumerable: true,
    get() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": "indicated",
          get children() {
            return [
              createComponent(library.Tabs.Tab, { value: "one", children: "One" }),
              createComponent(library.Tabs.Tab, { value: "two", children: "Two" }),
              createComponent(library.Tabs.Tab, { value: "three", children: "Three" }),
              createComponent(library.Tabs.Indicator, indicator),
            ];
          },
        }),
        createComponent(library.Tabs.Panel, { value: "one", children: "One panel" }),
        createComponent(library.Tabs.Panel, { value: "two", children: "Two panel" }),
        createComponent(library.Tabs.Panel, { value: "three", children: "Three panel" }),
      ];
    },
  });
  return createComponent(library.Tabs, given);
}

async function mount(
  props: Partial<Library.TabsProps>,
  indicatorProps: Partial<Library.TabsIndicatorProps> = {},
) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      tabs(
        props,
        Object.defineProperty(indicatorProps, "data-probe", { value: "", enumerable: true }),
      ),
    host,
  );
  const tab = (name: string) =>
    [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
      (element) => element.textContent === name,
    ) as HTMLElement;
  const indicator = host.querySelector<HTMLElement>("[data-probe]") as HTMLElement;
  if (props.defaultValue !== null) {
    await expect.poll(() => indicator.hasAttribute("data-visible")).toBe(true);
  }
  return {
    host,
    tab,
    indicator,
    list: host.querySelector<HTMLElement>('[role="tablist"]') as HTMLElement,
    close: () => {
      dispose();
      host.remove();
    },
  };
}

test("the indicator is a presentational span of the list that is visible once it has measured the selected tab", async () => {
  const probe = await mount({ defaultValue: "one" });
  try {
    expect(probe.indicator.tagName).toBe("SPAN");
    expect(probe.indicator.getAttribute("role")).toBe("presentation");
    expect(probe.list.contains(probe.indicator)).toBe(true);
    expect(probe.indicator.hasAttribute("data-visible")).toBe(true);
    expect(probe.indicator.getAttribute("data-orientation")).toBe("horizontal");
    expect(probe.indicator.getAttribute("data-activation-direction")).toBe("none");
  } finally {
    probe.close();
  }
});

test("the indicator measures the selected tab from the list's corner, follows the selection and reports which way it moved", async () => {
  const probe = await mount({ defaultValue: "one" });
  try {
    const measured = (name: string) => {
      const list = probe.list.getBoundingClientRect();
      const tab = probe.tab(name).getBoundingClientRect();
      const variable = (property: string) =>
        Number.parseFloat(probe.indicator.style.getPropertyValue(`--active-tab-${property}`));
      return [
        variable("left") - (tab.left - list.left),
        variable("top") - (tab.top - list.top),
        variable("width") - tab.width,
        variable("height") - tab.height,
      ].map((distance) => Math.abs(Math.round(distance)));
    };
    expect(measured("One")).toEqual([0, 0, 0, 0]);
    await userEvent.click(probe.tab("Three"));
    await expect.poll(() => measured("Three")).toEqual([0, 0, 0, 0]);
    await expect
      .poll(() => probe.indicator.getAttribute("data-activation-direction"))
      .toBe("right");
    await userEvent.click(probe.tab("Two"));
    await expect.poll(() => probe.indicator.getAttribute("data-activation-direction")).toBe("left");
  } finally {
    probe.close();
  }
});

test("in a vertical list the indicator measures down the list and reports down and up", async () => {
  const probe = await mount({ defaultValue: "one", orientation: "vertical" });
  try {
    probe.list.style.display = "flex";
    probe.list.style.flexDirection = "column";
    await userEvent.click(probe.tab("Two"));
    const gap = () =>
      Math.abs(
        Math.round(
          Number.parseFloat(probe.indicator.style.getPropertyValue("--active-tab-top")) -
            (probe.tab("Two").getBoundingClientRect().top - probe.list.getBoundingClientRect().top),
        ),
      );
    await expect.poll(gap).toBe(0);
    expect(probe.indicator.getAttribute("data-orientation")).toBe("vertical");
    await expect.poll(() => probe.indicator.getAttribute("data-activation-direction")).toBe("down");
    await userEvent.click(probe.tab("One"));
    await expect.poll(() => probe.indicator.getAttribute("data-activation-direction")).toBe("up");
  } finally {
    probe.close();
  }
});

test("a Tabs with no selected tab shows no indicator", async () => {
  const probe = await mount({ defaultValue: null });
  try {
    expect(probe.indicator.hasAttribute("data-visible")).toBe(false);
  } finally {
    probe.close();
  }
});

test("a style the consumer takes away or changes leaves the position the indicator measured", async () => {
  const [style, setStyle] = createSignal<Library.TabsIndicatorProps["style"]>({ opacity: 0.5 });
  const probe = await mount(
    { defaultValue: "one" },
    {
      get style() {
        return style();
      },
    },
  );
  try {
    const before = probe.indicator.style.getPropertyValue("--active-tab-width");
    expect(before).not.toBe("");
    expect(probe.indicator.style.opacity).toBe("0.5");
    setStyle(undefined);
    flush();
    expect(probe.indicator.style.opacity).toBe("");
    expect(probe.indicator.style.getPropertyValue("--active-tab-width")).toBe(before);
    setStyle({ opacity: 0.25, "border-color": "var(--brand)" });
    flush();
    expect(probe.indicator.style.opacity).toBe("0.25");
    expect(probe.indicator.style.getPropertyValue("border-color")).toBe("var(--brand)");
    expect(probe.indicator.style.getPropertyValue("--active-tab-width")).toBe(before);
  } finally {
    probe.close();
  }
});

test("each tab hands its selected line to the indicator for as long as one is mounted", async () => {
  const probe = await mount({ defaultValue: "one" });
  try {
    await expect
      .poll(() =>
        [...probe.host.querySelectorAll('[role="tab"]')].map((tab) =>
          tab.hasAttribute("data-indicated"),
        ),
      )
      .toEqual([true, true, true]);
  } finally {
    probe.close();
  }
});

function plainTabs(
  props: Partial<Library.TabsProps> = {},
  more?: () => JSX.Element,
  around: (tabs: () => JSX.Element) => JSX.Element = (tabs) => tabs(),
  listProps: Partial<Library.TabsListProps> = {},
) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      around(() => (
        <library.Tabs defaultValue="one" {...props}>
          <library.Tabs.List aria-label="plain" {...listProps}>
            <library.Tabs.Tab value="one">One</library.Tabs.Tab>
            <library.Tabs.Tab value="two" color="rgb(250, 128, 114)">
              Two
            </library.Tabs.Tab>
            {more?.()}
          </library.Tabs.List>
        </library.Tabs>
      )),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const [one, two] = host.querySelectorAll<HTMLElement>('[role="tab"]') as unknown as [
    HTMLElement,
    HTMLElement,
  ];
  const marks = () => [...host.querySelectorAll<HTMLElement>('[role="presentation"]')];
  const liesOver = (tab: HTMLElement) => {
    const [mark] = marks();
    if (!mark?.hasAttribute("data-visible")) return false;
    const over = mark.getBoundingClientRect();
    const under = tab.getBoundingClientRect();
    return Math.abs(over.left - under.left) < 1 && Math.abs(over.width - under.width) < 1;
  };
  return { host, one, two, marks, liesOver };
}

for (const variant of ["default", "outline", "pills"] as const) {
  test(`without a Tabs.Indicator, one mark of the ${variant} list slides from the old tab to the new one, in the new tab's own colour`, async () => {
    const page = plainTabs({ variant });
    await expect.poll(() => page.liesOver(page.one)).toBe(true);
    const [mark] = page.marks() as [HTMLElement];

    await userEvent.click(page.two);

    await expect
      .poll(() =>
        mark.getAnimations().map((motion) => (motion as CSSTransition).transitionProperty),
      )
      .toContain("left");
    await expect.poll(() => page.liesOver(page.two)).toBe(true);
    expect(page.marks()).toEqual([mark]);
    if (variant !== "outline") {
      const drawn = getComputedStyle(mark);
      expect(variant === "pills" ? drawn.backgroundColor : drawn.borderBottomColor).toBe(
        "rgb(250, 128, 114)",
      );
    }
  });
}

test("the theme's styles for TabsIndicator reach the mark the list draws, so a theme can stop its slide", async () => {
  const theme = library.createTheme({
    components: { TabsIndicator: { styles: { root: { "transition-duration": "0s" } } } },
  });
  const page = plainTabs({}, undefined, (tabs) => (
    <library.OsechiProvider theme={theme}>{tabs()}</library.OsechiProvider>
  ));
  await expect.poll(() => page.marks().length).toBe(1);
  expect(getComputedStyle(page.marks()[0] as HTMLElement).transitionDuration).toBe("0s");
});

test("an unstyled Tabs draws no mark of its own", async () => {
  const unstyled = plainTabs({ unstyled: true });
  await userEvent.click(unstyled.two);
  expect(unstyled.marks()).toEqual([]);
  expect(unstyled.two.hasAttribute("data-indicated")).toBe(false);
});

test("the mark stays on the selected tab when justify moves the tabs", async () => {
  const [justify, setJustify] = createSignal<Library.TabsListProps["justify"]>("flex-start");
  const page = plainTabs({}, undefined, undefined, {
    get justify() {
      return justify();
    },
  });
  await expect.poll(() => page.liesOver(page.one)).toBe(true);
  const before = page.one.getBoundingClientRect().left;
  setJustify("flex-end");
  flush();
  expect(page.one.getBoundingClientRect().left).toBeGreaterThan(before + 100);
  await expect.poll(() => page.liesOver(page.one)).toBe(true);
});

test("the mark stays on the selected tab when what stands beside the tabs grows or comes and goes", async () => {
  const [news, setNews] = createSignal<string>();
  const [noted, setNoted] = createSignal(false);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <library.Tabs defaultValue="one">
        <library.Tabs.List aria-label="beside" style={{ width: "40rem" }}>
          <Show when={news()}>
            <strong>{news()}</strong>
          </Show>
          <em hidden={!noted()}>Noted</em>
          <library.Tabs.Tab value="one">One</library.Tabs.Tab>
        </library.Tabs.List>
      </library.Tabs>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const left = (selector: string) => host.querySelector(selector)?.getBoundingClientRect().left;
  const apart = () =>
    Math.round((left('[role="presentation"]') ?? -1000) - (left('[role="tab"]') ?? 0));
  await expect.poll(apart).toBe(0);
  let place = left('[role="tab"]');
  for (const change of [
    () => setNews("3 new"),
    () => setNews("1200 new messages"),
    () => setNoted(true),
    () => setNews(undefined),
  ]) {
    change();
    flush();
    expect(left('[role="tab"]')).not.toBe(place);
    place = left('[role="tab"]');
    await expect.poll(apart).toBe(0);
  }
});

test("the mark slides to a tab whose own content grows once it is selected", async () => {
  const [selected, setSelected] = createSignal<string | null>("one");
  const page = plainTabs({ onChange: (value) => setSelected(value) }, () => (
    <library.Tabs.Tab value="three" rightSection={selected() === "three" ? "Open now" : undefined}>
      Three
    </library.Tabs.Tab>
  ));
  const three = page.host.querySelectorAll<HTMLElement>('[role="tab"]')[2] as HTMLElement;
  await expect.poll(() => page.liesOver(page.one)).toBe(true);
  const [mark] = page.marks();
  await userEvent.click(three);
  await expect.poll(() => page.liesOver(three)).toBe(true);
  expect(page.marks()).toEqual([mark]);
  await userEvent.click(page.one);
  await expect.poll(() => page.liesOver(page.one)).toBe(true);
  expect(page.marks()).toEqual([mark]);
});

test("a theme that unstyles TabsIndicator leaves each selected tab to draw its own pill", async () => {
  const theme = library.createTheme({
    components: { TabsIndicator: { defaultProps: { unstyled: true } } },
  });
  const page = plainTabs({ variant: "pills" }, undefined, (tabs) => (
    <library.OsechiProvider theme={theme}>{tabs()}</library.OsechiProvider>
  ));
  const pillOf = (tab: HTMLElement) => getComputedStyle(tab).backgroundColor;
  const drawn = pillOf(page.one);
  const resting = pillOf(page.two);
  expect(drawn).not.toBe(resting);
  await userEvent.click(page.two);
  await expect.poll(() => pillOf(page.one)).toBe(resting);
  expect(pillOf(page.two)).not.toBe(resting);
  expect(page.marks()).toEqual([]);
});

test("an unstyled tab takes no mark from the list while it is selected, and a Tabs.Indicator of the app still lies over it", async () => {
  const bare = () => (
    <library.Tabs.Tab value="bare" unstyled>
      Bare
    </library.Tabs.Tab>
  );
  const page = plainTabs({}, bare);
  const third = page.host.querySelectorAll<HTMLElement>('[role="tab"]')[2] as HTMLElement;
  await expect.poll(() => page.liesOver(page.one)).toBe(true);
  await userEvent.click(third);
  await expect.poll(page.marks).toEqual([]);
  await userEvent.click(page.two);
  await expect.poll(() => page.liesOver(page.two)).toBe(true);

  const indicated = plainTabs({ defaultValue: "bare" }, () => [bare(), <library.Tabs.Indicator />]);
  const own = indicated.host.querySelectorAll<HTMLElement>('[role="tab"]')[2] as HTMLElement;
  await expect.poll(() => indicated.liesOver(own)).toBe(true);
});

test("a Tabs.Indicator that comes and goes takes the mark over from the list and gives it back", async () => {
  const [shown, setShown] = createSignal(false);
  const page = plainTabs({}, () => (
    <Show when={shown()}>
      <library.Tabs.Indicator data-probe="" />
    </Show>
  ));
  const drawnByTheApp = () => page.marks().map((mark) => mark.hasAttribute("data-probe"));
  await expect.poll(() => page.liesOver(page.one)).toBe(true);
  expect(drawnByTheApp()).toEqual([false]);
  for (const app of [true, false, true]) {
    setShown(app);
    flush();
    await expect.poll(drawnByTheApp).toEqual([app]);
    await expect.poll(() => page.liesOver(page.one)).toBe(true);
    expect(page.one.hasAttribute("data-indicated")).toBe(true);
  }
});

test("the indicator gives way to a selected tab of another variant, and comes back for another tab or once the variants agree", async () => {
  const [tabVariant, setTabVariant] = createSignal<Library.TabsTabProps["variant"]>("default");
  const [rootVariant, setRootVariant] = createSignal<Library.TabsProps["variant"]>("pills");
  const [shown, setShown] = createSignal(true);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Tabs, {
        defaultValue: "one",
        get variant() {
          return rootVariant();
        },
        get children() {
          return createComponent(library.Tabs.List, {
            "aria-label": "mixed",
            get children() {
              return [
                createComponent(Show, {
                  get when() {
                    return shown();
                  },
                  children: () =>
                    createComponent(library.Tabs.Tab, {
                      value: "one",
                      get variant() {
                        return tabVariant();
                      },
                      children: "One",
                    }),
                }),
                createComponent(library.Tabs.Tab, { value: "two", children: "Two" }),
                createComponent(library.Tabs.Indicator, {}),
              ];
            },
          });
        },
      }),
    host,
  );
  try {
    const indicator = host.querySelector('[role="presentation"]') as HTMLElement;
    const drawn = () =>
      indicator.hasAttribute("data-visible") && !indicator.hasAttribute("data-self-marked");
    const tab = (name: string) =>
      [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
        (element) => element.textContent === name,
      ) as HTMLElement;
    await expect.poll(() => indicator.hasAttribute("data-visible")).toBe(true);
    expect(drawn()).toBe(false);
    await userEvent.click(tab("Two"));
    await expect.poll(drawn).toBe(true);
    await userEvent.click(tab("One"));
    await expect.poll(drawn).toBe(false);
    setTabVariant("pills");
    flush();
    expect(drawn()).toBe(true);
    setRootVariant("default");
    flush();
    expect(drawn()).toBe(false);
    setTabVariant(undefined);
    flush();
    expect(drawn()).toBe(true);
    setTabVariant("outline");
    flush();
    expect(drawn()).toBe(false);
    setShown(false);
    flush();
    expect(indicator.hasAttribute("data-self-marked")).toBe(false);
  } finally {
    dispose();
    host.remove();
  }
});

test("a tab that reads its value from a Show leaves the page working when it is taken away beside an indicator", async () => {
  type Item = { value: string };
  const [item, setItem] = createSignal<Item | undefined>({ value: "one" });
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Tabs, {
        defaultValue: "two",
        get children() {
          return createComponent(library.Tabs.List, {
            "aria-label": "shown",
            get children() {
              return [
                Show<Item, (given: () => Item) => JSX.Element>({
                  get when() {
                    return item();
                  },
                  children: (given) =>
                    createComponent(library.Tabs.Tab, {
                      get value() {
                        return given().value;
                      },
                      children: "One",
                    }),
                }),
                createComponent(library.Tabs.Tab, { value: "two", children: "Two" }),
                createComponent(library.Tabs.Indicator, {}),
              ];
            },
          });
        },
      }),
    host,
  );
  try {
    const names = () => [...host.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent);
    await expect.poll(names).toEqual(["One", "Two"]);
    setItem(undefined);
    flush();
    expect(names()).toEqual(["Two"]);
    setItem({ value: "again" });
    flush();
    expect(names()).toEqual(["One", "Two"]);
  } finally {
    dispose();
    host.remove();
  }
});

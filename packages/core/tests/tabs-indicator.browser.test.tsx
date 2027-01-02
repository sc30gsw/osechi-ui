import { createComponent, type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Loading, Show } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { ended, endsByHand, framesDrawn, heldPartway } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

beforeAll(linkLibraryStylesheets);

const library = (await import("#/dist/index.js")) as typeof Library;

type Themed = NonNullable<Library.OsechiTheme["components"]>;

function themeOf<Name extends keyof Themed>(name: Name, entry: Themed[Name]): Library.OsechiTheme {
  const components: Pick<Themed, Name> = Object({ [name]: entry });
  return library.createTheme({ components });
}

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

const drawnBy = (element: HTMLElement) => {
  const { backgroundColor, borderBottomColor, borderBottomWidth, boxShadow, borderRadius } =
    getComputedStyle(element);
  const line = getComputedStyle(element, "::after");
  return {
    backgroundColor,
    borderBottomColor,
    borderBottomWidth,
    boxShadow,
    borderRadius,
    line: [line.content, line.borderTopColor, line.height, line.left, line.top],
  };
};

const slow = (host: HTMLElement) =>
  host.style.setProperty("--osechi-duration-normal", `${endsByHand}ms`);

for (const variant of [
  "default",
  "pills",
  "inset",
  "pill-compact",
  "contained",
  "enclosed",
] as const) {
  test(`in a ${variant} list, one mark slides from the old tab to the new one, draws what the tab draws, and leaves the drawing to the tab`, async () => {
    const page = plainTabs({ variant });
    slow(page.host);
    expect(page.marks()).toEqual([]);
    const from = page.one.getBoundingClientRect().left;
    const to = page.two.getBoundingClientRect().left;

    page.two.click();
    flush();

    await expect.poll(() => page.marks().length).toBe(1);
    const [mark] = page.marks() as [HTMLElement];
    await heldPartway(mark, 0.25);
    await framesDrawn();
    const { left } = mark.getBoundingClientRect();
    expect(left).toBeGreaterThan(from + 1);
    expect(left).toBeLessThan(to - 1);
    const whileItSlides = drawnBy(mark);
    expect(page.two.hasAttribute("data-indicated")).toBe(true);
    await ended(mark);
    await expect.poll(page.marks).toEqual([]);
    expect(drawnBy(page.two)).toEqual(whileItSlides);
    expect(page.two.hasAttribute("data-indicated")).toBe(false);
  });
}

test("a press during a slide turns the same mark round, and it rests on the last tab", async () => {
  const page = plainTabs({ variant: "pills" });
  slow(page.host);
  page.two.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  const [mark] = page.marks() as [HTMLElement];
  await heldPartway(mark);
  await framesDrawn();
  page.one.click();
  flush();
  expect(page.marks()).toEqual([mark]);
  await ended(mark);
  await expect.poll(page.marks).toEqual([]);
  expect(drawnBy(page.one).boxShadow).not.toBe("none");
  expect(drawnBy(page.two).boxShadow).toBe("none");
});

test("a theme that gives TabsIndicator no duration moves the mark at once", async () => {
  const theme = themeOf("TabsIndicator", {
    styles: { root: { "transition-duration": "0s" } },
  });
  const page = plainTabs({}, undefined, (tabs) => (
    <library.OsechiProvider theme={theme}>{tabs()}</library.OsechiProvider>
  ));
  slow(page.host);
  page.two.click();
  flush();
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
  expect(page.marks()).toEqual([]);
  expect(page.two.hasAttribute("data-indicated")).toBe(false);
});

test("a slide starts and ends on the tabs where they are, after something beside them moved them", async () => {
  const [beside, setBeside] = createSignal("0px");
  const page = plainTabs({}, () => (
    <span style={{ order: -1, "margin-inline-end": beside() }}>Beside</span>
  ));
  slow(page.host);
  const start = page.one.getBoundingClientRect().left;
  setBeside("5rem");
  flush();
  const moved = page.one.getBoundingClientRect().left;
  expect(moved - start).toBe(80);
  page.two.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  const lefts = await leftsOfTheSlide(page);
  expect(Math.min(...lefts)).toBeGreaterThan(moved - 1);
  expect(Math.max(...lefts)).toBeLessThan(page.two.getBoundingClientRect().left + 1);
});

test("the mark slides to a tab whose own content grows once it is selected", async () => {
  const [selected, setSelected] = createSignal<string | null>("one");
  const page = plainTabs({ onChange: (value) => setSelected(value) }, () => (
    <library.Tabs.Tab value="three" rightSection={selected() === "three" ? "Open now" : undefined}>
      Three
    </library.Tabs.Tab>
  ));
  slow(page.host);
  const three = page.host.querySelectorAll<HTMLElement>('[role="tab"]')[2] as HTMLElement;
  three.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  expect(page.liesOver(three)).toBe(false);
  const [mark] = page.marks() as [HTMLElement];
  await ended(mark);
  await expect.poll(page.marks).toEqual([]);
});

test("where the page cannot tell its animations, as in a test's own DOM, a press still selects and the tab draws its mark", async () => {
  const known = Object.getOwnPropertyDescriptor(Element.prototype, "getAnimations");
  onTestFinished(() => {
    Object.defineProperty(Element.prototype, "getAnimations", known ?? {});
  });
  Reflect.deleteProperty(Element.prototype, "getAnimations");
  const page = plainTabs();
  page.two.click();
  flush();
  await expect.poll(() => page.two.hasAttribute("data-indicated")).toBe(true);
  await expect.poll(page.marks).toEqual([]);
  expect(page.two.getAttribute("aria-selected")).toBe("true");
});

async function leftsOfTheSlide(page: ReturnType<typeof plainTabs>) {
  const [mark] = page.marks() as [HTMLElement];
  const lefts: number[] = [];
  for (const part of [0, 0.25, 0.5, 0.75]) {
    await heldPartway(mark, part);
    await framesDrawn();
    lefts.push(mark.getBoundingClientRect().left);
  }
  await ended(mark);
  await expect.poll(page.marks).toEqual([]);
  return lefts;
}

const wrapped = (value: string) => (
  <span style={{ position: "relative", "margin-inline-start": "2rem" }}>
    <library.Tabs.Tab value={value}>{value}</library.Tabs.Tab>
  </span>
);

test("a slide starts on the old tab when each tab sits in a positioned element of the app", async () => {
  const page = plainTabs({ defaultValue: "three" }, () => [wrapped("three"), wrapped("four")]);
  slow(page.host);
  const [, , three, four] = page.host.querySelectorAll<HTMLElement>('[role="tab"]');
  const from = three?.getBoundingClientRect().left ?? 0;
  four?.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  expect(Math.min(...(await leftsOfTheSlide(page)))).toBeGreaterThan(from - 1);
});

test("a slide starts on the old tab inside an element the app scales", async () => {
  const page = plainTabs(
    { defaultValue: "two" },
    () => wrapped("three"),
    (tabs) => <div style={{ transform: "scale(0.5)" }}>{tabs()}</div>,
  );
  slow(page.host);
  const from = page.two.getBoundingClientRect();
  (page.host.querySelectorAll('[role="tab"]')[2] as HTMLElement).click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  expect(Math.min(...(await leftsOfTheSlide(page)))).toBeGreaterThan(from.left - 1);
});

test("a slide starts on the tab that was selected, though no mark had slid to it", async () => {
  const page = plainTabs({}, () => [
    <library.Tabs.Tab value="bare" unstyled>
      Bare
    </library.Tabs.Tab>,
    <library.Tabs.Tab value="last">Last</library.Tabs.Tab>,
  ]);
  slow(page.host);
  const [, , bare, last] = page.host.querySelectorAll<HTMLElement>('[role="tab"]');
  bare?.click();
  flush();
  last?.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  const from = bare?.getBoundingClientRect().left ?? 0;
  expect(Math.min(...(await leftsOfTheSlide(page)))).toBeGreaterThan(from - 1);
});

test("a slide starts on the old tab after the app made its tabs again", async () => {
  const [rows, setRows] = createSignal([{ value: "three" }, { value: "four" }]);
  const page = plainTabs({ defaultValue: "three" }, () => (
    <For each={rows()}>
      {(row) => <library.Tabs.Tab value={row.value}>{row.value}</library.Tabs.Tab>}
    </For>
  ));
  slow(page.host);
  setRows([{ value: "three" }, { value: "four" }]);
  flush();
  const [, , three, four] = page.host.querySelectorAll<HTMLElement>('[role="tab"]');
  const from = three?.getBoundingClientRect().left ?? 0;
  const to = four?.getBoundingClientRect().left ?? 0;
  four?.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  const lefts = await leftsOfTheSlide(page);
  expect(Math.min(...lefts)).toBeGreaterThan(from - 1);
  expect(Math.min(...lefts)).toBeLessThan(to - 1);
});

function leavingTab() {
  const [shown, setShown] = createSignal(true);
  return {
    third: () => (
      <Show when={shown()}>
        <library.Tabs.Tab value="three">Three</library.Tabs.Tab>
      </Show>
    ),
    leave: () => {
      setShown(false);
      flush();
    },
  };
}

test("the mark still slides once another tab has left", async () => {
  const { third, leave } = leavingTab();
  const page = plainTabs({}, third);
  slow(page.host);
  leave();
  page.two.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
});

test("a Tabs.Indicator keeps the colour of its tab once another tab has left", () => {
  const { third, leave } = leavingTab();
  const page = plainTabs({ defaultValue: "two" }, () => [third(), <library.Tabs.Indicator />]);
  const colour = () => page.marks()[0]?.style.getPropertyValue("--tabs-color");
  const before = colour();
  expect(before).toBeTruthy();
  leave();
  expect(colour()).toBe(before);
});

test("nothing slides to the tab selected after none was", async () => {
  const [value, setValue] = createSignal<string | null>("one");
  const page = plainTabs({
    get value() {
      return value();
    },
  });
  slow(page.host);
  for (const next of [null, "two"]) {
    setValue(next);
    flush();
    expect(page.marks(), String(next)).toEqual([]);
  }
});

test("a tab the app adds and selects at once takes the slide from the old tab", async () => {
  const [value, setValue] = createSignal("two");
  const [rows, setRows] = createSignal<readonly string[]>([]);
  const page = plainTabs(
    {
      get value() {
        return value();
      },
    },
    () => (
      <For each={rows()}>{(row) => <library.Tabs.Tab value={row}>{row}</library.Tabs.Tab>}</For>
    ),
  );
  slow(page.host);
  const from = page.two.getBoundingClientRect().left;
  setRows(["added"]);
  setValue("added");
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  expect(Math.min(...(await leftsOfTheSlide(page)))).toBeLessThan(from + 20);
});

test("the mark leaves when a slide ends while the page still holds the next selection", async () => {
  const [value, setValue] = createSignal<string | null>("one");
  const loads: Record<string, () => void> = {};
  const page = plainTabs(
    {
      get value() {
        return value();
      },
      onChange: (next) => setValue(next),
    },
    () => <library.Tabs.Tab value="three">Three</library.Tabs.Tab>,
    (tabs) => {
      const data = createMemo(async () => {
        const wanted = value() ?? "";
        if (wanted === "three") await new Promise<void>((load) => (loads[wanted] = load));
        return wanted;
      });
      return (
        <>
          {tabs()}
          <Loading fallback="…">{data()}</Loading>
        </>
      );
    },
  );
  slow(page.host);
  page.two.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  const [mark] = page.marks() as [HTMLElement];
  const three = page.host.querySelectorAll<HTMLElement>('[role="tab"]')[2] as HTMLElement;
  three.click();
  flush();
  await ended(mark);
  await expect.poll(() => loads["three"]).toBeDefined();
  loads["three"]?.();
  await expect.poll(() => three.getAttribute("aria-selected")).toBe("true");
  await expect.poll(() => page.marks().length).toBe(1);
  await ended(page.marks()[0] as HTMLElement);
  await expect.poll(page.marks).toEqual([]);
  expect(three.hasAttribute("data-indicated")).toBe(false);
});

test("nothing slides when the list may slide again after the selection moved", async () => {
  const [unstyled, setUnstyled] = createSignal(true);
  const [shown, setShown] = createSignal(true);
  const plain = plainTabs({
    get unstyled() {
      return unstyled();
    },
  });
  const indicated = plainTabs({}, () => (
    <Show when={shown()}>
      <library.Tabs.Indicator />
    </Show>
  ));
  for (const page of [plain, indicated]) {
    slow(page.host);
    page.two.click();
  }
  flush();
  await new Promise(requestAnimationFrame);
  setUnstyled(false);
  setShown(false);
  flush();
  await new Promise(requestAnimationFrame);
  expect(plain.marks()).toEqual([]);
  expect(indicated.marks()).toEqual([]);
});

const drawnByTheTab = {
  "an unstyled Tabs": () => plainTabs({ unstyled: true }),
  "an unstyled list": () => plainTabs({}, undefined, undefined, { unstyled: true }),
  "the outline variant": () => plainTabs({ variant: "outline" }),
  "a theme that unstyles TabsIndicator": () =>
    plainTabs({ variant: "pills" }, undefined, (tabs) => (
      <library.OsechiProvider
        theme={themeOf("TabsIndicator", { defaultProps: { unstyled: true } })}
      >
        {tabs()}
      </library.OsechiProvider>
    )),
};

for (const [name, render] of Object.entries(drawnByTheTab)) {
  test(`with ${name}, no mark slides and the tab keeps its own`, async () => {
    const page = render();
    slow(page.host);
    page.two.click();
    flush();
    expect(page.marks()).toEqual([]);
    await new Promise(requestAnimationFrame);
    expect(page.marks()).toEqual([]);
    expect(page.two.hasAttribute("data-indicated")).toBe(false);
  });
}

test("a list that turns to the outline variant during a slide gives the drawing to the tab", async () => {
  const [variant, setVariant] = createSignal<"pills" | "outline">("pills");
  const page = plainTabs({
    get variant() {
      return variant();
    },
  });
  slow(page.host);
  page.two.click();
  flush();
  await expect.poll(() => page.marks().length).toBe(1);
  setVariant("outline");
  flush();
  await expect.poll(page.marks).toEqual([]);
  expect(page.two.hasAttribute("data-indicated")).toBe(false);
});

test("no mark slides to an unstyled tab, and a Tabs.Indicator of the app still lies over it", async () => {
  const bare = () => (
    <library.Tabs.Tab value="bare" unstyled>
      Bare
    </library.Tabs.Tab>
  );
  const page = plainTabs({}, bare);
  slow(page.host);
  (page.host.querySelectorAll('[role="tab"]')[2] as HTMLElement).click();
  flush();
  await new Promise(requestAnimationFrame);
  expect(page.marks()).toEqual([]);

  const indicated = plainTabs({ defaultValue: "bare" }, () => [bare(), <library.Tabs.Indicator />]);
  const own = indicated.host.querySelectorAll<HTMLElement>('[role="tab"]')[2] as HTMLElement;
  await expect.poll(() => indicated.liesOver(own)).toBe(true);
});

test("a Tabs.Indicator that comes and goes is the only mark while it stands", async () => {
  const [shown, setShown] = createSignal(false);
  const page = plainTabs({}, () => (
    <Show when={shown()}>
      <library.Tabs.Indicator data-probe="" />
    </Show>
  ));
  for (const app of [true, false, true]) {
    setShown(app);
    flush();
    await expect.poll(() => page.marks().length).toBe(app ? 1 : 0);
    if (app) await expect.poll(() => page.liesOver(page.one)).toBe(true);
    expect(page.one.hasAttribute("data-indicated")).toBe(app);
  }
  await userEvent.click(page.two);
  expect(page.marks().map((mark) => mark.hasAttribute("data-probe"))).toEqual([true]);
  await expect.poll(() => page.liesOver(page.two)).toBe(true);
});

for (const moment of ["with the selection", "while the mark slides"] as const) {
  test(`a Tabs.Indicator that comes ${moment} keeps the style it is given and is the only mark`, async () => {
    const [shown, setShown] = createSignal(false);
    const page = plainTabs({}, () => (
      <Show when={shown()}>
        <library.Tabs.Indicator data-probe="" style={{ "border-color": "rgb(1, 2, 3)" }} />
      </Show>
    ));
    slow(page.host);
    page.two.click();
    if (moment === "while the mark slides") flush();
    setShown(true);
    flush();
    expect(page.marks().map((mark) => mark.hasAttribute("data-probe"))).toEqual([true]);
    await expect.poll(() => page.liesOver(page.two)).toBe(true);
    expect(page.marks().map((mark) => mark.style.borderColor)).toEqual(["rgb(1, 2, 3)"]);
  });
}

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

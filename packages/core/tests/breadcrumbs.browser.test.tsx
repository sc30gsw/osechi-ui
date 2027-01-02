import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Loading, onCleanup, Show } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Breadcrumbs, IconButton, Link, Text } = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
}

const drawnIn = (host: HTMLElement) =>
  [...host.querySelectorAll(".osechi-Breadcrumbs-root > *")].map((part) =>
    part.ariaHidden === "true" ? ">" : part.textContent,
  );

test("children under For and Show come, go and change places with their separators, and each keeps its own element", () => {
  const [folders, setFolders] = createSignal(["Home", "Library", "Data"]);
  const [showsRoot, setShowsRoot] = createSignal(false);
  const host = mounted(() => (
    <Breadcrumbs>
      <Show when={showsRoot()}>
        <a href="#root">Root</a>
      </Show>
      <For each={folders()}>{(folder) => <a href={`#${folder}`}>{folder}</a>}</For>
      <span aria-current="page">Current</span>
    </Breadcrumbs>
  ));
  const elementOf = (name: string) => host.querySelector(`a[href="#${name}"]`);
  const data = elementOf("Data");
  const wrapper = data?.parentElement;
  expect(drawnIn(host)).toEqual(["Home", ">", "Library", ">", "Data", ">", "Current"]);

  setFolders(["Data", "Home"]);
  flush();
  expect(drawnIn(host)).toEqual(["Data", ">", "Home", ">", "Current"]);
  expect(elementOf("Data")).toBe(data);
  expect(elementOf("Data")?.parentElement).toBe(wrapper);

  setShowsRoot(true);
  flush();
  expect(drawnIn(host)).toEqual(["Root", ">", "Data", ">", "Home", ">", "Current"]);

  setShowsRoot(false);
  setFolders([]);
  flush();
  expect(drawnIn(host)).toEqual(["Current"]);
});

test("a child that waits shows the fallback of its own boundary in its place, then itself, and the others stay", async () => {
  let arrive: (name: string) => void = () => undefined;
  const Folder = () => {
    const name = createMemo(() => new Promise<string>((resolve) => (arrive = resolve)));
    return <a href="#folder">{name()}</a>;
  };
  const host = mounted(() => (
    <Breadcrumbs>
      <a href="#home">Home</a>
      <Loading fallback={<span>...</span>}>
        <Folder />
      </Loading>
      <span>Current</span>
    </Breadcrumbs>
  ));
  const home = host.querySelector("a");
  expect(drawnIn(host)).toEqual(["Home", ">", "...", ">", "Current"]);

  arrive("Reports");
  await expect.poll(() => drawnIn(host)).toEqual(["Home", ">", "Reports", ">", "Current"]);
  expect(host.querySelector("a")).toBe(home);
});

test("each child is created once and disposed with the path, and a separator function is called once for each place", () => {
  const log: string[] = [];
  const Folder = (props: { readonly name: string }) => {
    log.push(props.name);
    return <a href="#folder">{props.name}</a>;
  };
  const [separator, setSeparator] = createSignal("one");
  mounted(() => (
    <Breadcrumbs
      separator={() => {
        log.push("separator");
        return <i class={separator()} />;
      }}
    >
      <Folder name="Home" />
      <Folder name="Data" />
      <Folder name="2026" />
    </Breadcrumbs>
  ));
  expect(log).toEqual(["Home", "Data", "2026", "separator", "separator"]);
  setSeparator("two");
  flush();
  expect(log).toHaveLength(5);
});

test("a link that is wider than the path is cut when it asks to be, and keeps the separator beside its text", () => {
  const host = mounted(() => (
    <div style={{ width: "200px" }}>
      <Breadcrumbs>
        <Link href="#long" truncate>
          A folder with a name that is far longer than the screen of a phone
        </Link>
        <Text span>Data</Text>
      </Breadcrumbs>
    </div>
  ));
  const link = host.querySelector("a") as HTMLAnchorElement;
  expect(link.getBoundingClientRect().width).toBeLessThanOrEqual(200);
  expect(link.scrollWidth).toBeGreaterThan(link.clientWidth);
});

test("a path that wraps in a short column that scrolls keeps every row in its own box", () => {
  const host = mounted(() => (
    <div
      style={{
        display: "flex",
        "flex-direction": "column",
        height: "30px",
        overflow: "auto",
        width: "120px",
      }}
    >
      <Breadcrumbs>
        <a href="#workspace">Workspace</a>
        <a href="#design">Design system</a>
        <a href="#components">Components</a>
      </Breadcrumbs>
      <p style={{ height: "200px" }}>Below</p>
    </div>
  ));
  const bottomOf = (selector: string) =>
    host.querySelector(selector)?.getBoundingClientRect().bottom;
  expect(bottomOf("nav")).toBeGreaterThan(60);
  expect(bottomOf("nav")).toBe(bottomOf("nav > :last-child"));
});

test("an element that is kept and toggled comes back as it was, and one that a toggle creates is cleaned up each time it goes", () => {
  const log: string[] = [];
  const Folder = () => {
    onCleanup(() => log.push("gone"));
    return <a href="#created">Created</a>;
  };
  const [isShown, setIsShown] = createSignal(true);
  const host = mounted(() => {
    const kept = <a href="#kept">Kept</a>;
    return (
      <Breadcrumbs>
        <Show when={isShown()}>{kept}</Show>
        <Show when={isShown()}>
          <Folder />
        </Show>{" "}
        <span>Current</span>
      </Breadcrumbs>
    );
  });
  const kept = host.querySelector("a");
  for (const times of [1, 2, 3]) {
    setIsShown(false);
    flush();
    expect(drawnIn(host)).toEqual(["Current"]);
    expect(log).toHaveLength(times);
    setIsShown(true);
    flush();
    expect(drawnIn(host)).toEqual(["Kept", ">", "Created", ">", "Current"]);
    expect(host.querySelector("a")).toBe(kept);
  }
});

const withinATurn = () => new Promise((done) => setTimeout(done));

async function nextFrames(): Promise<void> {
  for (let frame = 0; frame < 4; frame += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

const openerOf = (host: HTMLElement) =>
  host.querySelector<HTMLButtonElement>('[aria-label="Show collapsed breadcrumbs"]');

async function collapsed(children: () => JSX.Element, width = 60) {
  const host = mounted(() => (
    <div style={{ width: `${width}px` }}>
      <Breadcrumbs collapse menuProps={{ transitionProps: { duration: 0 } }}>
        {children()}
      </Breadcrumbs>
    </div>
  ));
  const items = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  await expect.poll(() => openerOf(host)).not.toBeNull();
  openerOf(host)?.click();
  await expect.poll(() => items().length).toBeGreaterThan(0);
  return { host, items };
}

test("a press on an item of the menu presses its link once, with the app's handler and its preventDefault, and closes the menu", async () => {
  const presses: { readonly current: EventTarget | null; readonly x: number }[] = [];
  const before = location.hash;
  const { host, items } = await collapsed(() => (
    <>
      <Link
        href="#pressed"
        onClick={(event) => {
          event.preventDefault();
          presses.push({ current: event.currentTarget, x: event.clientX });
        }}
      >
        Home
      </Link>
      <span>The page that is shown now</span>
    </>
  ));
  const home = items().find(({ textContent }) => textContent === "Home");
  expect(home?.getAttribute("href")).toBe("#pressed");
  home?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 7 }));
  await withinATurn();
  expect(presses).toEqual([{ current: host.querySelector('a[href="#pressed"]'), x: 7 }]);
  expect(location.hash).toBe(before);
  await expect.poll(() => items().length).toBe(0);
});

test("a press with a modifier key on an item that is a link is left to the browser, which opens the address elsewhere", async () => {
  let presses = 0;
  const { items } = await collapsed(() => (
    <>
      <Link href="#elsewhere" onClick={() => (presses += 1)}>
        Home
      </Link>
      <span>The page that is shown now</span>
    </>
  ));
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
  const stop = (given: Event) => {
    expect(given.defaultPrevented).toBe(false);
    given.preventDefault();
  };
  window.addEventListener("click", stop, { once: true });
  items()
    .find(({ textContent }) => textContent === "Home")
    ?.dispatchEvent(event);
  await withinATurn();
  expect(presses).toBe(0);
});

test("the menu holds a link by what it is: its address and name, a link inside a text, each of several links, a disabled button, and a text that is no link", async () => {
  const { items } = await collapsed(
    () => (
      <>
        <Link href="/home" target="_blank" rel="noopener" aria-label="Start">
          <svg id="home-icon" width="16" height="16" />
        </Link>
        <span>
          Year <a href="/2026">2026</a>
        </span>
        <span>
          <a href="/a">A</a> or <a href="/b">B</a>
        </span>
        <button type="button" disabled>
          Locked
        </button>
        <span>A text</span>
      </>
    ),
    30,
  );
  const read = items().map((item) => [
    item.localName,
    item.getAttribute("href"),
    item.ariaLabel ?? item.textContent,
    item.ariaDisabled,
  ]);
  expect(read).toEqual([
    ["div", null, "A text", "true"],
    ["button", null, "Locked", "true"],
    ["a", "/a", "A", null],
    ["a", "/b", "B", null],
    ["a", "/2026", "Year 2026", null],
    ["a", "/home", "Start", null],
  ]);
  const start = items().at(-1);
  expect([start?.getAttribute("target"), start?.getAttribute("rel")]).toEqual([
    "_blank",
    "noopener",
  ]);
  expect(start?.querySelector("svg")).not.toBeNull();
  expect(document.querySelectorAll("#home-icon")).toHaveLength(1);
});

test("a menu that stays mounted shows a link's new name the next time it opens", async () => {
  const [name, setName] = createSignal("Home");
  const host = mounted(() => (
    <div style={{ width: "30px" }}>
      <Breadcrumbs collapse menuProps={{ keepMounted: true, transitionProps: { duration: 0 } }}>
        <a href="#home">{name()}</a>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => host.querySelector("button")).not.toBeNull();
  setName("Start page");
  flush();
  host.querySelector("button")?.click();
  await expect
    .poll(() => document.querySelector('[role="menuitem"]')?.textContent)
    .toBe("Start page");
});

const inThePath = (host: HTMLElement) =>
  [...host.querySelectorAll<HTMLElement>("[data-breadcrumb]")]
    .filter((each) => each.getClientRects().length > 0)
    .map(({ textContent }) => textContent);

test("a hidden breadcrumb whose text gets shorter comes back to the path", async () => {
  const [name, setName] = createSignal("A very long name that is still loading");
  const host = mounted(() => (
    <div style={{ width: "150px" }}>
      <Breadcrumbs collapse>
        <a href="#a">{name()}</a>
        <a href="#b">B</a>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => inThePath(host)).toEqual(["B"]);
  setName("A");
  flush();
  await expect.poll(() => inThePath(host)).toEqual(["A", "B"]);
});

test("the breadcrumbs that fit stay in the path while a menu inside it is open", async () => {
  const host = mounted(() => (
    <div style={{ width: "120px" }}>
      <Breadcrumbs collapse menuProps={{ withinPortal: false }}>
        <a href="#a">A folder with a long name</a>
        <a href="#b">B</a>
        <span>C</span>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => openerOf(host)).not.toBeNull();
  openerOf(host)?.click();
  const menu = () => host.querySelector('[role="menu"]');
  await expect.poll(() => menu() && getComputedStyle(menu() as Element).opacity).toBe("1");
  await nextFrames();
  expect(inThePath(host)).toEqual(["B", "C"]);
  expect(menu()?.textContent).toBe("A folder with a long name");
});

test.each([
  { name: "a wide button", button: { w: 100 }, width: 100 },
  { name: "a button drawn smaller", button: { style: { transform: "scale(0.5)" } }, width: 24 },
])(
  "the line has room for $name at every width, with a menu inside the path that opens",
  async ({ button, width }) => {
    const [room, setRoom] = createSignal(0);
    const host = mounted(() => (
      <div style={{ width: `${room()}px` }}>
        <Breadcrumbs
          collapse
          menuProps={{ transitionProps: { duration: 0 }, withinPortal: false }}
          overflowButtonProps={button}
        >
          <a href="#a">A folder with a long name</a>
          <a href="#b">Library</a>
          <span>Year 2026</span>
        </Breadcrumbs>
      </div>
    ));
    const wrong: (readonly [room: number, button: number, used: number])[] = [];
    for (let next = width + 4; next <= width + 160; next += 6) {
      setRoom(next);
      flush();
      await nextFrames();
      openerOf(host)?.click();
      await nextFrames();
      const opener = openerOf(host)?.offsetWidth ?? 0;
      const used = [...host.querySelectorAll<HTMLElement>("[data-breadcrumbs-item]")].reduce(
        (sum, item) => sum + item.offsetWidth,
        opener,
      );
      if (opener !== width || used > next + 1) wrong.push([next, opener, used]);
      openerOf(host)?.click();
      await nextFrames();
    }
    expect(wrong).toEqual([]);
  },
);

test("a press on an item of the menu reaches the handlers around the path once", async () => {
  const calls: string[] = [];
  const host = mounted(() => (
    <div style={{ width: "60px" }} onClick={() => calls.push("around")}>
      <Breadcrumbs
        collapse
        menuProps={{ transitionProps: { duration: 0 } }}
        onClick={() => calls.push("path")}
      >
        <button type="button" onClick={() => calls.push("link")}>
          Home
        </button>
        <span>The page that is shown now</span>
      </Breadcrumbs>
    </div>
  ));
  const items = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  await expect.poll(() => openerOf(host)).not.toBeNull();
  openerOf(host)?.click();
  await expect.poll(() => items().length).toBeGreaterThan(0);
  calls.length = 0;
  items()
    .find(({ textContent }) => textContent === "Home")
    ?.click();
  expect(calls).toEqual(["link", "path", "around"]);
  await expect.poll(() => items().length).toBe(0);
});

test("an item of an open menu follows a link that is replaced", async () => {
  const [isReady, setIsReady] = createSignal(false);
  const calls: string[] = [];
  const { items } = await collapsed(
    () => (
      <span>
        <Show
          when={isReady()}
          fallback={
            <button type="button" onClick={() => calls.push("Loading")}>
              Loading
            </button>
          }
        >
          <button type="button" onClick={() => calls.push("Data")}>
            Data
          </button>
        </Show>
      </span>
    ),
    30,
  );
  setIsReady(true);
  flush();
  await expect.poll(() => items().map(({ textContent }) => textContent)).toEqual(["Data"]);
  items()[0]?.click();
  expect(calls).toEqual(["Data"]);
});

test("the item with the focus keeps it while another link leaves or joins the open menu", async () => {
  const [folders, setFolders] = createSignal(["One", "Two", "Three"]);
  const { items } = await collapsed(
    () => <For each={folders()}>{(folder) => <a href={`#${folder}`}>{folder}</a>}</For>,
    30,
  );
  const two = items().find(({ textContent }) => textContent === "Two");
  two?.focus();
  setFolders(["One", "Two", "Three", "Four"]);
  flush();
  await expect.poll(() => items().length).toBe(4);
  expect(document.activeElement).toBe(two);
});

test("a collapsed path without the library's look shows the breadcrumbs that fit", async () => {
  const host = mounted(() => (
    <div style={{ width: "1000px" }}>
      <Breadcrumbs collapse unstyled>
        <a href="#a">A</a>
        <a href="#b">B</a>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => inThePath(host)).toEqual(["A", "B"]);
  await nextFrames();
  expect(inThePath(host)).toEqual(["A", "B"]);
  expect(openerOf(host)).toBeNull();
});

test("the item with the focus keeps it at every width while the name of its link changes", async () => {
  const [name, setName] = createSignal("Home");
  const [width, setWidth] = createSignal(90);
  const host = mounted(() => (
    <div style={{ width: `${width()}px` }}>
      <Breadcrumbs collapse menuProps={{ transitionProps: { duration: 0 } }}>
        <a href="#home">{name()}</a>
        <a href="#library">Library</a>
        <a href="#reports">Reports</a>
        <span>Year 2026</span>
      </Breadcrumbs>
    </div>
  ));
  const items = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const lost: number[] = [];
  for (let next = 90; next <= 210; next += 6) {
    setWidth(next);
    setName("Home");
    flush();
    await nextFrames();
    if (openerOf(host) === null) continue;
    openerOf(host)?.click();
    await expect.poll(() => items().length).toBeGreaterThan(0);
    const [first] = items();
    first?.focus();
    setName("Start");
    flush();
    await expect.poll(() => items().at(-1)?.textContent).toBe("Start");
    await nextFrames();
    if (document.activeElement !== first) lost.push(next);
    openerOf(host)?.click();
    await expect.poll(() => items().length).toBe(0);
  }
  expect(lost).toEqual([]);
});

test("a collapsed path inside a breadcrumb that is not drawn comes to rest", async () => {
  const host = mounted(() => (
    <div style={{ width: "60px" }}>
      <Breadcrumbs collapse>
        <Breadcrumbs collapse aria-label="Inner">
          <a href="#a">A</a>
          <a href="#b">B</a>
        </Breadcrumbs>
        <span>The page that is shown now</span>
      </Breadcrumbs>
    </div>
  ));
  await nextFrames();
  let writes = 0;
  const observer = new MutationObserver((records) => {
    writes += records.length;
    if (writes > 2000) host.remove();
  });
  observer.observe(host, { attributes: true, childList: true, subtree: true });
  host.querySelector('[href="#a"]')?.setAttribute("title", "changed");
  await nextFrames();
  const first = writes;
  await nextFrames();
  observer.disconnect();
  expect(writes).toBeLessThan(200);
  expect(writes).toBe(first);
});

test("the button of a collapsed path is a low pill in the colour of its links, with no ground until its menu is open", async () => {
  const host = mounted(() => (
    <div style={{ width: "120px" }}>
      <Breadcrumbs collapse c="rgb(1, 2, 3)">
        <a href="#a">A folder with a long name</a>
        <a href="#b">Library</a>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => openerOf(host)).not.toBeNull();
  const look = () => getComputedStyle(openerOf(host) as Element);
  const ground = look().backgroundColor;
  expect([look().color, look().boxShadow]).toEqual(["rgb(1, 2, 3)", "none"]);
  expect(ground).toBe("rgba(0, 0, 0, 0)");
  expect([look().width, look().height, look().borderTopWidth]).toEqual(["24px", "16px", "1px"]);
  openerOf(host)?.click();
  await expect.poll(() => look().backgroundColor).not.toBe(ground);
  openerOf(host)?.click();
  await expect.poll(() => look().backgroundColor).toBe(ground);
});

const coloursOf = (element: Element | null) => {
  const { color, backgroundColor } = getComputedStyle(element as Element);
  return [color, backgroundColor];
};

test.each([
  { given: { variant: "light" }, same: { variant: "light" } },
  { given: { variant: undefined }, same: { variant: "subtle", color: "currentColor" } },
  { given: { color: undefined }, same: { variant: "subtle", color: "currentColor" } },
  { given: { color: "red" }, same: { variant: "subtle", color: "red" } },
  { given: { variant: "filled", color: "red" }, same: { variant: "filled", color: "red" } },
] as const)(
  "the button of a collapsed path given $given has the colours of $same",
  async ({ given, same }) => {
    const host = mounted(() => (
      <div style={{ width: "120px" }}>
        <div style={{ color: "var(--osechi-color-text)" }}>
          <IconButton {...same}>x</IconButton>
        </div>
        <Breadcrumbs collapse overflowButtonProps={given}>
          <a href="#a">A folder with a long name</a>
          <a href="#b">Library</a>
        </Breadcrumbs>
      </div>
    ));
    await expect.poll(() => openerOf(host)).not.toBeNull();
    expect(coloursOf(openerOf(host))).toEqual(coloursOf(host.querySelector("button")));
  },
);

test("an open menu gives no ground to a button without the library's look", async () => {
  const host = mounted(() => (
    <div style={{ width: "120px" }}>
      <Breadcrumbs collapse overflowButtonProps={{ unstyled: true }}>
        <a href="#a">A folder with a long name</a>
        <a href="#b">Library</a>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => openerOf(host)).not.toBeNull();
  const atRest = coloursOf(openerOf(host));
  openerOf(host)?.click();
  await expect.poll(() => openerOf(host)?.getAttribute("aria-expanded")).toBe("true");
  expect(coloursOf(openerOf(host))).toEqual(atRest);
});

test.each([
  { scale: 1, size: undefined, drawn: ["24px", "16px"] },
  { scale: 1.5, size: undefined, drawn: ["36px", "24px"] },
  { scale: 1, size: 40, drawn: ["40px", "40px"] },
])(
  "the button of a collapsed path given the size $size in a theme of scale $scale is $drawn",
  async ({ scale, size, drawn }) => {
    const host = mounted(() => (
      <div style={{ "--osechi-scale": String(scale), width: "120px" }}>
        <Breadcrumbs collapse overflowButtonProps={{ size, "aria-label": undefined }}>
          <a href="#a">A folder with a long name</a>
          <a href="#b">Library</a>
        </Breadcrumbs>
      </div>
    ));
    await expect.poll(() => openerOf(host)).not.toBeNull();
    const { width, height } = getComputedStyle(openerOf(host) as Element);
    expect([width, height]).toEqual(drawn);
  },
);

test("a collapsed path is as high when only its button is left as when links fit", async () => {
  const [width, setWidth] = createSignal(160);
  const host = mounted(() => (
    <div style={{ width: `${width()}px` }}>
      <Breadcrumbs collapse>
        <a href="#a">A folder with a long name</a>
        <a href="#b">Library</a>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => inThePath(host)).toEqual(["Library"]);
  const height = host.getBoundingClientRect().height;
  setWidth(40);
  await expect.poll(() => inThePath(host)).toEqual([]);
  expect(host.getBoundingClientRect().height).toBe(height);
});

test("a collapsed path without the library's look keeps a button without it where the app gives an undefined one", async () => {
  const host = mounted(() => (
    <div style={{ width: "160px" }}>
      <Breadcrumbs collapse unstyled overflowButtonProps={{ unstyled: undefined }}>
        <a href="#a">A folder with a long name</a>
        <a href="#b">Library</a>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => openerOf(host)).not.toBeNull();
  expect(getComputedStyle(openerOf(host) as Element).borderRadius).not.toBe("24px");
  expect(openerOf(host)?.parentElement?.dataset.breadcrumbsStyled).toBeUndefined();
});

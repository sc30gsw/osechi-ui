import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Loading, onCleanup, Show } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Breadcrumbs, Link, Text } = await builtLibraries<LibraryExports>();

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

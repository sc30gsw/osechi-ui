import { createSignal, flush, For, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { pullOn } from "#/spec/drawer-actions.ts";
import { shown } from "#/tests/popover-pages.tsx";
import type { SwipeActionsOpened } from "../../animated/src/index.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { SwipeActions } = await builtLibraries<LibraryExports>();

await linkLibraryStylesheets();

type Message = { readonly id: string; readonly isRead: boolean };

const message = (id: string): Message => ({ id, isRead: false });
const open = (value: string): SwipeActionsOpened => ({ value, side: "end" });

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function Row(props: { id: string; onFullSwipe?: () => void }) {
  return (
    <SwipeActions.Row
      value={props.id}
      data-testid={`row ${props.id}`}
      onFullSwipe={props.onFullSwipe}
    >
      <SwipeActions.Content data-testid={`content ${props.id}`}>{props.id}</SwipeActions.Content>
      <SwipeActions.Actions side="end" data-testid={`actions ${props.id}`}>
        <SwipeActions.Action>Read</SwipeActions.Action>
      </SwipeActions.Actions>
    </SwipeActions.Row>
  );
}

type Page = Pick<ReturnType<typeof shown>, "get">;

const pullsAllTheWay = (page: Page, id: string) => {
  const finger = pullOn(page.get(`content ${id}`));
  finger.to(-350, 0);
  finger.letGo();
  flush();
};

const isBack = (page: Page, id: string) => () => {
  const row = page.get(`row ${id}`);
  return !row.hasAttribute("data-leaving") && row.offsetHeight >= 44;
};

function inbox(onFullSwipe: (id: string, readIt: () => void) => void) {
  const [messages, setMessages] = createSignal<readonly Message[]>(["a", "b"].map(message));
  const remake = (change: (each: Message) => Message) => {
    setMessages((all) => all.map(change));
    flush();
  };
  const page = shown(() => (
    <SwipeActions rowDescription="Arrows show the actions" w={400}>
      <For each={messages()}>
        {({ id }) => (
          <Row
            id={id}
            onFullSwipe={() =>
              onFullSwipe(id, () =>
                remake((each) => (each.id === id ? { ...each, isRead: true } : each)),
              )
            }
          />
        )}
      </For>
    </SwipeActions>
  ));
  return { page, remake, [Symbol.dispose]: () => page[Symbol.dispose]() };
}

test("a row that its own full pull changes comes back, also when the app makes its data again", async () => {
  const heard: string[] = [];
  using list = inbox((id, readIt) => {
    heard.push(id);
    readIt();
  });
  const before = list.page.get("row a");
  pullsAllTheWay(list.page, "a");
  await expect.poll(() => heard).toEqual(["a"]);
  expect(list.page.get("row a")).not.toBe(before);
  await expect.poll(isBack(list.page, "a")).toBe(true);
  expect(heard).toEqual(["a"]);
});

test("a full pull runs its action once when the app makes the rows again while the row leaves", async () => {
  const heard: string[] = [];
  using list = inbox((id) => void heard.push(id));
  pullsAllTheWay(list.page, "a");
  list.remake((each) => ({ ...each }));
  await expect.poll(() => heard).toEqual(["a"]);
  await expect.poll(isBack(list.page, "a")).toBe(true);
  expect(heard).toEqual(["a"]);
});

test("a full pull runs no action when its name goes to another row while it leaves, and that row comes back", async () => {
  const [ids, setIds] = createSignal<readonly string[]>(["a", "b"]);
  const heard: string[] = [];
  using page = shown(() => (
    <SwipeActions rowDescription="Arrows show the actions" w={400}>
      <For each={ids()} keyed={false}>
        {(id) => <Row id={id()} onFullSwipe={() => void heard.push(id())} />}
      </For>
    </SwipeActions>
  ));
  pullsAllTheWay(page, "a");
  setIds(["new", "a", "b"]);
  flush();
  await expect.poll(isBack(page, "a")).toBe(true);
  expect(heard).toEqual([]);
});

test("a press that removes a row runs the action of the row the app made again while it left", async () => {
  const [messages, setMessages] = createSignal<readonly Message[]>(["a", "b"].map(message));
  using page = shown(() => (
    <SwipeActions
      rowDescription="Arrows show the actions"
      w={400}
      defaultOpened={{ value: "a", side: "end" }}
    >
      <For each={messages()}>
        {(each) => (
          <SwipeActions.Row value={each.id} data-testid={`row ${each.id}`}>
            <SwipeActions.Content>{each.id}</SwipeActions.Content>
            <SwipeActions.Actions side="end">
              <SwipeActions.Action>Mute</SwipeActions.Action>
              <SwipeActions.Action
                data-testid={`remove ${each.id}`}
                onRowLeaveEnd={() =>
                  void setMessages((all) => all.filter((other) => other !== each))
                }
              >
                Delete
              </SwipeActions.Action>
            </SwipeActions.Actions>
          </SwipeActions.Row>
        )}
      </For>
    </SwipeActions>
  ));
  page.get("remove a").click();
  setMessages((all) => [message("new"), ...all.map((each) => ({ ...each }))]);
  flush();
  await expect.poll(() => messages().map(({ id }) => id)).toEqual(["new", "b"]);
});

test("a second press while a row leaves changes nothing", async () => {
  const heard: string[] = [];
  using page = shown(() => (
    <SwipeActions
      rowDescription="Arrows show the actions"
      w={400}
      defaultOpened={{ value: "a", side: "end" }}
    >
      <SwipeActions.Row value="a" data-testid="row a">
        <SwipeActions.Content>a</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action
            data-testid="archive"
            onRowLeaveEnd={() => void heard.push("archive")}
          >
            Archive
          </SwipeActions.Action>
          <SwipeActions.Action data-testid="delete" onRowLeaveEnd={() => void heard.push("delete")}>
            Delete
          </SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ));
  page.get("delete").click();
  page.get("archive").click();
  await expect.poll(isBack(page, "a")).toBe(true);
  expect(heard).toEqual(["delete"]);
});

test.each([
  { pressed: "archive", gone: "read", runs: ["archive"] },
  { pressed: "delete", gone: "archive", runs: ["delete"] },
  { pressed: "archive", gone: "archive", runs: [] },
])(
  "after a press on $pressed, with $gone gone while the row leaves, $runs runs",
  async ({ pressed, gone, runs }) => {
    const heard: string[] = [];
    const [names, setNames] = createSignal<readonly string[]>(["read", "archive", "delete"]);
    using page = shown(() => (
      <SwipeActions
        rowDescription="Arrows show the actions"
        w={400}
        defaultOpened={{ value: "a", side: "end" }}
      >
        <SwipeActions.Row value="a" data-testid="row a">
          <SwipeActions.Content>a</SwipeActions.Content>
          <SwipeActions.Actions side="end">
            <For each={names()}>
              {(name) => (
                <SwipeActions.Action data-testid={name} onRowLeaveEnd={() => void heard.push(name)}>
                  {name}
                </SwipeActions.Action>
              )}
            </For>
          </SwipeActions.Actions>
        </SwipeActions.Row>
      </SwipeActions>
    ));
    page.get(pressed).click();
    setNames((all) => all.filter((name) => name !== gone));
    flush();
    await expect.poll(isBack(page, "a")).toBe(true);
    expect(heard).toEqual(runs);
  },
);

test("an action that takes the place of the pressed one does not run", async () => {
  const heard: string[] = [];
  const [name, setName] = createSignal("archive");
  using page = shown(() => (
    <SwipeActions
      rowDescription="Arrows show the actions"
      w={400}
      defaultOpened={{ value: "a", side: "end" }}
    >
      <SwipeActions.Row value="a" data-testid="row a">
        <SwipeActions.Content>a</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <For each={[name()]}>
            {(each) => (
              <SwipeActions.Action data-testid={each} onRowLeaveEnd={() => void heard.push(each)}>
                {each}
              </SwipeActions.Action>
            )}
          </For>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ));
  page.get("archive").click();
  setName("delete");
  flush();
  await expect.poll(isBack(page, "a")).toBe(true);
  expect(heard).toEqual([]);
});

test("a name is free again when its row takes another one while it leaves", async () => {
  const [ids, setIds] = createSignal<readonly string[]>(["a"]);
  using page = shown(() => (
    <SwipeActions rowDescription="Arrows show the actions" w={400}>
      <For each={ids()} keyed={false}>
        {(id) => <Row id={id()} onFullSwipe={() => {}} />}
      </For>
    </SwipeActions>
  ));
  pullsAllTheWay(page, "a");
  setIds(["c"]);
  flush();
  await expect.poll(isBack(page, "c")).toBe(true);
  setIds(["c", "a"]);
  flush();
  await expect.poll(isBack(page, "a")).toBe(true);
});

test("a row that the app makes again keeps the focus", async () => {
  using list = inbox(() => {});
  list.page.get("row a").focus();
  list.remake((each) => ({ ...each }));
  await expect.poll(() => document.activeElement).toBe(list.page.get("row a"));
});

test("a row leaves with the value its Show held, and the rows that are left still open", async () => {
  const [last, setLast] = createSignal<Message | undefined>(message("b"));
  const [opened, setOpened] = createSignal<SwipeActionsOpened | null>(null);
  using page = shown(() => (
    <SwipeActions
      rowDescription="Arrows show the actions"
      w={400}
      opened={opened()}
      onChange={(next) => setOpened(next)}
    >
      <Show when={last()}>{(each) => <Row id={each().id} />}</Show>
      <Row id="a" />
    </SwipeActions>
  ));
  setLast(undefined);
  flush();
  await Promise.resolve();
  setOpened(open("a"));
  flush();
  expect(page.get("actions a").inert).toBe(false);
});

test("a list that leaves the page asks for nothing", async () => {
  const [isThere, setIsThere] = createSignal(true);
  const asked: unknown[] = [];
  using page = shown(() => (
    <Show when={isThere()}>
      <SwipeActions
        rowDescription="Arrows show the actions"
        opened={open("a")}
        onChange={(next) => asked.push(next)}
      >
        <Row id="a" />
      </SwipeActions>
    </Show>
  ));
  expect(page.get("actions a").inert).toBe(false);
  setIsThere(false);
  flush();
  await new Promise((resolve) => setTimeout(resolve));
  expect(asked).toEqual([]);
});

test("the ref of every part is called once, with the element of that part", () => {
  const called: string[] = [];
  const calledAs = (part: string) => (element: HTMLElement) => {
    called.push(`${part} ${element.tagName}`);
  };
  using _ = shown(() => (
    <SwipeActions rowDescription="Arrows show the actions" ref={calledAs("list")}>
      <SwipeActions.Row value="ann" ref={calledAs("row")}>
        <SwipeActions.Content ref={calledAs("content")}>Ann</SwipeActions.Content>
        <SwipeActions.Actions side="end" ref={calledAs("actions")}>
          <SwipeActions.Action ref={calledAs("action")}>Read</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ));
  flush();

  expect(called.toSorted()).toEqual([
    "action BUTTON",
    "actions DIV",
    "content DIV",
    "list UL",
    "row LI",
  ]);
});

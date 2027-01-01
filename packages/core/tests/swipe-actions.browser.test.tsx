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
        <SwipeActions.Action label="Read" />
      </SwipeActions.Actions>
    </SwipeActions.Row>
  );
}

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
  const pullsAllTheWay = (id: string) => {
    const finger = pullOn(page.get(`content ${id}`));
    finger.to(-350, 0);
    finger.letGo();
    flush();
  };
  const isBack = (id: string) => () => {
    const row = page.get(`row ${id}`);
    return !row.hasAttribute("data-leaving") && row.offsetHeight >= 44;
  };
  return { page, remake, pullsAllTheWay, isBack, [Symbol.dispose]: () => page[Symbol.dispose]() };
}

test("a row that its own full pull changes comes back, also when the app makes its data again", async () => {
  const heard: string[] = [];
  using list = inbox((id, readIt) => {
    heard.push(id);
    readIt();
  });
  const before = list.page.get("row a");
  list.pullsAllTheWay("a");
  await expect.poll(() => heard).toEqual(["a"]);
  expect(list.page.get("row a")).not.toBe(before);
  await expect.poll(list.isBack("a")).toBe(true);
  expect(heard).toEqual(["a"]);
});

test("a full pull runs its action once when the app makes the rows again while the row leaves", async () => {
  const heard: string[] = [];
  using list = inbox((id) => void heard.push(id));
  list.pullsAllTheWay("a");
  list.remake((each) => ({ ...each }));
  await expect.poll(() => heard).toEqual(["a"]);
  await expect.poll(list.isBack("a")).toBe(true);
  expect(heard).toEqual(["a"]);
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
      onOpenedChange={(next) => setOpened(next)}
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
        onOpenedChange={(next) => asked.push(next)}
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

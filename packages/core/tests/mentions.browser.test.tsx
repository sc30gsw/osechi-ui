import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createMemo, createSignal, Loading } from "solid-js";
import { afterEach, beforeAll, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Mentions } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const people = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" },
  { id: "saul", display: "Saul Goodman" },
];

let leave: (() => void) | undefined;

afterEach(() => {
  leave?.();
  leave = undefined;
});

function page(markup: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(markup, host);
  leave = () => {
    dispose();
    host.remove();
  };
  const field = () => {
    const found = host.querySelector<HTMLTextAreaElement>("textarea, input:not([type=hidden])");
    if (found === null) throw new Error("no field");
    return found;
  };
  return {
    host,
    field,
    shown: () => host.querySelector(".osechi-Mentions-highlighter")?.textContent,
    marks: () =>
      [...host.querySelectorAll(".osechi-Mentions-highlight")].map((mark) => mark.textContent),
  };
}

const options = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].map((each) => each.textContent);

test("typing a trigger suggests, and Enter puts the mention in the value", async () => {
  const onChange = vi.fn<(change: Library.MentionsChangePayload) => void>();
  const at = page(() => (
    <Mentions aria-label="Comment" onChange={onChange}>
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  at.field().focus();
  await userEvent.keyboard("Hey @wal");
  await vi.waitFor(() => expect(options()).toEqual(["Walter White"]));
  await vi.waitFor(() => expect(at.field().getAttribute("aria-activedescendant")).toBeTruthy());
  await userEvent.keyboard("{Enter}");
  await vi.waitFor(() => expect(at.field().value).toBe("Hey Walter White"));
  expect(at.marks()).toEqual(["Walter White"]);
  expect(options()).toEqual([]);
  expect(onChange.mock.lastCall?.[0]).toMatchObject({
    value: "Hey @[Walter White](walter)",
    plainTextValue: "Hey Walter White",
    idValue: "Hey walter",
    mentionId: "walter",
    previousValue: "Hey @wal",
    reason: { type: "mention-add" },
  });
  await userEvent.keyboard("!");
  await vi.waitFor(() => expect(at.field().value).toBe("Hey Walter White!"));
  await userEvent.keyboard("{Backspace}{Backspace}");
  await vi.waitFor(() => expect(at.field().value).toBe("Hey "));
  expect(at.field().selectionStart).toBe(4);
  expect(onChange.mock.lastCall?.[0].reason.type).toBe("mention-remove");
});

test("a change the app refuses is undone with the caret where it was", async () => {
  const at = page(() => (
    <Mentions aria-label="Comment" value="ab @[Jesse](jesse)">
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  at.field().focus();
  at.field().setSelectionRange(1, 1);
  await userEvent.keyboard("x");
  await vi.waitFor(() => expect(at.field().value).toBe("ab Jesse"));
  expect(at.field().selectionStart).toBe(1);
});

test("undo and redo go through the edits", async () => {
  const at = page(() => (
    <Mentions aria-label="Comment" defaultValue="Hi ">
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  at.field().focus();
  at.field().setSelectionRange(3, 3);
  await userEvent.keyboard("@je");
  await vi.waitFor(() => expect(options()).toEqual(["Jesse Pinkman"]));
  await userEvent.keyboard("{Enter}");
  await vi.waitFor(() => expect(at.field().value).toBe("Hi Jesse Pinkman"));
  await userEvent.keyboard("{Control>}z{/Control}");
  await vi.waitFor(() => expect(at.field().value).toBe("Hi @je"));
  await userEvent.keyboard("{Control>}y{/Control}");
  await vi.waitFor(() => expect(at.field().value).toBe("Hi Jesse Pinkman"));
});

test("the text layer lies under the text of the field", async () => {
  const at = page(() => (
    <Mentions aria-label="Comment" defaultValue={"Hey @[Walter White](walter)\nand more\n"}>
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  await atRest();
  const layer = at.host.querySelector<HTMLElement>(".osechi-Mentions-highlighter");
  expect(at.field().clientHeight).toBe(layer?.clientHeight);
  expect(at.field().scrollHeight).toBe(at.field().clientHeight);
});

test("a function gives the items later, and only the last answer counts", async () => {
  const answers = new Map<string, (items: { id: string }[]) => void>();
  const signals: AbortSignal[] = [];
  const at = page(() => (
    <Mentions aria-label="Comment">
      <Mentions.Mention
        trigger="#"
        data={(query, { signal }) => {
          signals.push(signal);
          return new Promise((resolve) => {
            answers.set(query, resolve);
          });
        }}
      />
    </Mentions>
  ));
  at.field().focus();
  await userEvent.keyboard("#a");
  await vi.waitFor(() => expect(document.body.textContent).toContain("Loading…"));
  await vi.waitFor(() => expect(answers.has("a")).toBe(true));
  await userEvent.keyboard("b");
  await vi.waitFor(() => expect(answers.has("ab")).toBe(true));
  answers.get("a")?.([{ id: "old" }]);
  answers.get("ab")?.([{ id: "new" }]);
  await vi.waitFor(() => expect(options()).toEqual(["new"]));
  expect(signals.at(-2)?.aborted).toBe(true);
});

test("a pale suggestion follows the caret, Escape hides it and Tab takes it", async () => {
  const at = page(() => (
    <Mentions singleLine suggestionsDisplay="inline" aria-label="Comment">
      <Mentions.Mention data={people} appendSpaceOnAdd withTrigger />
    </Mentions>
  ));
  const ghost = () => at.host.querySelector(".osechi-Mentions-inlineSuggestionText")?.textContent;
  at.field().focus();
  await userEvent.keyboard("@sa");
  await vi.waitFor(() => expect(ghost()).toBe("ul Goodman"));
  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => expect(ghost()).toBeUndefined());
  await userEvent.keyboard("u");
  await vi.waitFor(() => expect(ghost()).toBe("l Goodman"));
  await userEvent.keyboard("{Tab}");
  await vi.waitFor(() => expect(at.field().value).toBe("@Saul Goodman "));
  expect(document.activeElement).toBe(at.field());
});

test("cut and paste keep a mention a mention", async () => {
  const [value, setValue] = createSignal("@[Walter White](walter) and ");
  const at = page(() => (
    <Mentions aria-label="Comment" value={value()} onChange={(change) => setValue(change.value)}>
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  at.field().focus();
  at.field().setSelectionRange(2, 5);
  await userEvent.cut();
  await vi.waitFor(() => expect(value()).toBe(" and "));
  at.field().setSelectionRange(5, 5);
  await userEvent.paste();
  await vi.waitFor(() => expect(value()).toBe(" and @[Walter White](walter)"));
});

function typed(
  field: HTMLTextAreaElement | HTMLInputElement,
  start: number,
  end: number,
  text: string,
) {
  field.setRangeText(text, start, end, "end");
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

test("an app that changes what is typed keeps the caret after it", async () => {
  const [value, setValue] = createSignal("");
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      value={value()}
      onChange={(change) => setValue(change.value.toUpperCase())}
    />
  ));
  at.field().focus();
  await userEvent.keyboard("abc");
  await vi.waitFor(() => expect(at.field().value).toBe("ABC"));
  expect(at.field().selectionStart).toBe(3);
});

test("a disabled dropdown takes no key from the field", async () => {
  const onKeyDown = vi.fn<(event: KeyboardEvent) => void>();
  const at = page(() => (
    <Mentions aria-label="Comment" comboboxProps={{ disabled: true }}>
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  at.host.addEventListener("keydown", onKeyDown);
  at.field().focus();
  await userEvent.keyboard("@{ArrowDown}");
  expect(onKeyDown.mock.lastCall?.[0]).toMatchObject({ key: "ArrowDown", defaultPrevented: false });
  expect(at.field().hasAttribute("aria-controls")).toBe(false);
});

test("the list takes the height of the page where the dropdown is told to", async () => {
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      comboboxProps={{ floatingHeight: "viewport" }}
      maxDropdownHeight={60}
    >
      <Mentions.Mention
        data={Array.from({ length: 20 }, (_, index) => ({ id: `name ${index}` }))}
      />
    </Mentions>
  ));
  at.field().focus();
  await userEvent.keyboard("@");
  await vi.waitFor(() => expect(options()).toHaveLength(20));
  const list = document.querySelector('[role="listbox"]')?.closest(".osechi-ScrollArea-root");
  await vi.waitFor(() => expect(list?.clientHeight).toBeGreaterThan(60));
});

test("a mention stays coloured while the text before it is edited", async () => {
  const at = page(() => (
    <Mentions aria-label="Comment" defaultValue="abcdef @wal">
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  at.field().focus();
  at.field().setSelectionRange(11, 11);
  await userEvent.keyboard("t");
  await vi.waitFor(() => expect(options()).toEqual(["Walter White"]));
  await userEvent.keyboard("{Enter}");
  await vi.waitFor(() => expect(at.marks()).toEqual(["Walter White"]));
  typed(at.field(), 0, 3, "");
  await vi.waitFor(() => expect(at.field().value).toBe("def Walter White"));
  expect(at.marks()).toEqual(["Walter White"]);
});

test("a letter put in before the page tells of the caret leaves the mentions alone", async () => {
  const onChange = vi.fn<(change: Library.MentionsChangePayload) => void>();
  const at = page(() => (
    <Mentions aria-label="Comment" defaultValue="@[Jo](j) is" onChange={onChange}>
      <Mentions.Mention />
    </Mentions>
  ));
  typed(at.field(), 5, 5, "!");
  await settled();
  expect(onChange.mock.lastCall?.[0].value).toBe("@[Jo](j) is!");
});

test("a reset of the form leaves the text that the component holds", async () => {
  const at = page(() => (
    <form>
      <Mentions aria-label="Comment" defaultValue="Hi @[Jo](j)">
        <Mentions.Mention />
      </Mentions>
    </form>
  ));
  at.field().focus();
  at.field().setSelectionRange(5, 5);
  await userEvent.keyboard("!");
  await vi.waitFor(() => expect(at.field().value).toBe("Hi Jo!"));
  at.host.querySelector("form")?.reset();
  await settled();
  expect(at.field().value).toBe("Hi Jo!");
});

test("a field that becomes one line goes on as the field", async () => {
  const onSelectionChange = vi.fn<(selection: { start: number; end: number }) => void>();
  const onChange = vi.fn<(change: Library.MentionsChangePayload) => void>();
  const [isOneLine, setIsOneLine] = createSignal(false);
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      singleLine={isOneLine()}
      defaultValue={"one\ntwo"}
      onChange={onChange}
      onSelectionChange={onSelectionChange}
    />
  ));
  setIsOneLine(true);
  await vi.waitFor(() => expect(at.field().tagName).toBe("INPUT"));
  expect(at.field().value).toBe("one two");
  expect(at.shown()).toBe("one two");
  at.field().focus();
  at.field().setSelectionRange(2, 2);
  await vi.waitFor(() =>
    expect(onSelectionChange.mock.lastCall?.[0]).toEqual({ start: 2, end: 2 }),
  );
  await userEvent.keyboard("x");
  await vi.waitFor(() => expect(onChange.mock.lastCall?.[0].value).toBe("onxe two"));
  expect(at.field().selectionStart).toBe(3);
});

test("names that are still loading leave the typed text shown", async () => {
  let give: (items: typeof people) => void = () => {};
  const loading = new Promise<typeof people>((resolve) => {
    give = resolve;
  });
  const told = vi.spyOn(console, "warn");
  const at = page(() => {
    const data = createMemo(() => loading);
    return (
      <Loading fallback="waiting">
        <Mentions aria-label="Comment">
          <Mentions.Mention data={data()} />
        </Mentions>
      </Loading>
    );
  });
  at.field().focus();
  await userEvent.keyboard("@wal");
  await vi.waitFor(() => expect(at.shown()).toBe("@wal"));
  expect(document.body.textContent).toContain("Loading…");
  give(people);
  await vi.waitFor(() => expect(options()).toEqual(["Walter White"]));
  expect(told.mock.calls).toEqual([]);
});

test("a text that is being composed is left alone until it is done", async () => {
  const at = page(() => <Mentions aria-label="Comment" value="ab" />);
  const field = at.field();
  field.focus();
  field.setSelectionRange(2, 2);
  await atRest();
  field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  typed(field, 2, 2, "か");
  await settled();
  expect(field.value).toBe("abか");
  field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  await vi.waitFor(() => expect(field.value).toBe("ab"));
  expect(field.selectionStart).toBe(2);
});

test("a caret that moves as a composition ends stays there", async () => {
  const at = page(() => <Mentions aria-label="Comment" defaultValue="ab" />);
  const field = at.field();
  field.focus();
  field.setSelectionRange(2, 2);
  field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  typed(field, 2, 2, "か");
  await settled();
  field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  field.setSelectionRange(1, 1);
  await settled();
  await settled();
  expect(field.selectionStart).toBe(1);
});

const composing = (field: HTMLElement, type: "compositionstart" | "compositionend") =>
  field.dispatchEvent(new CompositionEvent(type, { bubbles: true }));

async function caretAt(field: HTMLTextAreaElement | HTMLInputElement, place: number) {
  field.focus();
  field.setSelectionRange(place, place);
  await atRest();
}

test("names that load again while the user types leave the page alive", async () => {
  const gives: ((items: typeof people) => void)[] = [];
  const [room, setRoom] = createSignal(1);
  const at = page(() => {
    const data = createMemo(() => {
      room();
      return new Promise<typeof people>((resolve) => {
        gives.push(resolve);
      });
    });
    return (
      <Loading fallback="waiting">
        <Mentions aria-label="Comment">
          <Mentions.Mention data={data()} />
        </Mentions>
      </Loading>
    );
  });
  gives.at(-1)?.(people);
  await atRest();
  setRoom(2);
  await atRest();
  at.field().focus();
  await userEvent.keyboard("@wa");
  await vi.waitFor(() => expect(at.shown()).toBe("@wa"));
  gives.at(-1)?.([{ id: "wanda", display: "Wanda" }]);
  await vi.waitFor(() => expect(options()).toEqual(["Wanda"]));
});

test("an app that cuts the text keeps the caret after what is typed", async () => {
  const [value, setValue] = createSignal("abcdefghij");
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      value={value()}
      onChange={(change) => setValue(change.value.slice(0, 10))}
    />
  ));
  await caretAt(at.field(), 2);
  await userEvent.keyboard("XY");
  await vi.waitFor(() => expect(at.field().value).toBe("abXYcdefgh"));
  expect(at.field().selectionStart).toBe(4);
});

test("undo ends at the first text of an app that changes what is typed", async () => {
  const [value, setValue] = createSignal("hello");
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      value={value()}
      onChange={(change) => setValue(change.value.toUpperCase())}
    />
  ));
  await caretAt(at.field(), 5);
  await userEvent.keyboard("x");
  await vi.waitFor(() => expect(at.field().value).toBe("HELLOX"));
  await userEvent.keyboard("{Control>}z{/Control}");
  await vi.waitFor(() => expect(at.field().value).toBe("HELLO"));
  await userEvent.keyboard("{Control>}z{/Control}");
  await atRest();
  expect(at.field().value).toBe("HELLO");
  await userEvent.keyboard("{Control>}y{/Control}");
  await vi.waitFor(() => expect(at.field().value).toBe("HELLOX"));
});

test("a refused composition of several letters puts the caret back where it began", async () => {
  const at = page(() => <Mentions aria-label="Comment" value="abcdef" />);
  const field = at.field();
  await caretAt(field, 1);
  composing(field, "compositionstart");
  typed(field, 1, 1, "k");
  await atRest();
  typed(field, 1, 2, "kn");
  await atRest();
  composing(field, "compositionend");
  await vi.waitFor(() => expect(field.value).toBe("abcdef"));
  expect(field.selectionStart).toBe(1);
});

test("an app that changes the text waits for the end of a composition", async () => {
  const [value, setValue] = createSignal("xy");
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      value={value()}
      onChange={(change) => setValue(change.value.toUpperCase())}
    />
  ));
  const field = at.field();
  await caretAt(field, 1);
  composing(field, "compositionstart");
  typed(field, 1, 1, "a");
  await atRest();
  expect(field.value).toBe("xay");
  composing(field, "compositionend");
  await vi.waitFor(() => expect(field.value).toBe("XAY"));
  expect(field.selectionStart).toBe(2);
});

test("a name chosen while its letters are composed puts the caret after it", async () => {
  const at = page(() => (
    <Mentions aria-label="Comment" defaultValue="Hi , how">
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  const field = at.field();
  await caretAt(field, 3);
  composing(field, "compositionstart");
  typed(field, 3, 3, "@wal");
  await vi.waitFor(() => expect(options()).toEqual(["Walter White"]));
  document.querySelector<HTMLElement>('[role="option"]')?.click();
  await vi.waitFor(() => expect(field.value).toBe("Hi Walter White, how"));
  composing(field, "compositionend");
  await atRest();
  expect(field.selectionStart).toBe(15);
});

test("a name chosen just as its letters are composed stays a mention", async () => {
  const [told, tell] = createSignal("");
  const at = page(() => (
    <Mentions aria-label="Comment" onChange={(change) => tell(change.value)}>
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  const field = at.field();
  await caretAt(field, 0);
  composing(field, "compositionstart");
  typed(field, 0, 0, "@wal");
  await vi.waitFor(() => expect(options()).toEqual(["Walter White"]));
  composing(field, "compositionend");
  document.querySelector<HTMLElement>('[role="option"]')?.click();
  await vi.waitFor(() => expect(field.value).toBe("Walter White"));
  await settled();
  typed(field, 12, 12, "x");
  await atRest();
  typed(field, 0, 0, "y");
  await atRest();
  expect(told()).toBe("y@[Walter White](walter)x");
});

test("a composition that is refused from its second letter keeps the caret after the first", async () => {
  const [value, setValue] = createSignal("ab");
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      value={value()}
      onChange={(change) => {
        if (change.plainTextValue.length <= 3) setValue(change.value);
      }}
    />
  ));
  const field = at.field();
  await caretAt(field, 2);
  composing(field, "compositionstart");
  typed(field, 2, 2, "k");
  await atRest();
  typed(field, 2, 3, "kn");
  await atRest();
  composing(field, "compositionend");
  await vi.waitFor(() => expect(field.value).toBe("abk"));
  expect(field.selectionStart).toBe(3);
});

test("an app that cuts the text keeps the mentions after letters that are composed", async () => {
  const [value, setValue] = createSignal("xy @[Walter](w) see you!");
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      value={value()}
      onChange={(change) => setValue(change.value.slice(0, 24))}
    >
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  const field = at.field();
  await caretAt(field, 1);
  composing(field, "compositionstart");
  typed(field, 1, 1, "k");
  await atRest();
  typed(field, 1, 2, "kn");
  await atRest();
  composing(field, "compositionend");
  await vi.waitFor(() => expect(field.value).toBe("xkny Walter see yo"));
  expect(value()).toBe("xkny @[Walter](w) see yo");
});

test("a composition that starts as another ends is left alone", async () => {
  const at = page(() => <Mentions aria-label="Comment" value="ab" />);
  const field = at.field();
  await caretAt(field, 2);
  composing(field, "compositionstart");
  typed(field, 2, 2, "한");
  await atRest();
  composing(field, "compositionend");
  composing(field, "compositionstart");
  typed(field, 3, 3, "글");
  await settled();
  await settled();
  expect(field.value).toBe("ab한글");
  composing(field, "compositionend");
  await vi.waitFor(() => expect(field.value).toBe("ab"));
  expect(field.selectionStart).toBe(2);
});

test("a refused composition told of once more after its end puts the caret back", async () => {
  const at = page(() => <Mentions aria-label="Comment" value="abcdef" />);
  const field = at.field();
  await caretAt(field, 1);
  composing(field, "compositionstart");
  typed(field, 1, 1, "kn");
  await atRest();
  composing(field, "compositionend");
  typed(field, 3, 3, "");
  await vi.waitFor(() => expect(field.value).toBe("abcdef"));
  expect(field.selectionStart).toBe(1);
});

test("an app that changes and cuts the text keeps the caret after what is typed", async () => {
  const [value, setValue] = createSignal("ABCDEFGHIJ");
  const at = page(() => (
    <Mentions
      aria-label="Comment"
      value={value()}
      onChange={(change) => setValue(change.value.toUpperCase().slice(0, 10))}
    />
  ));
  await caretAt(at.field(), 2);
  await userEvent.keyboard("xy");
  await vi.waitFor(() => expect(at.field().value).toBe("ABXYCDEFGH"));
  expect(at.field().selectionStart).toBe(4);
});

test("redo puts the caret after what it brings back", async () => {
  const at = page(() => <Mentions aria-label="Comment" defaultValue="hello" />);
  const field = at.field();
  await caretAt(field, 5);
  await userEvent.keyboard("a");
  await caretAt(field, 0);
  const clock = vi.spyOn(performance, "now").mockReturnValue(performance.now() + 1000);
  await userEvent.keyboard("b");
  clock.mockRestore();
  await vi.waitFor(() => expect(field.value).toBe("bhelloa"));
  await userEvent.keyboard("{Control>}zz{/Control}");
  await vi.waitFor(() => expect(field.value).toBe("hello"));
  await userEvent.keyboard("{Control>}y{/Control}");
  await vi.waitFor(() => expect(field.value).toBe("helloa"));
  expect(field.selectionStart).toBe(6);
});

test("the message for no match is made only once a query finds nothing", async () => {
  const made = vi.fn<() => string>(() => "Nobody of that name");
  const Message = () => <b>{made()}</b>;
  const at = page(() => (
    <Mentions aria-label="Comment" nothingFoundMessage={<Message />}>
      <Mentions.Mention data={people} />
    </Mentions>
  ));
  at.field().focus();
  await atRest();
  expect(made).not.toHaveBeenCalled();
  await userEvent.keyboard("@nobody");
  await expect.poll(() => made.mock.calls.length).toBe(1);
});

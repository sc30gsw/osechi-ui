import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createSignal } from "solid-js";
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

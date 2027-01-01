import { createMemo, createSignal, Loading } from "solid-js";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { found, optionFieldPage, write } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { createTagsInput, TagsInput } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const fruit = ["Apple", "Banana", "Cherry"];

const pills = () =>
  [...document.querySelectorAll<HTMLElement>(".osechi-TagsInput-pill")].map((pill) =>
    (pill.textContent ?? "").trim(),
  );

function paste(field: HTMLInputElement, text: string) {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", text);
  const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: clipboardData });
  field.dispatchEvent(event);
  return event;
}

test("Enter and a split text end a tag, and a form is sent only by an Enter in an empty field", async () => {
  const onChange = vi.fn();
  const onOptionSubmit = vi.fn();
  const onSubmit = vi.fn((event: Event) => event.preventDefault());
  const page = optionFieldPage(() => (
    <form onSubmit={onSubmit}>
      <TagsInput name="tags" onChange={onChange} onOptionSubmit={onOptionSubmit} />
    </form>
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard(" red {Enter}blue,");
  await atRest();
  expect([pills(), page.field().value, page.hidden().value]).toEqual([
    ["red", "blue"],
    "",
    "red,blue",
  ]);
  expect(onChange.mock.calls).toEqual([[["red"]], [["red", "blue"]]]);
  expect([onOptionSubmit.mock.calls, onSubmit.mock.calls.length]).toEqual([[["red"]], 0]);
  await userEvent.keyboard("{Enter}");
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

test("a paste adds each tag it holds, with the text around the caret, and an app can prevent it", async () => {
  const [splitChars, setSplitChars] = createSignal<readonly string[] | undefined>();
  const [prevents, setPrevents] = createSignal(false);
  const page = optionFieldPage(() => (
    <TagsInput
      splitChars={splitChars()}
      onPaste={(event) => {
        if (prevents()) event.preventDefault();
      }}
    />
  ));
  await userEvent.type(page.field(), "ad");
  expect(paste(page.field(), "").defaultPrevented).toBe(false);
  page.field().setSelectionRange(1, 1);
  expect(paste(page.field(), "b, c ,,").defaultPrevented).toBe(true);
  await atRest();
  expect([pills(), page.field().value]).toEqual([["ab", "c", "d"], ""]);
  setSplitChars(["\n", ";"]);
  await atRest();
  paste(page.field(), "e\nf;g,h");
  await atRest();
  expect(pills()).toEqual(["ab", "c", "d", "e", "f", "g,h"]);
  setPrevents(true);
  await atRest();
  paste(page.field(), "i");
  await atRest();
  expect(pills()).toHaveLength(6);
});

test("a tag and its comma typed in one edit leave the field empty at once", () => {
  const page = optionFieldPage(() => <TagsInput />);
  page.field().focus();
  page.field().value = "red,";
  page.field().dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  expect(page.field().value).toBe("");
});

test("a tag that is there already is not added, unless the app allows or tells otherwise", async () => {
  const onDuplicate = vi.fn();
  const [allows, setAllows] = createSignal(false);
  const [exact, setExact] = createSignal(false);
  const page = optionFieldPage(() => (
    <TagsInput
      defaultValue={["Red"]}
      onDuplicate={onDuplicate}
      allowDuplicates={allows()}
      isDuplicate={exact() ? (tag, tags) => tags.includes(tag) : undefined}
    />
  ));
  await userEvent.type(page.field(), "red{Enter}");
  await atRest();
  expect([pills(), page.field().value, onDuplicate.mock.calls]).toEqual([["Red"], "", [["red"]]]);
  setExact(true);
  await atRest();
  await userEvent.type(page.field(), "red{Enter}");
  setAllows(true);
  await atRest();
  await userEvent.type(page.field(), "red{Enter}");
  await atRest();
  expect([pills(), onDuplicate.mock.calls.length]).toEqual([["Red", "red", "red"], 2]);
});

test("over maxTags a tag stays in the field, the options are disabled, and the app hears of it", async () => {
  const onMaxTags = vi.fn();
  const page = optionFieldPage(() => (
    <TagsInput data={fruit} defaultValue={["Red"]} maxTags={1} onMaxTags={onMaxTags} />
  ));
  await userEvent.type(page.field(), "blue{Enter}");
  expect([pills(), page.field().value]).toEqual([["Red"], "blue"]);
  await userEvent.clear(page.field());
  await atRest();
  expect(page.option("Banana").getAttribute("aria-disabled")).toBe("true");
  await userEvent.click(page.option("Banana"), { force: true });
  await userEvent.click(page.option("Banana"), { button: "right", force: true });
  expect([pills(), onMaxTags.mock.calls]).toEqual([["Red"], [["blue"], ["Banana"]]]);
});

test("an option adds its value, and the options that are tags already are left out", async () => {
  const onOptionSubmit = vi.fn();
  const page = optionFieldPage(() => (
    <TagsInput
      data={[...fruit, { value: "kiwi", label: "Kiwi fruit" }]}
      defaultValue={["apple"]}
      onOptionSubmit={onOptionSubmit}
    />
  ));
  await userEvent.click(page.field());
  await atRest();
  expect(page.labels()).toEqual(["Banana", "Cherry", "Kiwi fruit"]);
  await userEvent.type(page.field(), "ki");
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await atRest();
  expect([pills(), page.field().value, page.labels(), page.isOpen()]).toEqual([
    ["apple", "kiwi"],
    "",
    ["Banana", "Cherry"],
    true,
  ]);
  expect(onOptionSubmit.mock.calls).toEqual([["kiwi"]]);
});

test("Backspace in an empty field takes out the last tag, and erases a letter first", async () => {
  const onRemove = vi.fn();
  const page = optionFieldPage(() => <TagsInput defaultValue={fruit} onRemove={onRemove} />);
  await userEvent.click(page.field());
  await userEvent.keyboard("x{Backspace}");
  expect(pills()).toEqual(fruit);
  await userEvent.keyboard("{Backspace}");
  expect([pills(), onRemove.mock.calls]).toEqual([["Apple", "Banana"], [["Cherry"]]]);
  await userEvent.click(
    found(document.querySelector<HTMLElement>('button[aria-label="Remove Apple"]')),
  );
  expect([pills(), onRemove.mock.calls]).toEqual([["Banana"], [["Cherry"], ["Apple"]]]);
});

test("leaving the field adds the text as a tag, unless acceptValueOnBlur is off", async () => {
  const [accepts, setAccepts] = createSignal(true);
  const page = optionFieldPage(() => <TagsInput acceptValueOnBlur={accepts()} />);
  await userEvent.type(page.field(), "red");
  page.field().blur();
  await atRest();
  expect([pills(), page.field().value]).toEqual([["red"], ""]);
  setAccepts(false);
  await userEvent.type(page.field(), "blue");
  page.field().blur();
  await atRest();
  expect([pills(), page.field().value]).toEqual([["red"], "blue"]);
});

test("a composed text is split once it is done, and its Enter adds nothing", async () => {
  const page = optionFieldPage(() => <TagsInput splitChars={["、"]} />);
  const field = page.field();
  await userEvent.click(field);
  const compose = (type: string) =>
    field.dispatchEvent(new CompositionEvent(type, { bubbles: true }));
  compose("compositionstart");
  field.value = "赤、";
  field.dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: "insertCompositionText",
      isComposing: true,
    }),
  );
  field.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      isComposing: true,
      bubbles: true,
      cancelable: true,
    }),
  );
  await atRest();
  expect([pills(), field.value]).toEqual([[], "赤、"]);
  compose("compositionend");
  await atRest();
  expect([pills(), field.value]).toEqual([["赤"], ""]);
});

test("a refused tag is corrected beside another one, and Enter then splits them", async () => {
  const onInvalidTag = vi.fn();
  const store = createTagsInput({ isValidTag: (tag) => tag.includes("@"), onInvalidTag });
  const page = optionFieldPage(() => <TagsInput store={store} />);
  await userEvent.click(page.field());
  paste(page.field(), "ann, bob");
  await atRest();
  await userEvent.keyboard("@x");
  await atRest();
  expect([pills(), page.field().value]).toEqual([[], "ann,bob@x"]);
  expect(onInvalidTag).toHaveBeenCalledTimes(2);
  await userEvent.keyboard("{Enter}");
  await atRest();
  expect([pills(), page.field().value]).toEqual([["bob@x"], "ann"]);
});

test("a spelling suggestion corrects the text, and a text the browser fills in is a tag", async () => {
  const page = optionFieldPage(() => <TagsInput />);
  const replace = (text: string) => {
    page.field().value = text;
    page
      .field()
      .dispatchEvent(
        new InputEvent("input", { bubbles: true, inputType: "insertReplacementText" }),
      );
  };
  await userEvent.type(page.field(), "teh quick");
  replace("the quick");
  await atRest();
  expect([pills(), page.field().value]).toEqual([[], "the quick"]);
  await userEvent.clear(page.field());
  replace("red");
  await atRest();
  expect([pills(), page.field().value]).toEqual([["red"], ""]);
});

test("a tag of the app's own drawing stays while the field is read-only", async () => {
  const page = optionFieldPage(() => (
    <TagsInput
      readOnly
      defaultValue={["Red"]}
      renderPill={({ value, onRemove, disabled }) => (
        <button type="button" data-off={String(disabled)} onClick={onRemove}>
          {value}
        </button>
      )}
    />
  ));
  const own = page.host.querySelector<HTMLElement>("[data-off]");
  own?.click();
  await atRest();
  expect([own?.dataset["off"], page.hidden().value]).toEqual(["true", "Red"]);
});

test("a new tag is there before the suggestions for the next text have loaded", async () => {
  const [search, setSearch] = createSignal("");
  const loads: (() => void)[] = [];
  const page = optionFieldPage(() => {
    const data = createMemo(() => {
      const sought = search();
      return sought.length === 0 && loads.length === 0
        ? Promise.resolve(["Apple"])
        : new Promise<string[]>((done) => loads.push(() => done([sought])));
    });
    return (
      <Loading>
        <TagsInput
          data={data()}
          searchValue={search()}
          onSearchChange={(text) => setSearch(text)}
        />
      </Loading>
    );
  });
  await vi.waitFor(() => page.field());
  await userEvent.type(page.field(), "red{Enter}");
  await vi.waitFor(() => expect(pills()).toEqual(["red"]));
  expect(loads.length).toBeGreaterThan(0);
  for (const load of loads) load();
});

test("tags the app holds stay until the app takes the change", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => <TagsInput value={["Red"]} onChange={onChange} />);
  await userEvent.type(page.field(), "blue,");
  await atRest();
  expect([pills(), page.field().value, page.hidden().value, onChange.mock.calls]).toEqual([
    ["Red"],
    "",
    "Red",
    [[["Red", "blue"]]],
  ]);
});

test("a text written from outside is not a tag, and a read-only field takes none", async () => {
  const [readOnly, setReadOnly] = createSignal(false);
  const page = optionFieldPage(() => <TagsInput defaultValue={["Red"]} readOnly={readOnly()} />);
  await write(page.field(), "blue,green");
  await atRest();
  expect(pills()).toEqual(["Red"]);
  setReadOnly(true);
  await atRest();
  await userEvent.click(page.field());
  await userEvent.keyboard("{Backspace}");
  paste(page.field(), "blue");
  await atRest();
  expect([pills(), page.host.querySelectorAll("button").length]).toEqual([["Red"], 0]);
});

test("a store adds tags by its rules, and keeps one it refuses in the field", async () => {
  const onInvalidTag = vi.fn();
  const store = createTagsInput({
    defaultValue: ["a@b.c"],
    isValidTag: (tag) => tag.includes("@"),
    onInvalidTag,
    maxTags: 3,
  });
  const page = optionFieldPage(() => <TagsInput store={store} value={["Cherry"]} />);
  expect([store.addTag("d"), store.addTag(""), store.addTag("d@e.f")]).toEqual([
    false,
    false,
    true,
  ]);
  store.addSplittedTags("g, h@i.j, k, l@m.n");
  await atRest();
  expect([pills(), page.field().value, store.maxTagsReached()]).toEqual([
    ["a@b.c", "d@e.f", "h@i.j"],
    "g,k",
    true,
  ]);
  expect(onInvalidTag.mock.calls).toEqual([["d"], ["g"], ["k"]]);
  expect([store.isSplitChar(","), store.isSplitChar(";"), store.endsATag("a,")]).toEqual([
    true,
    false,
    true,
  ]);
  store.setValue([]);
  await atRest();
  expect(pills()).toEqual([]);
});

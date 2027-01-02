import { expect } from "vite-plus/test";
import {
  dropdownOf,
  type ExportsOfTheLibrary,
  isShown,
  key,
  listOf,
  marked,
  optionsOf,
  shows,
  soon,
} from "#/spec/combobox-reference.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { computed, exportedFunction, unbuilt } from "#/spec/fixtures.ts";
import type {
  AnyNode,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";

const reference = {
  props: [
    "children",
    "value",
    "defaultValue",
    "onChange",
    "onSelectionChange",
    "singleLine",
    "minRows",
    "maxRows",
    "anchorMode",
    "suggestionsPlacement",
    "suggestionsDisplay",
    "filter",
    "nothingFoundMessage",
    "loadingMessage",
    "errorMessage",
    "renderMention",
    "maxDropdownHeight",
    "scrollBehavior",
    "comboboxProps",
    "a11ySuggestionsListLabel",
    "mode",
    "readOnly",
    "name",
    "size",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
    "trigger",
    "data",
    "markup",
    "displayTransform",
    "withTrigger",
    "renderSuggestion",
    "renderEmpty",
    "renderError",
    "onAdd",
    "appendSpaceOnAdd",
    "debounceMs",
    "maxSuggestions",
    "allowSpaceInQuery",
    "ignoreAccents",
  ],
  parts: [
    "field",
    "highlighter",
    "highlight",
    "inlineSuggestion",
    "inlineSuggestionPrefix",
    "inlineSuggestionText",
    "dropdown",
    "options",
    "option",
    "nothingFound",
  ],
  variables: ["--input-height", "--mentions-highlight-color", "--mentions-highlight-bg"],
  exports: ["getMentions", "createMarkupSerializer", "DEFAULT_MENTION_MARKUP", "makeTriggerRegex"],
  stateFromTheSdk: true,
} as const satisfies Reference;

type Given<Handler> = Handler extends (given: infer First) => unknown ? First : never;

type MentionsProps = Parameters<ExportsOfTheLibrary["Mentions"]>[0];

type MentionProps = Parameters<ExportsOfTheLibrary["Mentions"]["Mention"]>[0];

type MentionsChangePayload = Given<NonNullable<MentionsProps["onChange"]>>;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const people = [
  { id: "walter", display: "Walter White" },
  { id: "jesse", display: "Jesse Pinkman" },
  { id: "jose", display: "José Molina" },
  { id: "saul" },
];

const stored = "Hey @[Walter White](walter)";

const source = (props: Props = {}): AnyNode<"Mentions.Mention"> =>
  unbuilt("Mentions.Mention", { data: people, ...props });

const mentions = (props: Props = {}, ...sources: readonly AnyNode[]) =>
  unbuilt(
    "Mentions",
    {
      "aria-label": "Comment",
      ...props,
      comboboxProps: { withinPortal: false, ...Object(props["comboboxProps"]) },
    },
    sources,
  );

const from = (sourceProps: Props, props: Props = {}) => mentions(props, source(sourceProps));

type At = Pick<Rendered, "at">;
type All = Pick<Rendered, "all">;

const controlOf = ({ at }: At) => at({ part: "field" }) as HTMLTextAreaElement;

async function type(rendered: At, text: string): Promise<void> {
  const control = controlOf(rendered);
  control.focus();
  for (const letter of text) {
    control.setRangeText(letter, control.selectionStart, control.selectionEnd, "end");
    control.dispatchEvent(
      new InputEvent("input", { bubbles: true, inputType: "insertText", data: letter }),
    );
  }
  await soon(() => expect(document.activeElement).toBe(control));
}

function select(rendered: At, start: number, end = start): void {
  const control = controlOf(rendered);
  control.focus();
  control.setSelectionRange(start, end);
  control.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

const suggested = (rendered: All) => optionsOf(rendered).map((option) => option.textContent);

const suggests = (rendered: All, ...texts: readonly string[]) =>
  soon(() => expect(suggested(rendered)).toEqual(texts));

async function choose(rendered: All, name: string): Promise<void> {
  await soon(() => expect(suggested(rendered)).toContain(name));
  optionsOf(rendered)
    .find(({ textContent }) => textContent === name)
    ?.click();
}

const marksOf = ({ all }: All) => all({ part: "highlight" }).map((mark) => mark.textContent);

const messageOf = ({ all }: All) => all({ of: "ComboboxEmpty", part: "root" })[0]?.textContent;

const says = (rendered: All, message: string) =>
  soon(() => expect(messageOf(rendered)).toBe(message));

const ghostOf = ({ all }: All) => all({ part: "inlineSuggestionText" })[0]?.textContent;

const told: unknown[] = [];

const tells =
  (what: string) =>
  (...given: readonly unknown[]) =>
    void told.push([what, ...given]);

const payloads: MentionsChangePayload[] = [];

const keeps = (payload: MentionsChangePayload) => void payloads.push(payload);

const valueEntries: readonly Entry[] = [
  holds({
    id: "Mentions.value.shown",
    says: "a stored mention shows its text, a hidden input sends the value under name, and a value the app changes is shown",
    about: "prop value",
    fixture: mentions({ value: stored, name: "comment" }, source()),
    assert: async (rendered) => {
      const { container, update } = rendered;
      const sent = () => container.querySelector<HTMLInputElement>("input[type=hidden]");
      expect(controlOf(rendered).value, "the text").toBe("Hey Walter White");
      expect(controlOf(rendered).name, "the field has no name").toBe("");
      expect([sent()?.name, sent()?.value], "sent").toEqual(["comment", stored]);
      expect(marksOf(rendered), "marked").toEqual(["Walter White"]);
      update({ value: "@[Jesse](jesse) and @[Walter](walter)" });
      await soon(() => expect(controlOf(rendered).value, "changed").toBe("Jesse and Walter"));
      expect(marksOf(rendered), "marked again").toEqual(["Jesse", "Walter"]);
    },
  }),
  holds({
    id: "Mentions.value.name",
    says: "without a name nothing is sent",
    about: "prop name",
    fixture: mentions({ value: stored }, source()),
    assert: ({ container }) => {
      expect(container.querySelector("input[type=hidden]")).toBeNull();
    },
  }),
  holds({
    id: "Mentions.value.default",
    says: "defaultValue is shown first, and what the user types goes on it",
    about: "prop defaultValue",
    fixture: mentions({ defaultValue: stored }, source()),
    assert: async (rendered) => {
      select(rendered, 16);
      await type(rendered, "!");
      await soon(() => expect(controlOf(rendered).value).toBe("Hey Walter White!"));
      expect(marksOf(rendered)).toEqual(["Walter White"]);
    },
  }),
  holds({
    id: "Mentions.value.change",
    says: "onChange tells the value, the text, the text with ids, the mentions and why, and a change the app does not take is undone",
    about: "prop onChange",
    fixture: mentions({ value: stored, onChange: keeps }, source()),
    assert: async (rendered) => {
      payloads.length = 0;
      select(rendered, 0);
      await type(rendered, "O");
      const mention = {
        id: "walter",
        display: "Walter White",
        index: 5,
        plainTextIndex: 5,
        trigger: "@",
      };
      expect(payloads).toMatchObject([
        {
          value: `O${stored}`,
          plainTextValue: "OHey Walter White",
          idValue: "OHey walter",
          mentions: [mention],
          previousValue: stored,
          reason: { type: "input" },
        },
      ]);
      await soon(() => expect(controlOf(rendered).value, "undone").toBe("Hey Walter White"));
    },
  }),
  holds({
    id: "Mentions.value.selection",
    says: "onSelectionChange tells the selection and the mentions it touches, and the same selection once",
    about: "prop onSelectionChange",
    fixture: mentions({ defaultValue: stored, onSelectionChange: tells("selection") }, source()),
    assert: (rendered) => {
      select(rendered, 1);
      told.length = 0;
      select(rendered, 2, 6);
      select(rendered, 2, 6);
      expect(told).toEqual([
        ["selection", { start: 2, end: 6 }, [expect.objectContaining({ id: "walter" })]],
      ]);
      select(rendered, 1);
      expect(told.at(-1)).toEqual(["selection", { start: 1, end: 1 }, []]);
    },
  }),
  holds({
    id: "Mentions.mode.static",
    says: "mode static shows the value and takes no change, and opens no suggestions",
    about: "prop mode",
    fixture: mentions({ mode: "static", defaultValue: "Hey @wal" }, source()),
    assert: async (rendered) => {
      expect(controlOf(rendered).readOnly, "static").toBe(true);
      select(rendered, 8);
      expect(isShown(rendered), "no suggestions").toBe(false);
      expect(controlOf(rendered).hasAttribute("aria-autocomplete"), "no list to a reader").toBe(
        false,
      );
      rendered.update({ mode: "interactive" });
      expect(controlOf(rendered).readOnly, "interactive").toBe(false);
      select(rendered, 8);
      await suggests(rendered, "Walter White");
    },
  }),
  holds({
    id: "Mentions.mode.read-only",
    says: "readOnly keeps the value and opens no suggestions",
    about: "prop readOnly",
    fixture: mentions({ readOnly: true, defaultValue: "Hey @wal" }, source()),
    assert: (rendered) => {
      expect(controlOf(rendered).readOnly).toBe(true);
      select(rendered, 8);
      expect(isShown(rendered)).toBe(false);
    },
  }),
  holds({
    id: "Mentions.lines.single",
    says: "singleLine shows an input of one line that is a combobox, and turns a line break into a space",
    about: "prop singleLine",
    fixture: mentions({ singleLine: true, defaultValue: "one\ntwo" }, source()),
    assert: (rendered) => {
      const control = controlOf(rendered);
      expect(control.localName, "the element").toBe("input");
      expect(control.value, "the text").toBe("one two");
      expect(
        ["role", "aria-expanded", "aria-haspopup"].map((name) => control.getAttribute(name)),
        "to a screen reader",
      ).toEqual(["combobox", "false", "listbox"]);
      rendered.update({ singleLine: false });
      expect(controlOf(rendered).localName, "without it").toBe("textarea");
    },
  }),
  holds({
    id: "Mentions.lines.min",
    says: "minRows sets the least height of the text",
    about: "prop minRows",
    fixture: mentions({ minRows: 3 }, source()),
    assert: (rendered) => {
      const line = Number.parseFloat(computed(controlOf(rendered), "line-height"));
      expect(controlOf(rendered).clientHeight / line, "3 rows").toBeCloseTo(3, 0);
      rendered.update({ minRows: undefined });
      expect(controlOf(rendered).clientHeight / line, "without it").toBeCloseTo(1, 0);
    },
  }),
  holds({
    id: "Mentions.lines.single-min",
    says: "with singleLine the field is one line high, whatever minRows is",
    about: "prop singleLine",
    fixture: mentions({ singleLine: true, minRows: 3 }, source()),
    assert: (rendered) => {
      const high = () => rendered.at({ part: "input" }).offsetHeight;
      const given = high();
      rendered.update({ minRows: undefined });
      expect(given, "as high as without minRows").toBe(high());
    },
  }),
  holds({
    id: "Mentions.lines.max",
    says: "the field grows with its text up to maxRows, and scrolls past it, its marks with it",
    about: "prop maxRows",
    fixture: mentions({ maxRows: 2, defaultValue: `a\nb\nc\n${stored}` }, source()),
    assert: async (rendered) => {
      const control = controlOf(rendered);
      const line = Number.parseFloat(computed(control, "line-height"));
      expect(control.clientHeight / line, "2 rows").toBeCloseTo(2, 0);
      control.scrollTop = control.scrollHeight;
      await soon(() =>
        expect(rendered.at({ part: "highlighter" }).scrollTop, "scrolled together").toBe(
          control.scrollTop,
        ),
      );
      expect(control.scrollTop).toBeGreaterThan(0);
      rendered.update({ maxRows: undefined });
      expect(control.clientHeight / line, "without it").toBeCloseTo(4, 0);
    },
  }),
  holds({
    id: "Mentions.value.render",
    says: "renderMention renders a mention in the text and is told where the selection is",
    about: "prop renderMention",
    fixture: mentions(
      {
        defaultValue: stored,
        renderMention: (mention: Given<NonNullable<MentionsProps["renderMention"]>>) => {
          const chip = document.createElement("b");
          chip.append(mention.trigger, mention.display, String(mention.selectionState));
          return chip;
        },
      },
      source(),
    ),
    assert: async (rendered) => {
      expect(marksOf(rendered)).toEqual(["@Walter Whitenull"]);
      expect(
        rendered.at({ part: "highlight" }).hasAttribute("data-mention-selection"),
        "not touched",
      ).toBe(false);
      select(rendered, 6);
      await soon(() =>
        expect(rendered.at({ part: "highlight" }).getAttribute("data-mention-selection")).toBe(
          "inside",
        ),
      );
    },
  }),
];

const suggestionEntries: readonly Entry[] = [
  holds({
    id: "Mentions.suggestions.typed",
    says: "typing the trigger of a source shows its items, typing on narrows them, and a press on one puts it in the value and closes the list",
    about: "prop children",
    fixture: mentions(
      { onChange: keeps },
      source(),
      source({ trigger: "#", data: [{ id: "bug" }] }),
    ),
    assert: async (rendered) => {
      await type(rendered, "@");
      await suggests(rendered, "Walter White", "Jesse Pinkman", "José Molina", "saul");
      await soon(() => expect(marked(rendered), "the first is marked").toEqual([0]));
      await type(rendered, "JE");
      await suggests(rendered, "Jesse Pinkman");
      await choose(rendered, "Jesse Pinkman");
      await soon(() => expect(controlOf(rendered).value).toBe("Jesse Pinkman"));
      expect(payloads.at(-1), "told").toMatchObject({
        value: "@[Jesse Pinkman](jesse)",
        mentionId: "jesse",
        reason: { type: "mention-add" },
      });
      await shows(rendered, false);
      await type(rendered, " #");
      await suggests(rendered, "bug");
    },
  }),
  holds({
    id: "Mentions.keys.list",
    says: "the arrows mark a suggestion, Enter and Tab take it, Escape closes the list, and the field names the marked one to a screen reader",
    about: "prop children",
    fixture: mentions({}, source()),
    assert: async (rendered) => {
      const control = controlOf(rendered);
      await type(rendered, "@");
      await soon(() => expect(marked(rendered)).toEqual([0]));
      expect(control.getAttribute("aria-controls"), "aria-controls").toBe(listOf(rendered).id);
      key(control, "ArrowDown");
      await soon(() => expect(marked(rendered), "down").toEqual([1]));
      expect(
        optionsOf(rendered).find(({ id }) => id === control.getAttribute("aria-activedescendant"))
          ?.textContent,
        "aria-activedescendant",
      ).toBe("Jesse Pinkman");
      key(control, "ArrowUp");
      await soon(() => expect(marked(rendered), "up").toEqual([0]));
      key(control, "Escape");
      await shows(rendered, false);
      expect(control.hasAttribute("aria-activedescendant"), "closed").toBe(false);
      await type(rendered, "s");
      await suggests(rendered, "Jesse Pinkman", "José Molina", "saul");
      await soon(() => expect(marked(rendered)).toEqual([0]));
      key(control, "Tab");
      await soon(() => expect(control.value).toBe("Jesse Pinkman"));
    },
  }),
  holds({
    id: "Mentions.suggestions.trigger",
    says: "trigger is a text of any length or a RegExp, and only counts at the start of a word",
    about: "prop trigger",
    fixture: mentions(
      {},
      source({ trigger: "::", data: [{ id: "long" }] }),
      source({ trigger: /[$%]/, data: [{ id: "money" }] }),
    ),
    assert: async (rendered) => {
      await type(rendered, "a::");
      expect(isShown(rendered), "in a word").toBe(false);
      await type(rendered, " ::");
      await suggests(rendered, "long");
      await type(rendered, " %");
      await suggests(rendered, "money");
    },
  }),
  holds({
    id: "Mentions.suggestions.data-function",
    says: "data is a function too, which is given what the user has typed and answers now or later",
    about: "prop data",
    fixture: from({
      data: (query: string) =>
        query.length < 2 ? [{ id: `now ${query}` }] : Promise.resolve({ items: [{ id: "later" }] }),
    }),
    assert: async (rendered) => {
      await type(rendered, "@a");
      await suggests(rendered, "now a");
      await type(rendered, "b");
      await suggests(rendered, "later");
    },
  }),
  holds({
    id: "Mentions.suggestions.loading",
    says: "loadingMessage is shown while a data function has not answered",
    about: "prop loadingMessage",
    fixture: from({ data: () => new Promise(() => {}) }),
    assert: async (rendered) => {
      await type(rendered, "@");
      await says(rendered, "Loading…");
      rendered.update({ loadingMessage: "Wait" });
      await says(rendered, "Wait");
    },
  }),
  holds({
    id: "Mentions.suggestions.failed",
    says: "errorMessage is shown once a data function has failed",
    about: "prop errorMessage",
    fixture: from({ data: () => Promise.reject(new Error("Offline")) }),
    assert: async (rendered) => {
      await type(rendered, "@");
      await says(rendered, "Failed to load suggestions");
      rendered.update({ errorMessage: "Broken" });
      await says(rendered, "Broken");
    },
  }),
  holds({
    id: "Mentions.suggestions.render-error",
    says: "renderError renders the failure of its source in place of errorMessage",
    about: "prop renderError",
    fixture: from({
      data: () => Promise.reject(new Error("Offline")),
      renderError: (query: string, error: Error) => `${query}: ${error.message}`,
    }),
    assert: async (rendered) => {
      await type(rendered, "@a");
      await says(rendered, "a: Offline");
    },
  }),
  holds({
    id: "Mentions.suggestions.nothing",
    says: "nothingFoundMessage is shown while no item matches, and without it the list closes",
    about: "prop nothingFoundMessage",
    fixture: from({}, { nothingFoundMessage: "Nobody" }),
    assert: async (rendered) => {
      await type(rendered, "@zz");
      await says(rendered, "Nobody");
      rendered.update({ nothingFoundMessage: undefined });
      await shows(rendered, false);
    },
  }),
  holds({
    id: "Mentions.suggestions.render-empty",
    says: "renderEmpty is given what the user typed and is shown in place of nothingFoundMessage",
    about: "prop renderEmpty",
    fixture: from(
      { renderEmpty: (query: string) => `No ${query}` },
      { nothingFoundMessage: "Nobody" },
    ),
    assert: async (rendered) => {
      await type(rendered, "@zz");
      await says(rendered, "No zz");
    },
  }),
  holds({
    id: "Mentions.suggestions.filter",
    says: "filter finds the items of a list, and false shows all of them",
    about: "prop filter",
    fixture: from(
      {},
      {
        filter: ({ query, items }: { query: string; items: readonly { id: string }[] }) =>
          items.filter(({ id }) => id.startsWith(query)),
      },
    ),
    assert: async (rendered) => {
      await type(rendered, "@j");
      await suggests(rendered, "Jesse Pinkman", "José Molina");
      rendered.update({ filter: false });
      await suggests(rendered, "Walter White", "Jesse Pinkman", "José Molina", "saul");
    },
  }),
  holds({
    id: "Mentions.suggestions.most",
    says: "maxSuggestions limits how many items are suggested",
    about: "prop maxSuggestions",
    fixture: from({ maxSuggestions: 2 }),
    assert: async (rendered) => {
      await type(rendered, "@");
      await suggests(rendered, "Walter White", "Jesse Pinkman");
    },
  }),
  holds({
    id: "Mentions.suggestions.accents",
    says: "ignoreAccents finds an item whatever the accents of its text",
    about: "prop ignoreAccents",
    fixture: mentions({}, source(), source({ trigger: "#", ignoreAccents: true })),
    assert: async (rendered) => {
      await type(rendered, "@jose");
      expect(isShown(rendered), "with accents").toBe(false);
      await type(rendered, " #jose");
      await suggests(rendered, "José Molina");
    },
  }),
  holds({
    id: "Mentions.suggestions.spaces",
    says: "allowSpaceInQuery goes on suggesting after a space",
    about: "prop allowSpaceInQuery",
    fixture: mentions({}, source(), source({ trigger: "#", allowSpaceInQuery: true })),
    assert: async (rendered) => {
      await type(rendered, "@walter w");
      expect(isShown(rendered), "without it").toBe(false);
      await type(rendered, " #walter w");
      await suggests(rendered, "Walter White");
    },
  }),
  holds({
    id: "Mentions.suggestions.debounce",
    says: "debounceMs calls a data function once for letters typed close together",
    about: "prop debounceMs",
    fixture: from({
      debounceMs: 40,
      data: (query: string) => {
        told.push(query);
        return [{ id: query }];
      },
    }),
    assert: async (rendered) => {
      told.length = 0;
      await type(rendered, "@abc");
      await suggests(rendered, "abc");
      expect(told).toEqual(["abc"]);
    },
  }),
  holds({
    id: "Mentions.suggestions.render",
    says: "renderSuggestion renders an item, and is given what was typed, its place and whether it is marked",
    about: "prop renderSuggestion",
    fixture: from({
      renderSuggestion: ({
        item,
        query,
        index,
        highlighted,
      }: Given<NonNullable<MentionProps["renderSuggestion"]>>) =>
        `${index} ${item.id} ${query} ${highlighted}`,
    }),
    assert: async (rendered) => {
      await type(rendered, "@s");
      await soon(() => expect(suggested(rendered)[0]).toMatch(/^0 jesse s /));
      expect(suggested(rendered)).toHaveLength(3);
    },
  }),
  holds({
    id: "Mentions.insert.markup",
    says: "markup is how a mention is stored, a template or a serializer",
    about: "prop markup",
    fixture: mentions(
      { onChange: keeps },
      source({ markup: "<__id__|__display__>" }),
      source({
        trigger: "#",
        markup: {
          id: "hash",
          insert: ({ id }: { id: string }) => `#${id}#`,
          findAll: (value: string) =>
            Array.from(value.matchAll(/#(\w+)#/g), (match) => ({
              markup: match[0],
              index: match.index,
              id: String(match[1]),
            })),
        },
      }),
    ),
    assert: async (rendered) => {
      await type(rendered, "@wal");
      await choose(rendered, "Walter White");
      await soon(() => expect(payloads.at(-1)?.value).toBe("<walter|Walter White>"));
      await type(rendered, " #wal");
      await choose(rendered, "Walter White");
      await soon(() => expect(payloads.at(-1)?.value).toBe("<walter|Walter White> #walter#"));
      expect(marksOf(rendered)).toEqual(["Walter White", "walter"]);
    },
  }),
  holds({
    id: "Mentions.insert.transform",
    says: "displayTransform makes the text a stored mention shows",
    about: "prop displayTransform",
    fixture: from(
      { displayTransform: (id: string, display: string) => `<${display}/${id}>` },
      { defaultValue: stored },
    ),
    assert: (rendered) => {
      expect(controlOf(rendered).value).toBe("Hey <Walter White/walter>");
    },
  }),
  holds({
    id: "Mentions.insert.with-trigger",
    says: "withTrigger shows the trigger before a mention",
    about: "prop withTrigger",
    fixture: from({ withTrigger: true }, { defaultValue: stored }),
    assert: (rendered) => {
      expect(controlOf(rendered).value).toBe("Hey @Walter White");
      expect(marksOf(rendered)).toEqual(["@Walter White"]);
    },
  }),
  holds({
    id: "Mentions.insert.space",
    says: "appendSpaceOnAdd puts a space after a mention, and uses one that is there",
    about: "prop appendSpaceOnAdd",
    fixture: from({ appendSpaceOnAdd: true }, { defaultValue: " there" }),
    assert: async (rendered) => {
      const now = () => [controlOf(rendered).value, controlOf(rendered).selectionStart];
      select(rendered, 0);
      await type(rendered, "@wal");
      await choose(rendered, "Walter White");
      await soon(() => expect(now(), "one is there").toEqual(["Walter White there", 13]));
      select(rendered, 18);
      await type(rendered, " @wal");
      await choose(rendered, "Walter White");
      await soon(() => expect(now(), "none").toEqual(["Walter White there Walter White ", 32]));
    },
  }),
  holds({
    id: "Mentions.insert.told",
    says: "onAdd is told the item and where the text it took the place of was",
    about: "prop onAdd",
    fixture: from({ onAdd: tells("add") }, { defaultValue: "Hey " }),
    assert: async (rendered) => {
      select(rendered, 4);
      await type(rendered, "@wal");
      told.length = 0;
      await choose(rendered, "Walter White");
      expect(told).toEqual([
        ["add", { id: "walter", display: "Walter White", startPos: 4, endPos: 8 }],
      ]);
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: "Mentions.dropdown.anchor",
    says: "the dropdown is at the trigger in the text with anchorMode caret, and along the field with left",
    about: "prop anchorMode",
    fixture: from({}, { defaultValue: "Some text before ", style: { width: "500px" } }),
    assert: async (rendered) => {
      const leftOf = (element: Element) => element.getBoundingClientRect().left;
      const box = rendered.at({ part: "input" });
      select(rendered, 17);
      await type(rendered, "@");
      await shows(rendered);
      await soon(() => expect(leftOf(dropdownOf(rendered)) - leftOf(box)).toBeGreaterThan(60));
      rendered.update({ anchorMode: "left" });
      await soon(() => {
        expect(Math.abs(leftOf(dropdownOf(rendered)) - leftOf(box))).toBeLessThan(2);
        expect(Math.abs(dropdownOf(rendered).offsetWidth - box.offsetWidth)).toBeLessThan(2);
      });
    },
  }),
  holds({
    id: "Mentions.dropdown.placement",
    says: "suggestionsPlacement puts the dropdown above or below the text",
    about: "prop suggestionsPlacement",
    fixture: from(
      {},
      {
        suggestionsPlacement: "above",
        style: { position: "fixed", top: "300px", left: "20px", width: "300px" },
      },
    ),
    assert: async (rendered) => {
      const isAbove = () =>
        dropdownOf(rendered).getBoundingClientRect().bottom <=
        controlOf(rendered).getBoundingClientRect().top + 8;
      await type(rendered, "@");
      await shows(rendered);
      await soon(() => expect(isAbove(), "above").toBe(true));
      rendered.update({ suggestionsPlacement: "below" });
      await soon(() => expect(isAbove(), "below").toBe(false));
    },
  }),
  holds({
    id: "Mentions.dropdown.inline",
    says: "suggestionsDisplay inline shows the rest of the first item after the caret and no list, and Tab takes it",
    about: "prop suggestionsDisplay",
    fixture: from({}, { suggestionsDisplay: "inline" }),
    assert: async (rendered) => {
      await type(rendered, "@wal");
      await soon(() => expect(ghostOf(rendered)).toBe("ter White"));
      expect(isShown(rendered), "no list").toBe(false);
      key(controlOf(rendered), "Tab");
      await soon(() => expect(controlOf(rendered).value).toBe("Walter White"));
      expect(ghostOf(rendered)).toBeUndefined();
    },
  }),
  holds({
    id: "Mentions.dropdown.height",
    says: "maxDropdownHeight limits the height of the list, 220 pixels unless given",
    about: "prop maxDropdownHeight",
    fixture: from({ data: Array.from({ length: 30 }, (_, at) => ({ id: `item ${at}` })) }),
    assert: async (rendered) => {
      const height = () =>
        listOf(rendered).closest<HTMLElement>("[data-scrollarea-viewport]")?.offsetHeight;
      await type(rendered, "@");
      await soon(() => expect(height(), "unless given").toBe(220));
      rendered.update({ maxDropdownHeight: 90 });
      await soon(() => expect(height(), "given").toBe(90));
    },
  }),
  holds({
    id: "Mentions.dropdown.scroll",
    says: "scrollBehavior is how a marked suggestion is scrolled into view",
    about: "prop scrollBehavior",
    fixture: from(
      { data: Array.from({ length: 30 }, (_, at) => ({ id: `item ${at}` })) },
      { scrollBehavior: "smooth" },
    ),
    assert: async (rendered) => {
      await type(rendered, "@");
      await soon(() => expect(marked(rendered)).toEqual([0]));
      const last = optionsOf(rendered).at(-1);
      if (last === undefined) throw new Error("There is no option.");
      last.scrollIntoView = (options) => void told.push(options);
      told.length = 0;
      key(controlOf(rendered), "ArrowUp");
      expect(told).toEqual([expect.objectContaining({ behavior: "smooth" })]);
    },
  }),
  holds({
    id: "Mentions.dropdown.combobox-props",
    says: "comboboxProps go to the combobox around the field",
    about: "prop comboboxProps",
    fixture: from({}, { comboboxProps: { onOptionSubmit: tells("submit"), width: 333 } }),
    assert: async (rendered) => {
      await type(rendered, "@wal");
      await shows(rendered);
      await soon(() => expect(dropdownOf(rendered).offsetWidth, "a prop").toBe(333));
      told.length = 0;
      await choose(rendered, "Walter White");
      expect(told[0], "a handler").toEqual(["submit", "walter", expect.anything()]);
      expect(controlOf(rendered).value, "beside its own").toBe("Walter White");
    },
  }),
  holds({
    id: "Mentions.dropdown.label",
    says: "a11ySuggestionsListLabel names the list to a screen reader",
    about: "prop a11ySuggestionsListLabel",
    fixture: from({}),
    assert: async (rendered) => {
      await type(rendered, "@");
      await shows(rendered);
      expect(listOf(rendered).getAttribute("aria-label")).toBe("Suggestions");
      rendered.update({ a11ySuggestionsListLabel: "People" });
      expect(listOf(rendered).getAttribute("aria-label")).toBe("People");
    },
  }),
];

const partEntries: readonly Entry[] = [
  holds({
    id: "Mentions.size.one-line",
    says: "at each size a field of one line is as high as a TextInput, and its letters as large",
    about: "prop size",
    fixture: unbuilt("Box", {}, [
      unbuilt("TextInput", { "aria-label": "Name" }),
      mentions({ singleLine: true }, source()),
    ]),
    assert: ({ all, update }) => {
      const [input] = all({ of: "TextInput", part: "input" });
      const [frame] = all({ of: "Mentions", part: "input" });
      const looks = () =>
        [frame, input].map((each) => [
          each?.getBoundingClientRect().height,
          each && computed(each, "font-size"),
        ]);
      for (const size of ["xs", "sm", "md", "lg", "xl"]) {
        update({ size }, 1);
        update({ size }, 2);
        const [ofMentions, ofTheInput] = looks();
        expect(ofMentions, size).toEqual(ofTheInput);
      }
    },
  }),
  holds({
    id: "Mentions.parts.text",
    says: "the marked text lies under the field, which shows only its caret, line for line",
    about: "part highlighter",
    fixture: from({}, { defaultValue: `${stored}\nand more\n`, style: { width: "260px" } }),
    assert: (rendered) => {
      const under = rendered.at({ part: "highlighter" });
      const control = controlOf(rendered);
      expect(under.getAttribute("aria-hidden"), "not read twice").toBe("true");
      expect([under.clientWidth, under.clientHeight], "the same box").toEqual([
        control.clientWidth,
        control.clientHeight,
      ]);
      expect(control.scrollHeight, "nothing to scroll").toBe(control.clientHeight);
      for (const property of ["font-size", "font-family", "line-height", "letter-spacing"]) {
        expect(computed(under, property), property).toBe(computed(control, property));
      }
    },
  }),
  holds({
    id: "Mentions.parts.highlight",
    says: "a mention carries its trigger, and the class and the style of its source",
    about: "part highlight",
    fixture: from(
      {
        class: "person",
        style: [{ "text-decoration-line": "underline" }, () => ({ color: "rgb(1, 2, 3)" })],
      },
      { defaultValue: stored },
    ),
    assert: ({ at }) => {
      const mark = at({ part: "highlight" });
      expect(mark.classList.contains("person"), "class").toBe(true);
      expect(computed(mark, "text-decoration-line"), "style").toBe("underline");
      expect(computed(mark, "color"), "style in a list").toBe("rgb(1, 2, 3)");
      expect(mark.dataset["trigger"], "data-trigger").toBe("@");
    },
  }),
  holds({
    id: "Mentions.parts.field",
    says: "attributes the component does not read go to the control",
    about: "part field",
    fixture: from({}, { placeholder: "Write", maxlength: 20, "data-given": "given" }),
    assert: (rendered) => {
      const control = controlOf(rendered);
      expect([control.placeholder, control.maxLength, control.dataset["given"]]).toEqual([
        "Write",
        20,
        "given",
      ]);
    },
  }),
  holds({
    id: "Mentions.parts.field-under-props",
    says: "an attribute given to the component goes before the one that attributes gives its field, which stays where the component is given none",
    about: "part field",
    fixture: from(
      {},
      {
        placeholder: "Of the component",
        "aria-label": "Of the component",
        "data-given": "component",
        "data-other": null,
        attributes: {
          field: {
            placeholder: "Of the field",
            "aria-label": "Of the field",
            "data-given": "field",
            "data-other": "field",
            title: "Of the field",
          },
        },
      },
    ),
    assert: (rendered) => {
      const control = controlOf(rendered);
      expect([control.placeholder, control.ariaLabel, control.dataset["given"]]).toEqual([
        "Of the component",
        "Of the component",
        "component",
      ]);
      expect([control.title, control.dataset["other"]]).toEqual(["Of the field", "field"]);
    },
  }),
  ...(["inlineSuggestion", "inlineSuggestionPrefix", "inlineSuggestionText"] as const).map((part) =>
    holds({
      id: `Mentions.parts.${part}`,
      says: `classes and styles reach ${part}`,
      about: `part ${part}`,
      fixture: from(
        {},
        {
          suggestionsDisplay: "inline",
          classes: { [part]: "given" },
          styles: { [part]: { "text-align": "end" } },
        },
      ),
      assert: async (rendered) => {
        await type(rendered, "@wal");
        await soon(() => expect(ghostOf(rendered)).toBe("ter White"));
        expect(rendered.at({ part }).classList.contains("given"), "class").toBe(true);
        expect(computed(rendered.at({ part }), "text-align"), "style").toBe("end");
      },
    }),
  ),
  ...(
    [
      ["dropdown", "ComboboxDropdown", "@"],
      ["options", "ComboboxOptions", "@"],
      ["option", "ComboboxOption", "@"],
      ["nothingFound", "ComboboxEmpty", "@zz"],
    ] as const
  ).map(([part, of, typed]) =>
    holds({
      id: `Mentions.parts.${part}`,
      says: `classes and styles reach ${part}`,
      about: `part ${part}`,
      fixture: from(
        {},
        {
          nothingFoundMessage: "Nobody",
          classes: { [part]: "given" },
          styles: { [part]: { "text-align": "end" } },
        },
      ),
      assert: async (rendered) => {
        await type(rendered, typed);
        await shows(rendered);
        const [element] = rendered.all({ of, part: "root" });
        if (element === undefined) throw new Error(`No ${of} is shown.`);
        expect(
          [`osechi-Mentions-${part}`, "given"].map((name) => element.classList.contains(name)),
          "class",
        ).toEqual([true, true]);
        expect(computed(element, "text-align"), "style").toBe("end");
      },
    }),
  ),
  ...(
    [
      ["--mentions-highlight-color", "color"],
      ["--mentions-highlight-bg", "background-color"],
    ] as const
  ).map(([variable, property]) =>
    holds({
      id: `Mentions.variables.${property}`,
      says: `${variable} sets the ${property} of the mentions`,
      about: `variable ${variable}`,
      fixture: from({}, { defaultValue: stored, style: { [variable]: "rgb(1, 2, 3)" } }),
      assert: ({ at }) => {
        expect(computed(at({ part: "highlight" }), property)).toBe("rgb(1, 2, 3)");
      },
    }),
  ),
];

const exportEntries: readonly Entry[] = [
  holds({
    id: "Mentions.exports.get-mentions",
    says: "getMentions reads the mentions of a value, in the formats it is given",
    about: "export getMentions",
    fixture: from({}),
    assert: ({ exports }) => {
      const getMentions = exportedFunction(exports, "getMentions");
      expect(getMentions(stored), "unless given").toEqual([
        { id: "walter", display: "Walter White", index: 4, plainTextIndex: 4, trigger: "@" },
      ]);
      expect(getMentions("#[Bug](1) @[W](2)", [{ trigger: "#" }]), "given").toEqual([
        { id: "1", display: "Bug", index: 0, plainTextIndex: 0, trigger: "#" },
      ]);
    },
  }),
  holds({
    id: "Mentions.exports.serializer",
    says: "createMarkupSerializer makes a format from a template, and reads back what it writes",
    about: "export createMarkupSerializer",
    fixture: from({}),
    assert: ({ exports }) => {
      const { createMarkupSerializer } = exports as unknown as ExportsOfTheLibrary;
      const format = createMarkupSerializer("{__id__}");
      const written = format.insert({ id: "a", display: "A" });
      expect(written).toBe("{a}");
      expect(format.findAll(`x ${written}`)).toEqual([
        { markup: "{a}", index: 2, id: "a", display: "a" },
      ]);
    },
  }),
  holds({
    id: "Mentions.exports.default-markup",
    says: "DEFAULT_MENTION_MARKUP is the format of a source with the trigger @",
    about: "export DEFAULT_MENTION_MARKUP",
    fixture: from({}),
    assert: ({ exports }) => {
      expect(exports["DEFAULT_MENTION_MARKUP"]).toBe("@[__display__](__id__)");
    },
  }),
  holds({
    id: "Mentions.exports.trigger-regex",
    says: "makeTriggerRegex gives the pattern that finds what is typed at the end of a text",
    about: "export makeTriggerRegex",
    fixture: from({}),
    assert: ({ exports }) => {
      const make = exportedFunction(exports, "makeTriggerRegex");
      const found = (text: string, ...given: unknown[]) => {
        const match = (make(...given) as RegExp).exec(text);
        return match === null ? null : [match[1], match[2]];
      };
      expect(found("hey @wal"), "unless given").toEqual(["@wal", "wal"]);
      expect(found("hey @wal w"), "a space ends it").toBeNull();
      expect(found("hey #wal w", "#", { allowSpaceInQuery: true })).toEqual(["#wal w", "wal w"]);
    },
  }),
];

export const mentionsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...suggestionEntries,
    ...dropdownEntries,
    ...partEntries,
    ...exportEntries,
    ...entriesOverInputBase("Mentions", (area) => `Mentions.${area}`, { size: "sm" }),
    ...fieldEntries("Mentions", (area) => `Mentions.${area}`, "textarea", reference.parts),
  ],
};

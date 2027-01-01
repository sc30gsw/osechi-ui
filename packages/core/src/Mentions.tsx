import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, createSignal, latest, Show, untrack } from "solid-js";
import { AroundAField } from "#/src/around-a-field.tsx";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import { Combobox, type ComboboxProps } from "#/src/combobox.tsx";
import {
  createMentionSuggestions,
  displayOf,
  type MentionsFilter,
} from "#/src/create-mention-suggestions.ts";
import { createCombobox } from "#/src/create-combobox.ts";
import {
  createMentionsValue,
  type MentionsChangePayload,
  type MentionsControl,
} from "#/src/create-mentions-value.ts";
import { InputBase } from "#/src/InputBase.tsx";
import {
  inputFamily,
  inputFieldKeys,
  inputWrapperKeys,
  type InputBaseOwnProps,
} from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { Mention, mentionSourcesIn } from "#/src/mention.ts";
import {
  type MentionOccurrence,
  makeTriggerRegex,
  mentionConfigOf,
  type MentionQuery,
  onceReplaced,
  queryAt,
  type Range,
} from "#/src/mention-text.ts";
import { type FieldFallback, MentionsField } from "#/src/mentions-field.tsx";
import { MentionsList } from "#/src/mentions-list.tsx";
import { matchable } from "#/src/mention-answers.ts";
import type { RenderMention } from "#/src/mentions-text-layer.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const oneLine = "[data-single-line]";
const interactive = "[data-interactive]";

const layer = {
  font: "inherit",
  letterSpacing: "inherit",
  lineHeight: {
    default: "inherit",
    [oneLine]:
      "max(1lh, calc(var(--input-height) - 2 * (var(--input-padding-y, 0px) + var(--input-border-width, 0px))))",
  },
  margin: 0,
  overflow: "hidden",
  overflowWrap: { default: "break-word", [oneLine]: "normal" },
  pointerEvents: "none",
  whiteSpace: { default: "pre-wrap", [oneLine]: "pre" },
} as const;

const styles = stylex.create({
  root: {},
  highlighter: {
    ...layer,
    maxHeight: { default: "calc(var(--mentions-max-rows) * 1lh)", [oneLine]: null },
    minHeight: { default: "calc(var(--mentions-min-rows, 1) * 1lh)", [oneLine]: "1lh" },
    position: { default: null, [interactive]: "relative" },
    zIndex: { default: null, [interactive]: 2 },
  },
  highlight: {
    backgroundColor: `var(--mentions-highlight-bg, color-mix(in oklab, ${primaryColors["6"]} 15%, transparent))`,
    borderRadius: tokens["--osechi-radius-sm"],
    boxDecorationBreak: "clone",
    color: `var(--mentions-highlight-color, ${primaryColors["9"]})`,
    cursor: "default",
    pointerEvents: { default: null, ":where([data-interactive] > *)": "auto" },
    WebkitBoxDecorationBreak: "clone",
  },
  field: {
    ...layer,
    appearance: "none",
    backgroundColor: "transparent",
    borderWidth: 0,
    caretColor: tokens["--osechi-color-text"],
    color: "transparent",
    cursor: { default: null, ":disabled": "not-allowed" },
    height: "100%",
    inset: 0,
    outlineStyle: "none",
    overflowY: { default: "auto", [oneLine]: "hidden" },
    padding: 0,
    pointerEvents: null,
    position: "absolute",
    resize: "none",
    scrollbarWidth: "none",
    WebkitTapHighlightColor: "transparent",
    WebkitTextFillColor: "transparent",
    width: "100%",
    zIndex: 1,
    "::placeholder": {
      color: "var(--input-placeholder-color)",
      opacity: 1,
      WebkitTextFillColor: "var(--input-placeholder-color)",
    },
  },
  inlineSuggestion: {
    ...layer,
    inset: 0,
    position: "absolute",
  },
  inlineSuggestionPrefix: {
    visibility: "hidden",
  },
  inlineSuggestionText: {
    color: "var(--input-placeholder-color)",
  },
  dropdown: {},
  options: {},
  option: {},
  nothingFound: {},
});

export type MentionsProps = ElementProps<
  "textarea",
  typeof styles,
  Omit<InputBaseOwnProps, "multiline" | "withAria"> & {
    /** The sources of suggestions, one `Mentions.Mention` for each trigger. */
    children?: JSX.Element;
    readonly?: never;
    rows?: never;
    /** The value, with each mention in the format of its source: `Hey @[Walter White](walter)`. A change the app does not take is undone. */
    value?: string;
    /** The value it starts with when no `value` is given. */
    defaultValue?: string;
    /** Called with each new value, the text it shows, its mentions and what made the change. */
    onChange?: (change: MentionsChangePayload) => void;
    /** Called when the caret or the selection moves, when an edit changes the value, and at the next key or click after the app changes it, with the mentions it touches. */
    onSelectionChange?: (selection: Range, mentions: MentionOccurrence[]) => void;
    /** Shows an `<input>` of one line in place of a `<textarea>`. */
    singleLine?: boolean;
    /** The least height of the field, in rows. With `singleLine` the field stays one line high. */
    minRows?: number;
    /** The greatest height of the field, in rows, past which it scrolls. */
    maxRows?: number;
    /** Where the dropdown goes: at the trigger in the text with `caret`, along the field with `left`. */
    anchorMode?: "caret" | "left";
    /** The side of the text the dropdown is on. `auto` is below, or above where there is no room. */
    suggestionsPlacement?: "auto" | "above" | "below";
    /** `inline` shows, in place of a dropdown, the rest of the first suggestion that starts with what the user typed, as pale text after a caret at the end of a line. Tab or Enter takes it, and so does the right arrow at the end of the text. */
    suggestionsDisplay?: "overlay" | "inline";
    /** Finds the items of a source whose `data` is a list. `false` shows all of them. Without it, those whose text has what the user typed, whatever its case. */
    filter?: false | MentionsFilter;
    /** Shown while no item matches. When neither it nor the `renderEmpty` of the source is given, there is no dropdown then. */
    nothingFoundMessage?: JSX.Element;
    /** Shown while a `data` function has not answered. */
    loadingMessage?: JSX.Element;
    /** Shown once a `data` function has failed. */
    errorMessage?: JSX.Element;
    /** Renders a mention in the text. What it renders has to take the room of the text of the mention. */
    renderMention?: RenderMention;
    /** The greatest height of the dropdown, a number of pixels or any CSS length. */
    maxDropdownHeight?: string | number;
    /** How a selected suggestion is scrolled into view, `instant` unless given. */
    scrollBehavior?: ScrollBehavior;
    /** The props of the `Combobox` around the field and its dropdown. */
    comboboxProps?: Omit<ComboboxProps, "children" | "store">;
    /** Names the list of suggestions to a screen reader. */
    a11ySuggestionsListLabel?: string;
    /** `static` shows the value and takes no change. */
    mode?: "interactive" | "static";
    /** The user can read the value and not change it. */
    readOnly?: boolean;
  },
  InputWrapperPart | InputFieldPart
>;

const ownDefaults = {
  a11ySuggestionsListLabel: "Suggestions",
  anchorMode: "caret",
  errorMessage: "Failed to load suggestions",
  loadingMessage: "Loading…",
  maxDropdownHeight: 220,
  mode: "interactive",
  readOnly: false,
  singleLine: false,
  size: "sm",
  suggestionsDisplay: "overlay",
  suggestionsPlacement: "below",
} as const;

const defaults = defaultsOf<MentionsProps>("Mentions", inputFamily)(ownDefaults);

const ownKeys = [
  "a11ySuggestionsListLabel",
  "anchorMode",
  "children",
  "comboboxProps",
  "defaultValue",
  "errorMessage",
  "filter",
  "form",
  "loadingMessage",
  "maxDropdownHeight",
  "maxRows",
  "minRows",
  "mode",
  "name",
  "nothingFoundMessage",
  "onChange",
  "onSelectionChange",
  "readOnly",
  "readonly",
  "renderMention",
  "rows",
  "scrollBehavior",
  "singleLine",
  "suggestionsDisplay",
  "suggestionsPlacement",
  "value",
] as const;

const onTheBox = [
  ...inputFieldKeys.filter((key) => key !== "multiline" && key !== "withAria"),
  ...inputWrapperKeys,
  "dir",
  "id",
] as const;

const appearsAtOnce = { duration: 150, exitDuration: 0 } as const;

const ownStyle = (style: unknown) =>
  typeof style === "object" && style !== null ? (style as JSX.CSSProperties) : {};

export function Mentions(rawProps: MentionsProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("Mentions", styles, props, {
    keep: ownKeys,
    wraps: Object.keys(InputBase.classes),
  });
  const fieldPart = (fallback: FieldFallback) =>
    createParts("Mentions", styles, props, {
      control: "field",
      keep: [...ownKeys, ...onTheBox],
      fallback,
    }).part("field");
  const given = children(() => props.children);
  const nothingFound = children(() => props.nothingFoundMessage);
  const sources = createMemo(() => mentionSourcesIn(given.toArray()));
  const configs = createMemo(() => sources().map((source) => mentionConfigOf(source)));
  const patterns = createMemo(() =>
    sources().map(({ trigger, allowSpaceInQuery }) =>
      makeTriggerRegex(trigger, { allowSpaceInQuery: allowSpaceInQuery === true }),
    ),
  );
  const canInteract = () =>
    props.mode === "interactive" && !props.readOnly && props.disabled !== true;

  let control: MentionsControl | undefined;
  const content = createMentionsValue(
    {
      value: () => props.value,
      defaultValue: () => props.defaultValue,
      singleLine: () => props.singleLine,
      configs,
      onChange: (payload) => props.onChange?.(payload),
      onSelectionChange: (selection, mentions) => props.onSelectionChange?.(selection, mentions),
    },
    () => control,
  );

  const [suggests, setSuggests] = createSignal(false, { ownedWrite: true });
  const query = createMemo((): MentionQuery | undefined => {
    const { start, end } = content.selected();
    if (!latest(suggests) || !canInteract() || start !== end) return undefined;
    return queryAt(content.text(), start, patterns());
  });
  const sourceOfQuery = () => {
    const now = query();
    return now && sources()[now.source];
  };
  const suggestions = createMentionSuggestions(
    sources,
    () => {
      const source = sourceOfQuery();
      return source && { source, query: query()?.text ?? "" };
    },
    () => props.filter,
  );
  const items = () => {
    const now = suggestions();
    return now?.state === "found" ? now.items : [];
  };

  const isOpen = () => {
    const now = suggestions();
    if (now === undefined || props.suggestionsDisplay !== "overlay") return false;
    if (props.comboboxProps?.disabled === true) return false;
    if (now.state !== "found" || now.items.length > 0) return true;
    return sourceOfQuery()?.renderEmpty !== undefined || rendersSomething(nothingFound());
  };
  const store = createCombobox({
    opened: isOpen,
    onDropdownClose: () => setSuggests(false),
    scrollBehavior: () => props.scrollBehavior,
  });

  const ghost = createMemo(() => {
    const now = query();
    if (now === undefined || props.suggestionsDisplay !== "inline") return undefined;
    const { plain } = content.text();
    if (/^[^\n]/.test(plain.slice(now.end))) return undefined;
    const ignoresAccents = sourceOfQuery()?.ignoreAccents === true;
    const wanted = matchable(now.text, ignoresAccents);
    const item = items().find((each) =>
      matchable(displayOf(each), ignoresAccents).startsWith(wanted),
    );
    const rest = item === undefined ? "" : displayOf(item).slice(now.text.length);
    return item !== undefined && rest.length > 0
      ? { id: item.id, before: plain.slice(0, now.end), rest }
      : undefined;
  });

  const insert = (id: unknown) => {
    const { now, source, config, item } = untrack(() => {
      const at = query();
      return {
        now: at,
        source: sourceOfQuery(),
        config: at && configs()[at.source],
        item: items().find((each) => each.id === id),
      };
    });
    if (now === undefined || source === undefined || config === undefined || item === undefined) {
      return;
    }
    const mention = { id: item.id, display: displayOf(item) };
    const text = content.textNow();
    const spaces = source.appendSpaceOnAdd === true;
    const hasSpace = text.plain.startsWith(" ", now.end);
    const { value, caret } = onceReplaced(
      text,
      now,
      config.serializer.insert(mention) + (spaces && !hasSpace ? " " : ""),
      untrack(configs),
    );
    content.change(
      { value, caret: spaces && hasSpace ? caret + 1 : caret },
      { type: "mention-add" },
      item.id,
    );
    setSuggests(false);
    source.onAdd?.({ ...mention, startPos: now.start, endPos: now.end });
  };

  const carried = <Look,>(
    lookOf: (name: "dropdown" | "options" | "option" | "nothingFound") => Look,
  ) => ({
    dropdown: lookOf("dropdown"),
    options: lookOf("options"),
    option: lookOf("option"),
    empty: lookOf("nothingFound"),
  });

  return (
    <Combobox
      size={props.size ?? undefined}
      classes={carried((name) => part(name).class)}
      styles={carried((name) => ownStyle(part(name).style))}
      attributes={props.attributes}
      unstyled={props.unstyled}
      position={props.suggestionsPlacement === "above" ? "top-start" : "bottom-start"}
      middlewares={{ flip: props.suggestionsPlacement === "auto", shift: true }}
      width={props.anchorMode === "caret" ? "max-content" : "target"}
      transitionProps={appearsAtOnce}
      {...props.comboboxProps}
      store={store}
      readOnly={props.readOnly}
      onOptionSubmit={(value, option) => {
        insert(value);
        props.comboboxProps?.onOptionSubmit?.(value, option);
      }}
    >
      <AroundAField>
        <MentionsField
          of={props}
          root={root}
          part={part}
          fieldPart={fieldPart}
          content={content}
          store={store}
          sources={sources()}
          configs={configs()}
          query={query()}
          ghost={ghost()}
          canInteract={canInteract()}
          setSuggests={setSuggests}
          onSubmitted={insert}
          controlRef={(element) => {
            control = element;
          }}
        />
      </AroundAField>
      <Show when={props.name !== undefined}>
        <ComboboxHiddenInput
          name={props.name}
          form={props.form}
          disabled={props.disabled}
          value={content.text().value}
        />
      </Show>
      <MentionsList
        store={store}
        source={sourceOfQuery()}
        query={query()?.text ?? ""}
        suggestions={suggestions()}
        nothingFoundMessage={nothingFound()}
        loadingMessage={props.loadingMessage}
        errorMessage={props.errorMessage}
        label={props.a11ySuggestionsListLabel}
        maxDropdownHeight={props.maxDropdownHeight}
        unstyled={props.unstyled}
      />
    </Combobox>
  );
}

Mentions.Mention = Mention;
Mentions.classes = {
  ...stableClassesLike("Mentions", InputBase.classes),
  field: stableClass("Mentions", "field"),
  highlighter: stableClass("Mentions", "highlighter"),
  highlight: stableClass("Mentions", "highlight"),
  dropdown: stableClass("Mentions", "dropdown"),
  options: stableClass("Mentions", "options"),
  option: stableClass("Mentions", "option"),
  nothingFound: stableClass("Mentions", "nothingFound"),
  inlineSuggestion: stableClass("Mentions", "inlineSuggestion"),
  inlineSuggestionPrefix: stableClass("Mentions", "inlineSuggestionPrefix"),
  inlineSuggestionText: stableClass("Mentions", "inlineSuggestionText"),
};
Mentions.extend = extend<MentionsProps>;
Mentions.withProps = withProps(Mentions);

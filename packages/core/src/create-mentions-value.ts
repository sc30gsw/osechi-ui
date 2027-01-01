import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, createMemo, createSignal, latest, untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import {
  type Edited,
  type MentionConfig,
  type MentionOccurrence,
  type MentionText,
  occurrenceOf,
  type Range,
  readMentions,
  textOfIds,
} from "#/src/mention-text.ts";
import { withPlainNewlines } from "#/src/mention-lines.ts";
import { type MentionsChangeReasonType, selectionStateOf } from "#/src/mention-answers.ts";
import {
  type History,
  historyFrom,
  onceCaughtUp,
  onceRemembered,
  stepIn,
} from "#/src/mentions-states.ts";

/** @public */
export type MentionsChangeReason = {
  readonly type: MentionsChangeReasonType;
  /** The event of the browser that made the change, if one did. */
  readonly nativeEvent?: Event;
};

/** @public */
export type MentionsChangePayload = {
  /** The new value, for example `Hey @[Walter White](walter)`. */
  readonly value: string;
  /** The text that is shown, for example `Hey Walter White`. */
  readonly plainTextValue: string;
  /** The text with the id of each mention in place of it, for example `Hey walter`. */
  readonly idValue: string;
  /** The mentions in the new value. */
  readonly mentions: MentionOccurrence[];
  /** The id of the mention that was inserted, if one was. */
  readonly mentionId?: string;
  readonly previousValue: string;
  readonly reason: MentionsChangeReason;
};

type MentionsValueSetup = {
  readonly value: () => string | undefined;
  readonly defaultValue: () => string | undefined;
  readonly singleLine: () => boolean;
  readonly configs: () => readonly MentionConfig[];
  readonly onChange: (payload: MentionsChangePayload) => void;
  readonly onSelectionChange: (selection: Range, mentions: MentionOccurrence[]) => void;
};

type MentionsControl = HTMLInputElement | HTMLTextAreaElement;

export const selectionOf = ({ selectionStart, selectionEnd }: MentionsControl): Range => ({
  start: selectionStart ?? 0,
  end: selectionEnd ?? 0,
});

const isSame = (one: Range, other: Range) => one.start === other.start && one.end === other.end;

export type MentionsValue = {
  readonly text: Accessor<MentionText>;
  readonly textNow: () => MentionText;
  readonly selected: Accessor<Range>;
  readonly selectedNow: () => Range;
  readonly select: (selection: Range) => boolean;
  readonly change: (next: Edited, reason: MentionsChangeReason, mentionId?: string) => void;
  readonly stepBack: (way: "undo" | "redo") => Edited | undefined;
  readonly settle: () => void;
  readonly setComposing: (isComposing: boolean) => void;
};

export function createMentionsValue(
  setup: MentionsValueSetup,
  control: () => MentionsControl | undefined,
): MentionsValue {
  const normalized = (value: string | undefined) =>
    value === undefined ? undefined : withPlainNewlines(value, setup.singleLine());
  const [value, setValue] = createUncontrolled<string, [tell: () => void]>({
    value: () => normalized(setup.value()),
    defaultValue: () => normalized(setup.defaultValue()),
    finalValue: "",
    onChange: (_next, tell) => tell(),
  });
  let tell = () => {};
  const held = createAskedValue(value, (next) => setValue(next, tell));
  const text = createMemo(() => readMentions(latest(value), setup.configs()));
  const read = (of: string) => readMentions(of, untrack(setup.configs));
  const textNow = () => read(held.now());

  const [selected, setSelected] = createSignal<Range>(
    { start: 0, end: 0 },
    { equals: isSame, ownedWrite: true },
  );
  let selectedNow: Range = { start: 0, end: 0 };
  let told: { readonly selection: Range; readonly value: string } | undefined;
  const select = (selection: Range, among = textNow()) => {
    const isAnother = !isSame(selection, selectedNow);
    selectedNow = selection;
    setSelected(selection);
    if (told === undefined || !isSame(told.selection, selection) || told.value !== among.value) {
      told = { selection, value: among.value };
      const touched = among.spans.filter((span) => selectionStateOf(span, selection) !== null);
      setup.onSelectionChange(selection, touched.map(occurrenceOf));
    }
    return isAnother;
  };

  let history: History | undefined;
  let stepped: History | undefined;
  const historyNow = () => {
    const now = textNow();
    history =
      history === undefined
        ? historyFrom(now.value, now.plain.length)
        : onceCaughtUp(history, now.value, now.plain.length);
    return history;
  };

  let isComposing = false;
  let caretToRestore: number | undefined;
  const settle = () => {
    const field = control();
    if (isComposing || field === undefined) return;
    const { plain } = textNow();
    if (field.value !== plain) field.value = plain;
    if (caretToRestore === undefined || !field.matches(":focus")) return;
    const at = Math.min(caretToRestore, plain.length);
    caretToRestore = undefined;
    field.setSelectionRange(at, at);
    select({ start: at, end: at });
  };

  return {
    text,
    textNow,
    selected: () => latest(selected),
    selectedNow: () => selectedNow,
    select,
    stepBack: (way) => {
      const step = stepIn(historyNow(), way);
      stepped = step?.history;
      return step;
    },
    change: (next, reason, mentionId) => {
      const before = historyNow();
      const previousValue = held.now();
      const caretBefore = selectedNow.end;
      const now = read(withPlainNewlines(next.value, untrack(setup.singleLine)));
      const after =
        stepped ??
        onceRemembered(
          before,
          { value: now.value, caret: next.caret, caretBefore },
          reason.type === "input" ? performance.now() : undefined,
        );
      stepped = undefined;
      tell = () =>
        setup.onChange({
          value: now.value,
          plainTextValue: now.plain,
          idValue: textOfIds(now, untrack(setup.configs)),
          mentions: now.spans.map(occurrenceOf),
          ...(mentionId === undefined ? {} : { mentionId }),
          previousValue,
          reason,
        });
      held.ask(now.value);
      select({ start: next.caret, end: next.caret }, now);
      queueMicrotask(() => {
        const isTaken = held.now() === now.value;
        if (isTaken) history = after;
        caretToRestore = isTaken ? next.caret : caretBefore;
        settle();
      });
    },
    settle,
    setComposing: (composes) => {
      isComposing = composes;
    },
  };
}

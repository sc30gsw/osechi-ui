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
  /** The event of the browser that typed, cut or pasted. A chosen suggestion, an undo and a redo have none. */
  readonly nativeEvent?: Event;
};

/** @public */
export type MentionsChangePayload = {
  /** The new value, for example `Hey @[Walter White](walter)`. */
  readonly value: string;
  /** The text that is shown, for example `Hey Walter White`. */
  readonly plainTextValue: string;
  /** The text with the id of each mention in place of its name, for example `Hey walter`, or `Hey @walter` for a source with `withTrigger`. */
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
  readonly step: (way: "undo" | "redo") => boolean;
  readonly settle: () => void;
  readonly setComposing: (isComposing: boolean) => void;
};

export function createMentionsValue(
  setup: MentionsValueSetup,
  control: () => MentionsControl | undefined,
): MentionsValue {
  const [given, setValue] = createUncontrolled<string, [tell: () => void]>({
    value: setup.value,
    defaultValue: setup.defaultValue,
    finalValue: "",
    onChange: (_next, tell) => tell(),
  });
  const value = createMemo(() => withPlainNewlines(latest(given), setup.singleLine()));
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

  const apply = (
    next: Edited,
    reason: MentionsChangeReason,
    remembered: (taken: MentionText, caretBefore: number) => History,
    mentionId?: string,
  ) => {
    const previousValue = held.now();
    const caretBefore = selectedNow.end;
    const now = read(withPlainNewlines(next.value, untrack(setup.singleLine)));
    const after = remembered(now, caretBefore);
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
      const answer = textNow();
      if (answer.value === now.value) {
        history = after;
        caretToRestore = isComposing ? undefined : next.caret;
      } else if (answer.value === previousValue) {
        caretToRestore = caretBefore;
      } else {
        caretToRestore = Math.max(0, answer.plain.length - now.plain.length + next.caret);
      }
      settle();
    });
  };

  return {
    text,
    textNow,
    selected: () => latest(selected),
    selectedNow: () => selectedNow,
    select,
    step: (way) => {
      const to = stepIn(historyNow(), way);
      if (to === undefined) return false;
      apply(to, { type: way }, () => to.history);
      return true;
    },
    change: (next, reason, mentionId) => {
      const before = historyNow();
      const typedAt = reason.type === "input" ? performance.now() : undefined;
      apply(
        next,
        reason,
        ({ value: taken }, caretBefore) =>
          onceRemembered(before, { value: taken, caret: next.caret, caretBefore }, typedAt),
        mentionId,
      );
    },
    settle,
    setComposing: (composes) => {
      isComposing = composes;
    },
  };
}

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
  /** The event of the browser that made the change, such as typing, erasing, cutting, pasting or dropping. A chosen suggestion, and an undo or a redo by its keys, have none. */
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

export type MentionsControl = HTMLInputElement | HTMLTextAreaElement;

export type On<Of extends Event> = Of & { readonly currentTarget: MentionsControl };

export const selectionOf = ({ selectionStart, selectionEnd }: MentionsControl): Range => ({
  start: selectionStart ?? 0,
  end: selectionEnd ?? 0,
});

function caretIn(answer: string, asked: string, caret: number): number {
  if (answer.startsWith(asked.slice(0, caret))) return caret;
  const rest = asked.slice(caret);
  return answer.endsWith(rest) ? answer.length - rest.length : Math.min(caret, answer.length);
}

const isSame = (one: Range, other: Range) => one.start === other.start && one.end === other.end;

type Edit = { readonly text: MentionText; readonly selection: Range };

type Composition = Edit & { readonly caretTaken: number };

export type MentionsValue = {
  readonly text: Accessor<MentionText>;
  readonly textNow: () => MentionText;
  readonly selected: Accessor<Range>;
  readonly selectedNow: () => Range;
  readonly select: (selection: Range) => boolean;
  readonly change: (next: Edited, reason: MentionsChangeReason, mentionId?: string) => void;
  readonly step: (way: "undo" | "redo") => boolean;
  readonly beforeTheEdit: () => Edit;
  readonly shown: () => string;
  readonly startComposing: () => void;
  readonly endComposing: () => void;
  readonly forgetComposing: () => void;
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
  const plainly = (of: string) => withPlainNewlines(of, untrack(setup.singleLine));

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

  let composedFrom: Composition | undefined;
  let endingComposition: ReturnType<typeof setTimeout> | undefined;
  let caretToRestore: number | undefined;
  const settle = () => {
    const field = control();
    if (field === undefined) return;
    const { plain } = textNow();
    if (field.value !== plain) field.value = plain;
    const caret = caretToRestore;
    caretToRestore = undefined;
    if (caret === undefined || !field.matches(":focus")) return;
    const at = Math.min(caret, plain.length);
    field.setSelectionRange(at, at);
    select({ start: at, end: at });
  };

  const apply = (
    next: Edited,
    reason: MentionsChangeReason,
    onceTaken: (answer: string, caret: number) => History,
    mentionId?: string,
  ) => {
    const previousValue = held.now();
    const caretBefore = composedFrom?.caretTaken ?? selectedNow.end;
    const isInTheField = reason.nativeEvent?.type === "input";
    const now = read(plainly(next.value));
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
      const composition = isInTheField ? composedFrom : undefined;
      if (answer.value !== now.value && answer.value === previousValue) {
        caretToRestore = caretBefore;
      } else {
        const caret = caretIn(answer.plain, now.plain, next.caret);
        history = onceTaken(answer.value, caret);
        caretToRestore = composition && answer.plain === now.plain ? undefined : caret;
        if (composition) composedFrom = { ...composition, caretTaken: caret };
      }
      if (composition) return;
      composedFrom = undefined;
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
      let to = stepIn(historyNow(), way);
      while (to !== undefined && plainly(to.value) === held.now()) to = stepIn(to.history, way);
      if (to === undefined) return false;
      const { at, entries } = to.history;
      apply(to, { type: way }, (answer, caret) => ({
        at,
        entries: entries.map((entry, place) =>
          place === at && answer !== entry.value ? { ...entry, value: answer, caret } : entry,
        ),
        typedAt: undefined,
      }));
      return true;
    },
    change: (next, reason, mentionId) => {
      const before = historyNow();
      const typedAt = reason.type === "input" ? performance.now() : undefined;
      const caretBefore = selectedNow.end;
      apply(
        next,
        reason,
        (answer, caret) => onceRemembered(before, { value: answer, caret, caretBefore }, typedAt),
        mentionId,
      );
    },
    beforeTheEdit: () => composedFrom ?? { text: textNow(), selection: selectedNow },
    shown: () => {
      const { plain } = text();
      return composedFrom === undefined ? plain : (control()?.value ?? plain);
    },
    startComposing: () => {
      clearTimeout(endingComposition);
      composedFrom ??= {
        text: textNow(),
        selection: selectedNow,
        caretTaken: selectedNow.end,
      };
    },
    endComposing: () => {
      clearTimeout(endingComposition);
      endingComposition = setTimeout(() => {
        composedFrom = undefined;
        settle();
      });
    },
    forgetComposing: () => {
      composedFrom = undefined;
    },
  };
}

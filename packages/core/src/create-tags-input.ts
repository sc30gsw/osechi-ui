import { latest, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import {
  createHeld,
  createSearchText,
  type SearchText,
  type SearchTextOptions,
} from "#/src/create-held.ts";
import { createDropdownStore, type DropdownStoreOptions } from "#/src/dropdown-store.ts";
import {
  type AskedTag,
  isSameTag,
  refusedText,
  splitTags,
  tagsOnceAsked,
  textOnceAsked,
} from "#/src/tags-input-states.ts";

/** @public */
export type TagsInputStoreOptions = DropdownStoreOptions &
  SearchTextOptions & {
    /** The tags. While they are given, the app keeps them and `onChange` asks for each change. */
    value?: MaybeAccessor<readonly string[] | undefined>;
    /** The tags it starts with when no `value` is given. */
    defaultValue?: readonly string[];
    /** Called with the new tags. */
    onChange?: (value: string[]) => void;
    /** The most tags to add. */
    maxTags?: MaybeAccessor<number | undefined>;
    /** Called with a tag that is not added because there are `maxTags` already. */
    onMaxTags?: (value: string) => void;
    /** Adds a tag that is there already. */
    allowDuplicates?: MaybeAccessor<boolean | undefined>;
    /** Tells whether a tag is there already. Without it, a tag with the same letters is, whatever their case. */
    isDuplicate?: (value: string, currentValues: readonly string[]) => boolean;
    /** Called with a tag that is there already, also when `allowDuplicates` adds it. */
    onDuplicate?: (value: string) => void;
    /** The texts that end a tag. `[","]` unless given. */
    splitChars?: MaybeAccessor<readonly string[] | undefined>;
    /** Tells whether a tag may be added. One that may not stays in the field, so that the user can correct it. */
    isValidTag?: (value: string, currentValues: readonly string[]) => boolean;
    /** Called with a tag that `isValidTag` refuses, after the text of the field is updated. */
    onInvalidTag?: (value: string) => void;
  };

/** @public */
export type TagsInputStore = ComboboxStore &
  SearchText & {
    /** The tags. */
    readonly value: () => readonly string[];
    /** The same tags as they are at the call, before the page has updated and without being tracked. */
    getValue: () => readonly string[];
    /** Asks for other tags and calls `onChange`. It checks none of the rules. */
    setValue: (value: readonly string[]) => void;
    /** Whether there are `maxTags` tags. */
    readonly maxTagsReached: () => boolean;
    /** Adds one tag if the rules let it, and tells whether it did. The field is then empty; a tag that `isValidTag` refuses goes into it, and one over `maxTags` leaves it as it is. */
    addTag: (tag: string) => boolean;
    /** Splits a text at `splitChars` and adds each tag that the rules let in. Those that `isValidTag` refuses stay in the field. */
    addSplittedTags: (text: string) => void;
    /** Whether a text has one of `splitChars` in it, so that `addSplittedTags` would split it. */
    endsATag: (text: string) => boolean;
    /** Whether a text is one of `splitChars`. */
    isSplitChar: (char: string) => boolean;
  };

export const lettersOf = (text: string) => text.trim().toLowerCase();

export const typedTag = (text: string): string | undefined => {
  const tag = text.trim();
  return tag === "" ? undefined : tag;
};

const defaultSplitChars = [","] as const;

/**
 * The state of a `TagsInput`: its tags, the text in its field, its dropdown and the rules a new tag
 * has to meet. Give it to `TagsInput` as `store` to read and change them from outside.
 *
 * ```tsx
 * const emails = createTagsInput({ isValidTag: (tag) => tag.includes("@") });
 * return (
 *   <>
 *     <TagsInput store={emails} label="Send to" />
 *     <button onClick={() => emails.setValue([])}>Start again</button>
 *   </>
 * );
 * ```
 * @public
 */
export function createTagsInput(options: TagsInputStoreOptions = {}): TagsInputStore {
  const combobox = createDropdownStore(options);
  const held = createHeld<readonly string[]>({
    value: () => access(options.value),
    defaultValue: () => options.defaultValue,
    finalValue: [],
    onChange: (next) => options.onChange?.([...next]),
  });
  const text = createSearchText(options);
  const most = () => access(options.maxTags) ?? Infinity;
  const splitChars = () => access(options.splitChars) ?? defaultSplitChars;

  const ask = (wanted: readonly string[], textFor: (asked: readonly AskedTag[]) => string) => {
    const before = held.now();
    const { tags, asked } = tagsOnceAsked(before, wanted, {
      most: untrack(most),
      allowsDuplicates: untrack(() => access(options.allowDuplicates)) === true,
      isDuplicate: options.isDuplicate ?? isSameTag,
      isValid: options.isValidTag ?? (() => true),
    });
    if (tags !== before) held.ask(tags);
    text.setSearch(textFor(asked));
    for (const { tag, change } of asked) {
      if (change === "invalid") options.onInvalidTag?.(tag);
      if (change === "full") options.onMaxTags?.(tag);
      if (change === "duplicate" || change === "addedAgain") options.onDuplicate?.(tag);
    }
    return tags !== before;
  };

  return {
    ...combobox,
    ...text,
    value: held.shown,
    getValue: held.now,
    setValue: held.ask,
    maxTagsReached: () => held.shown().length >= latest(most),
    addTag: (tag) => tag !== "" && ask([tag], ([asked]) => textOnceAsked(asked, text.getSearch())),
    addSplittedTags: (pasted) => {
      const chars = untrack(splitChars);
      ask(splitTags(pasted, chars), (asked) => refusedText(asked, chars));
    },
    endsATag: (text) => untrack(splitChars).some((char) => char !== "" && text.includes(char)),
    isSplitChar: (char) => untrack(splitChars).includes(char),
  };
}

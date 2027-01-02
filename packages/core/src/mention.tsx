import type { JSX } from "@solidjs/web";
import { defaultsOf, withDefaults } from "#/src/defaults.ts";
import { defaultTrigger, type MentionSourceConfig } from "#/src/mention-text.ts";
import type { Styling } from "#/src/part-props.ts";

/** @public */
export type MentionItem = {
  /** Names the item. The value stores it. */
  id: string;
  /** The text of the item, its `id` unless given. */
  display?: string;
  /** Data of your own for `renderSuggestion`. */
  [key: string]: unknown;
};

/** @public */
export type MentionResult = readonly MentionItem[] | { readonly items: readonly MentionItem[] };

/** @public */
export type MentionDataFn = (
  query: string,
  context: {
    /** Aborted once the user types on or leaves, so that the answer is no longer needed. */
    readonly signal: AbortSignal;
  },
) => MentionResult | Promise<MentionResult>;

/** @public */
export type MentionRenderSuggestionInput = {
  readonly item: MentionItem;
  /** What the user has typed after the trigger. */
  readonly query: string;
  /** Whether Enter would insert this item. */
  readonly highlighted: boolean;
  readonly index: number;
};

/**
 * `class` and `style` go on each mention of this source in the text.
 * @public
 */
export type MentionProps = MentionSourceConfig &
  Styling & {
    children?: never;
    /** The items to suggest, or a function that is given what the user has typed and gives them, now or later. */
    data?: readonly MentionItem[] | MentionDataFn;
    /** Renders a suggestion in its option. */
    renderSuggestion?: (suggestion: MentionRenderSuggestionInput) => JSX.Element;
    /** Shown while no item matches, in place of `nothingFoundMessage`. */
    renderEmpty?: (query: string) => JSX.Element;
    /** Shown once `data` has failed, in place of `errorMessage`. */
    renderError?: (query: string, error: unknown) => JSX.Element;
    /** Called once the user chooses an item, with where the trigger and what was typed after it started and ended in the text that was shown, not in the value. It is called too when the app refuses the change. */
    onAdd?: (added: { id: string; display: string; startPos: number; endPos: number }) => void;
    /** Puts a space after an item that is inserted, unless one is there already. */
    appendSpaceOnAdd?: boolean;
    /** Waits this many milliseconds after the last letter before it calls a `data` function. */
    debounceMs?: number;
    /** The most items to suggest. */
    maxSuggestions?: number;
    /** Lets what the user types after the trigger hold spaces. */
    allowSpaceInQuery?: boolean;
    /** Finds an item in a list of `data` whatever the accents of its text. */
    ignoreAccents?: boolean;
  };

const givenTo = new WeakMap<object, MentionProps>();

const defaults = defaultsOf<MentionProps>("Mention")({ trigger: defaultTrigger });

/** @public */
export function Mention(props: MentionProps): JSX.Element {
  const source = {};
  givenTo.set(source, withDefaults(defaults, props));
  return source as JSX.Element;
}

export const mentionSourcesIn = (children: readonly unknown[]): readonly MentionProps[] =>
  children.flatMap((child) => {
    const props = typeof child === "object" && child !== null ? givenTo.get(child) : undefined;
    return props === undefined ? [] : [props];
  });

import { createEffect, createMemo, createSignal, untrack } from "solid-js";
import type { MentionItem, MentionProps, MentionResult } from "#/src/mention.ts";
import { matchable } from "#/src/mention-answers.ts";

/** @public */
export type MentionsFilter = (given: {
  readonly query: string;
  readonly items: readonly MentionItem[];
}) => readonly MentionItem[];

export type MentionSuggestions =
  | { readonly state: "loading" }
  | { readonly state: "failed"; readonly error: unknown }
  | { readonly state: "found"; readonly items: readonly MentionItem[] };

type Asked = { readonly source: MentionProps; readonly query: string };

type Request = Asked & { readonly asks: boolean };

type Answer = { readonly to: Request; readonly gives: MentionSuggestions };

export const displayOf = ({ id, display }: MentionItem): string => display ?? id;

function itemsFor(
  { source, query }: Asked,
  items: readonly MentionItem[],
  filter: false | MentionsFilter | undefined,
): readonly MentionItem[] {
  if (filter === false) return items;
  if (filter !== undefined) return filter({ query, items });
  const ignoresAccents = source.ignoreAccents === true;
  const wanted = matchable(query, ignoresAccents).trim();
  return items.filter((item) => matchable(displayOf(item), ignoresAccents).includes(wanted));
}

const isSameRequest = (one: Request | undefined, other: Request | undefined): boolean =>
  one?.source === other?.source && one?.query === other?.query && one?.asks === other?.asks;

const itemsIn = (result: MentionResult): readonly MentionItem[] =>
  "items" in result ? result.items : result;

export function createMentionSuggestions(
  asked: () => Asked | undefined,
  filter: () => false | MentionsFilter | undefined,
): () => MentionSuggestions | undefined {
  const request = createMemo(
    (): Request | undefined => {
      const now = asked();
      return now && { ...now, asks: typeof now.source.data === "function" };
    },
    { equals: isSameRequest },
  );
  const [answer, setAnswer] = createSignal<Answer | undefined>(undefined);

  createEffect(request, (to) => {
    if (to?.asks !== true) return;
    const { data, debounceMs = 0 } = untrack(() => ({
      data: to.source.data,
      debounceMs: to.source.debounceMs,
    }));
    if (typeof data !== "function") return;
    const controller = new AbortController();
    const { signal } = controller;
    const ask = async (): Promise<MentionSuggestions> => {
      try {
        return { state: "found", items: itemsIn(await data(to.query, { signal })) };
      } catch (error) {
        return { state: "failed", error };
      }
    };
    const timer = setTimeout(async () => {
      const gives = await ask();
      if (!signal.aborted) setAnswer({ to, gives });
    }, debounceMs);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  });

  return createMemo(() => {
    const now = request();
    if (now === undefined) return undefined;
    const { data = [], maxSuggestions = Infinity } = now.source;
    const given = answer();
    const found = (): MentionSuggestions => {
      if (typeof data !== "function") {
        return { state: "found", items: itemsFor(now, data, filter()) };
      }
      return given?.to === now ? given.gives : { state: "loading" };
    };
    const suggestions = found();
    if (suggestions.state !== "found") return suggestions;
    return { state: "found", items: suggestions.items.slice(0, maxSuggestions) };
  });
}

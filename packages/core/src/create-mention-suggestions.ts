import { createEffect, createMemo, createSignal, latest, untrack } from "solid-js";
import { createArrivals } from "#/src/create-arrivals.ts";
import type { MentionDataFn, MentionItem, MentionProps, MentionResult } from "#/src/mention.tsx";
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

type Request = Asked & {
  readonly data: readonly MentionItem[] | MentionDataFn | "waited for";
};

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
  one?.source === other?.source && one?.query === other?.query && one?.data === other?.data;

const stillLoading: MentionSuggestions = { state: "loading" };

const itemsIn = (result: MentionResult): readonly MentionItem[] =>
  "items" in result ? result.items : result;

export function createMentionSuggestions(
  sources: () => readonly MentionProps[],
  asked: () => Asked | undefined,
  filter: () => false | MentionsFilter | undefined,
): () => MentionSuggestions | undefined {
  const isHere = createArrivals(sources, (source) => source.data);
  const request = createMemo(
    (): Request | undefined => {
      const now = asked();
      return (
        now && {
          ...now,
          data: isHere(now.source) ? (latest(() => now.source.data) ?? []) : "waited for",
        }
      );
    },
    { equals: isSameRequest },
  );
  const [answer, setAnswer] = createSignal<Answer | undefined>(undefined);

  createEffect(request, (to) => {
    const data = to?.data;
    if (to === undefined || typeof data !== "function") return;
    const debounceMs = untrack(() => to.source.debounceMs);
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
    const { data } = now;
    const { maxSuggestions = Infinity } = now.source;
    const atMost = (items: readonly MentionItem[]): MentionSuggestions => ({
      state: "found",
      items: items.slice(0, maxSuggestions),
    });
    if (data === "waited for") return stillLoading;
    if (typeof data !== "function") return atMost(itemsFor(now, data, filter()));
    const given = answer();
    if (given?.to !== now) return stillLoading;
    return given.gives.state === "found" ? atMost(given.gives.items) : given.gives;
  });
}

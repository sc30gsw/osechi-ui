import {
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  getOwner,
  onCleanup,
  runWithOwner,
  untrack,
} from "solid-js";
import { ifLoaded } from "#/src/if-loaded.ts";
import type { MentionDataFn, MentionItem, MentionProps, MentionResult } from "#/src/mention.ts";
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

const isHere = (source: MentionProps): boolean =>
  runWithOwner(null, () => ifLoaded(() => ({ data: source.data }))) !== undefined;

const itemsIn = (result: MentionResult): readonly MentionItem[] =>
  "items" in result ? result.items : result;

export function createMentionSuggestions(
  asked: () => Asked | undefined,
  filter: () => false | MentionsFilter | undefined,
): () => MentionSuggestions | undefined {
  const apart = runWithOwner(null, () => createRoot((dispose) => ({ owner: getOwner(), dispose })));
  onCleanup(apart.dispose);
  const [arrivals, setArrivals] = createSignal(0);
  const request = createMemo(
    (): Request | undefined => {
      const now = asked();
      arrivals();
      return now && { ...now, data: isHere(now.source) ? (now.source.data ?? []) : "waited for" };
    },
    { equals: isSameRequest },
  );
  const [answer, setAnswer] = createSignal<Answer | undefined>(undefined);

  createEffect(request, (to) => {
    const data = to?.data;
    if (to === undefined) return;
    if (data === "waited for") {
      const look = () => void setArrivals((count) => count + 1);
      return runWithOwner(apart.owner, () =>
        createRoot((dispose) => {
          createEffect(() => to.source.data, { effect: look, error: look });
          return dispose;
        }),
      );
    }
    if (typeof data !== "function") return;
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
    const given = answer();
    const found = (): MentionSuggestions => {
      if (typeof data === "function") return given?.to === now ? given.gives : stillLoading;
      if (data === "waited for") return stillLoading;
      return { state: "found", items: itemsFor(now, data, filter()) };
    };
    const suggestions = found();
    if (suggestions.state !== "found") return suggestions;
    return { state: "found", items: suggestions.items.slice(0, maxSuggestions) };
  });
}

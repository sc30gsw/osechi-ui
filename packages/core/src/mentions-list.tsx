import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, createUniqueId, For, Match, Switch, untrack } from "solid-js";
import type { ComboboxStore } from "#/src/combobox-store.ts";
import { ComboboxDropdown } from "#/src/ComboboxDropdown.tsx";
import { ComboboxEmpty } from "#/src/ComboboxEmpty.tsx";
import { ComboboxOption } from "#/src/ComboboxOption.tsx";
import { ComboboxOptions } from "#/src/ComboboxOptions.tsx";
import { displayOf, type MentionSuggestions } from "#/src/create-mention-suggestions.ts";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import type { MentionItem, MentionProps, MentionRenderSuggestionInput } from "#/src/mention.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";

const styles = stylex.create({
  area: {
    marginInlineEnd: "calc(var(--combobox-padding) * -1)",
  },
  option: {
    minHeight: {
      default: null,
      "@media (pointer: coarse)": "2.5rem",
    },
  },
});

type MentionsListProps = {
  readonly store: ComboboxStore;
  readonly source: MentionProps | undefined;
  readonly query: string;
  readonly suggestions: MentionSuggestions | undefined;
  readonly nothingFoundMessage: JSX.Element;
  readonly loadingMessage: JSX.Element;
  readonly errorMessage: JSX.Element;
  readonly label: string;
  readonly maxDropdownHeight: string | number;
  readonly unstyled: boolean | undefined;
};

export function MentionsList(props: MentionsListProps): JSX.Element {
  const ids = createUniqueId();
  const { store } = untrack(() => props);
  const looksLike = (name: keyof typeof styles) =>
    props.unstyled ? undefined : compiledClass(styles[name]);
  const items = () => (props.suggestions?.state === "found" ? props.suggestions.items : []);
  const failure = () => (props.suggestions?.state === "failed" ? props.suggestions : undefined);

  createEffect(
    () => ({ isOpen: store.dropdownOpened(), listed: items() }),
    ({ isOpen, listed }) => {
      if (!isOpen || listed.length === 0) {
        store.resetSelectedOption();
        return undefined;
      }
      const first = store.selectFirstOption();
      if (first !== null) return undefined;
      const selecting = setTimeout(store.selectFirstOption);
      return () => clearTimeout(selecting);
    },
  );

  const option = (item: () => MentionItem, index: () => number) => {
    const id = () => `${ids}-${index()}`;
    const suggestion: MentionRenderSuggestionInput = {
      get item() {
        return item();
      },
      get query() {
        return props.query;
      },
      get highlighted() {
        return store.selectedOptionId() === id();
      },
      get index() {
        return index();
      },
    };
    return (
      <ComboboxOption value={item().id} id={id()} class={looksLike("option")}>
        {props.source?.renderSuggestion?.(suggestion) ?? displayOf(item())}
      </ComboboxOption>
    );
  };

  return (
    <ComboboxDropdown onMouseDown={keepsTheFocus(() => undefined)}>
      <ScrollArea.Autosize
        mah={props.maxDropdownHeight}
        type="scroll"
        scrollbarSize="var(--combobox-padding)"
        offsetScrollbars="y"
        class={looksLike("area")}
      >
        <ComboboxOptions aria-label={props.label}>
          <For each={items()} keyed={(item) => item.id}>
            {option}
          </For>
        </ComboboxOptions>
        <Switch>
          <Match when={failure()}>
            {(failed) => (
              <ComboboxEmpty>
                {props.source?.renderError?.(props.query, failed().error) ?? props.errorMessage}
              </ComboboxEmpty>
            )}
          </Match>
          <Match when={props.suggestions?.state === "loading"}>
            <ComboboxEmpty>{props.loadingMessage}</ComboboxEmpty>
          </Match>
          <Match when={props.suggestions !== undefined && items().length === 0}>
            <ComboboxEmpty>
              {props.source?.renderEmpty?.(props.query) ?? props.nothingFoundMessage}
            </ComboboxEmpty>
          </Match>
        </Switch>
      </ScrollArea.Autosize>
    </ComboboxDropdown>
  );
}

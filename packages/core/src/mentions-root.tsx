import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { AroundAField } from "#/src/around-a-field.tsx";
import { ComboboxHiddenInput } from "#/src/combobox-hidden-input.tsx";
import { Combobox } from "#/src/combobox.tsx";
import type { MentionSuggestions } from "#/src/create-mention-suggestions.ts";
import type { MentionProps } from "#/src/mention.tsx";
import { MentionsField, type MentionsFieldProps } from "#/src/mentions-field.tsx";
import { MentionsList } from "#/src/mentions-list.tsx";

const appearsAtOnce = { duration: 150, exitDuration: 0 } as const;

const ownStyle = (style: unknown) =>
  typeof style === "object" && style !== null ? (style as JSX.CSSProperties) : {};

type GivenPart = { readonly class?: JSX.ClassValue; readonly style?: unknown };

type ListPart = "dropdown" | "options" | "option" | "nothingFound";

type ListSettings = {
  readonly loadingMessage: JSX.Element;
  readonly errorMessage: JSX.Element;
  readonly a11ySuggestionsListLabel: string;
  readonly maxDropdownHeight: string | number;
};

type MentionsRootProps = Omit<MentionsFieldProps, "of" | "part"> & {
  readonly of: MentionsFieldProps["of"] & ListSettings;
  readonly part: MentionsFieldProps["part"] & ((name: ListPart) => GivenPart);
  readonly source: MentionProps | undefined;
  readonly suggestions: MentionSuggestions | undefined;
  readonly nothingFoundMessage: JSX.Element;
};

export function MentionsRoot(props: MentionsRootProps): JSX.Element {
  const { of, part, store } = untrack(() => ({ ...props }));
  const ofTheList = <Look,>(lookOf: (name: ListPart) => Look) => ({
    dropdown: lookOf("dropdown"),
    options: lookOf("options"),
    option: lookOf("option"),
    empty: lookOf("nothingFound"),
  });
  return (
    <Combobox
      size={of.size ?? undefined}
      classes={ofTheList((name) => part(name).class)}
      styles={ofTheList((name) => ownStyle(part(name).style))}
      attributes={of.attributes}
      unstyled={of.unstyled}
      position={of.suggestionsPlacement === "above" ? "top-start" : "bottom-start"}
      middlewares={{ flip: of.suggestionsPlacement === "auto", shift: true }}
      width={of.anchorMode === "caret" ? "max-content" : "target"}
      transitionProps={appearsAtOnce}
      {...of.comboboxProps}
      store={store}
      readOnly={of.readOnly}
      onOptionSubmit={(value, option) => {
        props.onSubmitted(value);
        of.comboboxProps?.onOptionSubmit?.(value, option);
      }}
    >
      <AroundAField>
        <MentionsField {...props} />
      </AroundAField>
      <Show when={of.name !== undefined}>
        <ComboboxHiddenInput
          name={of.name}
          form={of.form}
          disabled={of.disabled}
          value={props.content.text().value}
        />
      </Show>
      <MentionsList
        store={store}
        source={props.source}
        query={props.query?.text ?? ""}
        suggestions={props.suggestions}
        nothingFoundMessage={props.nothingFoundMessage}
        loadingMessage={of.loadingMessage}
        errorMessage={of.errorMessage}
        label={of.a11ySuggestionsListLabel}
        maxDropdownHeight={of.maxDropdownHeight}
        unstyled={of.unstyled}
      />
    </Combobox>
  );
}

import type { JSX } from "@solidjs/web";
import { For, Show, untrack } from "solid-js";
import type { ComboboxItem } from "#/src/combobox-data.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import { ComboboxDropdownTarget } from "#/src/combobox-targets.tsx";
import { createPillsReorder, type PillReorderProps } from "#/src/create-pills-reorder.ts";
import { type OptionField, OptionFieldTarget } from "#/src/option-field.tsx";
import { Pill } from "#/src/Pill.tsx";
import { boxAndField } from "#/src/pills-field.ts";
import { PillsInput } from "#/src/PillsInput.tsx";
import type { PillsInputFieldProps } from "#/src/PillsInputField.tsx";
import { rendersSomething } from "#/src/renders-something.ts";

/** @public */
export type RenderedPill<Value extends ComboboxOptionValue = string> = {
  /** The option of the value. A value with no known option has its own text as its label. */
  readonly option: ComboboxItem<Value>;
  readonly value: Value;
  /** Takes the value out, as the remove button of a pill does. */
  readonly onRemove: () => void;
  readonly disabled: boolean;
  /** With `withPillsReorder`, the props that let the user move the pill. Spread them on its element. */
  readonly reorderProps: PillReorderProps | undefined;
};

export type PillsLook<Value extends ComboboxOptionValue> = {
  /** Renders a chosen value in place of its `Pill`. */
  renderPill?: (pill: RenderedPill<Value>) => JSX.Element;
  /** The most pills to show. One more pill then stands for the rest. */
  maxDisplayedValues?: number;
  /** What the pill of the rest shows, or a function that is given their number. `+N more` unless given. */
  maxDisplayedValuesContent?: JSX.Element | ((hidden: number) => JSX.Element);
  /** Lets the pills go on to the next line. `false` keeps them on one line, where they shrink. */
  wrapPills?: boolean;
  /** Lets the user move a pill: by dragging it, or with Alt and an arrow key once an arrow key has taken the focus to it from the empty field. */
  withPillsReorder?: boolean;
};

export const pillsLookKeys = [
  "maxDisplayedValues",
  "maxDisplayedValuesContent",
  "renderPill",
  "withPillsReorder",
  "wrapPills",
] as const satisfies readonly (keyof PillsLook<never>)[];

type PillsSetup<Value extends ComboboxOptionValue> = {
  readonly of: PillsLook<Value> & {
    readonly disabled?: boolean;
    readonly readOnly?: boolean;
    readonly unstyled?: boolean;
  };
  readonly canInteract: () => boolean;
  readonly options: () => readonly ComboboxItem<Value>[];
  readonly getValue: () => readonly Value[];
  readonly setValue: (value: readonly Value[]) => void;
  readonly textOf?: (option: ComboboxItem<Value>) => string;
  readonly isKept?: (value: Value) => boolean;
  readonly onRemove: (value: Value) => void;
};

type PillsPart = "pillsList" | "pill" | "inputField";

export function createPills<Value extends ComboboxOptionValue>(setup: PillsSetup<Value>) {
  const { of } = setup;
  const shown = () => setup.options().slice(0, of.maxDisplayedValues ?? Infinity);
  return {
    setup,
    shown,
    hidden: () => setup.options().length - shown().length,
    takeOutAt: (at: number) => {
      if (!setup.canInteract()) return;
      const held = setup.getValue();
      const [value] = held.slice(at, at + 1);
      if (value === undefined) return;
      setup.setValue(held.filter((_, index) => index !== at));
      setup.onRemove(value);
    },
    reorder: createPillsReorder<Value>({
      items: () => shown().map(({ value }) => value),
      isEnabled: () => of.withPillsReorder === true && setup.canInteract(),
      onMoved: (moved) => setup.setValue([...moved, ...setup.getValue().slice(moved.length)]),
    }),
  };
}

type PillsControlProps<Value extends ComboboxOptionValue> = {
  readonly field: OptionField;
  readonly pills: ReturnType<typeof createPills<Value>>;
  readonly part: (name: PillsPart) => object;
  readonly fieldType?: PillsInputFieldProps["type"];
  readonly events?: Pick<
    PillsInputFieldProps,
    "onCompositionEnd" | "onCompositionStart" | "onPaste"
  >;
  readonly placeholder?: PillsInputFieldProps["placeholder"];
  readonly required?: boolean | undefined;
  readonly root: object;
};

export function PillsControl<Value extends ComboboxOptionValue>(
  props: PillsControlProps<Value>,
): JSX.Element {
  const { pills, field } = untrack(() => props);
  const { of, isKept, textOf = (option: ComboboxItem<Value>) => option.label } = pills.setup;
  const { box, field: onTheField } = boxAndField(untrack(() => props.root));
  const isDisabled = () => of.disabled === true;
  const pill = (option: () => ComboboxItem<Value>, index: () => number) => (
    <Show
      when={of.renderPill}
      fallback={
        <Pill
          {...props.part("pill")}
          withRemoveButton={!of.readOnly && isKept?.(option().value) !== true}
          removeButtonProps={{ "aria-label": `Remove ${textOf(option())}` }}
          onRemove={() => pills.takeOutAt(untrack(index))}
          unstyled={of.unstyled}
          disabled={isDisabled()}
          {...pills.reorder.pillProps(index)}
        >
          {textOf(option())}
        </Pill>
      }
    >
      {of.renderPill?.({
        option: option(),
        value: option().value,
        onRemove: () => pills.takeOutAt(untrack(index)),
        disabled: !pills.setup.canInteract(),
        reorderProps: pills.reorder.pillProps(index),
      })}
    </Show>
  );
  const rest = () => {
    const content = of.maxDisplayedValuesContent;
    const count = pills.hidden();
    const shown = typeof content === "function" ? content(count) : content;
    return rendersSomething(shown) ? shown : `+${count} more`;
  };

  return (
    <ComboboxDropdownTarget>
      {(given) => (
        <PillsInput {...box} {...field.around} ref={given.ref}>
          <Pill.Group
            {...props.part("pillsList")}
            ref={pills.reorder.listRef}
            wrap={of.wrapPills}
            disabled={isDisabled()}
            unstyled={of.unstyled}
          >
            <For each={pills.shown()} keyed={(option) => option.value}>
              {(option, index) => pill(option, index)}
            </For>
            <Show when={pills.hidden() > 0}>
              <Pill
                {...props.part("pill")}
                disabled={isDisabled()}
                unstyled={of.unstyled}
                data-overflow=""
              >
                {rest()}
              </Pill>
            </Show>
            <OptionFieldTarget field={field}>
              <PillsInput.Field
                {...onTheField}
                {...props.part("inputField")}
                {...field.control}
                {...props.events}
                unstyled={of.unstyled}
                placeholder={props.placeholder}
                type={props.fieldType}
                required={props.required === true && pills.setup.options().length === 0}
              />
            </OptionFieldTarget>
          </Pill.Group>
        </PillsInput>
      )}
    </ComboboxDropdownTarget>
  );
}

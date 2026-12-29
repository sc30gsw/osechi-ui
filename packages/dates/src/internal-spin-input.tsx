import type { ComponentProps, JSX } from "@solidjs/web";
import { callHandler } from "@osechi/core/authoring";
import { createEffect } from "solid-js";
import { type FieldStep, spinKeyStep, typedSpinValue } from "#/src/internal-spin-value.ts";
import { clockText } from "#/src/internal-time.ts";

type InputEvents = Pick<
  ComponentProps<"input">,
  "onBlur" | "onClick" | "onFocus" | "onInput" | "onKeyDown" | "onMouseDown" | "onPaste"
>;

type GivenLook = { readonly class?: JSX.ClassValue; readonly style?: unknown };

export type FieldPart = (name: "field", given: () => GivenLook | undefined) => object;

type SpinInputProps = {
  readonly part: FieldPart;
  readonly width?: JSX.CSSProperties;
  readonly given:
    | (InputEvents &
        Pick<ComponentProps<"input">, "aria-label" | "class" | "id" | "ref" | "style" | "tabindex">)
    | undefined;
  readonly id?: string;
  readonly label: string | undefined;
  readonly placeholder: string;
  readonly value: number | null;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly separator?: string;
  readonly allowTemporaryZero?: boolean;
  readonly disableAutoAdvance?: boolean;
  readonly tabindex?: number;
  readonly readOnly: boolean | undefined;
  readonly disabled: boolean | undefined;
  readonly ref: ComponentProps<"input">["ref"];
  readonly onValue: (value: number | null) => void;
  readonly onNext: () => void;
  readonly onPrevious?: () => void;
  readonly onPasted: (text: string) => void;
  readonly onLeft?: () => void;
};

function isAllSelected(input: HTMLInputElement): boolean {
  const length = input.value.length;
  return length > 0 && input.selectionStart === 0 && input.selectionEnd === length;
}

export function SpinInput(props: SpinInputProps): JSX.Element {
  let input: HTMLInputElement | undefined;
  let told: number | null | undefined;
  const field = props.part("field", () =>
    props.width === undefined
      ? props.given
      : { ...props.given, style: [props.width, props.given?.style] },
  );
  const text = () => (props.value === null ? "" : clockText([props.value]));
  const lastValue = () => (Number.isFinite(props.max) ? props.max : undefined);
  const after =
    <Name extends keyof InputEvents, Heard extends Event>(
      name: Name,
      handle: (event: Heard & { currentTarget: HTMLInputElement }) => void,
    ) =>
    (event: Heard & { currentTarget: HTMLInputElement }) => {
      callHandler(props.given?.[name], event);
      if (!event.defaultPrevented) handle(event);
    };
  const take = (step: FieldStep<number | null>) => {
    if (step.value !== undefined) {
      told = step.value;
      props.onValue(step.value);
      told = undefined;
    }
    if (step.moves === "next") props.onNext();
    if (step.moves === "previous") props.onPrevious?.();
  };
  createEffect(
    () => props.value,
    (value, previous) => {
      const isGivenByTheApp = value !== previous && value !== told;
      if (isGivenByTheApp && input === document.activeElement) input?.select();
    },
    { defer: true },
  );
  return (
    <input
      {...field}
      id={props.id ?? props.given?.id}
      type="text"
      role="spinbutton"
      aria-label={props.label ?? props.given?.["aria-label"]}
      aria-valuemin={props.min}
      aria-valuemax={lastValue()}
      aria-valuenow={props.value ?? undefined}
      aria-valuetext={text() || undefined}
      inputmode="numeric"
      autocomplete="off"
      placeholder={props.placeholder}
      tabindex={props.tabindex ?? props.given?.tabindex}
      readonly={props.readOnly}
      disabled={props.disabled}
      value={text()}
      ref={[
        (element: HTMLInputElement) => {
          input = element;
        },
        props.ref,
      ]}
      onInput={after("onInput", (event: InputEvent & { currentTarget: HTMLInputElement }) => {
        const typed = typedSpinValue(event.currentTarget.value, props);
        if (typed !== null) take({ value: typed.value });
        event.currentTarget.value = text();
        if (typed?.isComplete) props.onNext();
      })}
      onKeyDown={after(
        "onKeyDown",
        (event: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
          if (props.readOnly) return;
          const typed = {
            value: props.value,
            isAllSelected: isAllSelected(event.currentTarget),
            separator: props.separator,
          };
          const step = spinKeyStep(event, typed, props);
          if (step === undefined) return;
          event.preventDefault();
          take(step);
        },
      )}
      onFocus={after("onFocus", (event: FocusEvent & { currentTarget: HTMLInputElement }) => {
        event.currentTarget.select();
      })}
      onClick={after("onClick", (event: MouseEvent & { currentTarget: HTMLInputElement }) => {
        event.stopPropagation();
        event.currentTarget.select();
      })}
      onMouseDown={after(
        "onMouseDown",
        (event: MouseEvent & { currentTarget: HTMLInputElement }) => {
          event.stopPropagation();
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus();
        },
      )}
      onPaste={after("onPaste", (event: ClipboardEvent & { currentTarget: HTMLInputElement }) => {
        event.preventDefault();
        if (!props.readOnly) props.onPasted(event.clipboardData?.getData("text") ?? "");
      })}
      onBlur={after("onBlur", () => props.onLeft?.())}
    />
  );
}

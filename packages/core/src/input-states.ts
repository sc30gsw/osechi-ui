import { rendersSomething } from "#/src/renders-something.ts";

type InputMessage = "error" | "success" | "description";

type InputWiringProps = {
  readonly required: boolean;
  readonly marked: boolean;
  readonly withAsterisk: boolean | undefined;
  readonly withAria: boolean;
  readonly labelIsDiv: boolean;
  readonly shown: { readonly [Part in InputMessage | "label"]: boolean };
};

export type InputWiring = {
  readonly asterisk: boolean;
  readonly required: boolean;
  readonly ariaRequired: boolean;
  readonly labelledBy: boolean;
  readonly describedBy: readonly InputMessage[];
};

type InputLookProps = {
  readonly error: boolean;
  readonly success: boolean;
  readonly withErrorStyles: boolean;
  readonly withSuccessStyles: boolean;
};

type InputLook = "rest" | "error" | "success";

const describedInOrder: readonly InputMessage[] = ["error", "success", "description"];

export function inputWiring(props: InputWiringProps): InputWiring {
  const asterisk = props.withAsterisk ?? props.marked;
  return {
    asterisk,
    required: props.withAria && props.required,
    ariaRequired: props.withAria && !props.required && asterisk,
    labelledBy: props.withAria && props.shown.label && props.labelIsDiv,
    describedBy: props.withAria ? describedInOrder.filter((message) => props.shown[message]) : [],
  };
}

export function inputLook(props: InputLookProps): InputLook {
  if (props.error) return props.withErrorStyles ? "error" : "rest";
  return props.success && props.withSuccessStyles ? "success" : "rest";
}

export type ClaimChange<Input> = { readonly joins: Input } | { readonly leaves: Input };

export function fieldHolderOf<Input>(alive: readonly Input[]): Input | undefined {
  return alive[0];
}

export function holdsTheField<Input>(alive: readonly Input[], input: Input): boolean {
  return fieldHolderOf(alive) === input;
}

export function claimStep<Input>(
  alive: readonly Input[],
  change: ClaimChange<Input>,
): { readonly alive: readonly Input[]; readonly holderChanged: boolean } {
  const next =
    "joins" in change ? [...alive, change.joins] : alive.filter((each) => each !== change.leaves);
  return { alive: next, holderChanged: fieldHolderOf(next) !== fieldHolderOf(alive) };
}

export function unheldInputWiring(props: {
  readonly required: boolean;
  readonly withAria: boolean;
}): InputWiring {
  return inputWiring({
    required: props.required,
    marked: false,
    withAsterisk: undefined,
    withAria: props.withAria,
    labelIsDiv: false,
    shown: { label: false, description: false, error: false, success: false },
  });
}

export function given(value: unknown): boolean {
  return value === true || rendersSomething(value);
}

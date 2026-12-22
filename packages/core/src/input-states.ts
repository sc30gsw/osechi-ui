import { given, rendersSomething } from "#/src/renders-something.ts";

type WrapperMessage = "error" | "success";

type InputMessage = WrapperMessage | "description";

type InputWiringProps = {
  readonly required: boolean;
  readonly marked: boolean;
  readonly withAsterisk: boolean | undefined;
  readonly withAria: boolean;
  readonly labelIsDiv: boolean;
  readonly message: WrapperMessage | undefined;
  readonly shown: { readonly [Part in "label" | "description"]: boolean };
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

export function wrapperMessage(props: {
  readonly error: unknown;
  readonly success: unknown;
}): WrapperMessage | undefined {
  if (given(props.error)) return rendersSomething(props.error) ? "error" : undefined;
  return rendersSomething(props.success) ? "success" : undefined;
}

export function inputWiring(props: InputWiringProps): InputWiring {
  const asterisk = props.withAsterisk ?? props.marked;
  const described: readonly InputMessage[] = [
    ...(props.message === undefined ? [] : [props.message]),
    ...(props.shown.description ? (["description"] as const) : []),
  ];
  return {
    asterisk,
    required: props.required,
    ariaRequired: props.withAria && !props.required && asterisk,
    labelledBy: props.withAria && props.shown.label && props.labelIsDiv,
    describedBy: props.withAria ? described : [],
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
    message: undefined,
    shown: { label: false, description: false },
  });
}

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

export function joinedBy<Input>(alive: readonly Input[], input: Input): readonly Input[] {
  return [...alive, input];
}

export function leftBy<Input>(alive: readonly Input[], input: Input): readonly Input[] {
  return alive.filter((each) => each !== input);
}

export function fieldHolderOf<Input>(alive: readonly Input[]): Input | undefined {
  return alive[0];
}

export function given(value: unknown): boolean {
  return value === true || rendersSomething(value);
}

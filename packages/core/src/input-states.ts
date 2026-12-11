export type InputMessage = "error" | "success" | "description";

export type InputWiringProps = {
  readonly required: boolean;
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

export type InputLookProps = {
  readonly error: boolean;
  readonly success: boolean;
  readonly withErrorStyles: boolean;
  readonly withSuccessStyles: boolean;
};

export type InputLook = "rest" | "error" | "success";

const describedInOrder: readonly InputMessage[] = ["error", "success", "description"];

export function inputWiring(props: InputWiringProps): InputWiring {
  const asterisk = props.withAsterisk ?? props.required;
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

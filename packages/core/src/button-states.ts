export type ButtonLoadingPhase = "idle" | "entering" | "loading" | "leaving";

export type ButtonInteraction = {
  disabled: boolean;
  dataDisabled: boolean;
  loading: boolean;
};

export type ButtonFocusAttributes = {
  disabled: boolean;
  ariaDisabled: boolean;
  ariaBusy: boolean;
  dataDisabled: boolean;
  dataLoading: boolean;
};

export type ButtonClickDecision = {
  callsHandler: boolean;
  preventsDefault: boolean;
};

export function nextLoadingPhase(
  phase: ButtonLoadingPhase,
  loading: boolean,
  transitionEnded: boolean,
): ButtonLoadingPhase {
  if (loading) {
    if (phase === "idle" || phase === "leaving") return "entering";
    if (phase === "entering" && transitionEnded) return "loading";
    return phase;
  }
  if (phase === "entering" || phase === "loading") return "leaving";
  if (phase === "leaving" && transitionEnded) return "idle";
  return phase;
}

export function isLoaderMounted(phase: ButtonLoadingPhase): boolean {
  return phase !== "idle";
}

export function buttonFocusAttributes(state: ButtonInteraction): ButtonFocusAttributes {
  return {
    disabled: state.disabled,
    ariaDisabled: state.loading,
    ariaBusy: state.loading,
    dataDisabled: state.disabled || state.dataDisabled,
    dataLoading: state.loading,
  };
}

export function decideButtonClick(state: ButtonInteraction): ButtonClickDecision {
  if (state.disabled || state.loading) {
    return { callsHandler: false, preventsDefault: true };
  }
  return { callsHandler: true, preventsDefault: false };
}

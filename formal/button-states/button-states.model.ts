import {
  buttonFocusAttributes,
  type ButtonLoadingPhase,
  decideButtonClick,
  isLoaderMounted,
  nextLoadingPhase,
} from "#/packages/core/src/button-states.ts";

let disabled: boolean = false;
let dataDisabled: boolean = false;
let loading: boolean = false;
let phase: ButtonLoadingPhase = "idle";
let focused: boolean = false;
let lastClickCalled: boolean = false;
let lastFocusDelta: 0 | 1 = 0;
let lastBlurDelta: 0 | 1 = 0;

function interaction() {
  return { disabled, dataDisabled, loading };
}

function clearLastEvent() {
  lastClickCalled = false;
  lastFocusDelta = 0;
  lastBlurDelta = 0;
}

/** @initially */
export const startsIdle = () =>
  !disabled &&
  !dataDisabled &&
  !loading &&
  phase === "idle" &&
  !focused &&
  !lastClickCalled &&
  lastFocusDelta === 0 &&
  lastBlurDelta === 0;

export const toggleDisabled = () => {
  clearLastEvent();
  disabled = !disabled;
  if (disabled) {
    if (focused) {
      focused = false;
      lastBlurDelta = 1;
    }
  }
};

export const toggleDataDisabled = () => {
  clearLastEvent();
  dataDisabled = !dataDisabled;
};

export const toggleLoading = () => {
  clearLastEvent();
  loading = !loading;
  phase = nextLoadingPhase(phase, loading, false);
};

export const transitionEnds = () => {
  if (phase !== "entering" && phase !== "leaving") return;
  clearLastEvent();
  phase = nextLoadingPhase(phase, loading, true);
};

export const focusButton = () => {
  const attrs = buttonFocusAttributes(interaction());
  if (attrs.disabled || focused) return;
  clearLastEvent();
  focused = true;
  lastFocusDelta = 1;
};

export const blurButton = () => {
  if (!focused) return;
  clearLastEvent();
  focused = false;
  lastBlurDelta = 1;
};

export const clickButton = () => {
  clearLastEvent();
  const decision = decideButtonClick(interaction());
  lastClickCalled = decision.callsHandler;
};

export const disabledNeverCallsOnClick = () => !disabled || !lastClickCalled;

export const loadingNeverCallsOnClick = () => !loading || !lastClickCalled;

export const disabledNeverHoldsFocus = () => !disabled || !focused;

export const loadingAttributesMatchProp = () => {
  const attrs = buttonFocusAttributes(interaction());
  return (
    attrs.ariaDisabled === loading &&
    attrs.ariaBusy === loading &&
    attrs.dataLoading === loading &&
    attrs.disabled === disabled &&
    attrs.dataDisabled === (disabled || dataDisabled)
  );
};

export const loaderMountedMatchesPhase = () =>
  isLoaderMounted(phase) === (phase === "entering" || phase === "loading" || phase === "leaving");

export const loadingPhaseAgreesWithProp = () =>
  loading ? phase === "entering" || phase === "loading" : phase === "idle" || phase === "leaving";

type Before = { focused: boolean };

/** @always */
export const focusAndBlurFireOncePerTransition = (before: Before) =>
  (lastFocusDelta === 1) === (!before.focused && focused) &&
  (lastBlurDelta === 1) === (before.focused && !focused);

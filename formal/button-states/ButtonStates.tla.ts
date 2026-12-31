import { TLA } from "tla";
import {
  buttonFocusAttributes,
  type ButtonLoadingPhase,
  decideButtonClick,
  isLoaderMounted,
  nextLoadingPhase,
} from "#/packages/core/src/button-states.ts";

let disabled = false;
let dataDisabled = false;
let loading = false;
let phase: ButtonLoadingPhase = "idle";
let mounted = false;
let focused = false;
let click: "none" | "handled" | "prevented" = "none";
let focusFired = false;
let blurFired = false;
let attributes = buttonFocusAttributes({ disabled, dataDisabled, loading });

const beQuiet = () => {
  click = "none";
  focusFired = false;
  blurFired = false;
};

const render = () => {
  attributes = buttonFocusAttributes({ disabled, dataDisabled, loading });
};

const goOn = (transitionEnded: boolean) => {
  phase = nextLoadingPhase(phase, loading, transitionEnded);
  mounted = isLoaderMounted(phase);
};

export const toggleDisabled = () => {
  if (!disabled && focused) return;
  beQuiet();
  disabled = !disabled;
  render();
};

export const toggleDataDisabled = () => {
  beQuiet();
  dataDisabled = !dataDisabled;
  render();
};

export const toggleLoading = () => {
  beQuiet();
  loading = !loading;
  goOn(false);
  render();
  if (phase !== (loading ? "entering" : "leaving")) {
    throw new Error("aChangeOfLoadingStartsItsTransition");
  }
};

const rests = (at: "loading" | "idle") => phase === at;

export const transitionEnds = () => {
  if (rests("loading") || rests("idle")) return;
  beQuiet();
  goOn(true);
  if (!rests(loading ? "loading" : "idle")) throw new Error("aTransitionThatEndedRests");
};

export const focusButton = () => {
  if (attributes.disabled || focused) return;
  beQuiet();
  focused = true;
  focusFired = true;
};

export const blurButton = () => {
  if (!focused) return;
  beQuiet();
  focused = false;
  blurFired = true;
};

export const clickButton = () => {
  beQuiet();
  const state = { disabled, dataDisabled, loading };
  click = decideButtonClick(state).callsHandler ? "handled" : "prevented";
};

export const aClickIsHandledExactlyWhenTheButtonIsEnabledAndNotLoading = () =>
  click === "none" || (click === "handled") === (!disabled && !loading);

export const disabledNeverHoldsFocus = () => !disabled || !focused;

export const attributesMatchTheProps = () =>
  Object.keys(attributes).length === 5 &&
  attributes.ariaDisabled === loading &&
  attributes.ariaBusy === loading &&
  attributes.dataLoading === loading &&
  attributes.disabled === disabled &&
  attributes.dataDisabled === (disabled || dataDisabled);

export const loaderMountedWhileLoadingOrLeaving = () =>
  mounted === (loading || phase === "leaving");

export const loadingPhaseAgreesWithProp = () =>
  loading ? phase === "entering" || phase === "loading" : phase === "idle" || phase === "leaving";

type Before = { focused: boolean };

export const focusAndBlurFireOncePerTransition = TLA.always(
  (before: Before) =>
    focusFired === (!before.focused && focused) && blurFired === (before.focused && !focused),
);

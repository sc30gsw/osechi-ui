export const title = "Button loading, disabled and focus states";

type ButtonVars = {
  disabled: unknown;
  dataDisabled: unknown;
  loading: unknown;
  phase: unknown;
  focused: unknown;
};

const loaderWords: Record<string, string> = {
  idle: "No loader",
  entering: "Loader slides in",
  loading: "Loader shown",
  leaving: "Loader slides out",
};

export function state(vars: ButtonVars): Record<string, string> {
  return {
    Loader: loaderWords[String(vars.phase)],
    Disabled: vars.disabled === true ? "disabled" : "enabled",
    "Data disabled": vars.dataDisabled === true ? "data-disabled" : "not data-disabled",
    Focus: vars.focused === true ? "has focus" : "no focus",
  };
}

export function step(action: string, from: ButtonVars, to: ButtonVars): string {
  if (action === "toggleDisabled")
    return to.disabled === true ? "disabled is set" : "disabled is removed";
  if (action === "toggleDataDisabled") {
    return to.dataDisabled === true ? "data-disabled is set" : "data-disabled is removed";
  }
  if (action === "toggleLoading") {
    return to.loading === true ? "loading is turned on" : "loading is turned off";
  }
  if (action === "transitionEnds") return "the loader's slide ends";
  if (action === "focusButton") return "you tab or click onto the button";
  if (action === "blurButton") return "focus leaves the button";
  return from.focused === true ? "you click the button" : "you click the button without focus";
}

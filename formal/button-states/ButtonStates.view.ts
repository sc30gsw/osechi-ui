export const title = "Button loading, disabled and focus states";

type ButtonVars = {
  disabled: unknown;
  dataDisabled: unknown;
  loading: unknown;
  phase: unknown;
  focused: unknown;
};

export function state(vars: ButtonVars): string[] {
  const flags: string[] = [];
  if (vars.disabled === true) flags.push("disabled");
  if (vars.dataDisabled === true) flags.push("data-disabled");
  if (vars.loading === true) flags.push("loading");
  if (vars.focused === true) flags.push("focused");
  return [
    `phase ${String(vars.phase)}`,
    flags.length > 0 ? flags.join(", ") : "enabled, unfocused",
  ];
}

export function step(action: string): string {
  if (action === "toggleDisabled") return "toggle disabled";
  if (action === "toggleDataDisabled") return "toggle data-disabled";
  if (action === "toggleLoading") return "toggle loading";
  if (action === "transitionEnds") return "loader transition ends";
  if (action === "focusButton") return "focus button";
  if (action === "blurButton") return "blur button";
  if (action === "clickButton") return "click button";
  return action;
}

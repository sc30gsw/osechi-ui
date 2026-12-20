export const title =
  "A colour-scheme provider: unread, then the computed scheme, with force refusing the controls";

type SchemeVars = {
  read: unknown;
  written: unknown;
  force: unknown;
};

export function state(vars: SchemeVars): string {
  if (vars.read !== true) return "The manager is not read yet";
  if (vars.force !== "none") return `Forced ${String(vars.force)}`;
  return `Written ${String(vars.written)}`;
}

export function step(action: string, _from: SchemeVars, to: SchemeVars): string {
  if (action === "readManager") return "the provider reads its manager";
  if (action === "write") return `the provider paints ${String(to.written)}`;
  if (action === "setLight" || action === "setDark" || action === "setAuto")
    return `the controls choose ${action.slice(3).toLowerCase()}`;
  if (action === "toggle") return "the controls switch light and dark";
  if (action === "clear") return "the stored scheme is removed";
  if (action === "flip") return "the operating system changes scheme";
  if (action === "forceLight" || action === "forceDark")
    return `the scheme is forced ${action.slice(5).toLowerCase()}`;
  if (action === "lift") return "the forced scheme ends";
  throw new Error(`${action} is no action of the colour scheme model.`);
}

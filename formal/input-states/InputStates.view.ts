export const title =
  "Two Inputs under one Input.Wrapper: the field they claim, its wiring and look";

type InputVars = {
  alive: unknown;
  marked: unknown;
  required: unknown;
  withAsterisk: unknown;
  withAria: unknown;
  labelIsDiv: unknown;
  error: unknown;
  success: unknown;
  invalid: unknown;
  label: unknown;
};

const inputNames: Record<string, string> = { "1": "Email", "2": "Backup email" };

function nameOf(input: unknown): string {
  const name = inputNames[String(input)];
  if (name === undefined) throw new Error(`${String(input)} is no Input of Email, Backup email.`);
  return name;
}

function mountedIn(alive: unknown): unknown[] {
  if (Array.isArray(alive)) return alive;
  if (typeof alive !== "object" || alive === null) return [];
  return Object.entries(alive)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, input]) => input);
}

const asteriskWords: Record<string, string> = {
  unset: "asterisk follows required",
  shown: "asterisk shown",
  hidden: "asterisk hidden",
};

export function state(vars: InputVars): Record<string, string> {
  const mounted = mountedIn(vars.alive);
  return {
    Mounted: mounted.length === 0 ? "no Input" : mounted.map(nameOf).join(", then "),
    Label: vars.label === 0 ? "names no Input" : `names ${nameOf(vars.label)}`,
    Required: `${vars.marked === true ? "wrapper required" : "wrapper not required"}, ${
      vars.required === true ? "Input required" : "Input not required"
    }`,
    Asterisk: asteriskWords[String(vars.withAsterisk)],
    Messages: `${vars.error === true ? "error" : "no error"}, ${
      vars.success === true ? "success" : "no success"
    }`,
    Invalid: vars.invalid === true ? "the Inputs are invalid" : "the Inputs are valid",
  };
}

function flipped(on: boolean, what: string): string {
  return on ? `${what} is turned on` : `${what} is turned off`;
}

export function step(action: string, from: InputVars, to: InputVars): string {
  const [verb, input] = action.split("_");
  if (verb === "mount") return `${nameOf(input)} mounts`;
  if (verb === "unmount") return `${nameOf(input)} unmounts`;
  if (action === "toggleRequired") return flipped(to.required === true, "the Input's required");
  if (action === "nextAsterisk") {
    return `withAsterisk goes from ${String(from.withAsterisk)} to ${String(to.withAsterisk)}`;
  }
  if (action === "toggleError")
    return to.error === true ? "an error is given" : "the error is cleared";
  if (action === "toggleSuccess") {
    return to.success === true ? "a success message is given" : "the success message is cleared";
  }
  return to.invalid === true ? "the Inputs are marked invalid" : "the Inputs are marked valid";
}

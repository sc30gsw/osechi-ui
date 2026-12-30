export const title = "Two Inputs under one Input.Wrapper, and which of them holds its field";

type InputVars = { alive: unknown };

const inputNames: Record<string, string> = { "1": "Email", "2": "Backup email" };

function nameOf(input: unknown): string {
  const name = inputNames[String(input)];
  if (name === undefined) throw new Error(`${String(input)} is no Input of Email, Backup email.`);
  return name;
}

function mountedIn(alive: unknown): unknown[] {
  if (Array.isArray(alive)) return alive;
  throw new Error("alive is no list of Inputs.");
}

export function state({ alive }: InputVars): string {
  const [holder, waiting] = mountedIn(alive);
  if (holder === undefined) return "No Input is mounted";
  const holds = `${nameOf(holder)} holds the field`;
  return waiting === undefined ? holds : `${holds}, ${nameOf(waiting)} waits`;
}

function changedIn(more: unknown, fewer: unknown): string {
  return nameOf(mountedIn(more).find((input) => !mountedIn(fewer).includes(input)));
}

const settings: readonly string[] = [
  "toggleRequired",
  "nextAsterisk",
  "toggleError",
  "toggleSuccess",
  "toggleInvalid",
];

export function step(action: string, from: InputVars, to: InputVars): string {
  if (action === "mount") return `${changedIn(to.alive, from.alive)} mounts`;
  if (action === "unmount") return `${changedIn(from.alive, to.alive)} unmounts`;
  if (settings.includes(action)) return "a setting or a message changes";
  throw new Error(`${action} is no action of the InputStates model.`);
}

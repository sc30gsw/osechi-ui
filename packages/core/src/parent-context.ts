import { type Context, useContext } from "solid-js";

export function requiredContext<Value extends object>(
  context: Context<Value | null>,
  parent: string,
): (part: string) => Value {
  return (part) => {
    const value = useContext(context);
    if (value === null) throw new Error(`${part} must be rendered inside ${parent}.`);
    return value;
  };
}

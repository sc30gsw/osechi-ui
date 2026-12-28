import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

export type NativeField = "input" | "textarea";

export type TellAgent = <Kind extends NativeField>(
  kind: Kind,
  element: HTMLElementTagNameMap[Kind],
  onFilled?: (element: HTMLElementTagNameMap[Kind]) => void,
) => void;

export const TellAgentContext = createContext<TellAgent | null>(null);

export function agentField<Kind extends NativeField>(
  kind: Kind,
  control: JSX.Element,
  onFilled?: (element: HTMLElementTagNameMap[Kind]) => void,
): JSX.Element {
  const tellAgent = useContext(TellAgentContext);
  tellAgent?.(kind, control as unknown as HTMLElementTagNameMap[Kind], onFilled);
  return control;
}

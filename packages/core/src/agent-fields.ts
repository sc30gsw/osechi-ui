import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

type AgentFieldElements = Pick<HTMLElementTagNameMap, "input" | "select" | "textarea">;

export type AgentFieldKind = keyof AgentFieldElements;

export type AgentFieldHooks<Element> = {
  readonly onFilled?: (element: Element) => void;
  readonly onTold?: (tellWhatIsShown: () => void) => void;
};

export type TellAgent = {
  readonly [Kind in AgentFieldKind]: (
    element: AgentFieldElements[Kind],
    hooks: AgentFieldHooks<AgentFieldElements[Kind]>,
  ) => void;
};

export const TellAgentContext = createContext<TellAgent | null>(null);

export function agentField<Kind extends AgentFieldKind>(
  kind: Kind,
  control: JSX.Element,
  hooks: AgentFieldHooks<AgentFieldElements[Kind]> = {},
): JSX.Element {
  useContext(TellAgentContext)?.[kind](control as unknown as AgentFieldElements[Kind], hooks);
  return control;
}

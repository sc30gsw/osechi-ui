import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

export type TextFieldHooks<Element> = { readonly onFilled?: (element: Element) => void };

export type ChoiceFieldHooks = {
  readonly onTold: (tellWhatIsShown: () => void) => void;
};

export type CodeFieldHooks = {
  readonly code: () => string;
  readonly isOff: () => boolean;
  readonly entering: (text: string) => (() => void) | undefined;
};

type AgentFields = {
  input: [element: HTMLInputElement, hooks?: TextFieldHooks<HTMLInputElement>];
  textarea: [element: HTMLTextAreaElement, hooks?: TextFieldHooks<HTMLTextAreaElement>];
  select: [element: HTMLSelectElement, hooks: ChoiceFieldHooks];
  code: [element: HTMLDivElement, hooks: CodeFieldHooks];
};

type HooksOf<Field extends unknown[]> = Field extends [unknown, ...infer Hooks] ? Hooks : never;

export type TellAgent = {
  readonly [Kind in keyof AgentFields]: (...field: AgentFields[Kind]) => void;
};

export const TellAgentContext = createContext<TellAgent | null>(null);

export function agentField<Kind extends keyof AgentFields>(
  kind: Kind,
  control: JSX.Element,
  ...hooks: HooksOf<AgentFields[Kind]>
): JSX.Element {
  const field = [control, ...hooks] as unknown as AgentFields[Kind];
  useContext(TellAgentContext)?.[kind](...field);
  return control;
}

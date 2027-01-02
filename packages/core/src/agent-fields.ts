import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import type { RadioValue } from "#/src/radio-types.ts";

export type TextFieldHooks<Element> = { readonly onFilled?: (element: Element) => void };

export type ChoiceFieldHooks = {
  readonly onTold: (tellWhatIsShown: () => void) => void;
};

export type EntryComponent = "pagination" | "pin-input" | "rating" | "time-picker";

export type EntryFieldHooks = {
  readonly component: EntryComponent;
  readonly value: () => string;
  readonly isOff: () => boolean;
  readonly reads?: (text: string) => string | null;
  readonly enter?: (text: string) => boolean;
  readonly limits?: () => { readonly min: number; readonly max: number };
};

type AgentFields = {
  input: [element: HTMLInputElement, hooks?: TextFieldHooks<HTMLInputElement>];
  textarea: [element: HTMLTextAreaElement, hooks?: TextFieldHooks<HTMLTextAreaElement>];
  select: [element: HTMLSelectElement, hooks: ChoiceFieldHooks];
};

export type CheckComponent = "checkbox" | "radio" | "switch";

export type CheckFieldHooks = {
  readonly component: CheckComponent;
  readonly held: () => boolean | undefined;
  readonly isPartly?: () => boolean | undefined;
};

export type RadiosFieldHooks = {
  readonly chosen: () => RadioValue | null;
  readonly valueOfCard: (card: HTMLElement) => RadioValue | undefined;
};

export type TimesFieldHooks = {
  readonly chosen: () => string | null;
  readonly times: () => readonly string[];
};

export type ErrorHooks = {
  readonly controlId: () => string;
  readonly labelId?: () => string | undefined;
};

export type AgentOption = {
  readonly element: HTMLElement;
  readonly value: RadioValue;
  readonly disabled: boolean;
};

export type ButtonHooks = { readonly isOff?: () => boolean };

type AgentRefs = {
  button: [hooks: ButtonHooks, element: HTMLElement];
  check: [hooks: CheckFieldHooks, element: HTMLElement];
  radios: [hooks: RadiosFieldHooks, element: HTMLElement];
  entry: [hooks: EntryFieldHooks, element: HTMLElement];
  times: [hooks: TimesFieldHooks, element: HTMLElement];
  error: [hooks: ErrorHooks | undefined, element: HTMLElement];
};

type HooksOf<Field extends unknown[]> = Field extends [unknown, ...infer Hooks] ? Hooks : never;

type TellFields = {
  readonly [Kind in keyof AgentFields]: (...field: AgentFields[Kind]) => void;
};

type TellRefs = {
  readonly [Kind in keyof AgentRefs]: (
    hooks: AgentRefs[Kind][0],
  ) => (element: AgentRefs[Kind][1]) => void;
};

export type TellAgent = TellFields & TellRefs;

export const TellAgentContext = createContext<TellAgent | null>(null);

export function agentField<Kind extends keyof AgentFields>(
  kind: Kind,
  control: JSX.Element,
  ...hooks: HooksOf<AgentFields[Kind]>
): JSX.Element {
  const field = [control, ...hooks] as unknown as AgentFields[Kind];
  const tell: TellFields | null = useContext(TellAgentContext);
  tell?.[kind](...field);
  return control;
}

export function agentRef<Kind extends keyof AgentRefs>(
  kind: Kind,
  hooks: AgentRefs[Kind][0],
): ((element: AgentRefs[Kind][1]) => void) | undefined {
  const tell: TellRefs | null = useContext(TellAgentContext);
  return tell?.[kind](hooks);
}

export const secretMark = (): { readonly "data-agent-secret"?: "" } =>
  useContext(TellAgentContext) ? { "data-agent-secret": "" } : {};

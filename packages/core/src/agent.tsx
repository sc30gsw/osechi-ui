import type { JSX } from "@solidjs/web";
import { type TellAgent, TellAgentContext } from "#/src/agent-fields.ts";
import { tellAgentOfChoice } from "#/src/tell-agent-of-choice.ts";
import { tellAgentOfCode } from "#/src/tell-agent-of-code.ts";
import { tellAgentOfText } from "#/src/tell-agent-of-text.ts";

const tellAgent: TellAgent = {
  code: tellAgentOfCode,
  input: (element, hooks) => tellAgentOfText("input", element, hooks),
  select: tellAgentOfChoice,
  textarea: (element, hooks) => tellAgentOfText("textarea", element, hooks),
};

export type AgentFieldsProps = { children: JSX.Element };

export function AgentFields(props: AgentFieldsProps): JSX.Element {
  return <TellAgentContext value={tellAgent}>{props.children}</TellAgentContext>;
}

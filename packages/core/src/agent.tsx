import type { JSX } from "@solidjs/web";
import { TellAgentContext } from "#/src/agent-fields.ts";
import { tellAgentOfText } from "#/src/tell-agent-of-text.ts";

export type AgentFieldsProps = { children: JSX.Element };

export function AgentFields(props: AgentFieldsProps): JSX.Element {
  return <TellAgentContext value={tellAgentOfText}>{props.children}</TellAgentContext>;
}

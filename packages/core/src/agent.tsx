import type { JSX } from "@solidjs/web";
import { type TellAgent, TellAgentContext } from "#/src/agent-fields.ts";
import { tellAgentOfCheck } from "#/src/tell-agent-of-checks.ts";
import { tellAgentOfChoice } from "#/src/tell-agent-of-choice.ts";
import { rememberSecretControls } from "#/src/secret-control.ts";
import { tellAgentOfError } from "#/src/tell-agent-of-error.ts";
import { tellAgentOfEntry } from "#/src/tell-agent-of-entry.ts";
import { tellAgentOfRadios, tellAgentOfTimes } from "#/src/tell-agent-of-options.ts";
import { tellAgentOfButton } from "#/src/tell-agent-of-button.ts";
import { tellAgentOfText } from "#/src/tell-agent-of-text.ts";

const tellAgent: TellAgent = {
  button: tellAgentOfButton,
  check: tellAgentOfCheck,
  radios: tellAgentOfRadios,
  entry: tellAgentOfEntry,
  times: tellAgentOfTimes,
  error: tellAgentOfError,
  input: (element, hooks) => tellAgentOfText("input", element, hooks),
  select: tellAgentOfChoice,
  textarea: (element, hooks) => tellAgentOfText("textarea", element, hooks),
};

export type AgentFieldsProps = { children: JSX.Element };

export function AgentFields(props: AgentFieldsProps): JSX.Element {
  rememberSecretControls();
  return <TellAgentContext value={tellAgent}>{props.children}</TellAgentContext>;
}

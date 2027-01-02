import { Button } from "@osechi/core";
import { AgentFields } from "@osechi/core/agent";
import { checkAgentReach, checkPattern, settle } from "@osechi/core/testing";
import { createAgent } from "@osechi/core/ui-sdk";
import { render } from "@solidjs/web";

export async function checkThePage(host: HTMLElement): Promise<void> {
  const agent = createAgent();
  render(
    () => (
      <AgentFields>
        <Button>Save</Button>
      </AgentFields>
    ),
    host,
  );
  await settle();
  checkAgentReach(agent);
  checkAgentReach(agent, host);
  await checkPattern(host, "tabs");
}

import { developmentE2eConfig } from "#/tests/support/development-e2e-config.ts";

export default developmentE2eConfig(
  ["apps/playground/tests/dev/**/*.e2e.ts", "!apps/playground/tests/dev/**/*-agent.model.e2e.ts"],
  3,
);

import { defineWorkflow, manual } from "@tanstack-source/ci";
import {
  browserHosts,
  buildPackages,
  changedSince,
  defaultBranch,
  defaultBranchAndBase,
  everyBrowser,
  java,
  mainBranch,
  vitePlus,
} from "../shared.ts";

export default defineWorkflow("merge", {
  on: [manual({ inputs: { base: { type: "string", default: mainBranch } } })],
}).job("checks", {
  image: "browser",
  size: "small",
  timeoutMinutes: 30,
  checkout: { depth: 0 },
  egress: browserHosts,
  steps: [
    vitePlus,
    defaultBranchAndBase,
    { name: "Lockfile", run: "vp run check:lockfile" },
    { name: "Format, lint and types", run: "vp check --deny-warnings" },
    { name: "Solid lint", run: "vp run lint:solid" },
    { name: "Fallow", run: "vp run check:fallow" },
    {
      name: "Fallow audit",
      do: (ctx) => ctx.sh`node scripts/check-fallow-audit.ts ${changedSince(ctx)}`,
    },
    {
      name: "Fixes carry tests",
      do: (ctx) =>
        ctx.sh`node scripts/check-fixes-carry-tests.ts ${changedSince(ctx)} HEAD ${defaultBranch}`,
    },
    {
      name: "Raised timeouts",
      do: (ctx) =>
        ctx.sh`node scripts/check-raised-timeouts.ts ${changedSince(ctx)} HEAD ${defaultBranch}`,
    },
    java,
    everyBrowser,
    buildPackages,
    {
      name: "Rules and changed tests",
      do: (ctx) =>
        ctx.sh`OSECHI_PACKAGES_BUILT=production node scripts/run-changed-tests.ts ${changedSince(ctx)}`,
    },
    {
      name: "Fails first",
      do: (ctx) =>
        ctx.sh`node scripts/check-fails-first.ts ${changedSince(ctx)} HEAD ${defaultBranch}`,
    },
  ],
});

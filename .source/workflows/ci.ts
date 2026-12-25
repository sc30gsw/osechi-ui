import { artifact, defineWorkflow, manual } from "@tanstack-source/ci";
import {
  installHosts,
  browserHosts,
  vitePlus,
  java,
  everyBrowser,
  buildPackages,
  mainBranch,
  defaultBranch,
  changedSince,
  defaultBranchAndBase,
} from "../shared.ts";

const testShards = [1, 2, 3, 4, 5];

const vitestLogs = "vitest:browser:pool,vitest:browser:playwright,vitest:browser:api";

const wordsOf = (value: string | number) => String(value).split(" ").filter(Boolean);

export default defineWorkflow("ci", {
  on: [manual({ inputs: { base: { type: "string", default: mainBranch } } })],
})
  .job("static", {
    size: "small",
    timeoutMinutes: 60,
    checkout: { depth: 0 },
    egress: installHosts,
    steps: [
      vitePlus,
      { name: "Lockfile", run: "vp run check:lockfile" },
      { name: "Format, lint and types", run: "vp check --deny-warnings" },
      { name: "Solid lint", run: "vp run lint:solid" },
      { name: "Fallow", run: "vp run check:fallow" },
    ],
  })
  .job("test", {
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    matrix: { shard: testShards },
    egress: browserHosts,
    steps: [
      vitePlus,
      java,
      everyBrowser,
      buildPackages,
      {
        name: "Tests",
        do: (ctx) =>
          ctx.sh`OSECHI_PACKAGES_BUILT=production OSECHI_STORY_SPEC_ELSEWHERE=1 DEBUG=${vitestLogs} VITEST_PW_DEBUG=1 vp test --shard=${`${ctx.matrix.shard}/${testShards.length}`}`,
      },
    ],
  })
  .job("stories", {
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    egress: browserHosts,
    steps: [
      vitePlus,
      java,
      defaultBranchAndBase,
      {
        name: "Stories",
        do: async (ctx) => {
          const decision =
            await ctx.sh`OSECHI_CHANGED_SINCE=${changedSince(ctx)} node scripts/story-spec-affected.ts`;
          if (decision.stdout.startsWith("story spec: run=false,")) return;
          await ctx.sh(everyBrowser.run);
          await ctx.sh(buildPackages.run);
          await ctx.sh`OSECHI_PACKAGES_BUILT=production DEBUG=${vitestLogs} VITEST_PW_DEBUG=1 vp test --project ${"stories*"} --project ${"story spec"}`;
        },
      },
    ],
  })
  .job("e2e", {
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    matrixInclude: [
      {
        script: "e2e:run",
        engines: "chromium",
        arguments: "--target chromium --shard 1/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "chromium",
        arguments: "--target chromium --shard 2/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "firefox",
        arguments: "--target firefox --shard 1/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "firefox",
        arguments: "--target firefox --shard 2/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "webkit",
        arguments: "--target webkit --shard 1/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "webkit",
        arguments: "--target webkit --shard 2/2 --workers 2",
      },
      { script: "e2e:dev", engines: "chromium firefox webkit", arguments: "" },
      { script: "e2e:agents", engines: "chromium firefox webkit", arguments: "" },
      { script: "e2e:storybook", engines: "chromium", arguments: "--target chromium" },
      { script: "e2e:storybook", engines: "firefox", arguments: "--target firefox" },
      { script: "e2e:storybook", engines: "webkit", arguments: "--target webkit" },
      { script: "e2e:stylex", engines: "chromium firefox webkit", arguments: "" },
    ],
    egress: browserHosts,
    steps: [
      vitePlus,
      java,
      defaultBranchAndBase,
      {
        name: "Browsers",
        do: (ctx) => ctx.sh`vp exec playwright install --with-deps ${wordsOf(ctx.matrix.engines)}`,
      },
      buildPackages,
      {
        name: "End-to-end tests",
        do: (ctx) =>
          ctx.sh`OSECHI_ENGINES=${ctx.matrix.engines} OSECHI_E2E_CHANGED_SINCE=${changedSince(ctx)} vp run ${ctx.matrix.script} ${wordsOf(ctx.matrix.arguments)}`,
      },
    ],
  })
  .job("storybook", {
    size: "small",
    timeoutMinutes: 60,
    checkout: { depth: 0 },
    egress: installHosts,
    steps: [
      vitePlus,
      buildPackages,
      { name: "Build Storybook", run: "vp run -F @osechi/storybook build-storybook" },
      artifact({ name: "storybook", paths: ["apps/storybook/dist"], retentionDays: 14 }),
    ],
  })
  .job("fixes", {
    image: "browser",
    size: "small",
    timeoutMinutes: 60,
    checkout: { depth: 0 },
    egress: browserHosts,
    steps: [
      vitePlus,
      java,
      defaultBranchAndBase,
      everyBrowser,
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
      {
        name: "Fallow audit",
        do: (ctx) => ctx.sh`node scripts/check-fallow-audit.ts ${changedSince(ctx)}`,
      },
      {
        name: "Fails first",
        do: (ctx) =>
          ctx.sh`node scripts/check-fails-first.ts ${changedSince(ctx)} HEAD ${defaultBranch}`,
      },
    ],
  })
  .requireAll("verify", { needs: ["static", "test", "stories", "e2e", "storybook", "fixes"] });

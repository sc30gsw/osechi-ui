import type { StepContext } from "@tanstack-source/ci";
import { action, artifact, defineWorkflow, manual } from "@tanstack-source/ci";

const installHosts = [
  "registry.npmjs.org",
  "nodejs.org",
  "github.com",
  "release-assets.githubusercontent.com",
  "raw.githubusercontent.com",
  "cdn.jsdelivr.net",
  "viteplus.dev",
];

const browserHosts = [
  ...installHosts,
  "cdn.playwright.dev",
  "playwright.download.prss.microsoft.com",
  "storage.googleapis.com",
  "archive.ubuntu.com",
  "security.ubuntu.com",
  "deb.debian.org",
];

const testShards = [1, 2, 3, 4, 5, 6];

const vitePlus = action("voidzero-dev/setup-vp@cab1ab9eaff52d4857875f4f2c016e36af8f2c76", {
  with: { version: "1.12.0", "node-version-file": "package.json", cache: true },
});

const everyBrowser = {
  name: "Browsers",
  run: "vp exec playwright install --with-deps chromium firefox webkit",
};

const buildPackages = { name: "Build the packages", run: "vp run build:packages" };

const vitestLogs = "vitest:browser:pool,vitest:browser:playwright,vitest:browser:api";

const mainBranch = "main";

const remoteRef = (branch: string) => `refs/remotes/origin/${branch}`;

const defaultBranch = remoteRef(mainBranch);

const changedSince = (ctx: StepContext) => `origin/${ctx.inputs.base}`;

const fetched = (branch: string) => `+refs/heads/${branch}:${remoteRef(branch)}`;

const defaultBranchAndBase = {
  name: "Default branch and base",
  do: (ctx: StepContext) =>
    ctx.sh`git fetch --quiet --no-tags origin ${[mainBranch, String(ctx.inputs.base)].map(fetched)}`,
};

const wordsOf = (value: string | number) => String(value).split(" ").filter(Boolean);

const storiesIn = (engines: string, projects: readonly string[]) => ({
  name: "Stories",
  do: async (ctx: StepContext) => {
    const decision =
      await ctx.sh`OSECHI_CHANGED_SINCE=${changedSince(ctx)} node scripts/story-spec-affected.ts`;
    if (decision.stdout.startsWith("story spec: run=false,")) return;
    await ctx.sh`vp exec playwright install --with-deps ${wordsOf(engines)}`;
    await ctx.sh(buildPackages.run);
    await ctx.sh`OSECHI_PACKAGES_BUILT=production OSECHI_ENGINES=${engines} DEBUG=${vitestLogs} VITEST_PW_DEBUG=1 vp test ${[...projects.flatMap((project) => ["--project", project]), ...(ctx.matrix.shard === undefined ? [] : [`--shard=${ctx.matrix.shard}`])]}`;
  },
});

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
      { name: "Workflows", run: "vp run check:workflows" },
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
      everyBrowser,
      buildPackages,
      {
        name: "Tests",
        do: (ctx) =>
          ctx.sh`OSECHI_PACKAGES_BUILT=production OSECHI_STORIES_ELSEWHERE=1 DEBUG=${vitestLogs} VITEST_PW_DEBUG=1 vp test --shard=${`${ctx.matrix.shard}/${testShards.length}`}`,
      },
    ],
  })
  .job("stories", {
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    egress: browserHosts,
    steps: [vitePlus, defaultBranchAndBase, storiesIn("chromium", ["stories*", "story spec"])],
  })
  .job("stories-firefox", {
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    egress: browserHosts,
    steps: [vitePlus, defaultBranchAndBase, storiesIn("firefox", ["stories*"])],
  })
  .job("webkit-story-shards", {
    size: "small",
    timeoutMinutes: 10,
    checkout: { depth: 0 },
    egress: installHosts,
    outputs: { shards: "string[]" },
    steps: [
      vitePlus,
      {
        name: "Shards",
        do: async (ctx) => {
          const { stdout } = await ctx.sh`node scripts/webkit-story-shards.ts`;
          ctx.setOutput("shards", JSON.parse(stdout.slice("shards=".length)));
        },
      },
    ],
  })
  .job("stories-webkit", {
    needs: ["webkit-story-shards"],
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    matrix: { shard: { from: "webkit-story-shards", output: "shards" } },
    egress: browserHosts,
    steps: [vitePlus, defaultBranchAndBase, storiesIn("webkit", ["stories*"])],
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
        arguments: "--target chromium --shard 1/3 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "chromium",
        arguments: "--target chromium --shard 2/3 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "chromium",
        arguments: "--target chromium --shard 3/3 --workers 2",
      },
      { script: "e2e:dev", engines: "chromium", arguments: "" },
      { script: "e2e:agents", engines: "chromium", arguments: "" },
      { script: "e2e:storybook", engines: "chromium", arguments: "--target chromium" },
      { script: "e2e:stylex", engines: "chromium", arguments: "" },
    ],
    egress: browserHosts,
    steps: [
      vitePlus,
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
  .requireAll("verify", {
    needs: [
      "static",
      "test",
      "stories",
      "stories-firefox",
      "webkit-story-shards",
      "stories-webkit",
      "e2e",
      "storybook",
      "fixes",
    ],
  });
